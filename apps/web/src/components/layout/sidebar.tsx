import { cn } from '@/lib/utils';
import {
  BarChart3,
  Boxes,
  CreditCard,
  Gem,
  LayoutDashboard,
  Receipt,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';

const nav = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/inventory', icon: Boxes, label: 'Inventory' },
  { to: '/sales', icon: ShoppingBag, label: 'Sales' },
  { to: '/billing', icon: CreditCard, label: 'Billing' },
  { to: '/purchases', icon: ShoppingCart, label: 'Purchases' },
  { to: '/customers', icon: Users, label: 'Customers' },
  { to: '/suppliers', icon: Truck, label: 'Suppliers' },
  { to: '/rates', icon: Gem, label: 'Gold Rates' },
  { to: '/expenses', icon: Wallet, label: 'Expenses' },
  { to: '/reports', icon: BarChart3, label: 'Reports' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function Sidebar() {
  return (
    <aside className="hidden w-64 flex-shrink-0 border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 lg:flex lg:flex-col">
      <div className="flex h-16 items-center gap-2 border-b border-zinc-200 px-6 dark:border-zinc-800">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
          <Gem className="h-4 w-4" />
        </div>
        <div>
          <div className="font-semibold">JewelBox</div>
          <div className="text-xs text-zinc-500">ERP Platform</div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {nav.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300'
                  : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800',
              )
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-zinc-200 p-4 dark:border-zinc-800">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <Receipt className="h-3 w-3" />
          v1.0.0 · Production
        </div>
      </div>
    </aside>
  );
}
