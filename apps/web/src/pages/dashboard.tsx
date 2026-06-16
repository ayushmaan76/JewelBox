import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { DashboardStats } from '@jewelbox/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ProductImage } from '@/components/product-image';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Gem,
  IndianRupee,
  Package,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function PaymentBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PAID: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    PARTIAL: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
    PENDING: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  };
  return (
    <Badge className={styles[status] ?? 'bg-zinc-100 text-zinc-600'}>
      {status === 'PARTIAL' ? 'Partial' : status.charAt(0) + status.slice(1).toLowerCase()}
    </Badge>
  );
}

export function DashboardPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<DashboardStats>('/dashboard/stats'),
    refetchInterval: 10_000,
  });

  const collectMutation = useMutation({
    mutationFn: ({ saleId, amount }: { saleId: string; amount: number }) =>
      api.post(`/sales/${saleId}/collect-payment`, { amount, method: 'CASH' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-40 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800" />
          ))}
        </div>
      </div>
    );
  }

  const statCards = [
    { key: 'todaySales' as const, label: "Today's Sales", icon: IndianRupee, gradient: 'from-emerald-500 to-teal-600' },
    { key: 'todayProfit' as const, label: "Today's Profit", icon: TrendingUp, gradient: 'from-brand-500 to-amber-600' },
    { key: 'stockValue' as const, label: 'Stock Value', icon: Package, gradient: 'from-blue-500 to-indigo-600' },
    { key: 'pendingPayments' as const, label: 'Pending Dues', icon: Wallet, gradient: 'from-orange-500 to-red-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-900 via-brand-800 to-zinc-900 p-6 text-white md:p-8"
      >
        <div className="absolute -right-8 -top-8 h-48 w-48 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="absolute -bottom-12 -left-8 h-40 w-40 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-brand-200">
              <Gem className="h-5 w-5" />
              <span className="text-sm font-medium">JewelBox Jewellers</span>
            </div>
            <h1 className="text-2xl font-bold md:text-3xl">Welcome back! ✨</h1>
            <p className="mt-1 text-brand-100">
              {data?.featuredItems?.length ?? 0} gold items in stock ·{' '}
              {data?.recentBills?.length ?? 0} recent bills
            </p>
          </div>
          <div className="flex gap-2">
            <Link to="/sales">
              <Button className="bg-white text-brand-900 hover:bg-brand-50">
                <ShoppingBag className="mr-2 h-4 w-4" /> New Sale
              </Button>
            </Link>
            <Link to="/inventory">
              <Button variant="secondary" className="border-white/20 bg-white/10 text-white hover:bg-white/20">
                View Stock
              </Button>
            </Link>
          </div>
        </div>
      </motion.div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map(({ key, label, icon: Icon, gradient }, i) => (
          <motion.div key={key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="overflow-hidden">
              <CardContent className="p-0">
                <div className={`h-1 bg-gradient-to-r ${gradient}`} />
                <div className="flex items-center justify-between p-5">
                  <div>
                    <p className="text-xs font-medium text-zinc-500">{label}</p>
                    <p className="mt-1 text-xl font-bold">{formatCurrency(data?.[key] ?? 0)}</p>
                  </div>
                  <div className={`rounded-xl bg-gradient-to-br ${gradient} p-2.5 text-white shadow-lg`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Pending Payments Alert */}
      {(data?.pendingOrders?.length ?? 0) > 0 && (
        <Card className="border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50 dark:border-orange-900 dark:from-orange-950/30 dark:to-amber-950/20">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-orange-800 dark:text-orange-300">
              <AlertTriangle className="h-5 w-5" />
              Pending Customer Dues — {formatCurrency(data?.pendingPayments ?? 0)} total
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data?.pendingOrders?.map((order) => (
              <div
                key={order.saleId}
                className="flex flex-col gap-3 rounded-xl border border-orange-200/60 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-orange-900/40 dark:bg-zinc-950"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{order.customerName}</span>
                    <span className="text-xs text-zinc-500">{order.customerPhone}</span>
                  </div>
                  <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    Bill <span className="font-mono font-medium text-brand-600">{order.invoiceNumber}</span>
                    {' · '}Total {formatCurrency(order.totalAmount)}
                    {' · '}Paid {formatCurrency(order.paidAmount)}
                  </div>
                  <div className="mt-1 text-sm font-bold text-orange-600">
                    Balance due: {formatCurrency(order.dueAmount)}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Link to={`/billing/${order.saleId}`}>
                    <Button variant="secondary" size="sm">
                      <Receipt className="mr-1 h-3 w-3" /> View Bill
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    disabled={collectMutation.isPending}
                    onClick={() =>
                      collectMutation.mutate({ saleId: order.saleId, amount: order.dueAmount })
                    }
                  >
                    Collect {formatCurrency(order.dueAmount)}
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Featured Gold Items */}
      {(data?.featuredItems?.length ?? 0) > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Gem className="h-5 w-5 text-brand-600" />
              Gold Collection
            </CardTitle>
            <Link to="/sales" className="text-sm text-brand-600 hover:underline flex items-center gap-1">
              Sell now <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {data?.featuredItems?.map((item) => (
                <Link
                  key={item.id}
                  to="/sales"
                  className="group overflow-hidden rounded-xl border border-zinc-200 transition-all hover:border-brand-400 hover:shadow-md dark:border-zinc-800"
                >
                      <div className="aspect-square overflow-hidden bg-amber-50 dark:bg-amber-950/20">
                        <ProductImage src={item.imageUrl} alt={item.name} />
                      </div>
                  <div className="p-2">
                    <div className="truncate text-xs font-semibold">{item.name}</div>
                    <div className="text-[10px] text-zinc-500">{item.netWeight}g · {item.sku}</div>
                    <div className="text-xs font-bold text-brand-600">{formatCurrency(item.sellingPrice)}</div>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>7-Day Sales Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={data?.salesChart ?? []}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d4a012" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#d4a012" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-zinc-200 dark:stroke-zinc-700" />
                <XAxis dataKey="date" tickFormatter={(d) => d.slice(8)} className="text-xs" />
                <YAxis tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} className="text-xs" width={50} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} labelFormatter={(l) => formatDate(l)} />
                <Area type="monotone" dataKey="amount" stroke="#d4a012" fill="url(#salesGrad)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Daily Sales (Bar)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data?.salesChart ?? []}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-zinc-200 dark:stroke-zinc-700" />
                <XAxis dataKey="date" tickFormatter={(d) => d.slice(8)} className="text-xs" />
                <YAxis tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} className="text-xs" width={50} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="amount" fill="#d4a012" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Bills */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Bills</CardTitle>
          <Link to="/billing" className="text-sm text-brand-600 hover:underline">View all</Link>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-left text-zinc-500 dark:border-zinc-700">
                  <th className="pb-3 font-medium">Invoice</th>
                  <th className="pb-3 font-medium">Customer</th>
                  <th className="pb-3 font-medium">Total</th>
                  <th className="pb-3 font-medium">Paid</th>
                  <th className="pb-3 font-medium">Due</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {data?.recentBills?.length ? (
                  data.recentBills.map((bill) => (
                    <tr key={bill.id} className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                      <td className="py-3 font-mono text-xs font-semibold text-brand-600">{bill.invoiceNumber}</td>
                      <td className="py-3">{bill.customerName}</td>
                      <td className="py-3 font-medium">{formatCurrency(bill.amount)}</td>
                      <td className="py-3 text-emerald-600">{formatCurrency(bill.paidAmount)}</td>
                      <td className="py-3 text-orange-600">{bill.dueAmount > 0 ? formatCurrency(bill.dueAmount) : '—'}</td>
                      <td className="py-3"><PaymentBadge status={bill.paymentStatus} /></td>
                      <td className="py-3 text-zinc-500">{formatDate(bill.createdAt)}</td>
                      <td className="py-3">
                        <Link to={`/billing/${bill.id}`}>
                          <Button variant="ghost" size="sm" className="h-7 text-xs text-brand-600">
                            View
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-zinc-500">
                      No bills yet. <Link to="/sales" className="text-brand-600 hover:underline">Create a sale</Link>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
