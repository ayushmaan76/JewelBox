import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Coins, CalendarDays } from 'lucide-react';
import { useState } from 'react';

interface DailyReport {
  count: number;
  totalSales: number;
  totalProfit: number;
  totalGst: number;
}

interface MonthlySummary {
  revenue: number;
  costOfGoods: number;
  expenses: number;
  grossProfit: number;
  netProfit: number;
  salesCount: number;
}

interface InventoryReport {
  totalItems: number;
  totalStockValue: number;
  totalCostValue: number;
  metalWeights: Array<{ metalType: string; totalWeight: number }>;
}

export function ReportsPage() {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1; // 1-indexed

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [year, setYear] = useState(String(currentYear));
  const [month, setMonth] = useState(String(currentMonth));

  // Queries
  const { data: dailyData, isLoading: isDailyLoading } = useQuery({
    queryKey: ['reports', 'daily', date],
    queryFn: () => api.get<DailyReport>(`/reports/daily-sales?date=${date}`),
  });

  const { data: monthlyData, isLoading: isMonthlyLoading } = useQuery({
    queryKey: ['reports', 'monthly', year, month],
    queryFn: () => api.get<MonthlySummary>(`/reports/monthly?year=${year}&month=${month}`),
  });

  const { data: inventoryData, isLoading: isInventoryLoading } = useQuery({
    queryKey: ['reports', 'inventory'],
    queryFn: () => api.get<InventoryReport>('/reports/inventory'),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports & Analytics</h1>
        <p className="text-zinc-500">Business performance metrics, P&L reports, and inventory audits</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Daily Sales Card */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-md flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-brand-600" />
              Daily Sales Register
            </CardTitle>
            <input
              type="date"
              className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs dark:border-zinc-800 dark:bg-zinc-950"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </CardHeader>
          <CardContent>
            {isDailyLoading ? (
              <div className="h-32 animate-pulse bg-zinc-50 dark:bg-zinc-800 rounded-md" />
            ) : (
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-900/50">
                  <span className="text-xs text-zinc-500">Total Sales</span>
                  <div className="text-xl font-bold text-emerald-600 mt-1">
                    {formatCurrency(dailyData?.totalSales ?? 0)}
                  </div>
                </div>
                <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-900/50">
                  <span className="text-xs text-zinc-500">Estimated Profit</span>
                  <div className="text-xl font-bold text-brand-600 mt-1">
                    {formatCurrency(dailyData?.totalProfit ?? 0)}
                  </div>
                </div>
                <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-900/50">
                  <span className="text-xs text-zinc-500">Transactions</span>
                  <div className="text-xl font-bold mt-1">{dailyData?.count ?? 0} bills</div>
                </div>
                <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-900/50">
                  <span className="text-xs text-zinc-500">Collected GST (3%)</span>
                  <div className="text-xl font-bold mt-1 text-zinc-700 dark:text-zinc-300">
                    {formatCurrency(dailyData?.totalGst ?? 0)}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Monthly P&L Summary */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-md flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-brand-600" />
              Monthly Profit & Loss
            </CardTitle>
            <div className="flex gap-2">
              <select
                className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              >
                {[...Array(12)].map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {new Date(0, i).toLocaleString('default', { month: 'short' })}
                  </option>
                ))}
              </select>
              <select
                className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              >
                <option value={currentYear}>{currentYear}</option>
                <option value={currentYear - 1}>{currentYear - 1}</option>
              </select>
            </div>
          </CardHeader>
          <CardContent>
            {isMonthlyLoading ? (
              <div className="h-32 animate-pulse bg-zinc-50 dark:bg-zinc-800 rounded-md" />
            ) : (
              <div className="space-y-3 pt-2">
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-500">Gross Sales Revenue:</span>
                  <span className="font-medium text-emerald-600">{formatCurrency(monthlyData?.revenue ?? 0)}</span>
                </div>
                <div className="flex justify-between text-sm border-b pb-2">
                  <span className="text-zinc-500">Cost of Goods (Metal + Stones):</span>
                  <span className="font-medium text-red-500">-{formatCurrency(monthlyData?.costOfGoods ?? 0)}</span>
                </div>
                <div className="flex justify-between text-sm font-semibold pt-1">
                  <span>Gross Margin:</span>
                  <span>{formatCurrency(monthlyData?.grossProfit ?? 0)}</span>
                </div>
                <div className="flex justify-between text-sm border-b pb-2 text-red-500">
                  <span className="text-zinc-500">Operating Expenses (Rent, Salary):</span>
                  <span>-{formatCurrency(monthlyData?.expenses ?? 0)}</span>
                </div>
                <div className="flex justify-between text-base font-bold pt-1.5 border-t">
                  <span>Net P&L:</span>
                  <span className={monthlyData?.netProfit && monthlyData.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}>
                    {formatCurrency(monthlyData?.netProfit ?? 0)}
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Inventory Valuation Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-md flex items-center gap-2">
            <Coins className="h-5 w-5 text-brand-600" />
            Live Stock Asset Valuation
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isInventoryLoading ? (
            <div className="h-28 animate-pulse bg-zinc-50 dark:bg-zinc-800 rounded-md" />
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              <div className="border-r border-zinc-100 pr-4 dark:border-zinc-800 last:border-0">
                <span className="text-xs text-zinc-500">Total Catalog Items</span>
                <div className="text-2xl font-bold mt-1 text-zinc-900 dark:text-white">
                  {inventoryData?.totalItems ?? 0} SKUs
                </div>
              </div>
              <div className="border-r border-zinc-100 pr-4 dark:border-zinc-800 last:border-0">
                <span className="text-xs text-zinc-500">Inventory Cost Value</span>
                <div className="text-2xl font-bold mt-1 text-zinc-600 dark:text-zinc-400">
                  {formatCurrency(inventoryData?.totalCostValue ?? 0)}
                </div>
              </div>
              <div className="border-r border-zinc-100 pr-4 dark:border-zinc-800 last:border-0">
                <span className="text-xs text-zinc-500">Projected Retail Value</span>
                <div className="text-2xl font-bold mt-1 text-emerald-600">
                  {formatCurrency(inventoryData?.totalStockValue ?? 0)}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
