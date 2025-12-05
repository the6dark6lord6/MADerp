import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { servicePoint } from '@/db/schema';
import { eq } from 'drizzle-orm';

const ALLOWED_ROLES = new Set(['dispatcher', 'admin', 'superadmin', 'tech']);

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    if (!ALLOWED_ROLES.has(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const points = await db
      .select({
        id: servicePoint.id,
        name: servicePoint.name,
        lat: servicePoint.lat,
        lng: servicePoint.lng,
        branchId: servicePoint.branchId,
      })
      .from(servicePoint)
      .where(eq(servicePoint.active, true));

    return NextResponse.json({
      success: true,
      servicePoints: points,
    });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Error fetching dispatcher service points:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

