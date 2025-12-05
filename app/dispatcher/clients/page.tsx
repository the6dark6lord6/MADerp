import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { RoleTabs } from '@/components/layout/RoleTabs';
import { ClientsPage } from '@/components/dispatcher/ClientsPage';

const ALLOWED_ROLES = new Set(['dispatcher', 'admin', 'superadmin', 'accounting']);

export default async function DispatcherClientsPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect('/login');
  }

  if (!ALLOWED_ROLES.has(session.user.role)) {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <RoleTabs role={session.user.role as any} />
      <div className="mt-4" />
      <ClientsPage
        currentUser={{
          id: session.user.id,
          name: session.user.name ?? '',
          role: session.user.role as 'dispatcher' | 'admin' | 'superadmin' | 'accounting',
        }}
      />
    </div>
  );
}
