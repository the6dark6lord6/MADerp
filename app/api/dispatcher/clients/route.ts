import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { client } from '@/db/schema';
import { desc, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';

const CLIENT_ROLES = new Set(['dispatcher', 'admin', 'superadmin', 'accounting']);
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

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertClientRole(session.user.role);
    await ensureClientProposalTable();

    const clients = await db
      .select({
        id: client.id,
        name: client.name,
        phone: client.phone,
        email: client.email,
        address: client.address,
        contactName: client.contactName,
        contactPhone: client.contactPhone,
        billingMethod: client.billingMethod,
        depositRequired: client.depositRequired,
        notes: client.notes,
        updatedAt: client.updatedAt,
      })
      .from(client)
      .orderBy(desc(client.updatedAt));

    return NextResponse.json({ success: true, clients });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('List clients error:', error);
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
      return NextResponse.json({ error: 'Format JSON invalide' }, { status: 400 });
    }

    const name = normalizeString((body as any).name);
    if (!name) {
      return NextResponse.json({ error: 'Nom client requis' }, { status: 422 });
    }

    const phone = normalizeString((body as any).phone);
    const email = normalizeString((body as any).email);
    const address = normalizeString((body as any).address);
    const contactName = normalizeString((body as any).contactName);
    const contactPhone = normalizeString((body as any).contactPhone);
    const billingMethod = normalizeString((body as any).billingMethod) || 'email';
    const notes = normalizeString((body as any).notes);

    const depositRequired =
      DEPOSIT_ROLES.has(session.user.role) && typeof (body as any).depositRequired === 'boolean'
        ? Boolean((body as any).depositRequired)
        : true;

    const clientId = nanoid();
    const now = new Date();

    await db.insert(client).values({
      id: clientId,
      name,
      phone: phone || null,
      email: email || null,
      address: address || null,
      contactName: contactName || null,
      contactPhone: contactPhone || null,
      billingMethod,
      depositRequired,
      notes: notes || null,
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json({ success: true, clientId });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Create client error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
