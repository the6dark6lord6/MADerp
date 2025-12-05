import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { incident, client } from '@/db/schema';
import { and, eq, sql } from 'drizzle-orm';
import { logIncidentFeedEntry } from '@/lib/services/incident-feed';

const DISPATCH_ROLES = new Set(['dispatcher', 'admin', 'superadmin']);

function assertDispatcher(role: string) {
  if (!DISPATCH_ROLES.has(role)) {
    throw new Error('forbidden');
  }
}

function mapAuthorRole(role: string): 'dispatcher' | 'admin' {
  return role === 'dispatcher' ? 'dispatcher' : 'admin';
}

function normalizeString(value: unknown) {
  if (typeof value !== 'string') return '';
  return value.trim();
}

function isValidEmail(value: string) {
  if (!value) return true;
  return /\S+@\S+\.\S+/.test(value);
}

type EditableIncidentFields = {
  clientCompany?: string;
  clientPhone?: string;
  clientEmail?: string;
  problemNature?: string;
  locationAddress?: string;
  onsiteContactName?: string;
  onsiteContactPhone?: string;
  responsibleName?: string;
  responsiblePhone?: string;
  billingMethod?: 'email' | 'sms' | 'portal' | 'other';
  depositRequired?: boolean;
};

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    assertDispatcher(session.user.role);

    const { id: incidentId } = await params;
    const body = (await request.json().catch(() => null)) as EditableIncidentFields | null;

    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Corps de requete invalide.' }, { status: 400 });
    }

    const [existing] = await db
      .select()
      .from(incident)
      .where(and(eq(incident.id, incidentId), sql`${incident.deletedAt} IS NULL`))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: 'Incident introuvable' }, { status: 404 });
    }
    const [existingClient] =
      existing.clientId
        ? await db
            .select({
              id: client.id,
              billingMethod: client.billingMethod,
              depositRequired: client.depositRequired,
            })
            .from(client)
            .where(eq(client.id, existing.clientId))
            .limit(1)
        : [];

    const fieldConfig: Record<
      keyof EditableIncidentFields,
      { label: string; required: boolean; target: 'incident' | 'client' }
    > = {
      clientCompany: { label: 'Client', required: true, target: 'incident' },
      clientPhone: { label: 'Telephone client', required: true, target: 'incident' },
      clientEmail: { label: 'Courriel client', required: false, target: 'incident' },
      problemNature: { label: 'Nature du probleme', required: true, target: 'incident' },
      locationAddress: { label: 'Adresse', required: true, target: 'incident' },
      onsiteContactName: { label: 'Contact sur site', required: true, target: 'incident' },
      onsiteContactPhone: { label: 'Telephone sur site', required: true, target: 'incident' },
      responsibleName: { label: 'Responsable / facturation', required: true, target: 'incident' },
      responsiblePhone: { label: 'Telephone responsable', required: true, target: 'incident' },
      billingMethod: { label: 'Methode de facturation', required: false, target: 'client' },
      depositRequired: { label: 'Depot requis', required: false, target: 'client' },
    };

    const providedKeys = Object.keys(body) as Array<keyof EditableIncidentFields>;
    const updatesIncident: Partial<typeof incident.$inferInsert> = {};
    const updatesClient: Partial<typeof client.$inferInsert> = {};
    const changedFields: string[] = [];
    const errors: string[] = [];

    for (const key of providedKeys) {
      if (!(key in fieldConfig)) {
        continue;
      }
      const { label, required, target } = fieldConfig[key];
      const rawValue = body[key];
      const value = typeof rawValue === 'string' ? normalizeString(rawValue) : rawValue;

      if (required && !value) {
        errors.push(`${label} requis`);
        continue;
      }
      if (key === 'clientEmail' && value && !isValidEmail(value)) {
        errors.push('Courriel invalide');
        continue;
      }

      if (key === 'billingMethod' && value) {
        const allowed = ['email', 'sms', 'portal', 'other'];
        if (!allowed.includes(String(value))) {
          errors.push('Methode de facturation invalide');
          continue;
        }
      }
      if (key === 'depositRequired') {
        const allowedRole = session.user.role === 'admin' || session.user.role === 'superadmin';
        if (!allowedRole) {
          errors.push('Depot requis modifiable uniquement par un admin');
          continue;
        }
      }

      const current =
        target === 'incident'
          ? (existing as Record<string, any>)[key] ?? ''
          : undefined;

      if (target === 'incident') {
        if (value !== current) {
          (updatesIncident as Record<string, any>)[key] = value;
          changedFields.push(label);
        }
      } else if (existing.clientId) {
        const currentClientVal = (existingClient as Record<string, any> | undefined)?.[key] ?? null;
        if (value !== currentClientVal) {
          (updatesClient as Record<string, any>)[key] = value;
          changedFields.push(label);
        }
      }
    }

    if (errors.length) {
      return NextResponse.json({ error: 'Validation echouee', details: errors }, { status: 422 });
    }

    if (!Object.keys(updatesIncident).length && !Object.keys(updatesClient).length) {
      return NextResponse.json({ success: true, updated: false });
    }

    const now = new Date();
    if (Object.keys(updatesIncident).length) {
      updatesIncident.updatedAt = now;
      await db.update(incident).set(updatesIncident).where(eq(incident.id, incidentId));
    }

    if (Object.keys(updatesClient).length && existing.clientId) {
      updatesClient.updatedAt = now;
      await db.update(client).set(updatesClient).where(eq(client.id, existing.clientId));
    }

    await logIncidentFeedEntry({
      incidentId,
      authorId: session.user.id,
      authorRole: mapAuthorRole(session.user.role),
      entryType: 'note',
      contentText: `Fiche mise a jour (${changedFields.join(', ')})`,
      visibility: ['tech', 'dispatcher', 'admin'],
      contentJson: { updated: changedFields },
    });

    return NextResponse.json({
      success: true,
      updated: true,
      updatedFields: changedFields,
    });
  } catch (error: any) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Dispatcher incident update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
