/**
 * GET /api/incidents/[id]/report
 * 
 * Récupère le rapport complet d'intervention pour révision avant facturation:
 * - Timeline détaillée (phases avec durées)
 * - Médias (photos/vidéos)
 * - Logbook entries
 * - Notes du technicien
 * 
 * Utilisé par InvoiceReportReviewModal (Étape 2)
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { incident, incidentFeedEntry } from '@/db/schema';
import { eq, asc, and, sql } from 'drizzle-orm';
import { requireSession } from '@/lib/api/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(request);
    
    // Auth check
    const allowedRoles = ['accounting', 'admin', 'superadmin'];
    if (!allowedRoles.includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id: incidentId } = await params;

    // Fetch incident
    const incidents = await db
      .select()
      .from(incident)
      .where(and(
        eq(incident.id, incidentId),
        sql`${incident.deletedAt} IS NULL`
      ))
      .limit(1);

    if (incidents.length === 0) {
      return NextResponse.json({ error: 'Incident not found' }, { status: 404 });
    }

    const inc = incidents[0];

    // Parse state context
    let context;
    if (typeof inc.stateContext === 'string') {
      try {
        context = JSON.parse(inc.stateContext);
      } catch (e) {
        context = null;
      }
    } else {
      context = inc.stateContext;
    }

    // Build timeline from context
    const timeline = [];
    let totalDurationMinutes = 0;

    if (context) {
      // Helper to calculate duration
      const getDuration = (start: any, end: any): number => {
        if (!start || !end) return 0;
        const startTime = new Date(start).getTime();
        const endTime = new Date(end).getTime();
        return Math.round((endTime - startTime) / 1000 / 60);
      };

      // Assessment
      if (context.assessmentStartTime) {
        const duration = getDuration(
          context.assessmentStartTime,
          context.diagnosticStartTime || context.completedTime
        );
        if (duration > 0) {
          timeline.push({
            name: 'Assessment',
            startTime: context.assessmentStartTime,
            endTime: context.diagnosticStartTime || context.completedTime,
            durationMinutes: duration,
            status: 'completed',
          });
          totalDurationMinutes += duration;
        }
      }

      // Diagnostic
      if (context.diagnosticStartTime) {
        const duration = getDuration(
          context.diagnosticStartTime,
          context.repairStartTime || context.finalizationStartTime
        );
        if (duration > 0) {
          timeline.push({
            name: 'Diagnostic',
            startTime: context.diagnosticStartTime,
            endTime: context.repairStartTime || context.finalizationStartTime,
            durationMinutes: duration,
            status: 'completed',
          });
          totalDurationMinutes += duration;
        }
      }

      // Repair
      if (context.repairStartTime) {
        const duration = getDuration(
          context.repairStartTime,
          context.finalizationStartTime
        );
        if (duration > 0) {
          timeline.push({
            name: 'Réparation',
            startTime: context.repairStartTime,
            endTime: context.finalizationStartTime,
            durationMinutes: duration,
            status: 'completed',
          });
          totalDurationMinutes += duration;
        }
      }

      // Finalization
      if (context.finalizationStartTime) {
        const duration = getDuration(
          context.finalizationStartTime,
          context.completedTime
        );
        if (duration > 0) {
          timeline.push({
            name: 'Finalisation',
            startTime: context.finalizationStartTime,
            endTime: context.completedTime,
            durationMinutes: duration,
            status: 'completed',
          });
          totalDurationMinutes += duration;
        }
      }
    }

    // Fetch logbook entries (incident feed)
    const logbookEntries = await db
      .select()
      .from(incidentFeedEntry)
      .where(eq(incidentFeedEntry.incidentId, incidentId))
      .orderBy(asc(incidentFeedEntry.createdAt))
      .limit(50);

    // Parse medias from context ou feed entries
    const medias: any[] = [];
    
    // TODO: Extraire photos/vidéos du context ou des feed entries
    // Pour l'instant, retourner tableau vide
    // À implémenter selon où les médias sont stockés dans ton schema

    // Parse tech notes from context
    const techNotes = context?.notes || context?.techNotes || '';

    return NextResponse.json({
      timeline,
      medias,
      logbookEntries: logbookEntries.map(entry => ({
        id: entry.id,
        timestamp: entry.createdAt,
        type: entry.entryType,
        content: entry.contentText || '',
      })),
      techNotes,
      totalDurationMinutes,
    });
  } catch (error) {
    console.error('Error fetching incident report:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
