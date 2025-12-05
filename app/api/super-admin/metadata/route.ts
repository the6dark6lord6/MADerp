import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { pageMetadata } from '@/db/schema';
import { eq, asc } from 'drizzle-orm';
import { nanoid } from 'nanoid';

function assertSuperAdmin(role: string) {
  if (role !== 'superadmin') {
    throw new Error('forbidden');
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertSuperAdmin(session.user.role);

    const entries = await db
      .select()
      .from(pageMetadata)
      .orderBy(asc(pageMetadata.route));

    return NextResponse.json({ metadata: entries });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Super-admin metadata list error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertSuperAdmin(session.user.role);
    const body = await request.json();
    const { route, title, description, ogTitle, ogDescription, ogImage, twitterTitle, twitterDescription, twitterImage } =
      body || {};

    if (!route || typeof route !== 'string' || !route.startsWith('/')) {
      return NextResponse.json({ error: 'Route invalide' }, { status: 400 });
    }
    if (!title || typeof title !== 'string') {
      return NextResponse.json({ error: 'Titre requis' }, { status: 400 });
    }

    const existing = await db
      .select({ id: pageMetadata.id })
      .from(pageMetadata)
      .where(eq(pageMetadata.route, route))
      .limit(1);
    if (existing.length > 0) {
      return NextResponse.json({ error: 'Une entrée existe déjà pour cette route' }, { status: 409 });
    }

    const now = new Date();
    await db.insert(pageMetadata).values({
      id: nanoid(),
      route,
      title,
      description: typeof description === 'string' ? description : null,
      ogTitle: typeof ogTitle === 'string' ? ogTitle : null,
      ogDescription: typeof ogDescription === 'string' ? ogDescription : null,
      ogImage: typeof ogImage === 'string' ? ogImage : null,
      twitterTitle: typeof twitterTitle === 'string' ? twitterTitle : null,
      twitterDescription: typeof twitterDescription === 'string' ? twitterDescription : null,
      twitterImage: typeof twitterImage === 'string' ? twitterImage : null,
      updatedBy: session.user.id,
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Super-admin metadata create error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
