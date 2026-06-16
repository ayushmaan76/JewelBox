import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { calculateLineItem, resolveBillingRate } from '@/lib/billing';
import { formatCurrency, formatPurity, getMetalRate } from '@/lib/utils';
import type { PaginatedResponse, InventoryItem } from '@jewelbox/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2, User, ScanBarcode, ArrowLeft, Receipt } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

interface Customer {
  id: string;
  firstName: string;
  lastName?: string;
  phone: string;
}

interface GoldRate {
  gold24k: number;
  gold22k: number;
  gold18k: number;
  silver: number;
  platinum: number;
}

interface SelectedItem {
  inventoryId?: string;
  sku: string;
  name: string;
  metalType: string;
  purity: string;
  grossWeight: number;
  netWeight: number;
  rate: number;
  makingCharge: number;
  stoneCharge: number;
  discount: number;
  gstRate: number;
  quantity: number;
  costPrice?: number;
}

export function NewBillingPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const initialBillType = (searchParams.get('type') as 'INVOICE' | 'ESTIMATE' | 'HOLD') || 'INVOICE';

  // Search State
  const [customerSearch, setCustomerSearch] = useState('');
  const [barcodeSearch, setBarcodeSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  
  // Checkout State
  const [notes, setNotes] = useState('');
  const [billType, setBillType] = useState<'INVOICE' | 'ESTIMATE' | 'HOLD'>(initialBillType);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'CARD' | 'UPI' | 'CREDIT'>('CASH');
  const [paidAmount, setPaidAmount] = useState('');

  // Cart State
  const [cart, setCart] = useState<SelectedItem[]>([]);

  // Fetch Customers
  const { data: customersData } = useQuery({
    queryKey: ['customers', customerSearch],
    queryFn: () => api.get<PaginatedResponse<Customer>>(`/customers?search=${encodeURIComponent(customerSearch)}`),
    enabled: customerSearch.length >= 1,
  });

  // Fetch Daily Gold Rates
  const { data: rates } = useQuery({
    queryKey: ['rates', 'today'],
    queryFn: () => api.get<GoldRate>('/rates/today'),
  });

  // Handle Scanning Barcode
  const handleBarcodeSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeSearch) return;

    try {
      const item = await api.get<InventoryItem>(`/inventory/scan/${barcodeSearch}`);
      if (item) {
        const dailyRate = rates ? getMetalRate(rates, item.metalType, item.purity) : 0;
        const perGramRate = resolveBillingRate(item, dailyRate);

        const cartItem: SelectedItem = {
          inventoryId: item.id,
          sku: item.sku,
          name: item.name,
          metalType: item.metalType,
          purity: item.purity,
          grossWeight: item.grossWeight,
          netWeight: item.netWeight,
          rate: perGramRate,
          makingCharge: item.makingCharge,
          stoneCharge: item.stoneCharge,
          discount: 0,
          gstRate: 3,
          quantity: 1,
          costPrice: item.costPrice,
        };

        setCart([...cart, cartItem]);
        setBarcodeSearch('');
      }
    } catch (err: any) {
      alert(err.message || 'Item not found for barcode');
    }
  };

  const handleRemoveFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  const handleCartItemChange = (index: number, key: keyof SelectedItem, value: any) => {
    const updated = [...cart];
    updated[index] = { ...updated[index], [key]: value };
    setCart(updated);
  };

  const calculateItemRow = (item: SelectedItem) =>
    calculateLineItem({
      netWeight: item.netWeight,
      rate: item.rate,
      makingCharge: item.makingCharge,
      stoneCharge: item.stoneCharge,
      discount: item.discount,
      gstRate: item.gstRate,
      quantity: item.quantity,
    });

  const getCartTotals = () => {
    let subtotal = 0;
    let tax = 0;
    cart.forEach((item) => {
      const res = calculateItemRow(item);
      subtotal += res.subtotal;
      tax += res.gstAmount;
    });
    return { subtotal, tax, grandTotal: subtotal + tax };
  };

  const { subtotal, tax, grandTotal } = getCartTotals();

  // Populate default paidAmount on cart total change
  useEffect(() => {
    if (billType === 'INVOICE') {
      setPaidAmount(String(Math.round(grandTotal)));
    } else {
      setPaidAmount('0');
    }
  }, [grandTotal, billType]);

  const checkoutMutation = useMutation({
    mutationFn: (payload: any) => api.post('/sales', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      alert('Invoice created successfully!');
      navigate('/billing');
    },
    onError: (err: any) => {
      alert(err.message || 'Checkout failed');
    },
  });

  const handleCheckout = () => {
    if (cart.length === 0) return;
    
    const checkoutItems = cart.map((item) => ({
      inventoryId: item.inventoryId,
      description: item.name || `Jewellery SKU: ${item.sku}`,
      metalType: item.metalType,
      purity: item.purity,
      grossWeight: Number(item.grossWeight),
      netWeight: Number(item.netWeight),
      rate: Number(item.rate),
      makingCharge: Number(item.makingCharge),
      stoneCharge: Number(item.stoneCharge),
      discount: Number(item.discount),
      gstRate: Number(item.gstRate),
      quantity: Number(item.quantity),
      costPrice: Number(item.costPrice || 0),
    }));

    const payments = paidAmount && Number(paidAmount) > 0 ? [{
      method: paymentMethod,
      amount: Number(paidAmount),
      reference: 'Checkout POS',
    }] : [];

    checkoutMutation.mutate({
      customerId: selectedCustomerId || undefined,
      billType,
      items: checkoutItems,
      payments,
      notes: notes || undefined,
    });
  };

  const selectedCustomer = customersData?.items?.find((c) => c.id === selectedCustomerId);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/billing">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">New Bill</h1>
          <p className="text-zinc-500">Fast checkout and POS billing terminal</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Terminal Cart */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-md flex items-center gap-2">
                <ScanBarcode className="h-5 w-5 text-brand-600" />
                Barcode Scanner
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleBarcodeSearch} className="flex gap-2">
                <Input
                  value={barcodeSearch}
                  onChange={(e) => setBarcodeSearch(e.target.value)}
                  placeholder="Scan item barcode (e.g. 8901234567001)"
                  className="font-mono"
                />
                <Button type="submit">Lookup</Button>
              </form>
            </CardContent>
          </Card>

          {/* Cart Items List */}
          <Card>
            <CardHeader>
              <CardTitle>Invoice Items ({cart.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {cart.length === 0 ? (
                <div className="text-center p-8 text-zinc-500">
                  Scan a barcode or add catalog items to start billing.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-zinc-200 text-left text-zinc-500 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-900/50">
                        <th className="p-3">Item details</th>
                        <th className="p-3">Net Wt.</th>
                        <th className="p-3">Gold Rate (₹/g)</th>
                        <th className="p-3">Making (₹)</th>
                        <th className="p-3">Stone (₹)</th>
                        <th className="p-3">Qty</th>
                        <th className="p-3">Total Amount</th>
                        <th className="p-3"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {cart.map((item, idx) => {
                        const row = calculateItemRow(item);
                        return (
                          <tr key={idx} className="border-b border-zinc-100 dark:border-zinc-800">
                            <td className="p-3">
                              <div className="font-semibold text-zinc-900 dark:text-white">{item.name}</div>
                              <div className="text-zinc-500 font-mono text-[10px]">{item.sku} · {item.metalType} {formatPurity(item.purity)}</div>
                            </td>
                            <td className="p-3">
                              <Input
                                type="number"
                                className="w-16 h-8 text-xs"
                                value={item.netWeight}
                                onChange={(e) => handleCartItemChange(idx, 'netWeight', Number(e.target.value))}
                              />
                            </td>
                            <td className="p-3">
                              <Input
                                type="number"
                                className="w-20 h-8 text-xs font-mono"
                                value={item.rate}
                                onChange={(e) => handleCartItemChange(idx, 'rate', Number(e.target.value))}
                              />
                            </td>
                            <td className="p-3">
                              <Input
                                type="number"
                                className="w-16 h-8 text-xs font-mono"
                                value={item.makingCharge}
                                onChange={(e) => handleCartItemChange(idx, 'makingCharge', Number(e.target.value))}
                              />
                            </td>
                            <td className="p-3">
                              <Input
                                type="number"
                                className="w-16 h-8 text-xs font-mono"
                                value={item.stoneCharge}
                                onChange={(e) => handleCartItemChange(idx, 'stoneCharge', Number(e.target.value))}
                              />
                            </td>
                            <td className="p-3">
                              <Input
                                type="number"
                                className="w-12 h-8 text-xs font-mono"
                                value={item.quantity}
                                onChange={(e) => handleCartItemChange(idx, 'quantity', Number(e.target.value))}
                              />
                            </td>
                            <td className="p-3 font-semibold text-right text-zinc-950 dark:text-white">
                              {formatCurrency(row.total)}
                            </td>
                            <td className="p-3 text-center">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-red-500 hover:text-red-700 h-8 w-8 p-0"
                                onClick={() => handleRemoveFromCart(idx)}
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
              )}
            </CardContent>
          </Card>
        </div>

        {/* Checkout Panel */}
        <div className="space-y-4">
          {/* Customer Attachment */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-md flex items-center gap-2">
                <User className="h-5 w-5 text-brand-600" />
                Customer Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedCustomerId ? (
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <div className="font-semibold text-sm">
                      {selectedCustomer?.firstName} {selectedCustomer?.lastName || ''}
                    </div>
                    <div className="text-xs text-zinc-500">{selectedCustomer?.phone}</div>
                  </div>
                  <Button variant="ghost" size="sm" className="text-red-500" onClick={() => setSelectedCustomerId('')}>
                    Detach
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Input
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search by customer phone/name..."
                    className="text-xs"
                  />
                  {customerSearch.length >= 1 && (
                    <div className="border border-zinc-100 rounded-md overflow-hidden bg-white max-h-40 overflow-y-auto dark:border-zinc-800 dark:bg-zinc-950">
                      {customersData?.items?.length ? (
                        customersData.items.map((cust) => (
                          <div
                            key={cust.id}
                            className="p-2 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-900 cursor-pointer flex justify-between"
                            onClick={() => {
                              setSelectedCustomerId(cust.id);
                              setCustomerSearch('');
                            }}
                          >
                            <span>{cust.firstName} {cust.lastName || ''}</span>
                            <span className="text-zinc-500">{cust.phone}</span>
                          </div>
                        ))
                      ) : (
                        <div className="p-2 text-xs text-zinc-400 text-center">No customers found</div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Pricing Summary & Checkout action */}
          <Card>
            <CardHeader>
              <CardTitle className="text-md flex items-center gap-2">
                <Receipt className="h-5 w-5 text-brand-600" />
                Payment & Billing
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-sm border-b pb-3">
                <div className="space-y-1">
                  <label className="text-xs text-zinc-500">Bill Type</label>
                  <select
                    className="w-full text-xs h-9 rounded-md border border-zinc-200 bg-white px-2 dark:border-zinc-800 dark:bg-zinc-950"
                    value={billType}
                    onChange={(e) => setBillType(e.target.value as any)}
                  >
                    <option value="INVOICE">Tax Invoice</option>
                    <option value="ESTIMATE">Estimate / Quote</option>
                    <option value="HOLD">Hold Bill</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-500">Method</label>
                  <select
                    disabled={billType !== 'INVOICE'}
                    className="w-full text-xs h-9 rounded-md border border-zinc-200 bg-white px-2 dark:border-zinc-800 dark:bg-zinc-950"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as any)}
                  >
                    <option value="CASH">Cash</option>
                    <option value="CARD">Debit/Credit Card</option>
                    <option value="UPI">UPI / QR Scan</option>
                    <option value="CREDIT">Store Credit</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2 text-sm font-semibold border-b pb-3">
                <div className="flex justify-between font-normal text-zinc-500 text-xs">
                  <span>Subtotal:</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between font-normal text-zinc-500 text-xs">
                  <span>GST (3%):</span>
                  <span>{formatCurrency(tax)}</span>
                </div>
                <div className="flex justify-between font-bold text-base text-zinc-950 dark:text-white">
                  <span>Grand Total:</span>
                  <span>{formatCurrency(grandTotal)}</span>
                </div>
              </div>

              {billType === 'INVOICE' && (
                <div className="space-y-1">
                  <label className="text-xs text-zinc-500">Received Amount (₹)</label>
                  <Input
                    type="number"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    placeholder="Enter payment received"
                  />
                  {Number(paidAmount) < grandTotal && Number(paidAmount) > 0 && (
                    <div className="text-[10px] text-orange-500">
                      Balance ₹{(grandTotal - Number(paidAmount)).toFixed(2)} will be debited to customer's ledger ledger.
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs text-zinc-500">Memo / Notes</label>
                <textarea
                  className="w-full text-xs rounded-md border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-950 min-h-[50px]"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Sales annotations..."
                />
              </div>

              <Button
                onClick={handleCheckout}
                disabled={cart.length === 0 || checkoutMutation.isPending}
                className="w-full justify-center h-11"
              >
                {checkoutMutation.isPending ? 'Generating...' : `Generate ${billType === 'INVOICE' ? 'Invoice' : 'Estimate'}`}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
