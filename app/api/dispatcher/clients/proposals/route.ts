import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { client, clientUpdateProposal } from '@/db/schema';
import { desc, eq, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';

const CLIENT_ROLES = new Set(['dispatcher', 'admin', 'superadmin', 'accounting']);
const REVIEW_ROLES = new Set(['admin', 'superadmin', 'accounting']);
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

function sanitizePayload(payload: any) {
  const allowed = ['name', 'phone', 'email', 'address', 'contactName', 'contactPhone', 'billingMethod', 'notes', 'depositRequired'] as const;
  const out: Record<string, any> = {};
  for (const key of allowed) {
    if (typeof payload[key] === 'undefined') continue;
    if (key === 'depositRequired') {
      out[key] = Boolean(payload[key]);
    } else {
      const value = normalizeString(payload[key]);
      out[key] = value || null;
    }
  }
  return out;
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertClientRole(session.user.role);
    await ensureClientProposalTable();

    const status = (request.nextUrl.searchParams.get('status') || 'pending').trim();

    const baseSelect = db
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
        clientName: client.name,
        clientDepositRequired: client.depositRequired,
      })
      .from(clientUpdateProposal)
      .leftJoin(client, eq(client.id, clientUpdateProposal.clientId));

    const proposals = await (status
      ? baseSelect.where(eq(clientUpdateProposal.status, status as any))
      : baseSelect
    )
      .orderBy(desc(clientUpdateProposal.createdAt))
      .limit(50);

    return NextResponse.json({ success: true, proposals });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('List client proposals error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertClientRole(session.user.role);
    await ensureClientProposalTable();

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Corps invalide' }, { status: 400 });
    }

    const clientId = normalizeString((body as any).clientId);
    if (!clientId) {
      return NextResponse.json({ error: 'clientId requis' }, { status: 422 });
    }

    const [clientRow] = await db.select({ id: client.id }).from(client).where(eq(client.id, clientId)).limit(1);
    if (!clientRow) {
      return NextResponse.json({ error: 'Client introuvable' }, { status: 404 });
    }

    const payload = sanitizePayload((body as any).payload || {});
    if (!Object.keys(payload).length) {
      return NextResponse.json({ error: 'Aucune modification proposée' }, { status: 422 });
    }

    const proposalId = nanoid();
    const now = new Date();

    await db.insert(clientUpdateProposal).values({
      id: proposalId,
      clientId,
      status: 'pending',
      payload,
      note: normalizeString((body as any).note) || null,
      createdBy: session.user.id,
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json({ success: true, proposalId });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Create client proposal error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireSession(request);
    if (!REVIEW_ROLES.has(session.user.role)) {
      return NextResponse.json({ error: 'Action réservée aux admin/compta' }, { status: 403 });
    }
    await ensureClientProposalTable();

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Corps invalide' }, { status: 400 });
    }

    const proposalId = normalizeString((body as any).proposalId);
    const action = normalizeString((body as any).action).toLowerCase();
    if (!proposalId || !['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'proposalId et action (approve/reject) requis' }, { status: 422 });
    }

    const [proposal] = await db
      .select()
      .from(clientUpdateProposal)
      .where(eq(clientUpdateProposal.id, proposalId))
      .limit(1);

    if (!proposal) {
      return NextResponse.json({ error: 'Proposition introuvable' }, { status: 404 });
    }
    if (proposal.status !== 'pending') {
      return NextResponse.json({ error: 'Proposition déjà traitée' }, { status: 400 });
    }

    if (action === 'reject') {
      await db
        .update(clientUpdateProposal)
        .set({
          status: 'rejected',
          reviewedBy: session.user.id,
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(clientUpdateProposal.id, proposalId));

      return NextResponse.json({ success: true, decision: 'rejected' });
    }

    // Approve: apply payload to client then mark proposal approved
    const updates = sanitizePayload(proposal.payload || {});
    if (typeof updates.depositRequired !== 'undefined' && !DEPOSIT_ROLES.has(session.user.role)) {
      delete updates.depositRequired;
    }
    updates.updatedAt = new Date();

    await db.update(client).set(updates as any).where(eq(client.id, proposal.clientId));

    await db
      .update(clientUpdateProposal)
      .set({
        status: 'approved',
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(clientUpdateProposal.id, proposalId));

    return NextResponse.json({ success: true, decision: 'approved' });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Review client proposal error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
