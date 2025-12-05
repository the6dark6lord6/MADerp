import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { user } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(user);

    if (count === 1 && session.user.role !== 'superadmin') {
      await db
        .update(user)
        .set({ role: 'superadmin', branchId: null })
        .where(eq(user.id, session.user.id));

      return NextResponse.json({ promoted: true });
    }

    return NextResponse.json({ promoted: false });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Bootstrap superadmin error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
