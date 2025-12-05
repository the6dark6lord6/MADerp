import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { incident, branch } from '@/db/schema';
import { and, eq, ne, sql } from 'drizzle-orm';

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
    const filters = [
      ne(incident.status, 'cancelled'), 
      ne(incident.status, 'completed'),
      sql`${incident.deletedAt} IS NULL`
    ] as any[];
    if (normalizedBranchId) {
      filters.push(eq(incident.branchId, normalizedBranchId));
    }

    const incidents = await db
      .select({
        id: incident.id,
        clientCompany: incident.clientCompany,
        problemNature: incident.problemNature,
        status: incident.status,
        branchId: incident.branchId,
        branchName: branch.name,
        lat: incident.locationLat,
        lng: incident.locationLng,
        address: incident.locationAddress,
        createdAt: incident.createdAt,
      })
      .from(incident)
      .leftJoin(branch, eq(branch.id, incident.branchId))
      .where(and(...filters));

    return NextResponse.json({ success: true, incidents });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Live incidents error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
