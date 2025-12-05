import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { DispatcherConsole } from '@/components/dispatcher/DispatcherConsole';
import { RoleTabs } from '@/components/layout/RoleTabs';

const ALLOWED_ROLES = new Set(['dispatcher', 'admin', 'superadmin']);

export default async function DispatcherPage() {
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
      <RoleTabs role={session.user.role as 'dispatcher' | 'admin' | 'superadmin'} />
      <div className="mt-4" />
      <DispatcherConsole
        user={{
          id: session.user.id,
          name: session.user.name,
          role: session.user.role as 'dispatcher' | 'admin' | 'superadmin',
        }}
      />
    </div>
  );
}
