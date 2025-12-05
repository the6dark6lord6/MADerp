import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { client, clientUpdateProposal } from '@/db/schema';
import { desc, eq, sql } from 'drizzle-orm';

const CLIENT_ROLES = new Set(['dispatcher', 'admin', 'superadmin', 'accounting']);
const DIRECT_UPDATE_ROLES = new Set(['admin', 'superadmin', 'accounting']);
const DEPOSIT_ROLES = new Set(['admin', 'superadmin', 'accounting']);

function assertClientRole(role: string) {
  if (!CLIENT_ROLES.has(role)) {
    throw new Error('forbidden');
  }
}

function normalizeString(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim();
}

async function ensureClientProposalTable() {
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS client_update_proposal (
      id text PRIMARY KEY NOT NULL,
      client_id text NOT NULL,
      status text NOT NULL DEFAULT 'pending',
      payload text NOT NULL DEFAULT '{}',
      note text,
      created_by text,
      reviewed_by text,
      reviewed_at integer,
      createdAt integer DEFAULT (unixepoch()) NOT NULL,
      updatedAt integer DEFAULT (unixepoch()) NOT NULL
    );
  `);
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    assertClientRole(session.user.role);
    await ensureClientProposalTable();

    const { id } = await params;

    const [clientRow] = await db
      .select()
      .from(client)
      .where(eq(client.id, id))
      .limit(1);

    if (!clientRow) {
      return NextResponse.json({ error: 'Client introuvable' }, { status: 404 });
    }

    const proposals = await db
      .select({
        id: clientUpdateProposal.id,
        clientId: clientUpdateProposal.clientId,
        status: clientUpdateProposal.status,
        payload: clientUpdateProposal.payload,
        note: clientUpdateProposal.note,
        createdAt: clientUpdateProposal.createdAt,
        updatedAt: clientUpdateProposal.updatedAt,
        reviewedAt: clientUpdateProposal.reviewedAt,
        createdBy: clientUpdateProposal.createdBy,
        reviewedBy: clientUpdateProposal.reviewedBy,
      })
      .from(clientUpdateProposal)
      .where(eq(clientUpdateProposal.clientId, id))
      .orderBy(desc(clientUpdateProposal.createdAt))
      .limit(25);

    return NextResponse.json({
      success: true,
      client: clientRow,
      proposals,
    });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Get client error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    if (!DIRECT_UPDATE_ROLES.has(session.user.role)) {
      return NextResponse.json(
        { error: 'Mise à jour directe réservée aux admin/compta. Soumettez une proposition.' },
        { status: 403 },
      );
    }
    await ensureClientProposalTable();

    const { id } = await params;

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Corps invalide' }, { status: 400 });
    }

    const updates: Partial<typeof client.$inferInsert> = {};
    const allowedFields: Array<keyof typeof updates> = [
      'name',
      'phone',
      'email',
      'address',
      'contactName',
      'contactPhone',
      'billingMethod',
      'notes',
    ];

    for (const key of allowedFields) {
      const raw = (body as any)[key];
      if (typeof raw === 'undefined') continue;
      const value = normalizeString(raw);
      (updates as any)[key] = value || null;
    }

    if (typeof (body as any).depositRequired !== 'undefined') {
      if (!DEPOSIT_ROLES.has(session.user.role)) {
        return NextResponse.json(
          { error: 'Depot requis modifiable uniquement par admin/compta' },
          { status: 403 },
        );
      }
      updates.depositRequired = Boolean((body as any).depositRequired);
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: true, updated: false });
    }

    updates.updatedAt = new Date();

    const result = await db.update(client).set(updates).where(eq(client.id, id)).returning({ id: client.id });
    if (!result.length) {
      return NextResponse.json({ error: 'Client introuvable' }, { status: 404 });
    }

    return NextResponse.json({ success: true, updated: true });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Update client error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
