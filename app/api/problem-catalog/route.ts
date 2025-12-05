import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { problemCatalog } from '@/db/schema';
import { eq, asc } from 'drizzle-orm';
import { nanoid } from 'nanoid';

type CatalogInsert = {
  type_bris: string;
  description: string;
  repair?: string;
  temps_h: number;
  bom?: string[];
  priorite?: number;
};

export async function GET() {
  const rows = await db
    .select()
    .from(problemCatalog)
    .where(eq(problemCatalog.active, true))
    .orderBy(asc(problemCatalog.priorite), asc(problemCatalog.typeBris));

  const data = rows.map((r) => ({
    id: r.id,
    type_bris: r.typeBris,
    description: r.description,
    repair: r.repair,
    temps_h: r.tempsHeures,
    bom: r.bom ?? [],
    priorite: r.priorite ?? null,
  }));

  return NextResponse.json({ problems: data });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CatalogInsert;
    if (!body.type_bris?.trim() || !body.description?.trim()) {
      return NextResponse.json({ error: 'type_bris et description requis' }, { status: 400 });
    }
    if (typeof body.temps_h !== 'number' || body.temps_h <= 0) {
      return NextResponse.json({ error: 'temps_h doit être un nombre positif' }, { status: 400 });
    }

    const id = nanoid();
    await db.insert(problemCatalog).values({
      id,
      typeBris: body.type_bris.trim(),
      description: body.description.trim(),
      repair: body.repair?.trim() || null,
      tempsHeures: body.temps_h,
      bom: body.bom ?? [],
      priorite: body.priorite ?? null,
      active: true,
    });

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error('Problem catalog POST error', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
