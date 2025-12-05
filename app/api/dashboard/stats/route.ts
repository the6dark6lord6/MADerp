import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { user, servicePoint, incident } from '@/db/schema';
import { sql, gte } from 'drizzle-orm';
import { requireSession } from '@/lib/api/auth';

const STATS_ROLES = new Set(['dispatcher', 'admin', 'superadmin', 'accounting']);

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    if (!STATS_ROLES.has(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Total users
    const [{ totalUsers }] = await db
      .select({ totalUsers: sql<number>`count(*)` })
      .from(user);

    // Total service points
    const [{ totalServicePoints }] = await db
      .select({ totalServicePoints: sql<number>`count(*)` })
      .from(servicePoint);

    // Interventions this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [{ interventionsThisMonth }] = await db
      .select({ interventionsThisMonth: sql<number>`count(*)` })
      .from(incident)
      .where(sql`${incident.createdAt} >= ${startOfMonth.getTime() / 1000} AND ${incident.deletedAt} IS NULL`);

    // Revenue this month (placeholder)
    const revenueThisMonth = 0;

    return NextResponse.json({
      totalUsers,
      totalServicePoints,
      interventionsThisMonth,
      revenueThisMonth,
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}
