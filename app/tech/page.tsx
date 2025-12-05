/**
 * Page Liste Interventions Tech
 * 
 * Liste les interventions actives du tech connecté
 */

import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { incident, incidentProposal } from '@/db/schema';
import { eq, and, or, inArray, sql } from 'drizzle-orm';
import Link from 'next/link';
import { RoleTabs } from '@/components/layout/RoleTabs';
import DeleteInterventionButton from './DeleteInterventionButton';
import { isPoolState, type InterventionState } from '@/lib/services/intervention-state-machine';
import { InterventionView } from '@/components/intervention/InterventionView';

export default async function TechPage() {
  // Get session
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect('/login');
  }

  const pendingProposals = await db
    .select({ incidentId: incidentProposal.incidentId })
    .from(incidentProposal)
    .where(
      and(
        eq(incidentProposal.techId, session.user.id),
        eq(incidentProposal.status, 'pending'),
      ),
    );

  const pendingIncidentIds = pendingProposals.map((proposal) => proposal.incidentId);
  const pendingSet = new Set(pendingIncidentIds);

  const incidentsQuery = db
    .select()
    .from(incident)
    .where(
      and(
        // Filter by tech assignment or pending proposals
        pendingIncidentIds.length > 0
          ? or(
              eq(incident.assignedTechId, session.user.id),
              inArray(incident.id, pendingIncidentIds),
            )
          : eq(incident.assignedTechId, session.user.id),
        // CRITICAL: Filter out deleted incidents
        sql`${incident.deletedAt} IS NULL`
      )
    )
    .orderBy(incident.createdAt);

  const activeIncidents = await incidentsQuery;

  const getStatusPriority = (status: string) => {
    switch (status) {
      case 'in_progress':
        return 0;
      case 'assigned':
        return 1;
      case 'completed':
        return 3;
      default:
        return 2;
    }
  };

  const prioritizedIncidents = activeIncidents.slice().sort((a, b) => {
    const aPending = pendingSet.has(a.id) && a.assignedTechId !== session.user.id;
    const bPending = pendingSet.has(b.id) && b.assignedTechId !== session.user.id;

    if (aPending !== bPending) {
      return aPending ? -1 : 1;
    }

    const priorityDiff = getStatusPriority(a.status) - getStatusPriority(b.status);
    if (priorityDiff !== 0) {
      return priorityDiff;
    }

    const aDate = new Date(a.createdAt).getTime();
    const bDate = new Date(b.createdAt).getTime();
    return bDate - aDate;
  });

  const primaryIncident = prioritizedIncidents[0] ?? null;
  const remainingIncidents = prioritizedIncidents.slice(1);

  const renderIncidentCard = (inc: typeof activeIncidents[number]) => {
    let state: InterventionState | 'UNKNOWN' = 'UNKNOWN';
    let poolProgress = 0;
    const awaitingAcceptance =
      pendingSet.has(inc.id) && inc.assignedTechId !== session.user.id;

    if (inc.stateContext) {
      try {
        const ctx = JSON.parse(inc.stateContext as string);
        const parsedState = ctx.state as InterventionState | undefined;
        state = parsedState || 'UNKNOWN';

        if (parsedState && isPoolState(parsedState) && ctx.poolStartTime && ctx.poolTotalMinutes) {
          const start = new Date(ctx.poolStartTime).getTime();
          const elapsed = (Date.now() - start) / 1000 / 60;
          poolProgress = Math.min(100, (elapsed / ctx.poolTotalMinutes) * 100);
        }
      } catch {
        // Ignore parse errors
      }
    } else if (awaitingAcceptance) {
      state = 'PENDING_ACCEPTANCE';
    }

    const stateLabel: Record<string, string> = {
      PENDING_ACCEPTANCE: '📨 À accepter',
      PREPARATION: '🧰 Préparation',
      TRAVELING_TO_SITE: '🚗 En route',
      ASSESSING: '📍 Arrivé',
      DIAGNOSING: '🧠 Diagnostic',
      REPAIRING: '🔧 Réparation',
      FINALIZING: '✅ Finalisation',
      TRAVELING_TO_BASE: '↩️ Retour',
      COMPLETED: '✓ Terminé',
      UNKNOWN: '?',
    };

    const stateColor: Record<string, string> = {
      PENDING_ACCEPTANCE: 'bg-slate-100 text-slate-700',
      PREPARATION: 'bg-slate-100 text-slate-700',
      TRAVELING_TO_SITE: 'bg-blue-100 text-blue-700',
      ASSESSING: 'bg-green-100 text-green-700',
      DIAGNOSING: 'bg-purple-100 text-purple-700',
      REPAIRING: 'bg-purple-100 text-purple-700',
      FINALIZING: 'bg-orange-100 text-orange-700',
      TRAVELING_TO_BASE: 'bg-blue-100 text-blue-700',
      COMPLETED: 'bg-slate-100 text-slate-700',
      UNKNOWN: 'bg-slate-100 text-slate-700',
    };

    const resolvedState = state === 'UNKNOWN' ? undefined : state;
    const poolPhaseActive = resolvedState ? isPoolState(resolvedState) : false;

    return (
      <div
        key={inc.id}
        className="relative bg-white rounded-lg border border-slate-200 p-4 hover:border-blue-300 hover:shadow-md transition-all"
      >
        {process.env.NODE_ENV === 'development' && (
          <div className="absolute top-2 right-2 z-10">
            <DeleteInterventionButton incidentId={inc.id} />
          </div>
        )}

        <Link href={`/intervention/${inc.id}`} className="block">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <h3 className="font-semibold text-slate-900 mb-1">
                {inc.clientCompany}
              </h3>
              <p className="text-sm text-slate-600">
                {inc.problemNature}
              </p>
            </div>
            <span className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ml-2 ${stateColor[state]}`}>
              {awaitingAcceptance ? '?? Proposition' : stateLabel[state]}
            </span>
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-600 mb-2">
            <span>📍</span>
            <span className="line-clamp-1">{inc.locationAddress}</span>
          </div>

          {poolPhaseActive && poolProgress > 0 && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-slate-600 mb-1">
                <span>Progression</span>
                <span>{poolProgress.toFixed(0)}%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    poolProgress >= 90 ? 'bg-orange-500' :
                    poolProgress >= 50 ? 'bg-yellow-500' :
                    'bg-blue-500'
                  }`}
                  style={{ width: `${Math.min(100, poolProgress)}%` }}
                />
              </div>
            </div>
          )}

          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <span>👤</span>
              <span>{inc.onsiteContactName}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <span>📞</span>
              <span>{inc.onsiteContactPhone}</span>
            </div>
          </div>

          <div className="mt-2 text-xs text-slate-500">
            Créé: {new Date(inc.createdAt).toLocaleString('fr-CA')}
          </div>
        </Link>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <RoleTabs role={session.user.role as 'tech' | 'dispatcher' | 'admin' | 'superadmin'} />
      <div className="mt-4" />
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
                {session.user.name} • {session.user.role}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/tech/interventions"
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              <span>📦 Nouvelle Vue</span>
              <span className="text-xs opacity-75">(Actives/Archives)</span>
            </Link>
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
              {session.user.name?.charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {!primaryIncident ? (
          <div className="bg-white rounded-lg border border-slate-200 p-8 text-center">
            <div className="text-slate-400 text-5xl mb-3">🔧</div>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">
              Aucune intervention active
            </h2>
            <p className="text-slate-600 text-sm">
              Vous serez notifié lorsqu'une nouvelle intervention vous sera assignée.
            </p>
          </div>
        ) : (
          <>
            <section className="space-y-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Intervention en cours
                </p>
                <h2 className="text-xl font-semibold text-slate-900">
                  {primaryIncident.clientCompany}
                </h2>
                <p className="text-sm text-slate-600">
                  {primaryIncident.problemNature}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <InterventionView incidentId={primaryIncident.id} techId={session.user.id} />
              </div>
            </section>

            {remainingIncidents.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Autres interventions
                    </p>
                    <p className="text-sm text-slate-600">
                      Ouvre une fiche secondaire si nécessaire.
                    </p>
                  </div>
                </div>
                {remainingIncidents.map((inc) => renderIncidentCard(inc))}
              </section>
            )}
          </>
        )}
      </div>

    </div>
  );
}
