/**
 * Super Admin - Service Points Management
 * 
 * CRUD pour les points de service MAD
 */

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { RoleTabs } from '@/components/layout/RoleTabs';
import { ServicePointsManager } from '@/components/super-admin/ServicePointsManager';
import Link from 'next/link';

export default async function ServicePointsPage() {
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
    <div className="min-h-screen bg-slate-50">
      <RoleTabs role="superadmin" />
      
      <div className="py-8">
        <div className="mx-auto max-w-7xl px-4">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-2">
              <Link
                href="/super-admin"
                className="text-slate-600 hover:text-slate-900"
              >
                ← Retour
              </Link>
            </div>
            <p className="text-sm uppercase tracking-wide text-blue-600 font-semibold">
              Console Super Admin
            </p>
            <h1 className="text-3xl font-bold text-slate-900">
              Points de Service
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Gestion des points de service MAD (garages, relais, aires de service)
            </p>
          </div>
          
          {/* Manager Component */}
          <ServicePointsManager />
        </div>
      </div>
    </div>
  );
}
