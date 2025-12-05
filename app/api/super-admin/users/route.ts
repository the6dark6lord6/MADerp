import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { branch, user } from '@/db/schema';
import { auth } from '@/lib/auth';
import { eq } from 'drizzle-orm';

const ROLES = new Set(['tech', 'dispatcher', 'admin', 'superadmin']);

function assertSuperAdmin(role: string) {
  if (role !== 'superadmin') {
    throw new Error('forbidden');
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertSuperAdmin(session.user.role);

    const users = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        active: user.active,
        createdAt: user.createdAt,
        branchId: user.branchId,
        branchName: branch.name,
      })
      .from(user)
      .leftJoin(branch, eq(user.branchId, branch.id))
      .where(eq(user.active, true))
      .orderBy(user.createdAt);

    return NextResponse.json({ users });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Super-admin list users error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertSuperAdmin(session.user.role);

    const { name, email, password, role, branchId } = await request.json();

    if (!name || !email || !password || !role) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!ROLES.has(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    const existing = await db.query.user.findFirst({
      where: eq(user.email, email),
    });

    let resolvedBranchId: string | null = null;
    if (branchId && typeof branchId === 'string' && branchId.trim().length > 0) {
      const [branchRecord] = await db
        .select({ id: branch.id })
        .from(branch)
        .where(eq(branch.id, branchId.trim()))
        .limit(1);
      if (!branchRecord) {
        return NextResponse.json({ error: 'Succursale invalide' }, { status: 400 });
      }
      resolvedBranchId = branchRecord.id;
    }

    let created;
    if (!existing) {
      try {
        await auth.api.signUpEmail({
          headers: request.headers,
          body: {
            name,
            email,
            password,
          },
        });
      } catch (err: any) {
        const message: string = err?.message || '';
        if (message.includes('already exists')) {
          return NextResponse.json({ error: 'Email already exists' }, { status: 409 });
        }
        console.error('Better Auth signup error:', err);
        return NextResponse.json({ error: message || 'Failed to create user' }, { status: 500 });
      }

      await db
        .update(user)
        .set({ role, branchId: resolvedBranchId })
        .where(eq(user.email, email));

      created = await db.query.user.findFirst({
        columns: {
          id: true,
          name: true,
          email: true,
          role: true,
          active: true,
          createdAt: true,
          branchId: true,
        },
        where: eq(user.email, email),
      });
    } else if (!existing.active) {
      const now = new Date();
      await db
        .update(user)
        .set({
          name,
          role,
          active: true,
          email,
          updatedAt: now,
          branchId: resolvedBranchId,
        })
        .where(eq(user.id, existing.id));

      try {
        await auth.api.setUserPassword({
          body: {
            userId: existing.id,
            newPassword: password,
          },
        });
      } catch (err) {
        console.error('Better Auth password reset error:', err);
      }

      created = await db.query.user.findFirst({
        columns: {
          id: true,
          name: true,
          email: true,
          role: true,
          active: true,
          createdAt: true,
          branchId: true,
        },
        where: eq(user.id, existing.id),
      });
    } else {
      return NextResponse.json({ error: 'Email already exists' }, { status: 409 });
    }

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Super-admin create user error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}


