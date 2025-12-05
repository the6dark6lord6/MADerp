/**
 * Page Intervention Tech Mobile
 * 
 * Flow complet pour le tech sur mobile
 */

import { InterventionView } from '@/components/intervention/InterventionView';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function InterventionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Get session
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect('/login');
  }

  // Await params
  const { id } = await params;

  // TODO: Vérifier que le tech a accès à cette intervention
  // Pour MVP, on laisse ouvert

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header mobile */}
      <div className="bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              Intervention
            </h1>
            <p className="text-sm text-slate-600">#{id.slice(0, 8)}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-600">{session.user.name}</span>
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
              {session.user.name?.charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <InterventionView 
        incidentId={id} 
        techId={session.user.id}
      />
    </div>
  );
}
