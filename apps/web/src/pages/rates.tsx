import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Gem } from 'lucide-react';
import { useState, useEffect } from 'react';

export function RatesPage() {
  const queryClient = useQueryClient();
  const { data: rates } = useQuery({
    queryKey: ['rates-today'],
    queryFn: () => api.get<Record<string, number>>('/rates/today'),
  });

  const [form, setForm] = useState({
    gold24k: 7200,
    gold22k: 6600,
    gold18k: 5400,
    silver: 85,
    platinum: 3200,
  });

  useEffect(() => {
    if (rates) {
      setForm({
        gold24k: Number(rates.gold24k),
        gold22k: Number(rates.gold22k),
        gold18k: Number(rates.gold18k),
        silver: Number(rates.silver),
        platinum: Number(rates.platinum),
      });
    }
  }, [rates]);

  const save = useMutation({
    mutationFn: () => api.put('/rates/today', form),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rates-today'] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Gem className="h-8 w-8 text-brand-600" />
        <div>
          <h1 className="text-2xl font-bold">Gold Rates</h1>
          <p className="text-zinc-500">Today's precious metal rates (₹/gram)</p>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Set Today's Rates</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { key: 'gold24k', label: 'Gold 24K' },
              { key: 'gold22k', label: 'Gold 22K' },
              { key: 'gold18k', label: 'Gold 18K' },
              { key: 'silver', label: 'Silver' },
              { key: 'platinum', label: 'Platinum' },
            ].map(({ key, label }) => (
              <div key={key}>
                <label className="mb-1.5 block text-sm font-medium">{label}</label>
                <Input
                  type="number"
                  value={form[key as keyof typeof form]}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, [key]: Number(e.target.value) }))
                  }
                />
              </div>
            ))}
          </div>
          <Button className="mt-6" onClick={() => save.mutate()} disabled={save.isPending}>
            {save.isPending ? 'Saving...' : 'Save Rates'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
