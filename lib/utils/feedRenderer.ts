import type { FeedEntry } from '@/lib/hooks/useIncidentFeed';

export type ViewerRole = 'tech' | 'dispatcher' | 'admin' | 'client';

type RoleTemplate = Partial<Record<ViewerRole | 'any', string>>;

const stateTemplates: Record<string, RoleTemplate> = {
  ASSIGNED: {
    dispatcher: "L'incident est assigné à {{tech}}.",
    admin: "Incident assigné à {{tech}}.",
    tech: "Tu as été assigné à cet incident.",
    client: 'Un technicien a été désigné pour votre incident.',
    any: 'Incident assigné.',
  },
  PENDING_ACCEPTANCE: {
    dispatcher: 'En attente d’acceptation par {{tech}}.',
    admin: 'En attente d’acceptation du technicien.',
    tech: 'Merci de confirmer la prise en charge.',
    client: 'Un technicien a reçu votre demande, confirmation en cours.',
    any: 'En attente d’acceptation.',
  },
  TRAVELING_TO_SITE: {
    dispatcher: '{{tech}} est en route vers le lieu de l’incident.',
    admin: '{{tech}} est en déplacement vers le site.',
    tech: 'Tu es en route vers le site.',
    client: 'Votre technicien {{tech}} est en route vers vous.',
    any: 'Départ vers le site.',
  },
  ARRIVED: {
    dispatcher: '{{tech}} est arrivé sur le site.',
    admin: '{{tech}} est sur place.',
    tech: 'Tu es arrivé sur le site.',
    client: 'Votre technicien est arrivé sur place.',
    any: 'Arrivée sur site.',
  },
  ASSESSING: {
    dispatcher: '{{tech}} démarre l’évaluation sur place.',
    admin: 'Évaluation en cours.',
    tech: 'Évaluation initiale en cours.',
    client: 'Le technicien évalue la situation.',
    any: 'Phase d’évaluation en cours.',
  },
  DIAGNOSING: {
    dispatcher: '{{tech}} travaille au diagnostic.',
    admin: 'Diagnostic en cours.',
    tech: 'Diagnostic en cours.',
    client: 'Le technicien analyse la panne.',
    any: 'Diagnostic en cours.',
  },
  REPAIRING: {
    dispatcher: '{{tech}} procède à la réparation.',
    admin: 'Réparation en cours.',
    tech: 'Réparation en cours.',
    client: 'Le technicien effectue la réparation.',
    any: 'Réparation en cours.',
  },
  FINALIZING: {
    dispatcher: '{{tech}} finalise l’intervention.',
    admin: 'Finalisation en cours.',
    tech: 'Finalisation et vérifications en cours.',
    client: 'Le technicien finalise l’intervention.',
    any: 'Finalisation en cours.',
  },
  TRAVELING_TO_BASE: {
    dispatcher: '{{tech}} est en route vers le point de service.',
    admin: '{{tech}} retourne au point de service.',
    tech: 'Retour vers le point de service.',
    client: 'Le technicien a quitté le site.',
    any: 'Retour en cours.',
  },
  COMPLETED: {
    dispatcher: 'Intervention complétée par {{tech}}.',
    admin: 'Incident complété.',
    tech: 'Intervention complétée.',
    client: 'Intervention complétée. Merci de votre confiance.',
    any: 'Intervention complétée.',
  },
  CANCELLED: {
    dispatcher: 'Incident annulé.',
    admin: 'Incident annulé.',
    tech: 'Incident annulé.',
    client: 'Intervention annulée.',
    any: 'Incident annulé.',
  },
};

function formatTemplate(template: string, vars: Record<string, string | null | undefined>) {
  return template.replace(/{{\s*(\w+)\s*}}/g, (_, key) => {
    const value = vars[key];
    return value ?? '';
  });
}

function pickStateTemplate(state: string | undefined, viewerRole: ViewerRole) {
  if (!state) return null;
  const key = state.toUpperCase();
  const tpl = stateTemplates[key];
  if (!tpl) return null;
  return tpl[viewerRole] || tpl.any || null;
}

export function renderFriendlyText(entry: FeedEntry, viewerRole: ViewerRole): string | null {
  if (entry.entryType === 'state_change') {
    const toState =
      (entry.contentJson && (entry.contentJson.toState || entry.contentJson.state || entry.contentJson.to)) ||
      null;
    const template = pickStateTemplate(toState ?? undefined, viewerRole);
    if (template) {
      return formatTemplate(template, {
        tech: entry.authorName || 'le technicien',
      });
    }
    // Sans template, on laisse uniquement les badges from/to affichés dans l'UI.
    return null;
  }

  if (entry.entryType === 'system_alert') {
    return entry.contentText || 'Alerte système';
  }

  // Pour media sans texte explicite
  if (entry.entryType === 'media' && !entry.contentText) {
    return entry.attachments?.length === 1
      ? 'Nouveau média ajouté'
      : `${entry.attachments?.length || 0} médias ajoutés`;
  }

  return entry.contentText || null;
}
