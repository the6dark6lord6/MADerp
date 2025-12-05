/**
 * GET /api/super-admin/branches
 * 
 * Liste des branches
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { branch } from '@/db/schema';
import { requireSession } from '@/lib/api/auth';

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    
    if (session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const branches = await db
      .select()
      .from(branch)
      .orderBy(branch.name);

    return NextResponse.json({
      success: true,
      branches,
    });
  } catch (error) {
    console.error('Error fetching branches:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
