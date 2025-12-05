export interface StatusMeta {
  label: string;
  textClass: string;
  bgClass: string;
}

const STATUS_META: Record<string, StatusMeta> = {
  pending_acceptance: {
    label: 'A affecter',
    textClass: 'text-amber-700',
    bgClass: 'bg-amber-100',
  },
  assigned: {
    label: 'Assigne',
    textClass: 'text-blue-700',
    bgClass: 'bg-blue-100',
  },
  in_progress: {
    label: 'En cours',
    textClass: 'text-green-700',
    bgClass: 'bg-green-100',
  },
  completed: {
    label: 'Cloture',
    textClass: 'text-slate-700',
    bgClass: 'bg-slate-200',
  },
  cancelled: {
    label: 'Annule',
    textClass: 'text-red-700',
    bgClass: 'bg-red-100',
  },
};

export function getStatusMeta(status: string): StatusMeta {
  return (
    STATUS_META[status] || {
      label: status || 'Inconnu',
      textClass: 'text-slate-700',
      bgClass: 'bg-slate-200',
    }
  );
}
