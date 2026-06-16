import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { PaginatedResponse } from '@jewelbox/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardList, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';

interface PurchaseItemInput {
  description: string;
  metalType: 'GOLD' | 'SILVER' | 'PLATINUM' | 'OTHER';
  purity: 'K24' | 'K22' | 'K18' | 'K14' | 'S925' | 'S999' | 'OTHER';
  grossWeight: string;
  netWeight: string;
  rate: string;
  makingCharge: string;
  gstRate: string;
  quantity: string;
}

interface Supplier {
  id: string;
  name: string;
}

interface Purchase {
  id: string;
  purchaseNumber: string;
  supplier: { name: string };
  purchaseDate: string;
  totalAmount: number;
  paymentStatus: string;
  items: Array<{
    id: string;
    description: string;
    grossWeight: number;
    quantity: number;
    amount: number;
  }>;
}

export function PurchasesPage() {
  const [isAdding, setIsAdding] = useState(false);
  const queryClient = useQueryClient();

  // Form State
  const [supplierId, setSupplierId] = useState('');
  const [items, setItems] = useState<PurchaseItemInput[]>([
    {
      description: '',
      metalType: 'GOLD',
      purity: 'K22',
      grossWeight: '0',
      netWeight: '0',
      rate: '0',
      makingCharge: '0',
      gstRate: '3',
      quantity: '1',
    },
  ]);

  // Query suppliers
  const { data: suppliersData } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => api.get<PaginatedResponse<Supplier>>('/suppliers?pageSize=100'),
  });

  // Query purchases
  const { data: purchasesData, isLoading } = useQuery({
    queryKey: ['purchases'],
    queryFn: () => api.get<PaginatedResponse<Purchase>>('/purchases'),
  });

  const createMutation = useMutation({
    mutationFn: (payload: any) => api.post<Purchase>('/purchases', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      setIsAdding(false);
      resetForm();
    },
  });

  const resetForm = () => {
    setSupplierId('');
    setItems([
      {
        description: '',
        metalType: 'GOLD',
        purity: 'K22',
        grossWeight: '0',
        netWeight: '0',
        rate: '0',
        makingCharge: '0',
        gstRate: '3',
        quantity: '1',
      },
    ]);
  };

  const handleAddItemRow = () => {
    setItems([
      ...items,
      {
        description: '',
        metalType: 'GOLD',
        purity: 'K22',
        grossWeight: '0',
        netWeight: '0',
        rate: '0',
        makingCharge: '0',
        gstRate: '3',
        quantity: '1',
      },
    ]);
  };

  const handleRemoveItemRow = (index: number) => {
    if (items.length === 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, key: keyof PurchaseItemInput, value: string) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [key]: value };
    setItems(newItems);
  };

  const calculateRowDetails = (item: PurchaseItemInput) => {
    const gross = Number(item.grossWeight) || 0;
    const rate = Number(item.rate) || 0;
    const making = Number(item.makingCharge) || 0;
    const qty = Number(item.quantity) || 1;
    const gstPct = Number(item.gstRate) || 3;

    // Subtotal: (weight * rate) + making charges
    const amount = (gross * rate + making) * qty;
    const gstAmount = amount * (gstPct / 100);

    return { amount, gstAmount };
  };

  const getTotals = () => {
    let subtotal = 0;
    let tax = 0;
    items.forEach((item) => {
      const details = calculateRowDetails(item);
      subtotal += details.amount;
      tax += details.gstAmount;
    });
    return { subtotal, tax, grandTotal: subtotal + tax };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId) return;

    const payloadItems = items.map((item) => {
      const details = calculateRowDetails(item);
      return {
        description: item.description || 'Jewellery Metal purchase',
        metalType: item.metalType,
        purity: item.purity,
        grossWeight: Number(item.grossWeight),
        netWeight: Number(item.netWeight),
        rate: Number(item.rate),
        makingCharge: Number(item.makingCharge),
        gstRate: Number(item.gstRate),
        gstAmount: details.gstAmount,
        quantity: Number(item.quantity),
        amount: details.amount,
      };
    });

    createMutation.mutate({
      supplierId,
      items: payloadItems,
    });
  };

  const { subtotal, tax, grandTotal } = getTotals();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Purchases</h1>
          <p className="text-zinc-500">Record inventory intakes from supplier invoices</p>
        </div>
        {!isAdding && (
          <Button onClick={() => setIsAdding(true)}>
            <Plus className="mr-2 h-4 w-4" /> Record Purchase
          </Button>
        )}
      </div>

      {isAdding && (
        <Card className="border border-brand-200 dark:border-brand-900/50">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-brand-600" />
              Record Supplier Purchase Entry
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setIsAdding(false)}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-zinc-500">Select Supplier *</label>
                <select
                  required
                  className="flex h-10 w-full md:w-1/3 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-zinc-800 dark:bg-zinc-950"
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                >
                  <option value="">-- Choose Supplier --</option>
                  {suppliersData?.items?.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Items Table */}
              <div className="border border-zinc-150 rounded-lg overflow-x-auto dark:border-zinc-800">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/50">
                      <th className="p-3">Description</th>
                      <th className="p-3">Metal / Purity</th>
                      <th className="p-3">Gross Wt. (g)</th>
                      <th className="p-3">Net Wt. (g)</th>
                      <th className="p-3">Rate (₹)</th>
                      <th className="p-3">Making (₹)</th>
                      <th className="p-3">GST (%)</th>
                      <th className="p-3">Qty</th>
                      <th className="p-3">Total (₹)</th>
                      <th className="p-3 text-center"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((row, idx) => {
                      const rowDetails = calculateRowDetails(row);
                      return (
                        <tr key={idx} className="border-b border-zinc-100 dark:border-zinc-800">
                          <td className="p-3">
                            <Input
                              required
                              value={row.description}
                              onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                              placeholder="e.g. Gold ingot"
                            />
                          </td>
                          <td className="p-3">
                            <div className="flex gap-1">
                              <select
                                className="h-10 rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                                value={row.metalType}
                                onChange={(e) => handleItemChange(idx, 'metalType', e.target.value as any)}
                              >
                                <option value="GOLD">Gold</option>
                                <option value="SILVER">Silver</option>
                                <option value="PLATINUM">Platinum</option>
                                <option value="OTHER">Other</option>
                              </select>
                              <select
                                className="h-10 rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                                value={row.purity}
                                onChange={(e) => handleItemChange(idx, 'purity', e.target.value as any)}
                              >
                                <option value="K24">24K</option>
                                <option value="K22">22K</option>
                                <option value="K18">18K</option>
                                <option value="S925">925</option>
                                <option value="S999">999</option>
                              </select>
                            </div>
                          </td>
                          <td className="p-3">
                            <Input
                              required
                              type="number"
                              className="w-20"
                              value={row.grossWeight}
                              onChange={(e) => handleItemChange(idx, 'grossWeight', e.target.value)}
                            />
                          </td>
                          <td className="p-3">
                            <Input
                              required
                              type="number"
                              className="w-20"
                              value={row.netWeight}
                              onChange={(e) => handleItemChange(idx, 'netWeight', e.target.value)}
                            />
                          </td>
                          <td className="p-3">
                            <Input
                              required
                              type="number"
                              className="w-24"
                              value={row.rate}
                              onChange={(e) => handleItemChange(idx, 'rate', e.target.value)}
                            />
                          </td>
                          <td className="p-3">
                            <Input
                              type="number"
                              className="w-20"
                              value={row.makingCharge}
                              onChange={(e) => handleItemChange(idx, 'makingCharge', e.target.value)}
                            />
                          </td>
                          <td className="p-3">
                            <Input
                              type="number"
                              className="w-16"
                              value={row.gstRate}
                              onChange={(e) => handleItemChange(idx, 'gstRate', e.target.value)}
                            />
                          </td>
                          <td className="p-3">
                            <Input
                              required
                              type="number"
                              className="w-16"
                              value={row.quantity}
                              onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                            />
                          </td>
                          <td className="p-3 font-semibold text-right">
                            {formatCurrency(rowDetails.amount)}
                          </td>
                          <td className="p-3 text-center">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-red-500 hover:text-red-700"
                              onClick={() => handleRemoveItemRow(idx)}
                              disabled={items.length === 1}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-between items-start pt-3">
                <Button type="button" variant="secondary" onClick={handleAddItemRow}>
                  Add Row
                </Button>

                <div className="space-y-1.5 w-64 text-sm text-zinc-600 dark:text-zinc-400">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST Tax:</span>
                    <span>{formatCurrency(tax)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg text-zinc-950 dark:text-white border-t pt-1.5">
                    <span>Total Amount:</span>
                    <span>{formatCurrency(grandTotal)}</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t pt-4 mt-4">
                <Button type="button" variant="secondary" onClick={() => setIsAdding(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending || !supplierId}>
                  {createMutation.isPending ? 'Saving Entry...' : 'Record Invoice'}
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
                    <th className="p-4 font-medium">Purchase Number</th>
                    <th className="p-4 font-medium">Supplier</th>
                    <th className="p-4 font-medium">Purchase Date</th>
                    <th className="p-4 font-medium">Items Count</th>
                    <th className="p-4 font-medium">Total Amount</th>
                    <th className="p-4 font-medium">Payment Status</th>
                  </tr>
                </thead>
                <tbody>
                  {purchasesData?.items?.length ? (
                    purchasesData.items.map((pur) => (
                      <tr key={pur.id} className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                        <td className="p-4 font-mono text-xs text-brand-600 font-semibold">{pur.purchaseNumber}</td>
                        <td className="p-4 font-medium">{pur.supplier?.name}</td>
                        <td className="p-4">{formatDate(pur.purchaseDate)}</td>
                        <td className="p-4">{pur.items?.length || 0} items</td>
                        <td className="p-4 font-bold">{formatCurrency(pur.totalAmount)}</td>
                        <td className="p-4">
                          <span className="inline-flex items-center rounded-full bg-yellow-50 px-2.5 py-0.5 text-xs font-semibold text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300">
                            {pur.paymentStatus}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-zinc-500">
                        No purchase invoices recorded yet. Record your first invoice.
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
