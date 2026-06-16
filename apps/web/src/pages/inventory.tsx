import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { formatCurrency, formatPurity } from '@/lib/utils';
import type { PaginatedResponse, InventoryItem } from '@jewelbox/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, ScanBarcode, Package, X } from 'lucide-react';
import { useState } from 'react';

export function InventoryPage() {
  const [search, setSearch] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const queryClient = useQueryClient();

  // Form State
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [metalType, setMetalType] = useState<'GOLD' | 'SILVER' | 'PLATINUM' | 'DIAMOND' | 'OTHER'>('GOLD');
  const [purity, setPurity] = useState<'K24' | 'K22' | 'K18' | 'K14' | 'S925' | 'S999' | 'OTHER'>('K22');
  const [scanBarcode, setScanBarcode] = useState('');
  const [grossWeight, setGrossWeight] = useState('');
  const [netWeight, setNetWeight] = useState('');
  const [stoneWeight, setStoneWeight] = useState('0');
  const [makingCharge, setMakingCharge] = useState('0');
  const [stoneCharge, setStoneCharge] = useState('0');
  const [costPrice, setCostPrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [barcode, setBarcode] = useState('');
  const [huid, setHuid] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [quantity, setQuantity] = useState('1');

  const { data, isLoading } = useQuery({
    queryKey: ['inventory', search],
    queryFn: () =>
      api.get<PaginatedResponse<InventoryItem>>(
        `/inventory?search=${encodeURIComponent(search)}`,
      ),
  });

  const createMutation = useMutation({
    mutationFn: (newItem: Partial<InventoryItem>) =>
      api.post<InventoryItem>('/inventory', newItem),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setIsAdding(false);
      resetForm();
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : 'Failed to create inventory item';
      alert(message);
    },
  });

  const resetForm = () => {
    setSku('');
    setName('');
    setDescription('');
    setMetalType('GOLD');
    setPurity('K22');
    setGrossWeight('');
    setNetWeight('');
    setStoneWeight('0');
    setMakingCharge('0');
    setStoneCharge('0');
    setCostPrice('');
    setSellingPrice('');
    setBarcode('');
    setHuid('');
    setImageUrl('');
    setQuantity('1');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku || !name || !grossWeight || !netWeight || !costPrice || !sellingPrice) return;

    createMutation.mutate({
      sku,
      name,
      description: description || undefined,
      metalType,
      purity,
      grossWeight: Number(grossWeight),
      netWeight: Number(netWeight),
      stoneWeight: Number(stoneWeight),
      makingCharge: Number(makingCharge),
      stoneCharge: Number(stoneCharge),
      costPrice: Number(costPrice),
      sellingPrice: Number(sellingPrice),
      barcode: barcode || undefined,
      huid: huid || undefined,
      imageUrl: imageUrl || undefined,
      quantity: Number(quantity),
    });
  };

  const statusColor: Record<string, string> = {
    IN_STOCK: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    LOW_STOCK: 'bg-orange-100 text-orange-700',
    OUT_OF_STOCK: 'bg-red-100 text-red-700',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Inventory</h1>
          <p className="text-zinc-500">Manage stock, barcodes, and valuations</p>
        </div>
        {!isAdding && (
          <Button onClick={() => setIsAdding(true)}>
            <Plus className="mr-2 h-4 w-4" /> Add Item
          </Button>
        )}
      </div>

      {isAdding && (
        <Card className="border border-brand-200 dark:border-brand-900/50">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="h-5 w-5 text-brand-600" />
              New Inventory Item
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setIsAdding(false)}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">SKU Code *</label>
                  <Input
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="e.g. G-22-NEC-101"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-medium text-zinc-500">Item Name *</label>
                  <Input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Antique Gold Bangle"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Quantity *</label>
                  <Input
                    required
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="1"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Metal Type *</label>
                  <select
                    className="flex h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-zinc-800 dark:bg-zinc-950"
                    value={metalType}
                    onChange={(e) => setMetalType(e.target.value as any)}
                  >
                    <option value="GOLD">Gold</option>
                    <option value="SILVER">Silver</option>
                    <option value="PLATINUM">Platinum</option>
                    <option value="DIAMOND">Diamond</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Purity *</label>
                  <select
                    className="flex h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-zinc-800 dark:bg-zinc-950"
                    value={purity}
                    onChange={(e) => setPurity(e.target.value as any)}
                  >
                    <option value="K24">24K</option>
                    <option value="K22">22K</option>
                    <option value="K18">18K</option>
                    <option value="K14">14K</option>
                    <option value="S925">925</option>
                    <option value="S999">999</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Gross Weight (g) *</label>
                  <Input
                    required
                    type="number"
                    step="0.001"
                    value={grossWeight}
                    onChange={(e) => setGrossWeight(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Net Weight (g) *</label>
                  <Input
                    required
                    type="number"
                    step="0.001"
                    value={netWeight}
                    onChange={(e) => setNetWeight(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Stone Weight (g)</label>
                  <Input
                    type="number"
                    step="0.001"
                    value={stoneWeight}
                    onChange={(e) => setStoneWeight(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Making Charge (₹)</label>
                  <Input
                    type="number"
                    value={makingCharge}
                    onChange={(e) => setMakingCharge(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Stone Charge (₹)</label>
                  <Input
                    type="number"
                    value={stoneCharge}
                    onChange={(e) => setStoneCharge(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Cost Price (₹) *</label>
                  <Input
                    required
                    type="number"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Selling Price (₹) *</label>
                  <Input
                    required
                    type="number"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">HUID No.</label>
                  <Input
                    value={huid}
                    onChange={(e) => setHuid(e.target.value)}
                    placeholder="Hallmark Unique ID (6 chars)"
                    maxLength={6}
                    className="font-mono uppercase"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-500">Barcode Reference</label>
                  <Input
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="Leave empty to auto-generate"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-medium text-zinc-500">Item Image URL</label>
                  <Input
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://... (optional, for sales catalog)"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-medium text-zinc-500">Description</label>
                  <Input
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Add descriptive annotations..."
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setIsAdding(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Saving...' : 'Add Stock Item'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <Input
            className="pl-9"
            placeholder="Search SKU, name, barcode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!scanBarcode) return;
            try {
              const item = await api.get<InventoryItem>(`/inventory/scan/${scanBarcode}`);
              setSearch(item.sku);
            } catch (err: unknown) {
              alert(err instanceof Error ? err.message : 'Item not found');
            }
          }}
        >
          <Input
            className="w-36"
            placeholder="Barcode"
            value={scanBarcode}
            onChange={(e) => setScanBarcode(e.target.value)}
          />
          <Button type="submit" variant="secondary">
            <ScanBarcode className="mr-2 h-4 w-4" /> Scan
          </Button>
        </form>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Stock Items ({data?.total ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-zinc-500">
                    <th className="pb-3">SKU</th>
                    <th className="pb-3">Name</th>
                    <th className="pb-3">HUID</th>
                    <th className="pb-3">Metal</th>
                    <th className="pb-3">Weight</th>
                    <th className="pb-3">Qty</th>
                    <th className="pb-3">Price</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.items?.map((item) => (
                    <tr key={item.id} className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                      <td className="py-3 font-mono text-xs text-brand-600 font-semibold">{item.sku}</td>
                      <td className="py-3 font-medium">{item.name}</td>
                      <td className="py-3 font-mono text-xs text-amber-600">{item.huid || '—'}</td>
                      <td className="py-3">{item.metalType} {formatPurity(item.purity)}</td>
                      <td className="py-3">{item.netWeight}g</td>
                      <td className="py-3">{item.quantity}</td>
                      <td className="py-3">{formatCurrency(item.sellingPrice ?? 0)}</td>
                      <td className="py-3">
                        <Badge className={statusColor[item.stockStatus] ?? ''}>
                          {item.stockStatus?.replace('_', ' ')}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
