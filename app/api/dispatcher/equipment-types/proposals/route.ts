import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { equipmentType, equipmentTypeProposal } from '@/db/schema';
import { desc, eq, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';

const EQUIPMENT_ROLES = new Set(['dispatcher', 'admin', 'superadmin', 'accounting']);
const REVIEW_ROLES = new Set(['admin', 'superadmin']);

function assertRole(role: string) {
  if (!EQUIPMENT_ROLES.has(role)) {
    throw new Error('forbidden');
  }
}

async function ensureTypeTables() {
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS equipment_type (
      id text PRIMARY KEY NOT NULL,
      name text NOT NULL,
      mobility text NOT NULL DEFAULT 'mobile',
      active integer NOT NULL DEFAULT (1),
      createdAt integer NOT NULL DEFAULT (unixepoch()),
      updatedAt integer NOT NULL DEFAULT (unixepoch())
    );
  `);
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS equipment_type_proposal (
      id text PRIMARY KEY NOT NULL,
      name text NOT NULL,
      mobility text NOT NULL DEFAULT 'mobile',
      status text NOT NULL DEFAULT 'pending',
      note text,
      created_by text,
      reviewed_by text,
      reviewed_at integer,
      createdAt integer NOT NULL DEFAULT (unixepoch()),
      updatedAt integer NOT NULL DEFAULT (unixepoch())
    );
  `);
}

function normalize(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertRole(session.user.role);
    await ensureTypeTables();

    const status = normalize(request.nextUrl.searchParams.get('status') || 'pending');

    const base = db
      .select({
        id: equipmentTypeProposal.id,
        name: equipmentTypeProposal.name,
        mobility: equipmentTypeProposal.mobility,
        status: equipmentTypeProposal.status,
        note: equipmentTypeProposal.note,
        createdAt: equipmentTypeProposal.createdAt,
        updatedAt: equipmentTypeProposal.updatedAt,
        reviewedAt: equipmentTypeProposal.reviewedAt,
        createdBy: equipmentTypeProposal.createdBy,
        reviewedBy: equipmentTypeProposal.reviewedBy,
      })
      .from(equipmentTypeProposal);

    const proposals = await (status ? base.where(eq(equipmentTypeProposal.status, status as any)) : base)
      .orderBy(desc(equipmentTypeProposal.createdAt))
      .limit(50);

    return NextResponse.json({ success: true, proposals });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('List equipment type proposals error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireSession(request);
    if (!REVIEW_ROLES.has(session.user.role)) {
      return NextResponse.json({ error: 'Action réservée aux admin' }, { status: 403 });
    }
    await ensureTypeTables();

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Corps invalide' }, { status: 400 });
    }

    const proposalId = normalize((body as any).proposalId);
    const action = normalize((body as any).action).toLowerCase();
    if (!proposalId || !['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'proposalId et action (approve/reject) requis' }, { status: 422 });
    }

    const [proposal] = await db
      .select()
      .from(equipmentTypeProposal)
      .where(eq(equipmentTypeProposal.id, proposalId))
      .limit(1);

    if (!proposal) {
      return NextResponse.json({ error: 'Proposition introuvable' }, { status: 404 });
    }
    if (proposal.status !== 'pending') {
      return NextResponse.json({ error: 'Déjà traité' }, { status: 400 });
    }

    if (action === 'reject') {
      await db
        .update(equipmentTypeProposal)
        .set({
          status: 'rejected',
          reviewedBy: session.user.id,
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(equipmentTypeProposal.id, proposalId));
      return NextResponse.json({ success: true, decision: 'rejected' });
    }

    // Approve -> create type if not exists, mark proposal
    const typeId = nanoid();
    await db.insert(equipmentType).values({
      id: typeId,
      name: proposal.name,
      mobility: proposal.mobility as any,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await db
      .update(equipmentTypeProposal)
      .set({
        status: 'approved',
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(equipmentTypeProposal.id, proposalId));

    return NextResponse.json({ success: true, decision: 'approved', typeId });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Review equipment type proposal error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
