/**
 * GET/POST /api/super-admin/service-points
 * 
 * Liste et création de service points
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { servicePoint, branch } from '@/db/schema';
import { requireSession } from '@/lib/api/auth';
import { nanoid } from 'nanoid';
import { eq } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    
    if (session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Fetch all service points with branch info
    const points = await db
      .select({
        id: servicePoint.id,
        name: servicePoint.name,
        address: servicePoint.address,
        lat: servicePoint.lat,
        lng: servicePoint.lng,
        branchId: servicePoint.branchId,
        branchName: branch.name,
        geofenceRadiusMeters: servicePoint.geofenceRadiusMeters,
        active: servicePoint.active,
        createdAt: servicePoint.createdAt,
      })
      .from(servicePoint)
      .leftJoin(branch, eq(servicePoint.branchId, branch.id))
      .orderBy(servicePoint.name);

    return NextResponse.json({
      success: true,
      servicePoints: points,
    });
  } catch (error) {
    console.error('Error fetching service points:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);
    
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

    // Validation
    if (!name || !address || lat === undefined || lng === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Create service point
    const id = nanoid();
    await db.insert(servicePoint).values({
      id,
      name,
      address,
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      branchId: branchId || null,
      geofenceRadiusMeters: geofenceRadiusMeters || 250,
      active: active ?? true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log(`✅ Service point created: ${name}`);

    return NextResponse.json({
      success: true,
      id,
    });
  } catch (error) {
    console.error('Error creating service point:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
