import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { formatCurrency, formatDate, formatPurity } from '@/lib/utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Gem, Printer, CheckCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

interface BillDetail {
  id: string;
  invoiceNumber: string;
  billType: string;
  status: string;
  paymentStatus: string;
  saleDate: string;
  createdAt: string;
  subtotal: number;
  discount: number;
  gstAmount: number;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  notes?: string;
  customer?: {
    id: string;
    code: string;
    firstName: string;
    lastName?: string;
    phone: string;
    email?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  items: Array<{
    id: string;
    description: string;
    metalType?: string;
    purity?: string;
    grossWeight: number;
    netWeight: number;
    rate: number;
    makingCharge: number;
    stoneCharge: number;
    gstRate: number;
    gstAmount: number;
    quantity: number;
    amount: number;
    imageUrl?: string;
  }>;
  payments: Array<{
    id: string;
    method: string;
    amount: number;
    reference?: string;
    createdAt: string;
  }>;
}

interface CompanySettings {
  name: string;
  tagline?: string;
  gstin?: string;
  address?: string;
  phone?: string;
  email?: string;
  gstRate?: number;
}

export function BillDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const { data: bill, isLoading } = useQuery({
    queryKey: ['sale', id],
    queryFn: () => api.get<BillDetail>(`/sales/${id}`),
    enabled: !!id,
  });

  const { data: company } = useQuery({
    queryKey: ['settings', 'company'],
    queryFn: () => api.get<CompanySettings>('/settings/company'),
  });

