/**
 * GET /api/super-admin/recycle-bin
 * POST /api/super-admin/recycle-bin (restore, purge, empty)
 * 
 * Recycle bin for soft-deleted items
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { incident, mediaAsset, user, invoice } from '@/db/schema';
import { requireSession } from '@/lib/api/auth';
import { isNotNull, eq, and } from 'drizzle-orm';
import { promises as fs } from 'fs';
import path from 'path';

const TRASH_ROOT = path.join(process.cwd(), '.data', 'trash');
const MEDIA_ROOT = path.join(process.cwd(), '.data', 'media-assets');

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    
    if (session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get deleted incidents
    const deletedIncidents = await db
      .select({
        id: incident.id,
        clientCompany: incident.clientCompany,
        status: incident.status,
        deletedAt: incident.deletedAt,
      })
      .from(incident)
      .where(isNotNull(incident.deletedAt));

    // Get deleted media (orphaned)
    const deletedMedia = await db
      .select({
        id: mediaAsset.id,
        filename: mediaAsset.filename,
        type: mediaAsset.type,
        incidentId: mediaAsset.incidentId,
        deletedAt: mediaAsset.deletedAt,
        sizeBytes: mediaAsset.sizeBytes,
      })
      .from(mediaAsset)
      .where(isNotNull(mediaAsset.deletedAt));

    // Get deleted users
    const deletedUsers = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        deletedAt: user.deletedAt,
      })
      .from(user)
      .where(isNotNull(user.deletedAt));

    return NextResponse.json({
      success: true,
      incidents: deletedIncidents,
      media: deletedMedia,
      users: deletedUsers,
    });
  } catch (error) {
    console.error('Error fetching recycle bin:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);
    
    if (session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { action, itemType, itemId, confirmCode } = body;

    console.log(`♻️ Recycle bin action: ${action} ${itemType} ${itemId}`);

    switch (action) {
      case 'restore': {
        return await restoreItem(itemType, itemId);
      }

      case 'purge': {
        return await purgeItem(itemType, itemId);
      }

      case 'empty': {
        if (confirmCode !== 'EMPTY_TRASH') {
          return NextResponse.json(
            { error: 'Invalid confirmation code' },
            { status: 400 }
          );
        }
        return await emptyTrash();
      }

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error in recycle bin action:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function restoreItem(itemType: string, itemId: string) {
  console.log(`  🔄 Restoring ${itemType} ${itemId}...`);

  try {
    switch (itemType) {
      case 'incident': {
        // Restore DB
        await db.update(incident)
          .set({ deletedAt: null })
          .where(eq(incident.id, itemId));

        // Restore files
        const trashPath = path.join(TRASH_ROOT, 'incidents', itemId);
        const activePath = path.join(MEDIA_ROOT, itemId);
        
        try {
          await fs.rename(trashPath, activePath);
          console.log(`  ✓ Files restored from trash`);
        } catch (error) {
          console.log(`  ⊘ No files to restore (or already active)`);
        }

        return NextResponse.json({
          success: true,
          message: `Incident ${itemId} restored`,
        });
      }

      case 'media': {
        await db.update(mediaAsset)
          .set({ deletedAt: null })
          .where(eq(mediaAsset.id, itemId));

        return NextResponse.json({
          success: true,
          message: `Media ${itemId} restored`,
        });
      }

      case 'user': {
        await db.update(user)
          .set({ deletedAt: null })
          .where(eq(user.id, itemId));

        return NextResponse.json({
          success: true,
          message: `User ${itemId} restored`,
        });
      }

      default:
        return NextResponse.json({ error: 'Invalid item type' }, { status: 400 });
    }
  } catch (error) {
    console.error(`Error restoring ${itemType}:`, error);
    return NextResponse.json({ error: 'Restore failed' }, { status: 500 });
  }
}

async function purgeItem(itemType: string, itemId: string) {
  console.log(`  🗑️ Purging ${itemType} ${itemId}...`);

  try {
    switch (itemType) {
      case 'incident': {
        // Delete files permanently
        const trashPath = path.join(TRASH_ROOT, 'incidents', itemId);
        try {
          await fs.rm(trashPath, { recursive: true, force: true });
          console.log(`  ✓ Files purged from trash`);
        } catch (error) {
          console.log(`  ⊘ No files to purge`);
        }

        // Hard delete from DB (cascade)
        await db.delete(incident).where(eq(incident.id, itemId));

        return NextResponse.json({
          success: true,
          message: `Incident ${itemId} permanently deleted`,
        });
      }

      case 'media': {
        // Get storage path first
        const media = await db
          .select({ storagePath: mediaAsset.storagePath })
          .from(mediaAsset)
          .where(eq(mediaAsset.id, itemId))
          .limit(1);

        if (media.length > 0) {
          try {
            await fs.unlink(media[0].storagePath);
            console.log(`  ✓ File deleted from disk`);
          } catch (error) {
            console.log(`  ⊘ File already deleted or not found`);
          }
        }

        // Hard delete from DB
        await db.delete(mediaAsset).where(eq(mediaAsset.id, itemId));

        return NextResponse.json({
          success: true,
          message: `Media ${itemId} permanently deleted`,
        });
      }

      case 'user': {
        // Hard delete from DB
        await db.delete(user).where(eq(user.id, itemId));

        return NextResponse.json({
          success: true,
          message: `User ${itemId} permanently deleted`,
        });
      }

      default:
        return NextResponse.json({ error: 'Invalid item type' }, { status: 400 });
    }
  } catch (error) {
    console.error(`Error purging ${itemType}:`, error);
    return NextResponse.json({ error: 'Purge failed' }, { status: 500 });
  }
}

async function emptyTrash() {
  console.log('  ♻️ Emptying entire trash...');

  try {
    // Purge all deleted incidents
    const deletedIncidents = await db
      .select({ id: incident.id })
      .from(incident)
      .where(isNotNull(incident.deletedAt));

    for (const inc of deletedIncidents) {
      await purgeItem('incident', inc.id);
    }

    // Purge all deleted media
    const deletedMedia = await db
      .select({ id: mediaAsset.id })
      .from(mediaAsset)
      .where(isNotNull(mediaAsset.deletedAt));

    for (const media of deletedMedia) {
      await purgeItem('media', media.id);
    }

    // Purge all deleted users
    const deletedUsers = await db
      .select({ id: user.id })
      .from(user)
      .where(isNotNull(user.deletedAt));

    for (const u of deletedUsers) {
      await purgeItem('user', u.id);
    }

    return NextResponse.json({
      success: true,
      message: `Trash emptied: ${deletedIncidents.length} incidents, ${deletedMedia.length} media, ${deletedUsers.length} users`,
      purged: {
        incidents: deletedIncidents.length,
        media: deletedMedia.length,
        users: deletedUsers.length,
      },
    });
  } catch (error) {
    console.error('Error emptying trash:', error);
    return NextResponse.json({ error: 'Empty trash failed' }, { status: 500 });
  }
}
