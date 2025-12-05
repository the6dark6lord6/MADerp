/**
 * GET /api/techs/list
 * 
 * Liste des techs actifs (pour assignation)
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { user } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireSession } from '@/lib/api/auth';

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    
    // Accessible aux techs, dispatchers, admins
    const allowedRoles = ['tech', 'dispatcher', 'admin', 'superadmin'];
    if (!allowedRoles.includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Récupérer tous les techs actifs
    const techs = await db
      .select({
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        branchId: user.branchId,
      })
      .from(user)
      .where(
        and(
          eq(user.role, 'tech'),
          eq(user.active, true),
          eq(user.banned, false)
        )
      )
      .orderBy(user.name);

    return NextResponse.json({
      success: true,
      techs,
    });
  } catch (error) {
    console.error('Error fetching techs:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