  const collectMutation = useMutation({
    mutationFn: (amount: number) =>
      api.post(`/sales/${id}/collect-payment`, { amount, method: 'CASH', reference: 'Balance cleared' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sale', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });

  if (isLoading) {
    return <div className="h-96 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800" />;
  }

  if (!bill) {
    return (
      <div className="text-center py-16">
        <p className="text-zinc-500">Bill not found</p>
        <Link to="/billing"><Button variant="secondary" className="mt-4">Back to Billing</Button></Link>
      </div>
    );
  }

  const cust = bill.customer;

  return (
    <div className="space-y-4">
      {/* Toolbar — hidden on print */}
      <div className="flex items-center justify-between no-print">
        <div className="flex items-center gap-3">
          <Link to="/billing">
            <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4" /></Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold">{bill.invoiceNumber}</h1>
            <p className="text-sm text-zinc-500">Tax Invoice · {formatDate(bill.createdAt)}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {bill.dueAmount > 0 && (
            <Button
              disabled={collectMutation.isPending}
              onClick={() => collectMutation.mutate(bill.dueAmount)}
            >
              <CheckCircle className="mr-2 h-4 w-4" />
              {collectMutation.isPending ? 'Processing...' : `Collect ${formatCurrency(bill.dueAmount)}`}
            </Button>
          )}
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" /> Print Bill
          </Button>
        </div>
      </div>

      {/* Invoice */}
      <div id="invoice" className="mx-auto max-w-2xl rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 md:p-8 print:shadow-none print:border-none">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-zinc-200 pb-5 dark:border-zinc-700">
          <div>
            <div className="flex items-center gap-2">
              <Gem className="h-6 w-6 text-brand-600" />
              <span className="text-xl font-bold text-brand-800">{company?.name ?? 'JewelBox Jewellers'}</span>
            </div>
            {company?.tagline && <p className="text-xs text-zinc-500 mt-0.5">{company.tagline}</p>}
            <p className="mt-2 text-xs text-zinc-600 leading-relaxed max-w-xs">
              {company?.address}<br />
              {company?.phone} · {company?.email}
            </p>
            {company?.gstin && <p className="mt-1 text-xs font-mono text-zinc-500">GSTIN: {company.gstin}</p>}
          </div>
          <div className="text-right">
            <div className="text-lg font-bold text-brand-700">TAX INVOICE</div>
            <div className="mt-1 font-mono text-sm font-semibold">{bill.invoiceNumber}</div>
            <div className="text-xs text-zinc-500 mt-1">{formatDate(bill.createdAt)}</div>
            <Badge className="mt-2 bg-brand-100 text-brand-700">{bill.paymentStatus}</Badge>
          </div>
        </div>

        {/* Customer */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-900">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">Bill To</div>
            {cust ? (
              <>
                <div className="font-semibold">{cust.firstName} {cust.lastName ?? ''}</div>
                <div className="text-xs text-zinc-600 mt-1 space-y-0.5">
                  <div>📞 {cust.phone}</div>
                  {cust.email && <div>✉ {cust.email}</div>}
                  {cust.address && <div>{cust.address}</div>}
                  {(cust.city || cust.state) && <div>{[cust.city, cust.state, cust.pincode].filter(Boolean).join(', ')}</div>}
                  <div className="font-mono text-brand-600">{cust.code}</div>
                </div>
              </>
            ) : (
              <div className="font-semibold text-zinc-500">Walk-in Customer</div>
            )}
          </div>
          <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-900">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">Payment Summary</div>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-zinc-500">Total</span><span className="font-bold">{formatCurrency(bill.totalAmount)}</span></div>
              <div className="flex justify-between text-emerald-600"><span>Paid</span><span className="font-semibold">{formatCurrency(bill.paidAmount)}</span></div>
              {bill.dueAmount > 0 && (
                <div className="flex justify-between text-orange-600 font-bold border-t pt-1 mt-1">
                  <span>Balance Due</span><span>{formatCurrency(bill.dueAmount)}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Line Items */}
        <table className="mt-5 w-full text-xs">
          <thead>
            <tr className="border-b-2 border-brand-200 text-left text-zinc-500">
              <th className="pb-2 pr-2">#</th>
              <th className="pb-2">Item</th>
              <th className="pb-2 text-right">Wt (g)</th>
              <th className="pb-2 text-right">Rate</th>
              <th className="pb-2 text-right">Making</th>
              <th className="pb-2 text-right">GST</th>
              <th className="pb-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {bill.items.map((item, idx) => (
              <tr key={item.id} className="border-b border-zinc-100 dark:border-zinc-800">
                <td className="py-2.5 pr-2 text-zinc-400">{idx + 1}</td>
                <td className="py-2.5">
                  <div className="flex items-center gap-2">
                    {item.imageUrl && (
                      <img src={item.imageUrl} alt="" className="h-8 w-8 rounded object-cover print:h-6 print:w-6" />
                    )}
                    <div>
                      <div className="font-semibold">{item.description}</div>
                      {item.metalType && (
                        <div className="text-zinc-400">{item.metalType} {item.purity ? formatPurity(item.purity) : ''}</div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="py-2.5 text-right">{item.netWeight}</td>
                <td className="py-2.5 text-right">{formatCurrency(item.rate)}</td>
                <td className="py-2.5 text-right">{formatCurrency(item.makingCharge)}</td>
                <td className="py-2.5 text-right">{item.gstRate}%</td>
                <td className="py-2.5 text-right font-semibold">{formatCurrency(item.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="mt-4 flex justify-end">
          <div className="w-56 space-y-1 text-sm">
            <div className="flex justify-between text-zinc-500"><span>Subtotal</span><span>{formatCurrency(bill.subtotal)}</span></div>
            {bill.discount > 0 && <div className="flex justify-between text-zinc-500"><span>Discount</span><span>-{formatCurrency(bill.discount)}</span></div>}
            <div className="flex justify-between text-zinc-500"><span>GST ({company?.gstRate ?? 3}%)</span><span>{formatCurrency(bill.gstAmount)}</span></div>
            <div className="flex justify-between border-t pt-2 text-base font-bold">
              <span>Grand Total</span><span className="text-brand-700">{formatCurrency(bill.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Payments received */}
        {bill.payments.length > 0 && (
          <div className="mt-5 border-t pt-4">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">Payments Received</div>
            {bill.payments.map((p) => (
              <div key={p.id} className="flex justify-between text-xs py-1">
                <span>{p.method} · {formatDate(p.createdAt)} {p.reference && `· ${p.reference}`}</span>
                <span className="font-semibold text-emerald-600">{formatCurrency(p.amount)}</span>
              </div>
            ))}
          </div>
        )}

        {bill.dueAmount > 0 && (
          <div className="mt-4 rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-orange-800 print:border print:bg-white">
            ⚠ <strong>Balance of {formatCurrency(bill.dueAmount)}</strong> is pending from customer.
            {cust && ` Reminder: ${cust.firstName} ${cust.phone}`}
          </div>
        )}

        {bill.notes && (
          <div className="mt-3 text-xs text-zinc-500 italic">Note: {bill.notes}</div>
        )}

        <div className="mt-6 border-t pt-4 text-center text-[10px] text-zinc-400">
          Thank you for your purchase! · {company?.name ?? 'JewelBox Jewellers'} · All gold items are BIS hallmarked
        </div>
      </div>
    </div>
  );
}
