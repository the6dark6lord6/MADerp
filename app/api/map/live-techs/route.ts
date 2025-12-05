import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { user, staffShift, gpsTrackingPoint, branch } from '@/db/schema';
import { and, desc, eq, gte, lte } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    const url = new URL(request.url);
    const branchId = url.searchParams.get('branchId');
    const now = new Date();
    const past = new Date(now.getTime() - 6 * 3600 * 1000); // 6h window for GPS freshness
    const canCrossBranches = session.user.role === 'admin' || session.user.role === 'superadmin';
    if (branchId && !canCrossBranches) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const normalizedBranchId = branchId ?? session.user.branchId ?? null;
    const baseConditions = [gte(staffShift.endTime, now), lte(staffShift.startTime, now)];
    if (normalizedBranchId) {
      baseConditions.push(eq(staffShift.branchId, normalizedBranchId));
    }

    const activeShifts = await db
      .select({
        shiftId: staffShift.id,
        userId: staffShift.userId,
        startTime: staffShift.startTime,
        endTime: staffShift.endTime,
        role: staffShift.role,
        branchId: staffShift.branchId,
        userName: user.name,
        userEmail: user.email,
        branchName: branch.name,
      })
      .from(staffShift)
      .leftJoin(user, eq(user.id, staffShift.userId))
      .leftJoin(branch, eq(branch.id, staffShift.branchId))
      .where(and(...baseConditions));

    const techIds = activeShifts.map((shift) => shift.userId).filter(Boolean) as string[];

    let gpsRows: Array<{
      userId: string;
      lat: number;
      lng: number;
      accuracyMeters: number | null;
      timestamp: Date;
    }> = [];

    if (techIds.length > 0) {
      const latestPositions = await Promise.all(
        techIds.map((techId) =>
          db
            .select({
              userId: gpsTrackingPoint.techId,
              lat: gpsTrackingPoint.lat,
              lng: gpsTrackingPoint.lng,
              accuracyMeters: gpsTrackingPoint.accuracyMeters,
              timestamp: gpsTrackingPoint.timestamp,
            })
            .from(gpsTrackingPoint)
            .where(eq(gpsTrackingPoint.techId, techId))
            .orderBy(desc(gpsTrackingPoint.timestamp))
            .limit(1),
        ),
      );
      gpsRows = latestPositions.flat();
    }

    const gpsByUser = new Map(gpsRows.map((row) => [row.userId, row]));

    const techs = activeShifts
      .filter((shift) => Boolean(shift.userId))
      .map((shift) => {
        const gps = shift.userId ? gpsByUser.get(shift.userId) : undefined;
        const isRecent = gps?.timestamp ? gps.timestamp >= past : false;
        return {
          techId: shift.userId!,
          name: shift.userName || shift.userEmail,
          role: shift.role,
          branchId: shift.branchId,
          branchName: shift.branchName,
          lat: isRecent && typeof gps?.lat === 'number' ? gps.lat : null,
          lng: isRecent && typeof gps?.lng === 'number' ? gps.lng : null,
          accuracyMeters: isRecent ? gps?.accuracyMeters ?? undefined : undefined,
          lastUpdate: isRecent && gps?.timestamp ? gps.timestamp.toISOString() : undefined,
          shiftStart: shift.startTime.toISOString(),
          shiftEnd: shift.endTime.toISOString(),
        };
      });

    return NextResponse.json({ success: true, techs });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Live tech locations error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
