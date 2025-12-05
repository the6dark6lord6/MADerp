import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { equipmentType, equipmentTypeProposal } from '@/db/schema';
import { desc, eq, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';

const EQUIPMENT_ROLES = new Set(['dispatcher', 'admin', 'superadmin', 'accounting']);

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

    const types = await db
      .select()
      .from(equipmentType)
      .orderBy(desc(equipmentType.updatedAt));
    return NextResponse.json({ success: true, types });
  } catch (error) {
    console.error('List equipment types error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertRole(session.user.role);
    await ensureTypeTables();

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Corps invalide' }, { status: 400 });
    }
    const name = normalize((body as any).name);
    const mobility = normalize((body as any).mobility) === 'fixed' ? 'fixed' : 'mobile';
    const note = normalize((body as any).note);
    if (!name) {
      return NextResponse.json({ error: 'Nom requis' }, { status: 422 });
    }

    const proposalId = nanoid();
    const now = new Date();

    await db.insert(equipmentTypeProposal).values({
      id: proposalId,
      name,
      mobility,
      status: 'pending',
      note: note || null,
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
    console.error('Create equipment type proposal error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
