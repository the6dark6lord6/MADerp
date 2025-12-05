import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { pageMetadata } from '@/db/schema';
import { eq } from 'drizzle-orm';

const ALLOWED_FIELDS = new Set([
  'route',
  'title',
  'description',
  'ogTitle',
  'ogDescription',
  'ogImage',
  'twitterTitle',
  'twitterDescription',
  'twitterImage',
]);

function assertSuperAdmin(role: string) {
  if (role !== 'superadmin') {
    throw new Error('forbidden');
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    assertSuperAdmin(session.user.role);
    const { id } = await params;
    const body = await request.json();
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Payload invalide' }, { status: 400 });
    }

    const updates: Record<string, string | null> = {};
    for (const [key, value] of Object.entries(body)) {
      if (!ALLOWED_FIELDS.has(key)) continue;
      if (key === 'route') {
        if (typeof value !== 'string' || !value.startsWith('/')) {
          return NextResponse.json({ error: 'Route invalide' }, { status: 400 });
        }
        updates[key] = value;
      } else if (typeof value === 'string') {
        updates[key] = value;
      } else if (value === null) {
        updates[key] = null;
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'Aucune donnée à mettre à jour' }, { status: 400 });
    }

    await db
      .update(pageMetadata)
      .set({
        ...updates,
        updatedAt: new Date(),
        updatedBy: session.user.id,
      })
      .where(eq(pageMetadata.id, id));

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Super-admin metadata update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
