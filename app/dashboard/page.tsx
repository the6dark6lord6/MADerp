'use client';

import { useSession, signOut } from '@/lib/auth-client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { RoleTabs } from '@/components/layout/RoleTabs';

type UserRole = 'tech' | 'dispatcher' | 'admin' | 'superadmin';

interface DashboardStats {
  totalUsers: number;
  totalServicePoints: number;
  interventionsThisMonth: number;
  revenueThisMonth: number;
}

export default function DashboardPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (!isPending && !session) {
      router.push('/login');
    }
  }, [session, isPending, router]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/dashboard/stats');
        if (response.ok) {
          const data = await response.json();
          setStats(data);
        }
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoadingStats(false);
      }
    };

    if (session) {
      fetchStats();
    }
  }, [session]);

  const handleLogout = async () => {
    await signOut();
    router.push('/login');
  };

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-600">Chargement...</div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const userRole =
    ((session.user as typeof session.user & { role?: UserRole })?.role) ?? 'tech';

  return (
    <div className="min-h-screen bg-slate-50">
      <RoleTabs role={userRole as any} />
      <div className="mt-4" />
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                MAD Services
              </h1>
              <p className="text-sm text-slate-600">
                Système de Gestion d'Interventions Mobiles
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-medium text-slate-900">
                  {session.user.name}
                </p>
                <p className="text-xs text-slate-500 capitalize">
                  {userRole}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
              >
                Déconnexion
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid gap-6">
          {/* Welcome Card */}
          <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
            <h2 className="text-xl font-semibold text-slate-900 mb-2">
              Bienvenue, {session.user.name}!
            </h2>
            <p className="text-slate-600">
              Vous êtes connecté en tant que{' '}
              <span className="font-medium capitalize">{userRole}</span>
            </p>
          </div>

          {/* Quick Stats - Role Specific */}
          {userRole === 'tech' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                  <p className="text-sm text-slate-600 mb-1">Interventions actives</p>
                  <p className="text-3xl font-bold text-blue-600">0</p>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                  <p className="text-sm text-slate-600 mb-1">Complétées aujourd'hui</p>
                  <p className="text-3xl font-bold text-green-600">0</p>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                  <p className="text-sm text-slate-600 mb-1">Heures facturables</p>
                  <p className="text-3xl font-bold text-slate-900">0.0h</p>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">
                  Actions Rapides
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Link
                    href="/tech"
                    className="flex items-center gap-3 px-4 py-3 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors group"
                  >
                    <div className="flex-shrink-0 w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                      <span className="text-white text-xl">📋</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 group-hover:text-blue-700 transition-colors">
                        Mes Interventions
                      </p>
                      <p className="text-xs text-slate-600">
                        Voir toutes les interventions actives
                      </p>
                    </div>
                    <svg className="w-5 h-5 text-slate-400 group-hover:text-blue-600 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                  
                  <div className="flex items-center gap-3 px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg opacity-60 cursor-not-allowed">
                    <div className="flex-shrink-0 w-10 h-10 bg-slate-400 rounded-lg flex items-center justify-center">
                      <span className="text-white text-xl">📍</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-600">
                        Ma Position
                      </p>
                      <p className="text-xs text-slate-500">
                        Bientôt disponible
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Debug role switcher disabled - no test users in database */}

          {userRole === 'superadmin' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <Link
                href="/tech"
                className="rounded-lg border border-blue-200 bg-white p-5 shadow-sm hover:border-blue-400 hover:shadow-md transition-colors"
              >
                <p className="text-sm font-semibold text-blue-900">Interface Tech</p>
                <p className="mt-1 text-xs text-slate-600">
                  Ouvrir le flow terrain (capture photos/vidéo)
                </p>
              </Link>
              <Link
                href="/dispatcher"
                className="rounded-lg border border-green-200 bg-white p-5 shadow-sm hover:border-green-400 hover:shadow-md transition-colors"
              >
                <p className="text-sm font-semibold text-green-900">Console Dispatcher</p>
                <p className="mt-1 text-xs text-slate-600">
                  Créer des fiches clients et proposer aux techs
                </p>
              </Link>
              <Link
                href="/scheduler"
                className="rounded-lg border border-amber-200 bg-white p-5 shadow-sm hover:border-amber-400 hover:shadow-md transition-colors"
              >
                <p className="text-sm font-semibold text-amber-900">Calendrier</p>
                <p className="mt-1 text-xs text-slate-600">
                  Visualiser les quarts par succursale
                </p>
              </Link>
              <Link
                href="/super-admin"
                className="rounded-lg border border-purple-200 bg-white p-5 shadow-sm hover:border-purple-400 hover:shadow-md transition-colors"
              >
                <p className="text-sm font-semibold text-purple-900">Console Super Admin</p>
                <p className="mt-1 text-xs text-slate-600">
                  Gestion des accès et outils internes
                </p>
              </Link>
            </div>
          )}

          {userRole === 'dispatcher' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                <p className="text-sm text-slate-600 mb-1">Interventions en cours</p>
                <p className="text-3xl font-bold text-blue-600">0</p>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                <p className="text-sm text-slate-600 mb-1">Techs disponibles</p>
                <p className="text-3xl font-bold text-green-600">2</p>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                <p className="text-sm text-slate-600 mb-1">En attente d'assignation</p>
                <p className="text-3xl font-bold text-yellow-600">1</p>
              </div>
            </div>
          )}

          {(userRole === 'admin' || userRole === 'superadmin') && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                <p className="text-sm text-slate-600 mb-1">Total utilisateurs</p>
                <p className="text-3xl font-bold text-slate-900">
                  {loadingStats ? '...' : stats?.totalUsers ?? 0}
                </p>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                <p className="text-sm text-slate-600 mb-1">Points de service</p>
                <p className="text-3xl font-bold text-blue-600">
                  {loadingStats ? '...' : stats?.totalServicePoints ?? 0}
                </p>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                <p className="text-sm text-slate-600 mb-1">Interventions ce mois</p>
                <p className="text-3xl font-bold text-green-600">
                  {loadingStats ? '...' : stats?.interventionsThisMonth ?? 0}
                </p>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                <p className="text-sm text-slate-600 mb-1">Revenus ce mois</p>
                <p className="text-3xl font-bold text-slate-900">
                  {loadingStats ? '...' : `$${stats?.revenueThisMonth ?? 0}`}
                </p>
              </div>
            </div>
          )}


        </div>
      </main>
    </div>
  );
}
