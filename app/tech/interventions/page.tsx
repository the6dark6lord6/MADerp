/**
 * Page Interventions Tech (avec Tabs Actives/Archives)
 * 
 * Nouvelle version avec gestion actives/archives
 */

import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { RoleTabs } from '@/components/layout/RoleTabs';
import { InterventionsTabView } from '@/components/tech/InterventionsTabView';
import { CreateIncidentButton } from '@/components/tech/CreateIncidentButton';

export default async function TechInterventionsPage() {
  // Get session
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect('/login');
  }

  if (session.user.role !== 'tech') {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <RoleTabs role="tech" />
      
      <div className="mt-4" />
      
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span>Dashboard</span>
            </Link>
            <div className="h-6 w-px bg-slate-300"></div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Mes Interventions
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                {session.user.name} • Tech
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
              {session.user.name?.charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <InterventionsTabView 
          techId={session.user.id}
          techName={session.user.name || 'Tech'}
        />
      </div>
    </div>
  );
}
