import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { SchedulerView } from '@/components/scheduler/SchedulerView';
import { RoleTabs } from '@/components/layout/RoleTabs';

export default async function SchedulerPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <RoleTabs role={session.user.role as 'dispatcher' | 'admin' | 'superadmin'} />
      <div className="mt-4" />
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-5">
          <h1 className="text-2xl font-bold text-slate-900">Calendrier des équipes</h1>
          <p className="text-sm text-slate-600">
            Visualise les quarts planifiés par succursale. Lecture seule pour l’instant.
          </p>
        </div>
      </div>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <SchedulerView
          defaultBranchId={session.user.branchId ?? null}
          role={session.user.role as 'dispatcher' | 'admin' | 'superadmin'}
        />
      </main>
    </div>
  );
}
