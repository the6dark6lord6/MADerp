import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { branch } from '@/db/schema';
import { asc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    await requireSession(request);
    const branches = await db
      .select({
        id: branch.id,
        name: branch.name,
        slug: branch.slug,
        timezone: branch.timezone,
        territory: branch.territory,
      })
      .from(branch)
      .orderBy(asc(branch.name));

    return NextResponse.json({ success: true, branches });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Branches API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
