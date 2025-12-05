import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { branch, incident, user } from '@/db/schema';
import { and, eq, ne } from 'drizzle-orm';
import { auth } from '@/lib/auth';

const ROLES = new Set(['tech', 'dispatcher', 'admin', 'superadmin']);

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

    const updates: Partial<typeof user.$inferInsert> = {};

    if (body?.role) {
      if (!ROLES.has(body.role)) {
        return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
      }
      updates.role = body.role;
    }

    if (typeof body?.name === 'string' && body.name.trim()) {
      updates.name = body.name.trim();
    }

    if (typeof body?.email === 'string' && body.email.trim()) {
      const email = body.email.trim().toLowerCase();

      const existing = await db.query.user.findFirst({
        where: and(eq(user.email, email), ne(user.id, id)),
      });

      if (existing) {
        return NextResponse.json({ error: 'Email already in use' }, { status: 409 });
      }

      updates.email = email;
    }

    if (Object.prototype.hasOwnProperty.call(body, 'branchId')) {
      const branchValue = typeof body.branchId === 'string' ? body.branchId.trim() : '';
      if (!branchValue) {
        updates.branchId = null;
      } else {
        const [branchRecord] = await db
          .select({ id: branch.id })
          .from(branch)
          .where(eq(branch.id, branchValue))
          .limit(1);
        if (!branchRecord) {
          return NextResponse.json({ error: 'Succursale invalide' }, { status: 400 });
        }
        updates.branchId = branchRecord.id;
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: true });
    }

    await db
      .update(user)
      .set(updates)
      .where(eq(user.id, id));

    const updated = await db.query.user.findFirst({
      columns: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        createdAt: true,
        branchId: true,
      },
      where: eq(user.id, id),
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Super-admin update user error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    assertSuperAdmin(session.user.role);

    const { id } = await params;

    if (id === session.user.id) {
      return NextResponse.json(
        { error: 'Cannot delete the active super admin session.' },
        { status: 400 },
      );
    }

    const existing = await db.query.user.findFirst({
      where: eq(user.id, id),
    });

    if (!existing || !existing.active) {
      return NextResponse.json({ success: true });
    }

    const archivedEmail = `${existing.email}#archived#${Date.now()}`;

    await db
      .update(user)
      .set({
        active: false,
        email: archivedEmail,
        name: `${existing.name} (archivé)`,
      })
      .where(eq(user.id, id));

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Super-admin delete user error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

