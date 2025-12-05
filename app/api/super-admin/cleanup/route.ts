/**
 * POST /api/super-admin/cleanup
 * 
 * Master cleanup function for super admin only
 * Allows deleting test data and orphaned records
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { 
  incident, 
  incidentEvent, 
  incidentFeedEntry,
  incidentProposal,
  mediaAsset,
  deliverable,
  diagnosticRepairIteration,
  problemDiagnosisRepairCycle,
  gpsTrackingPoint,
  approvalRequest,
  missingEquipmentRequest,
  punchClockEvent,
  invoice,
  billingSnoozeLog,
  responsibilityChain,
  faultDetermination,
} from '@/db/schema';
import { eq, sql, and } from 'drizzle-orm';
import { requireSession } from '@/lib/api/auth';
import { promises as fs } from 'fs';
import path from 'path';

const TRASH_ROOT = path.join(process.cwd(), '.data', 'trash', 'incidents');
const MEDIA_ROOT = path.join(process.cwd(), '.data', 'media-assets');

interface CleanupRequest {
  action: 'delete-incident' | 'delete-all-incidents' | 'delete-test-data' | 'delete-orphaned-media';
  incidentId?: string;
  confirmCode?: string; // Required for dangerous operations
}

export async function POST(request: NextRequest) {
  try {
    // 1. Require session and check super admin role
    const session = await requireSession(request);
    
    if (session.user.role !== 'superadmin') {
      return NextResponse.json(
        { error: 'Forbidden: Super admin access required' },
        { status: 403 }
      );
    }

    const body: CleanupRequest = await request.json();
    const { action, incidentId, confirmCode } = body;

    console.log(`🧹 Cleanup action: ${action} by ${session.user.email}`);

    // 2. Handle different cleanup actions
    switch (action) {
      case 'delete-incident': {
        if (!incidentId) {
          return NextResponse.json({ error: 'incidentId required' }, { status: 400 });
        }

        // Soft delete incident (move to recycle bin)
        await softDeleteIncident(incidentId);

        return NextResponse.json({
          success: true,
          message: `Incident ${incidentId} moved to recycle bin`,
          deletedIncidentId: incidentId,
        });
      }

      case 'delete-all-incidents': {
        // Require confirmation code
        if (confirmCode !== 'DELETE_ALL') {
          return NextResponse.json(
            { error: 'Invalid confirmation code. Use: DELETE_ALL' },
            { status: 400 }
          );
        }

        // Get all non-deleted incident IDs
        const incidents = await db
          .select({ id: incident.id })
          .from(incident)
          .where(sql`${incident.deletedAt} IS NULL`);
        
        const count = incidents.length;

        // Soft delete all incidents
        for (const inc of incidents) {
          await softDeleteIncident(inc.id);
        }

        console.log(`🧹 Moved ${count} incidents to recycle bin`);

        return NextResponse.json({
          success: true,
          message: `Moved ${count} incidents to recycle bin`,
          deletedCount: count,
        });
      }

      case 'delete-test-data': {
        // Soft delete only incidents marked as test data
        const testIncidents = await db
          .select({ id: incident.id })
          .from(incident)
          .where(and(
            eq(incident.isTestData, true),
            sql`${incident.deletedAt} IS NULL`
          ));

        const count = testIncidents.length;

        for (const inc of testIncidents) {
          await softDeleteIncident(inc.id);
        }

        console.log(`🧹 Moved ${count} test incidents to recycle bin`);

        return NextResponse.json({
          success: true,
          message: `Moved ${count} test incidents to recycle bin`,
          deletedCount: count,
        });
      }

      case 'delete-orphaned-media': {
        // Delete media assets not linked to any incident
        const result = await db
          .delete(mediaAsset)
          .where(
            sql`${mediaAsset.incidentId} NOT IN (SELECT id FROM ${incident})`
          );

        return NextResponse.json({
          success: true,
          message: 'Deleted orphaned media',
          deletedCount: result.rowsAffected,
        });
      }

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('❌ Cleanup error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * Soft delete incident (move to recycle bin)
 */
async function softDeleteIncident(incidentId: string) {
  console.log(`  ♻️ Moving incident ${incidentId} to recycle bin...`);

  const now = new Date();

  // 1. Soft delete incident
  await db.update(incident)
    .set({ deletedAt: now })
    .where(eq(incident.id, incidentId));

  // 2. Soft delete all related media
  await db.update(mediaAsset)
    .set({ deletedAt: now })
    .where(eq(mediaAsset.incidentId, incidentId));

  // 3. Move media files to trash
  try {
    const sourcePath = path.join(MEDIA_ROOT, incidentId);
    const trashPath = path.join(TRASH_ROOT, incidentId);
    
    // Check if source exists
    try {
      await fs.access(sourcePath);
      // Move to trash
      await fs.rename(sourcePath, trashPath);
      console.log(`  ✓ Media files moved to trash`);
    } catch (error) {
      console.log(`  ⊘ No media files to move`);
    }
  } catch (error) {
    console.error(`  ⚠️ Error moving files to trash:`, error);
  }

  console.log(`  ✓ Incident ${incidentId} moved to recycle bin`);
}
