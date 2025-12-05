/**
 * GET /api/media/[id]
 *
 * Streams stored media to authenticated users with access.
 */

import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import { db } from '@/lib/db';
import { mediaAsset } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import {
  assertIncidentAccess,
  IncidentForbiddenError,
  IncidentNotFoundError,
} from '@/lib/api/incident-access';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    const { id } = await params;

    const [asset] = await db
      .select()
      .from(mediaAsset)
      .where(eq(mediaAsset.id, id))
      .limit(1);

    if (!asset) {
      return new NextResponse('Not found', { status: 404 });
    }

    await assertIncidentAccess(asset.incidentId, session, { allowUnassigned: true });

    const fileBuffer = await fs.readFile(asset.storagePath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': asset.mimeType || 'application/octet-stream',
        'Content-Length': asset.sizeBytes?.toString() ?? fileBuffer.length.toString(),
        'Cache-Control': 'private, max-age=0, must-revalidate',
        'Content-Disposition': `inline; filename="${asset.filename}"`,
      },
    });
  } catch (error) {
    if (error instanceof IncidentNotFoundError) {
      return new NextResponse('Incident not found', { status: 404 });
    }
    if (error instanceof IncidentForbiddenError) {
      return new NextResponse('Forbidden', { status: 403 });
    }
    if (error instanceof UnauthorizedError) {
      return new NextResponse('Unauthorized', { status: 401 });
    }
    console.error('Media fetch error:', error);
    return new NextResponse('Internal server error', { status: 500 });
  }
}
