import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { PaginatedResponse } from '@jewelbox/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, User, X, Wallet, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

interface Customer {
  id: string;
  code: string;
  firstName: string;
  lastName?: string;
  phone: string;
  email?: string;
  city?: string;
  address?: string;
  loyaltyPoints: number;
  creditBalance: number;
  createdAt: string;
}

interface CustomerDetail extends Customer {
  sales: Array<{
    id: string;
    invoiceNumber: string;
    totalAmount: number;
    paidAmount: number;
    paymentStatus: string;
    createdAt: string;
  }>;
  ledgerEntries: Array<{
    id: string;
    type: string;
    amount: number;
    balance: number;
    reference: string;
    description: string;
    date: string;
    saleId?: string;
  }>;
}

export function CustomersPage() {
  const [search, setSearch] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['customers', search],
    queryFn: () =>
      api.get<PaginatedResponse<Customer>>(`/customers?search=${encodeURIComponent(search)}`),
  });

  const { data: detail } = useQuery({
    queryKey: ['customer', expandedId],
    queryFn: () => api.get<CustomerDetail>(`/customers/${expandedId}`),
    enabled: !!expandedId,
  });

  const createMutation = useMutation({
    mutationFn: (newCustomer: Partial<Customer>) => api.post<Customer>('/customers', newCustomer),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setIsAdding(false);
      resetForm();
    },
  });

  const collectMutation = useMutation({
    mutationFn: ({ saleId, amount }: { saleId: string; amount: number }) =>
      api.post(`/sales/${saleId}/collect-payment`, { amount, method: 'CASH' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', expandedId] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const resetForm = () => {
    setFirstName('');
    setLastName('');
    setPhone('');
    setEmail('');
    setCity('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !phone) return;
    createMutation.mutate({
      firstName,
      lastName: lastName || undefined,
      phone,
      email: email || undefined,
      city: city || undefined,
    });
  };

  const pendingSales = detail?.sales?.filter(
    (s) => s.paymentStatus === 'PARTIAL' || s.paymentStatus === 'PENDING',
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Customers</h1>
          <p className="text-zinc-500">Profiles, pending dues, and ledger history</p>
        </div>
        {!isAdding && (
          <Button onClick={() => setIsAdding(true)}>
            <Plus className="mr-2 h-4 w-4" /> Add Customer
          </Button>
        )}
      </div>

      {isAdding && (
        <Card className="border border-brand-200 dark:border-brand-900/50">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="h-5 w-5 text-brand-600" />
              New Customer Profile
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setIsAdding(false)}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">First Name *</label>
                  <Input required value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Last Name</label>
                  <Input value={lastName} onChange={(e) => setLastName(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Phone *</label>
                  <Input required value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Email</label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">City</label>
                  <Input value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setIsAdding(false)}>Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Saving...' : 'Save Customer'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <Input
          className="pl-9"
          placeholder="Search by name, phone or code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {data?.items?.length ? (
                data.items.map((cust) => (
                  <div key={cust.id}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-4 p-4 text-left hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors"
                      onClick={() => setExpandedId(expandedId === cust.id ? null : cust.id)}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-700 font-semibold text-sm dark:bg-brand-900/30">
                        {cust.firstName[0]}{cust.lastName?.[0] ?? ''}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold">{cust.firstName} {cust.lastName ?? ''}</div>
                        <div className="text-xs text-zinc-500">{cust.phone} · {cust.code}</div>
                      </div>
                      <div className="hidden sm:block text-sm text-zinc-500">{cust.city || '—'}</div>
                      <div>
                        {Number(cust.creditBalance) > 0 ? (
                          <Badge className="bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300">
                            <Wallet className="mr-1 h-3 w-3" />
                            Due {formatCurrency(Number(cust.creditBalance))}
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                            Clear
                          </Badge>
                        )}
                      </div>
                      <span className="text-yellow-600 text-xs">★ {cust.loyaltyPoints}</span>
                      {expandedId === cust.id ? <ChevronUp className="h-4 w-4 text-zinc-400" /> : <ChevronDown className="h-4 w-4 text-zinc-400" />}
                    </button>

                    {expandedId === cust.id && detail && (
                      <div className="border-t border-zinc-100 bg-zinc-50/50 px-4 pb-4 dark:border-zinc-800 dark:bg-zinc-900/30">
                        {/* Pending bills */}
                        {pendingSales && pendingSales.length > 0 && (
                          <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-4 dark:border-orange-900 dark:bg-orange-950/20">
                            <div className="text-sm font-semibold text-orange-800 dark:text-orange-300 mb-2">
                              ⚠ Pending Payments
                            </div>
                            {pendingSales.map((sale) => {
                              const due = Number(sale.totalAmount) - Number(sale.paidAmount);
                              return (
                                <div key={sale.id} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between py-2 border-b border-orange-200/50 last:border-0">
                                  <div className="text-sm">
                                    <span className="font-mono font-semibold text-brand-600">{sale.invoiceNumber}</span>
                                    {' · '}Total {formatCurrency(Number(sale.totalAmount))}
                                    {' · '}Paid {formatCurrency(Number(sale.paidAmount))}
                                    {' · '}<strong className="text-orange-600">Due {formatCurrency(due)}</strong>
                                  </div>
                                  <div className="flex gap-2">
                                    <Link to={`/billing/${sale.id}`}>
                                      <Button variant="secondary" size="sm">View Bill</Button>
                                    </Link>
                                    <Button
                                      size="sm"
                                      disabled={collectMutation.isPending}
                                      onClick={() => collectMutation.mutate({ saleId: sale.id, amount: due })}
                                    >
                                      Collect {formatCurrency(due)}
                                    </Button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Ledger */}
                        <div className="mt-4">
                          <div className="text-sm font-semibold mb-2">Account Ledger</div>
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="text-left text-zinc-500 border-b">
                                <th className="pb-2">Date</th>
                                <th className="pb-2">Type</th>
                                <th className="pb-2">Reference</th>
                                <th className="pb-2">Description</th>
                                <th className="pb-2 text-right">Amount</th>
                                <th className="pb-2 text-right">Balance</th>
                              </tr>
                            </thead>
                            <tbody>
                              {detail.ledgerEntries?.length ? (
                                detail.ledgerEntries.map((entry) => (
                                  <tr key={entry.id} className="border-b border-zinc-100 dark:border-zinc-800">
                                    <td className="py-2">{formatDate(entry.date)}</td>
                                    <td className="py-2">
                                      <Badge className={entry.type === 'DEBIT' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}>
                                        {entry.type}
                                      </Badge>
                                    </td>
                                    <td className="py-2 font-mono">{entry.reference}</td>
                                    <td className="py-2 text-zinc-500">{entry.description}</td>
                                    <td className={`py-2 text-right font-semibold ${entry.type === 'DEBIT' ? 'text-red-600' : 'text-emerald-600'}`}>
                                      {entry.type === 'DEBIT' ? '+' : '-'}{formatCurrency(Number(entry.amount))}
                                    </td>
                                    <td className="py-2 text-right">{formatCurrency(Number(entry.balance))}</td>
                                  </tr>
                                ))
                              ) : (
                                <tr><td colSpan={6} className="py-4 text-center text-zinc-400">No ledger entries</td></tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-zinc-500">No customers found.</div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
