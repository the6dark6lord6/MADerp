import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { interventionTimingConfig } from '@/db/schema';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { eq, isNull } from 'drizzle-orm';
import { nanoid } from 'nanoid';

const ADMIN_ROLES = new Set(['admin', 'superadmin']);

function assertAdmin(role: string) {
  if (!ADMIN_ROLES.has(role)) {
    throw new Error('forbidden');
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertAdmin(session.user.role);

    const configs = await db.select().from(interventionTimingConfig);
    return NextResponse.json({
      success: true,
      configs,
    });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Error fetching configs:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertAdmin(session.user.role);

    const body = await request.json();
    const {
      interventionTypeId = null,
      poolTotalMinutes,
      diagnosticMinutes,
      diagnosticToleranceMinutes,
      repairMinutes,
      repairToleranceMinutes,
      finalizationMinutes,
    } = body;

    if (
      !poolTotalMinutes &&
      !diagnosticMinutes &&
      !repairMinutes &&
      !finalizationMinutes
    ) {
      return NextResponse.json(
        { error: 'At least one timing value must be provided' },
        { status: 400 }
      );
    }

    const existing = interventionTypeId
      ? await db
          .select()
          .from(interventionTimingConfig)
          .where(eq(interventionTimingConfig.interventionTypeId, interventionTypeId))
          .limit(1)
      : await db
          .select()
          .from(interventionTimingConfig)
          .where(isNull(interventionTimingConfig.interventionTypeId))
          .limit(1);

    const now = new Date();

    const payload = {
      interventionTypeId,
      poolTotalMinutes,
      diagnosticMinutes,
      diagnosticToleranceMinutes,
      repairMinutes,
      repairToleranceMinutes,
      finalizationMinutes,
      updatedBy: session.user.id,
      updatedAt: now,
    };

    if (existing.length > 0) {
      await db
        .update(interventionTimingConfig)
        .set(payload)
        .where(eq(interventionTimingConfig.id, existing[0].id));
    } else {
      await db.insert(interventionTimingConfig).values({
        id: nanoid(),
        ...payload,
        createdBy: session.user.id,
        createdAt: now,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Error saving config:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
