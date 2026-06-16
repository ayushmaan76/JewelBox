import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/stores/auth.store';
import { isMissingProductionApiUrl } from '@/lib/env';
import { Gem } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

export function LoginPage() {
  const [email, setEmail] = useState('admin@jewelbox.app');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      <div className="hidden flex-1 items-center justify-center bg-gradient-to-br from-brand-900 via-brand-800 to-zinc-900 p-12 lg:flex">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md text-white">
          <Gem className="mb-6 h-12 w-12 text-brand-300" />
          <h1 className="mb-4 text-4xl font-bold">JewelBox ERP</h1>
          <p className="text-lg text-brand-100">
            Modern jewellery business management — inventory, billing, GST, ledgers, and analytics in one platform.
          </p>
        </motion.div>
      </div>
      <div className="flex flex-1 items-center justify-center p-6">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-md">
          <Card>
            <CardContent className="p-8">
              <h2 className="mb-6 text-2xl font-semibold">Sign in</h2>
              {isMissingProductionApiUrl() && (
                <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                  <strong>API not configured.</strong> In Netlify → Site settings → Environment variables, add{' '}
                  <code className="rounded bg-amber-100 px-1">VITE_API_URL</code> = your backend URL +{' '}
                  <code className="rounded bg-amber-100 px-1">/api/v1</code> (e.g. Render), then redeploy.
                </div>
              )}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Email</label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Password</label>
                  <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                </div>
                {error && <p className="text-sm text-red-600">{error}</p>}
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Signing in...' : 'Sign in'}
                </Button>
              </form>
              <p className="mt-4 text-center text-xs text-zinc-500">
                Demo: admin@jewelbox.app / admin123
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
