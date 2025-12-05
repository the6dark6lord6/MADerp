/**
 * PUT/PATCH/DELETE /api/super-admin/service-points/[id]
 * 
 * Modification et suppression de service points
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { servicePoint } from '@/db/schema';
import { requireSession } from '@/lib/api/auth';
import { eq } from 'drizzle-orm';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(request);
    const { id } = await params;
    
    if (session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const {
      name,
      address,
      lat,
      lng,
      branchId,
      geofenceRadiusMeters,
      active,
    } = body;

    // Update service point
    await db
      .update(servicePoint)
      .set({
        name,
        address,
        lat: parseFloat(lat),
        lng: parseFloat(lng),
        branchId: branchId || null,
        geofenceRadiusMeters: geofenceRadiusMeters || 250,
        active: active ?? true,
        updatedAt: new Date(),
      })
      .where(eq(servicePoint.id, id));

    console.log(`✅ Service point updated: ${id}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating service point:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(request);
    const { id } = await params;
    
    if (session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();

    // Partial update
    await db
      .update(servicePoint)
      .set({
        ...body,
        updatedAt: new Date(),
      })
      .where(eq(servicePoint.id, id));

    console.log(`✅ Service point patched: ${id}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error patching service point:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(request);
    const { id } = await params;
    
    if (session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Delete service point
    await db
      .delete(servicePoint)
      .where(eq(servicePoint.id, id));

    console.log(`✅ Service point deleted: ${id}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting service point:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
