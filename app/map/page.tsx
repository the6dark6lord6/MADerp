import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { RoleTabs } from '@/components/layout/RoleTabs';
import { LiveMap } from '@/components/map/LiveMap';

export default async function MapPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <RoleTabs role={session.user.role as 'tech' | 'dispatcher' | 'admin' | 'superadmin'} />
      <div className="mt-4" />
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-5">
          <h1 className="text-2xl font-bold text-slate-900">Carte temps réel</h1>
          <p className="text-sm text-slate-600">
            Visualisation des techniciens en service, des incidents actifs et des points de service par
            succursale.
          </p>
        </div>
      </div>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <LiveMap
          branchId={session.user.branchId ?? null}
          role={session.user.role as 'tech' | 'dispatcher' | 'admin' | 'superadmin'}
        />
        <p className="mt-4 text-xs text-slate-500">
          Positions rafraîchies toutes les 30 secondes (techniciens) + chargement instantané des incidents et
          points MAD selon la succursale sélectionnée.
        </p>
      </main>
    </div>
  );
}
