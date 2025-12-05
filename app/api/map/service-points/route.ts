import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { servicePoint, branch } from '@/db/schema';
import { and, eq } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    const url = new URL(request.url);
    const branchId = url.searchParams.get('branchId');
    const canCrossBranches = session.user.role === 'admin' || session.user.role === 'superadmin';
    if (branchId && !canCrossBranches) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const normalizedBranchId = branchId ?? session.user.branchId ?? null;
    const conditions = [eq(servicePoint.active, true)];
    if (normalizedBranchId) {
      conditions.push(eq(servicePoint.branchId, normalizedBranchId));
    }

    const baseQuery = db
      .select({
        id: servicePoint.id,
        name: servicePoint.name,
        address: servicePoint.address,
        lat: servicePoint.lat,
        lng: servicePoint.lng,
        branchId: servicePoint.branchId,
        branchName: branch.name,
        radius: servicePoint.geofenceRadiusMeters,
      })
      .from(servicePoint)
      .leftJoin(branch, eq(branch.id, servicePoint.branchId));

    const whereClause =
      conditions.length === 1
        ? conditions[0]
        : conditions.length > 1
        ? and(...conditions)
        : null;

    const points = await (whereClause ? baseQuery.where(whereClause) : baseQuery);

    return NextResponse.json({ success: true, servicePoints: points });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Service points map error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
