/**
 * POST /api/gps/track
 * 
 * Reçoit et traite les positions GPS du tech
 * - Consolide plusieurs sources GPS
 * - Sauvegarde dans gps_tracking_point
 * - Vérifie geofences actifs
 * - Retourne events détectés
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { gpsTrackingPoint, geofenceEvent, geofence } from '@/db/schema';
import { nanoid } from 'nanoid';
import { eq, and, desc, inArray } from 'drizzle-orm';
import {
  consolidateGPS,
  validateGPSReading,
  type GPSReading,
} from '@/lib/services/gps-consolidation';
import {
  checkAllGeofences,
  type GeofenceConfig,
} from '@/lib/services/geofencing';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import {
  assertIncidentAccess,
  IncidentForbiddenError,
  IncidentNotFoundError,
} from '@/lib/api/incident-access';

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);
    const body = await request.json();
    const { incidentId, techId, readings } = body;
    const resolvedTechId = techId ?? session.user.id;
    if (resolvedTechId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    // Validation
    if (!incidentId || !readings || !Array.isArray(readings)) {
      return NextResponse.json(
        { error: 'Missing required fields: incidentId, readings' },
        { status: 400 }
      );
    }

    const incidentRecord = await assertIncidentAccess(incidentId, session);
    if (!incidentRecord.assignedTechId || incidentRecord.assignedTechId !== resolvedTechId) {
      return NextResponse.json(
        { error: 'Tech not assigned to incident' },
        { status: 403 }
      );
    }

    // Valider toutes les lectures GPS
    const validReadings: GPSReading[] = readings
      .map((r: any) => ({
        lat: r.lat,
        lng: r.lng,
        accuracyMeters: r.accuracyMeters,
        source: r.source,
        timestamp: new Date(r.timestamp),
        speedKmh: r.speedKmh,
        headingDegrees: r.headingDegrees,
      }))
      .filter(validateGPSReading);

    if (validReadings.length === 0) {
      return NextResponse.json(
        { error: 'No valid GPS readings provided' },
        { status: 400 }
      );
    }

    // Récupérer la position précédente du tech AVANT d'insérer le nouveau point
    const [previousPoint] = await db
      .select()
      .from(gpsTrackingPoint)
      .where(
        and(
          eq(gpsTrackingPoint.incidentId, incidentId),
          eq(gpsTrackingPoint.techId, resolvedTechId)
        )
      )
      .orderBy(desc(gpsTrackingPoint.timestamp))
      .limit(1);

    // Consolider les lectures GPS
    const consolidated = consolidateGPS(validReadings);

    // Sauvegarder la position consolidée
    const trackingPoint = {
      id: nanoid(),
      incidentId,
      techId: resolvedTechId,
      timestamp: consolidated.timestamp,
      lat: consolidated.lat,
      lng: consolidated.lng,
      accuracyMeters: consolidated.accuracyMeters,
      source: 'consolidated' as const,
      speedKmh: validReadings[0].speedKmh,
      headingDegrees: validReadings[0].headingDegrees,
      conflict: consolidated.conflict,
      conflictDetails: consolidated.conflict 
        ? JSON.stringify(consolidated.conflictDetails)
        : null,
      optimistic: false,
    };

    await db.insert(gpsTrackingPoint).values(trackingPoint);

    // Récupérer geofences actifs pour cette intervention
    const geofenceRefs = new Set<string>([incidentId, resolvedTechId]);
    if (incidentRecord.nearestServicePointId) {
      geofenceRefs.add(incidentRecord.nearestServicePointId);
    }

    let geofenceRecords: typeof geofence.$inferSelect[] = [];
    if (geofenceRefs.size > 0) {
      geofenceRecords = await db
        .select()
        .from(geofence)
        .where(
          and(
            eq(geofence.active, true),
            inArray(geofence.referenceId, Array.from(geofenceRefs))
          )
        );
    }

    // Convertir en GeofenceConfig
    const geofenceConfigs: GeofenceConfig[] = geofenceRecords.map(g => ({
      id: g.id,
      type: g.type,
      centerLat: g.centerLat,
      centerLng: g.centerLng,
      radiusMeters: g.radiusMeters,
      referenceId: g.referenceId,
    }));

    // Détecter transitions geofence
    let detectedEvents: any[] = [];
    
    if (previousPoint) {
      const events = checkAllGeofences(
        previousPoint.lat,
        previousPoint.lng,
        consolidated.lat,
        consolidated.lng,
        geofenceConfigs
      );

      // Sauvegarder les events détectés
      for (const event of events) {
        const geofenceEventId = nanoid();
        const normalizedEventType = event.eventType.toUpperCase() as 'ENTER' | 'EXIT';
        const eventTimestamp =
          event.timestamp instanceof Date ? event.timestamp : new Date(event.timestamp);
        await db.insert(geofenceEvent).values({
          id: geofenceEventId,
          geofenceId: event.geofenceId,
          techId: resolvedTechId,
          eventType: normalizedEventType,
          timestamp: eventTimestamp,
          gpsPointId: trackingPoint.id,
          autoActionTriggered: event.distanceFromCenter
            ? `DIST_${Math.round(event.distanceFromCenter)}`
            : null,
        });

        detectedEvents.push({
          id: geofenceEventId,
          geofenceId: event.geofenceId,
          eventType: normalizedEventType,
          timestamp: event.timestamp,
          distanceFromCenter: event.distanceFromCenter,
        });
      }
    }

    return NextResponse.json({
      success: true,
      trackingPoint: {
        id: trackingPoint.id,
        lat: trackingPoint.lat,
        lng: trackingPoint.lng,
        timestamp: trackingPoint.timestamp,
        conflict: trackingPoint.conflict,
      },
      geofenceEvents: detectedEvents,
    });

  } catch (error) {
    if (error instanceof IncidentNotFoundError) {
      return NextResponse.json(
        { error: 'Incident not found' },
        { status: 404 }
      );
    }
    if (error instanceof IncidentForbiddenError) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }
    if (error instanceof UnauthorizedError) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    console.error('GPS tracking error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
