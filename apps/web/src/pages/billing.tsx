import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { CreditCard, Plus, Receipt } from 'lucide-react';
import { Link } from 'react-router-dom';

const BILL_TYPES = [
  { label: 'Invoice', type: 'INVOICE' },
  { label: 'Estimate', type: 'ESTIMATE' },
  { label: 'Hold Bill', type: 'HOLD' },
] as const;

export function BillingPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['sales'],
    queryFn: () => api.get<{ items: Array<Record<string, unknown>> }>('/sales'),
    refetchInterval: 15_000,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Billing</h1>
          <p className="text-zinc-500">Invoices, estimates, and held bills</p>
        </div>
        <Link to="/sales">
          <Button><Plus className="mr-2 h-4 w-4" /> New Sale</Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {BILL_TYPES.map(({ label, type }) => (
          <Link key={type} to={`/billing/new?type=${type}`}>
            <Card className="cursor-pointer transition-shadow hover:shadow-md">
              <CardContent className="flex items-center gap-4 p-6">
                <CreditCard className="h-8 w-8 text-brand-600" />
                <div>
                  <div className="font-medium">{label}</div>
                  <div className="text-sm text-zinc-500">Create new {label.toLowerCase()}</div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle>All Bills</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="h-32 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-zinc-500">
                  <th className="pb-3">Invoice</th>
                  <th className="pb-3">Customer</th>
                  <th className="pb-3">Amount</th>
                  <th className="pb-3">Paid</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Date</th>
                  <th className="pb-3"></th>
                </tr>
              </thead>
              <tbody>
                {data?.items?.map((sale) => {
                  const total = Number(sale.totalAmount);
                  const paid = Number(sale.paidAmount);
                  const due = total - paid;
                  const status = (sale.paymentStatus ?? sale.status) as string;
                  return (
                    <tr key={sale.id as string} className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50/50">
                      <td className="py-3 font-mono text-xs font-semibold text-brand-600">{sale.invoiceNumber as string}</td>
                      <td className="py-3">
                        {sale.customer
                          ? `${(sale.customer as { firstName: string; lastName?: string }).firstName} ${(sale.customer as { lastName?: string }).lastName ?? ''}`
                          : 'Walk-in'}
                      </td>
                      <td className="py-3 font-medium">{formatCurrency(total)}</td>
                      <td className="py-3 text-emerald-600">{formatCurrency(paid)}</td>
                      <td className="py-3">
                        <Badge className={
                          status === 'PAID' ? 'bg-emerald-100 text-emerald-700' :
                          status === 'PARTIAL' ? 'bg-orange-100 text-orange-700' :
                          'bg-red-100 text-red-700'
                        }>
                          {status === 'PARTIAL' ? `Due ${formatCurrency(due)}` : status}
                        </Badge>
                      </td>
                      <td className="py-3 text-zinc-500">{formatDate(sale.createdAt as string)}</td>
                      <td className="py-3">
                        <Link to={`/billing/${sale.id as string}`}>
                          <Button variant="ghost" size="sm" className="h-7 text-xs">
                            <Receipt className="mr-1 h-3 w-3" /> View
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
