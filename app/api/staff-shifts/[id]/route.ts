import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { staffShift } from '@/db/schema';
import { eq } from 'drizzle-orm';

const MANAGER_ROLES = new Set(['dispatcher', 'admin', 'superadmin']);

function ensureManager(role: string) {
  if (!MANAGER_ROLES.has(role)) {
    throw new Error('forbidden');
  }
}

function parseDate(value: unknown): Date | null {
  if (typeof value === 'string') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireSession(request);
    const { id } = await params;
    const [record] = await db
      .select()
      .from(staffShift)
      .where(eq(staffShift.id, id))
      .limit(1);

    if (!record) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, shift: record });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Staff shift GET one error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    ensureManager(session.user.role);
    const { id } = await params;
    const body = await request.json();
    const updates: Record<string, any> = {};

    if (typeof body.branchId === 'string') {
      updates.branchId = body.branchId;
    }
    if (typeof body.userId === 'string' || body.userId === null) {
      updates.userId = body.userId;
    }
    if (typeof body.role === 'string') {
      updates.role = body.role;
    }
    if (typeof body.shiftType === 'string' || body.shiftType === null) {
      updates.shiftType = body.shiftType;
    }
    if (typeof body.notes === 'string' || body.notes === null) {
      updates.notes = body.notes;
    }
    if (typeof body.timezone === 'string') {
      updates.timezone = body.timezone;
    }

    if (body.startTime) {
      const start = parseDate(body.startTime);
      if (!start) {
        return NextResponse.json({ error: 'startTime invalide' }, { status: 400 });
      }
      updates.startTime = start;
    }

    if (body.endTime) {
      const end = parseDate(body.endTime);
      if (!end) {
        return NextResponse.json({ error: 'endTime invalide' }, { status: 400 });
      }
      updates.endTime = end;
    }

    if (updates.startTime && updates.endTime && updates.endTime <= updates.startTime) {
      return NextResponse.json({ error: 'La fin doit être après le début' }, { status: 400 });
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'Aucune modification' }, { status: 400 });
    }

    const result = await db
      .update(staffShift)
      .set(updates)
      .where(eq(staffShift.id, id));

    if (result.rowsAffected === 0) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Staff shift PUT error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    ensureManager(session.user.role);
    const { id } = await params;
    const result = await db.delete(staffShift).where(eq(staffShift.id, id));
    if (result.rowsAffected === 0) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Staff shift DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
