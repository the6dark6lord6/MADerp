import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { RoleTabs } from '@/components/layout/RoleTabs';
import { SuperAdminDashboard } from '@/components/super-admin/SuperAdminDashboard';

export default async function SuperAdminPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect('/login');
  }

  if (session.user.role !== 'superadmin') {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <RoleTabs role="superadmin" />
      <div className="mx-auto mt-6 max-w-6xl px-4 space-y-6">
        {/* Header */}
        <div>
          <p className="text-sm uppercase tracking-wide text-blue-600 font-semibold">
            Console Super Admin
          </p>
          <h1 className="text-3xl font-bold text-slate-900">Gestion du système</h1>
          <p className="text-sm text-slate-600 mt-1">
            Configuration globale, utilisateurs et outils de développement
          </p>
        </div>
        
        {/* Dashboard Content (Client Component) */}
        <SuperAdminDashboard />
      </div>
    </div>
  );
}

