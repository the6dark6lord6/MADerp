/**
 * SuperAdminDashboard Component (Client)
 * 
 * Wrapper client pour la page super admin qui utilise DevModeToggle
 */

'use client';

import { SuperAdminConsole } from '@/components/super-admin/SuperAdminConsole';
import { DevModeToggle } from '@/components/super-admin/DevModeToggle';
import Link from 'next/link';

export function SuperAdminDashboard() {
  return (
    <div className="space-y-6">
      {/* Dev Mode Toggle */}
      <DevModeToggle />
      
      {/* Tools Grid */}
      <div>
        <h2 className="text-xl font-semibold text-slate-900 mb-4">
          Outils système
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          
          {/* Master Cleanup Card */}
          <Link
            href="/super-admin/cleanup"
            className="block bg-white border-2 border-red-200 rounded-xl p-6 hover:border-red-400 hover:shadow-lg transition-all group"
          >
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center text-2xl group-hover:bg-red-200 transition-colors">
                🧹
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-slate-900 text-lg">Master Cleanup</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Supprimer incidents et données de test
                </p>
                <div className="mt-2 text-xs text-red-600 font-medium">
                  ⚠️ Irréversible
                </div>
              </div>
            </div>
          </Link>

          {/* Service Points Card */}
          <Link
            href="/super-admin/service-points"
            className="block bg-white border-2 border-blue-200 rounded-xl p-6 hover:border-blue-400 hover:shadow-lg transition-all group"
          >
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-2xl group-hover:bg-blue-200 transition-colors">
                📍
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-slate-900 text-lg">Points de Service</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Garages, relais et aires de service
                </p>
              </div>
            </div>
          </Link>

          {/* Recycle Bin Card */}
          <Link
            href="/super-admin/recycle-bin"
            className="block bg-white border-2 border-blue-200 rounded-xl p-6 hover:border-blue-400 hover:shadow-lg transition-all group"
          >
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-2xl group-hover:bg-blue-200 transition-colors">
                ♻️
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-slate-900 text-lg">Corbeille</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Récupérer ou purger données supprimées
                </p>
              </div>
            </div>
          </Link>

          {/* Intervention Types Card */}
          <div className="bg-white border-2 border-slate-200 rounded-xl p-6 opacity-50 cursor-not-allowed">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center text-2xl">
                🔧
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-slate-600 text-lg">Types d'Intervention</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Bientôt disponible
                </p>
              </div>
            </div>
          </div>

        </div>
      </div>
      
      {/* User Management */}
      <div>
        <h2 className="text-xl font-semibold text-slate-900 mb-4">
          Gestion des comptes
        </h2>
        <SuperAdminConsole />
      </div>
    </div>
  );
}
