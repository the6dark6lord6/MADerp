/**
 * GET /api/super-admin/incidents
 * 
 * List all incidents for super admin cleanup interface
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { incident } from '@/db/schema';
import { requireSession } from '@/lib/api/auth';
import { desc, sql } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    // Require super admin role
    const session = await requireSession(request);
    
    if (session.user.role !== 'superadmin') {
      return NextResponse.json(
        { error: 'Forbidden: Super admin access required' },
        { status: 403 }
      );
    }

    // Fetch all NON-DELETED incidents with basic info
    const incidents = await db
      .select({
        id: incident.id,
        clientCompany: incident.clientCompany,
        status: incident.status,
        createdAt: incident.createdAt,
        isTestData: incident.isTestData,
      })
      .from(incident)
      .where(sql`${incident.deletedAt} IS NULL`)
      .orderBy(desc(incident.createdAt))
      .limit(500); // Limit to last 500 for performance

    return NextResponse.json({
      success: true,
      incidents,
      count: incidents.length,
    });
  } catch (error) {
    console.error('Error fetching incidents:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
