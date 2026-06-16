import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth.store';
import { Bell, LogOut, Menu, Moon, Search, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

interface TopNavProps {
  onMenuClick: () => void;
  onCommandPalette: () => void;
}

export function TopNav({ onMenuClick, onCommandPalette }: TopNavProps) {
  const { user, logout } = useAuthStore();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  return (
    <header className="flex h-16 items-center gap-4 border-b border-zinc-200 bg-white px-4 dark:border-zinc-800 dark:bg-zinc-900 lg:px-6">
      <Button variant="ghost" size="sm" className="lg:hidden" onClick={onMenuClick}>
        <Menu className="h-5 w-5" />
      </Button>

      <button
        onClick={onCommandPalette}
        className="hidden flex-1 items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-500 md:flex dark:border-zinc-700 dark:bg-zinc-800"
      >
        <Search className="h-4 w-4" />
        Search or jump to... <kbd className="ml-auto rounded bg-zinc-200 px-1.5 text-xs dark:bg-zinc-700">⌘K</kbd>
      </button>

      <div className="ml-auto flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => setDark(!dark)}>
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
        <Button variant="ghost" size="sm">
          <Bell className="h-4 w-4" />
        </Button>
        <div className="hidden text-right sm:block">
          <div className="text-sm font-medium">{user?.firstName} {user?.lastName}</div>
          <div className="text-xs text-zinc-500">{user?.branchName ?? user?.role}</div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => logout()}>
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
