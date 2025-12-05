import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { incidentProblem, incident, equipment, problemCatalog } from '@/db/schema';
import { desc, eq, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';

const ROLES = new Set(['dispatcher', 'admin', 'superadmin', 'accounting']);

function assertRole(role: string) {
  if (!ROLES.has(role)) {
    throw new Error('forbidden');
  }
}

async function ensureTable() {
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS incident_problem (
      id text PRIMARY KEY NOT NULL,
      incident_id text NOT NULL,
      equipment_id text,
      problem_catalog_id text,
      type_bris text,
      description text,
      createdAt integer NOT NULL DEFAULT (unixepoch())
    );
  `);
}

function normalize(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    assertRole(session.user.role);
    await ensureTable();
    const { id } = await params;

    const problems = await db
      .select({
        id: incidentProblem.id,
        incidentId: incidentProblem.incidentId,
        equipmentId: incidentProblem.equipmentId,
        problemCatalogId: incidentProblem.problemCatalogId,
        typeBris: incidentProblem.typeBris,
        description: incidentProblem.description,
        createdAt: incidentProblem.createdAt,
      })
      .from(incidentProblem)
      .where(eq(incidentProblem.incidentId, id))
      .orderBy(desc(incidentProblem.createdAt));

    return NextResponse.json({ success: true, problems });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('List incident problems error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    assertRole(session.user.role);
    await ensureTable();

    const { id: incidentId } = await params;
    const [inc] = await db.select({ id: incident.id }).from(incident).where(eq(incident.id, incidentId)).limit(1);
    if (!inc) {
      return NextResponse.json({ error: 'Incident introuvable' }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Corps invalide' }, { status: 400 });
    }

    const equipmentId = normalize((body as any).equipmentId);
    if (equipmentId) {
      const [eqRow] = await db.select({ id: equipment.id }).from(equipment).where(eq(equipment.id, equipmentId)).limit(1);
      if (!eqRow) {
        return NextResponse.json({ error: 'Équipement introuvable' }, { status: 404 });
      }
    }

    const problemCatalogId = normalize((body as any).problemCatalogId);
    if (problemCatalogId) {
      const [pRow] = await db.select({ id: problemCatalog.id }).from(problemCatalog).where(eq(problemCatalog.id, problemCatalogId)).limit(1);
      if (!pRow) {
        return NextResponse.json({ error: 'Bris catalogue introuvable' }, { status: 404 });
      }
    }

    const typeBris = normalize((body as any).typeBris) || null;
    const description = normalize((body as any).description) || null;
    if (!typeBris && !description) {
      return NextResponse.json({ error: 'typeBris ou description requis' }, { status: 422 });
    }

    const id = nanoid();
    await db.insert(incidentProblem).values({
      id,
      incidentId,
      equipmentId: equipmentId || null,
      problemCatalogId: problemCatalogId || null,
      typeBris,
      description,
      createdAt: new Date(),
    });

    return NextResponse.json({ success: true, problemId: id });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Create incident problem error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
