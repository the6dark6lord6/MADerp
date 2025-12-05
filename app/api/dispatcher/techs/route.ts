import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { user } from '@/db/schema';
import { inArray } from 'drizzle-orm';

const DISPATCH_ROLES = new Set(['dispatcher', 'admin', 'superadmin']);

function assertDispatcher(role: string) {
  if (!DISPATCH_ROLES.has(role)) {
    throw new Error('forbidden');
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertDispatcher(session.user.role);

    const techs = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        active: user.active,
        role: user.role,
        branchId: user.branchId,
      })
      .from(user)
      .where(inArray(user.role, ['tech', 'superadmin']))
      .orderBy(user.name);

    return NextResponse.json({
      success: true,
      techs,
    });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Dispatcher tech list error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
