import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { calculateLineItem, resolveBillingRate } from '@/lib/billing';
import { formatCurrency, getMetalRate } from '@/lib/utils';
import type { PaginatedResponse, InventoryItem } from '@jewelbox/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ProductImage } from '@/components/product-image';
import {
  Trash2,
  Search,
  UserPlus,
  ShoppingBag,
  X,
  User,
  ScanBarcode,
  Receipt,
  Gem,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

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
  huid?: string;
  imageUrl?: string;
  listPrice?: number;
}

function StockImage({ item }: { item: InventoryItem }) {
  return <ProductImage src={item.imageUrl} alt={item.name} />;
}

export function SalesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [stockSearch, setStockSearch] = useState('');
  const [barcodeSearch, setBarcodeSearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedCustomerInfo, setSelectedCustomerInfo] = useState<Customer | null>(null);
  const [showNewCustomer, setShowNewCustomer] = useState(false);

  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'CARD' | 'UPI' | 'CREDIT'>('CASH');
  const [paidAmount, setPaidAmount] = useState('');
  const [cart, setCart] = useState<SelectedItem[]>([]);

  const { data: stockData, isLoading: stockLoading } = useQuery({
    queryKey: ['inventory', 'sales', stockSearch],
    queryFn: () =>
      api.get<PaginatedResponse<InventoryItem>>(
        `/inventory?inStock=true&pageSize=50&search=${encodeURIComponent(stockSearch)}`,
      ),
  });

  const { data: customersData } = useQuery({
    queryKey: ['customers', customerSearch],
    queryFn: () => api.get<PaginatedResponse<Customer>>(`/customers?search=${encodeURIComponent(customerSearch)}`),
    enabled: customerSearch.length >= 1,
  });

  const { data: rates } = useQuery({
    queryKey: ['rates', 'today'],
    queryFn: () => api.get<GoldRate>('/rates/today'),
  });

  const addItemToCart = (item: InventoryItem) => {
    if (item.quantity <= 0) {
      alert('This item is out of stock');
      return;
    }

    const alreadyInCart = cart.find((c) => c.inventoryId === item.id);
    if (alreadyInCart && alreadyInCart.quantity >= item.quantity) {
      alert(`Only ${item.quantity} unit(s) available in stock`);
      return;
    }

    const dailyRate = rates ? getMetalRate(rates, item.metalType, item.purity) : 0;
    const perGramRate = resolveBillingRate(item, dailyRate);

    if (alreadyInCart) {
      setCart(
        cart.map((c) =>
          c.inventoryId === item.id ? { ...c, quantity: c.quantity + 1 } : c,
        ),
      );
      return;
    }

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
      huid: item.huid,
      imageUrl: item.imageUrl,
      listPrice: item.sellingPrice,
    };
    setCart([...cart, cartItem]);
  };

  const handleBarcodeSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeSearch) return;
    try {
      const item = await api.get<InventoryItem>(`/inventory/scan/${barcodeSearch}`);
      if (item) {
        addItemToCart(item);
        setBarcodeSearch('');
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Item not found for barcode');
    }
  };

  const handleRemoveFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  const handleCartItemChange = (index: number, key: keyof SelectedItem, value: number) => {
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

  useEffect(() => {
    setPaidAmount(String(Math.round(grandTotal)));
  }, [grandTotal]);

  const createCustomerMutation = useMutation({
    mutationFn: (payload: { firstName: string; lastName?: string; phone: string }) =>
      api.post<Customer>('/customers', payload),
    onSuccess: (customer) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setSelectedCustomerId(customer.id);
      setSelectedCustomerInfo(customer);
      setShowNewCustomer(false);
      setNewFirstName('');
      setNewLastName('');
      setNewPhone('');
      setCustomerSearch('');
    },
    onError: (err: unknown) => {
      alert(err instanceof Error ? err.message : 'Failed to create customer');
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post<{ id: string }>('/sales', payload),
    onSuccess: (sale) => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setCart([]);
      setSelectedCustomerId('');
      setSelectedCustomerInfo(null);
      navigate(`/billing/${sale.id}`);
    },
    onError: (err: unknown) => {
      alert(err instanceof Error ? err.message : 'Checkout failed');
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

    const payments =
      paidAmount && Number(paidAmount) > 0
        ? [{ method: paymentMethod, amount: Number(paidAmount), reference: 'Sales POS' }]
        : [];

    checkoutMutation.mutate({
      customerId: selectedCustomerId || undefined,
      billType: 'INVOICE',
      items: checkoutItems,
      payments,
      notes: notes || undefined,
    });
  };

  const selectedCustomer = selectedCustomerInfo;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Sales</h1>
          <p className="text-zinc-500">Select items from stock, attach customer, and generate bill</p>
        </div>
        <Badge className="w-fit text-brand-600 border border-brand-200 bg-brand-50">
          <ShoppingBag className="mr-1 h-3 w-3" />
          {cart.length} item{cart.length !== 1 ? 's' : ''} in cart
        </Badge>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Stock Catalog */}
        <div className="xl:col-span-2 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="text-md">Available Stock</CardTitle>
                <div className="flex gap-2">
                  <div className="relative flex-1 sm:w-48">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <Input
                      className="pl-9 h-9 text-xs"
                      placeholder="Search SKU, name, HUID..."
                      value={stockSearch}
                      onChange={(e) => setStockSearch(e.target.value)}
                    />
                  </div>
                  <form onSubmit={handleBarcodeSearch} className="flex gap-1">
                    <Input
                      value={barcodeSearch}
                      onChange={(e) => setBarcodeSearch(e.target.value)}
                      placeholder="Barcode"
                      className="w-28 h-9 text-xs font-mono"
                    />
                    <Button type="submit" size="sm" variant="secondary">
                      <ScanBarcode className="h-4 w-4" />
                    </Button>
                  </form>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {stockLoading ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="h-40 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-800" />
                  ))}
                </div>
              ) : stockData?.items?.length === 0 ? (
                <div className="py-12 text-center text-zinc-500">
                  <Gem className="mx-auto mb-3 h-10 w-10 text-zinc-300" />
                  <p>No items in stock. Add inventory first.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {stockData?.items?.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => addItemToCart(item)}
                      className="group overflow-hidden rounded-xl border border-zinc-200 bg-white text-left transition-all hover:border-brand-400 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-brand-600"
                    >
                      <div className="aspect-square overflow-hidden">
                        <StockImage item={item} />
                      </div>
                      <div className="p-2.5 space-y-0.5">
                        <div className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-zinc-500 font-mono">{item.sku}</div>
                        {item.huid && (
                          <div className="text-[10px] text-amber-600 font-mono">HUID: {item.huid}</div>
                        )}
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] text-zinc-500">
                            {item.netWeight}g · Qty {item.quantity}
                          </span>
                          <span className="text-xs font-bold text-brand-600">
                            {formatCurrency(item.sellingPrice ?? 0)}
                          </span>
                          <div className="text-[9px] text-zinc-400">selling price</div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Cart */}
          {cart.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-md">Sale Items ({cart.length})</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-zinc-200 text-left text-zinc-500 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-900/50">
                        <th className="p-3">Item</th>
                        <th className="p-3">Net Wt.</th>
                        <th className="p-3">Gold Rate (₹/g)</th>
                        <th className="p-3">Qty</th>
                        <th className="p-3">Total</th>
                        <th className="p-3"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {cart.map((item, idx) => {
                        const row = calculateItemRow(item);
                        return (
                          <tr key={idx} className="border-b border-zinc-100 dark:border-zinc-800">
                            <td className="p-3">
                              <div className="font-semibold">{item.name}</div>
                              <div className="text-zinc-500 font-mono text-[10px]">
                                {item.sku}
                                {item.huid ? ` · HUID ${item.huid}` : ''}
                              </div>
                              {item.listPrice ? (
                                <div className="text-[10px] text-brand-600 font-medium">
                                  Selling price: {formatCurrency(item.listPrice)}
                                </div>
                              ) : null}
                            </td>
                            <td className="p-3">{item.netWeight}g</td>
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
                                className="w-12 h-8 text-xs font-mono"
                                value={item.quantity}
                                min={1}
                                onChange={(e) => handleCartItemChange(idx, 'quantity', Number(e.target.value))}
                              />
                            </td>
                            <td className="p-3 font-semibold">{formatCurrency(row.total)}</td>
                            <td className="p-3">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-red-500 h-8 w-8 p-0"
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
              </CardContent>
            </Card>
          )}
        </div>

        {/* Checkout Panel */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-md flex items-center gap-2">
                <User className="h-5 w-5 text-brand-600" />
                Customer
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
                  <Button variant="ghost" size="sm" className="text-red-500" onClick={() => { setSelectedCustomerId(''); setSelectedCustomerInfo(null); }}>
                    Change
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Input
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search by phone or name..."
                    className="text-xs"
                  />
                  {customerSearch.length >= 1 && (
                    <div className="border rounded-md overflow-hidden bg-white max-h-36 overflow-y-auto dark:border-zinc-800 dark:bg-zinc-950">
                      {customersData?.items?.length ? (
                        customersData.items.map((cust) => (
                          <div
                            key={cust.id}
                            className="p-2 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-900 cursor-pointer flex justify-between"
                            onClick={() => {
                              setSelectedCustomerId(cust.id);
                              setSelectedCustomerInfo(cust);
                              setCustomerSearch('');
                            }}
                          >
                            <span>
                              {cust.firstName} {cust.lastName || ''}
                            </span>
                            <span className="text-zinc-500">{cust.phone}</span>
                          </div>
                        ))
                      ) : (
                        <div className="p-3 text-xs text-center text-zinc-400">No customer found</div>
                      )}
                    </div>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full text-xs"
                    onClick={() => setShowNewCustomer(true)}
                  >
                    <UserPlus className="mr-2 h-3 w-3" />
                    Add New Customer
                  </Button>
                </div>
              )}

              {showNewCustomer && (
                <div className="rounded-lg border border-brand-200 bg-brand-50/50 p-3 space-y-2 dark:border-brand-900 dark:bg-brand-950/20">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">New Customer</span>
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setShowNewCustomer(false)}>
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                  <Input
                    placeholder="First name *"
                    className="h-8 text-xs"
                    value={newFirstName}
                    onChange={(e) => setNewFirstName(e.target.value)}
                  />
                  <Input
                    placeholder="Last name"
                    className="h-8 text-xs"
                    value={newLastName}
                    onChange={(e) => setNewLastName(e.target.value)}
                  />
                  <Input
                    placeholder="Phone number *"
                    className="h-8 text-xs"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                  />
                  <Button
                    size="sm"
                    className="w-full h-8 text-xs"
                    disabled={!newFirstName || !newPhone || createCustomerMutation.isPending}
                    onClick={() =>
                      createCustomerMutation.mutate({
                        firstName: newFirstName,
                        lastName: newLastName || undefined,
                        phone: newPhone,
                      })
                    }
                  >
                    {createCustomerMutation.isPending ? 'Saving...' : 'Save & Select'}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-md flex items-center gap-2">
                <Receipt className="h-5 w-5 text-brand-600" />
                Bill Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-zinc-500 text-xs">
                  <span>Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-zinc-500 text-xs">
                  <span>GST (3%)</span>
                  <span>{formatCurrency(tax)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t pt-2">
                  <span>Grand Total</span>
                  <span className="text-brand-600">{formatCurrency(grandTotal)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs text-zinc-500">Payment Method</label>
                  <select
                    className="w-full text-xs h-9 rounded-md border border-zinc-200 bg-white px-2 dark:border-zinc-800 dark:bg-zinc-950"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
                  >
                    <option value="CASH">Cash</option>
                    <option value="CARD">Card</option>
                    <option value="UPI">UPI</option>
                    <option value="CREDIT">Store Credit</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-500">Received (₹)</label>
                  <Input
                    type="number"
                    className="h-9 text-xs"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                  />
                </div>
              </div>

              {Number(paidAmount) < grandTotal && Number(paidAmount) > 0 && selectedCustomerId && (
                <div className="text-[10px] text-orange-500">
                  Balance ₹{(grandTotal - Number(paidAmount)).toFixed(2)} will be added to customer ledger.
                </div>
              )}

              <textarea
                className="w-full text-xs rounded-md border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-950 min-h-[50px]"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes (optional)..."
              />

              <Button
                onClick={handleCheckout}
                disabled={cart.length === 0 || checkoutMutation.isPending}
                className="w-full h-11"
              >
                {checkoutMutation.isPending ? 'Processing...' : 'Generate Bill & Reduce Stock'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
