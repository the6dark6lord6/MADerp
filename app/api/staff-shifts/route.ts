import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { branch, staffShift, user } from '@/db/schema';
import { and, asc, eq, gte, lte } from 'drizzle-orm';

const MANAGER_ROLES = new Set(['dispatcher', 'admin', 'superadmin']);

function requireManagerRole(role: string) {
  if (!MANAGER_ROLES.has(role)) {
    throw new Error('forbidden');
  }
}

function parseDate(value: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    requireManagerRole(session.user.role);
    const url = new URL(request.url);
    const searchParams = url.searchParams;
    const branchId = searchParams.get('branchId');
    const from = parseDate(searchParams.get('from'));
    const to = parseDate(searchParams.get('to'));

    const filters = [] as any[];

    if (branchId) {
      filters.push(eq(staffShift.branchId, branchId));
    } else if (session.user.branchId) {
      filters.push(eq(staffShift.branchId, session.user.branchId));
    }

    if (from) {
      filters.push(gte(staffShift.endTime, from));
    }

    if (to) {
      filters.push(lte(staffShift.startTime, to));
    }

    const whereClause = filters.length > 0 ? and(...filters) : undefined;

    const shifts = await db
      .select({
        id: staffShift.id,
        branchId: staffShift.branchId,
        userId: staffShift.userId,
        role: staffShift.role,
        shiftType: staffShift.shiftType,
        startTime: staffShift.startTime,
        endTime: staffShift.endTime,
        timezone: staffShift.timezone,
        notes: staffShift.notes,
        userName: user.name,
        userEmail: user.email,
        branchName: branch.name,
      })
      .from(staffShift)
      .leftJoin(user, eq(staffShift.userId, user.id))
      .leftJoin(branch, eq(staffShift.branchId, branch.id))
      .where(whereClause)
      .orderBy(asc(staffShift.startTime));

    return NextResponse.json({ success: true, shifts });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Staff shift GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);
    requireManagerRole(session.user.role);

    const body = await request.json();
    const {
      branchId,
      userId,
      role,
      shiftType,
      startTime,
      endTime,
      timezone,
      notes,
    } = body;

    if (!branchId || typeof branchId !== 'string') {
      return NextResponse.json({ error: 'branchId requis' }, { status: 400 });
    }
    if (!startTime || !endTime) {
      return NextResponse.json({ error: 'startTime/endTime requis' }, { status: 400 });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return NextResponse.json({ error: 'Dates invalides' }, { status: 400 });
    }
    if (end <= start) {
      return NextResponse.json({ error: 'La fin doit être après le début' }, { status: 400 });
    }

    const id = crypto.randomUUID();
    await db.insert(staffShift).values({
      id,
      branchId,
      userId: typeof userId === 'string' ? userId : null,
      role: role ?? 'tech',
      shiftType: shiftType ?? null,
      startTime: start,
      endTime: end,
      timezone: timezone ?? 'America/Montreal',
      notes: typeof notes === 'string' ? notes : null,
    });

    return NextResponse.json({ success: true, id });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Staff shift POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
