import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Save, Users, Settings } from 'lucide-react';
import { useEffect, useState } from 'react';

interface SettingData {
  id: string;
  value: {
    name: string;
    gstin: string;
    address: string;
    gstRate: number;
  };
}

interface UserDetail {
  id: string;
  email: string;
  firstName: string;
  lastName?: string;
  role: string;
  isActive: boolean;
  branch?: { name: string };
}

export function SettingsPage() {
  const queryClient = useQueryClient();

  // Form State
  const [companyName, setCompanyName] = useState('');
  const [gstin, setGstin] = useState('');
  const [address, setAddress] = useState('');
  const [gstRate, setGstRate] = useState('3');

  // Queries
  const { data: companySetting, isLoading: isCompanyLoading } = useQuery({
    queryKey: ['settings', 'company'],
    queryFn: () => api.get<SettingData>('/settings/company'),
  });

  const { data: users, isLoading: isUsersLoading } = useQuery({
    queryKey: ['settings', 'users'],
    queryFn: () => api.get<UserDetail[]>('/settings/users'),
  });

  useEffect(() => {
    if (companySetting?.value) {
      setCompanyName(companySetting.value.name || '');
      setGstin(companySetting.value.gstin || '');
      setAddress(companySetting.value.address || '');
      setGstRate(String(companySetting.value.gstRate || 3));
    }
  }, [companySetting]);

  const updateMutation = useMutation({
    mutationFn: (newValues: Record<string, unknown>) =>
      api.put('/settings/company', newValues),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'company'] });
      alert('Company profile updated successfully!');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate({
      name: companyName,
      gstin,
      address,
      gstRate: Number(gstRate),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-zinc-500">Configure company profiles, taxation codes, and users</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Company Settings Profile */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Building2 className="h-5 w-5 text-brand-600" />
              Company Details
            </CardTitle>
            <CardDescription>Configure receipt metadata, address, and local tax rates</CardDescription>
          </CardHeader>
          <CardContent>
            {isCompanyLoading ? (
              <div className="h-48 animate-pulse bg-zinc-50 dark:bg-zinc-800 rounded-md" />
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-500">Showroom Name</label>
                    <Input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. JewelBox Jewellers"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-500">GSTIN Reference</label>
                    <Input
                      value={gstin}
                      onChange={(e) => setGstin(e.target.value.toUpperCase())}
                      placeholder="e.g. 27AAAAA0000A1Z5"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-medium text-zinc-500">Registered Address</label>
                    <Input
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Showroom location details"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-500">Tax rate (GST %)</label>
                    <Input
                      type="number"
                      value={gstRate}
                      onChange={(e) => setGstRate(e.target.value)}
                      placeholder="e.g. 3"
                    />
                  </div>
                </div>
                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={updateMutation.isPending}>
                    <Save className="mr-2 h-4 w-4" />
                    {updateMutation.isPending ? 'Updating...' : 'Save Profile'}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Quick settings guide */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Settings className="h-5 w-5 text-brand-600" />
              Tax Configurations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-zinc-500">
            <p>
              In India, Jewellery items attract a standard CGST + SGST of **3%** (GST Rate of 3%).
            </p>
            <p>
              Making charges are also taxed inside the combined rate, which this ERP calculates automatically in the POS checkout screen.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Users list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-brand-600" />
            System Users & Staff
          </CardTitle>
          <CardDescription>Administrators, managers, and cashiers registered under this organization</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isUsersLoading ? (
            <div className="p-6 space-y-3">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="h-10 animate-pulse rounded bg-zinc-50 dark:bg-zinc-800" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 text-left text-zinc-500 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-900/50">
                    <th className="p-4 font-medium">Name</th>
                    <th className="p-4 font-medium">Email</th>
                    <th className="p-4 font-medium">Branch</th>
                    <th className="p-4 font-medium">Role</th>
                    <th className="p-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {users?.map((user) => (
                    <tr key={user.id} className="border-b border-zinc-100 dark:border-zinc-800">
                      <td className="p-4 font-medium">{user.firstName} {user.lastName || ''}</td>
                      <td className="p-4 font-mono text-xs">{user.email}</td>
                      <td className="p-4 text-zinc-500">{user.branch?.name || 'Main Office'}</td>
                      <td className="p-4">
                        <span className="inline-flex items-center rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">
                          {user.role}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          user.isActive 
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300'
                            : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300'
                        }`}>
                          {user.isActive ? 'Active' : 'Suspended'}
                        </span>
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
