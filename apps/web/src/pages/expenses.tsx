import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { PaginatedResponse } from '@jewelbox/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Receipt, X } from 'lucide-react';
import { useState } from 'react';

interface Expense {
  id: string;
  category: 'SALARY' | 'RENT' | 'MARKETING' | 'UTILITIES' | 'MISCELLANEOUS';
  description: string;
  amount: number;
  expenseDate: string;
  reference?: string;
  createdAt: string;
}

export function ExpensesPage() {
  const [isAdding, setIsAdding] = useState(false);
  const queryClient = useQueryClient();

  // Form State
  const [category, setCategory] = useState<'SALARY' | 'RENT' | 'MARKETING' | 'UTILITIES' | 'MISCELLANEOUS'>('MISCELLANEOUS');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['expenses'],
    queryFn: () => api.get<PaginatedResponse<Expense>>('/expenses'),
  });

  const createMutation = useMutation({
    mutationFn: (newExpense: Partial<Expense>) =>
      api.post<Expense>('/expenses', newExpense),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      setIsAdding(false);
      resetForm();
    },
  });

  const resetForm = () => {
    setCategory('MISCELLANEOUS');
    setDescription('');
    setAmount('');
    setReference('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !description) return;
    createMutation.mutate({
      category,
      description,
      amount: Number(amount),
      reference: reference || undefined,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Expenses</h1>
          <p className="text-zinc-500">Record and monitor office, staff, and rent overheads</p>
        </div>
        {!isAdding && (
          <Button onClick={() => setIsAdding(true)}>
            <Plus className="mr-2 h-4 w-4" /> Record Expense
          </Button>
        )}
      </div>

      {isAdding && (
        <Card className="border border-brand-200 dark:border-brand-900/50">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Receipt className="h-5 w-5 text-brand-600" />
              Record Business Expense
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setIsAdding(false)}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Category *</label>
                  <select
                    className="flex h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-zinc-800 dark:bg-zinc-950"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                  >
                    <option value="RENT">Rent</option>
                    <option value="SALARY">Salary</option>
                    <option value="UTILITIES">Utilities</option>
                    <option value="MARKETING">Marketing</option>
                    <option value="MISCELLANEOUS">Miscellaneous</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Amount (₹) *</label>
                  <Input
                    required
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter amount"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-medium text-zinc-500">Description / Payee *</label>
                  <Input
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. May office rental payment"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Reference / Bill No.</label>
                  <Input
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="e.g. TXN987654"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setIsAdding(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Submitting...' : 'Record Expense'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 text-left text-zinc-500 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-900/50">
                    <th className="p-4 font-medium">Expense Date</th>
                    <th className="p-4 font-medium">Category</th>
                    <th className="p-4 font-medium">Description</th>
                    <th className="p-4 font-medium">Reference</th>
                    <th className="p-4 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.items?.length ? (
                    data.items.map((exp) => (
                      <tr key={exp.id} className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                        <td className="p-4">{formatDate(exp.expenseDate || exp.createdAt)}</td>
                        <td className="p-4">
                          <span className="inline-flex items-center rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300">
                            {exp.category}
                          </span>
                        </td>
                        <td className="p-4 font-medium">{exp.description}</td>
                        <td className="p-4 font-mono text-xs text-zinc-500">{exp.reference || '—'}</td>
                        <td className="p-4 text-right font-bold text-red-600">-{formatCurrency(exp.amount)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-zinc-500">
                        No expenses logged yet. Add your first expense.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
