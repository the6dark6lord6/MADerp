import { db } from '@/lib/db';
import { incident, incidentProposal } from '@/db/schema';
import { and, eq, inArray } from 'drizzle-orm';
import type { Session } from '@/lib/auth';

const PRIVILEGED_ROLES = new Set(['admin', 'superadmin', 'dispatcher']);

export class IncidentNotFoundError extends Error {
  constructor() {
    super('Incident not found');
    this.name = 'IncidentNotFoundError';
  }
}

export class IncidentForbiddenError extends Error {
  constructor() {
    super('Forbidden');
    this.name = 'IncidentForbiddenError';
  }
}

interface IncidentAccessOptions {
  allowUnassigned?: boolean;
  allowProposalAccess?: boolean;
}

export async function assertIncidentAccess(
  incidentId: string,
  session: Session,
  options: IncidentAccessOptions = {}
) {
  const [record] = await db
    .select()
    .from(incident)
    .where(eq(incident.id, incidentId))
    .limit(1);

  if (!record) {
    throw new IncidentNotFoundError();
  }

  const isPrivileged = PRIVILEGED_ROLES.has(session.user.role);
  const isAssignedToUser =
    record.assignedTechId !== null &&
    record.assignedTechId === session.user.id;

  if (!record.assignedTechId && !isPrivileged) {
    if (options.allowUnassigned) {
      return record;
    }

    if (options.allowProposalAccess) {
      const [proposal] = await db
        .select()
        .from(incidentProposal)
        .where(
          and(
            eq(incidentProposal.incidentId, incidentId),
            eq(incidentProposal.techId, session.user.id),
            inArray(incidentProposal.status, ['pending', 'accepted']),
          ),
        )
        .limit(1);

      if (proposal) {
        return record;
      }
    }

    throw new IncidentForbiddenError();
  }

  if (!isAssignedToUser && !isPrivileged) {
    throw new IncidentForbiddenError();
  }

  return record;
}
