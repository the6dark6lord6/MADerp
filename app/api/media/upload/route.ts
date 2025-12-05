/**
 * POST /api/media/upload
 *
 * Handles media uploads from the client.
 * Stores file on disk and metadata in the database.
 */

import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { nanoid } from 'nanoid';
import { and, eq } from 'drizzle-orm';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import {
  assertIncidentAccess,
  IncidentForbiddenError,
  IncidentNotFoundError,
} from '@/lib/api/incident-access';
import { db } from '@/lib/db';
import { mediaAsset } from '@/db/schema';

const UPLOAD_ROOT = path.join(process.cwd(), '.data', 'media-assets');
const CATEGORY_MAX_LENGTH = 64;
const VARIANTS = new Set(['preview', 'quality', 'original']);
const PRIORITIES = new Set(['low', 'normal', 'high']);

const MEDIA_RULES = {
  photo: {
    mimeTypes: new Set(['image/jpeg', 'image/png', 'image/webp']),
    maxBytes: 15 * 1024 * 1024, // 15 MB
  },
  video: {
    // Accept base mime OR mime with codec suffix (e.g. video/webm;codecs=vp8,opus)
    mimeTypes: new Set(['video/webm', 'video/mp4']),
    maxBytes: 200 * 1024 * 1024, // 200 MB
  },
  audio: {
    mimeTypes: new Set(['audio/webm', 'audio/mpeg']),
    maxBytes: 25 * 1024 * 1024, // 25 MB
  },
} satisfies Record<'photo' | 'video' | 'audio', { mimeTypes: Set<string>; maxBytes: number }>;

function isMimeAllowed(rules: { mimeTypes: Set<string> }, mimeType: string): boolean {
  if (rules.mimeTypes.has(mimeType)) return true;
  // Handle codec-suffixed mime types produced by MediaRecorder (e.g., video/webm;codecs=vp8,opus)
  const base = mimeType.split(';')[0];
  return rules.mimeTypes.has(base);
}

function getExtension(originalName: string | null, mimeType: string | undefined): string {
  if (originalName) {
    const ext = path.extname(originalName);
    if (ext) {
      return ext;
    }
  }
  if (!mimeType) {
    return '';
  }
  if (mimeType === 'image/jpeg') return '.jpg';
  if (mimeType === 'image/png') return '.png';
  if (mimeType === 'image/webp') return '.webp';
  if (mimeType === 'video/webm') return '.webm';
  if (mimeType === 'video/mp4') return '.mp4';
  if (mimeType === 'audio/webm') return '.webm';
  if (mimeType === 'audio/mpeg') return '.mp3';
  return '';
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);
    const formData = await request.formData();

    const file = formData.get('file');
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: 'Missing file data' },
        { status: 400 },
      );
    }

    const incidentId = formData.get('incidentId');
    const techId = formData.get('techId');
    const type = formData.get('type');
    const jobIdRaw = formData.get('jobId');
    const stepKeyRaw = formData.get('stepKey');
    const variantRaw = formData.get('variant');
    const priorityRaw = formData.get('priority');
    if (
      typeof incidentId !== 'string' ||
      typeof techId !== 'string' ||
      typeof type !== 'string'
    ) {
      return NextResponse.json(
        { error: 'incidentId, techId and type are required' },
        { status: 400 },
      );
    }

    const allowedTypes = new Set(['photo', 'video', 'audio']);
    if (!allowedTypes.has(type)) {
      return NextResponse.json(
        { error: 'Invalid media type' },
        { status: 400 },
      );
    }

    const jobId =
      typeof jobIdRaw === 'string' && jobIdRaw.trim().length > 0
        ? jobIdRaw.trim()
        : null;
    const stepKey =
      typeof stepKeyRaw === 'string' && stepKeyRaw.trim().length > 0
        ? stepKeyRaw.trim()
        : null;
    const variant =
      typeof variantRaw === 'string' && variantRaw.trim().length > 0
        ? variantRaw.trim().toLowerCase()
        : null;
    const priorityInput =
      typeof priorityRaw === 'string' && priorityRaw.trim().length > 0
        ? priorityRaw.trim().toLowerCase()
        : 'normal';
    const priority = (PRIORITIES.has(priorityInput) ? priorityInput : 'normal') as
      | 'low'
      | 'normal'
      | 'high';

    if (variant && !VARIANTS.has(variant)) {
      return NextResponse.json({ error: 'Invalid variant' }, { status: 400 });
    }

    if ((variant || stepKey) && !jobId) {
      return NextResponse.json(
        { error: 'jobId is required when stepKey or variant is provided' },
        { status: 400 },
      );
    }

    if (stepKey && stepKey.length > 120) {
      return NextResponse.json(
        { error: 'stepKey value too long' },
        { status: 400 },
      );
    }

    if (jobId && (jobId.includes('..') || jobId.includes('/') || jobId.includes('\\'))) {
      return NextResponse.json(
        { error: 'Invalid job identifier' },
        { status: 400 },
      );
    }

    // Only allow owner or privileged roles to upload on behalf of someone else
    const isUploader =
      techId === session.user.id ||
      session.user.role === 'superadmin' ||
      session.user.role === 'admin' ||
      session.user.role === 'dispatcher';
    if (!isUploader) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await assertIncidentAccess(incidentId, session, { allowUnassigned: true });

    const mediaRules = MEDIA_RULES[type as keyof typeof MEDIA_RULES];
    const mimeType = file.type?.toLowerCase() ?? '';

    if (!isMimeAllowed(mediaRules, mimeType)) {
      return NextResponse.json(
        { error: `Unsupported ${type} mime type` },
        { status: 415 },
      );
    }

    const fileSize = typeof file.size === 'number' ? file.size : undefined;
    if (fileSize && fileSize > mediaRules.maxBytes) {
      return NextResponse.json(
        { error: `File exceeds size limit of ${(mediaRules.maxBytes / (1024 * 1024)).toFixed(0)}MB` },
        { status: 413 },
      );
    }

    if (incidentId.includes('..') || incidentId.includes('/') || incidentId.includes('\\')) {
      return NextResponse.json(
        { error: 'Invalid incident identifier' },
        { status: 400 },
      );
    }

    const metadataRaw = formData.get('metadata');
    let metadata: unknown = null;
    if (typeof metadataRaw === 'string' && metadataRaw.trim().length > 0) {
      try {
        metadata = JSON.parse(metadataRaw);
      } catch (err) {
        return NextResponse.json(
          { error: 'Invalid metadata payload' },
          { status: 400 },
        );
      }
    }

    let category: string | null =
      typeof formData.get('category') === 'string'
        ? (formData.get('category') as string).trim()
        : null;

    if (category === '') {
      category = null;
    }

    if (category && category.length > CATEGORY_MAX_LENGTH) {
      return NextResponse.json(
        { error: 'Category value too long' },
        { status: 400 },
      );
    }

    const originalName =
      (typeof formData.get('originalFilename') === 'string'
        ? (formData.get('originalFilename') as string)
        : null) || (file as File).name || null;

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length > mediaRules.maxBytes) {
      return NextResponse.json(
        { error: `File exceeds size limit of ${(mediaRules.maxBytes / (1024 * 1024)).toFixed(0)}MB` },
        { status: 413 },
      );
    }

    const extension = getExtension(originalName, file.type);
    const incidentDir = path.join(UPLOAD_ROOT, incidentId);
    await fs.mkdir(incidentDir, { recursive: true });

    let existingVariantAsset: (typeof mediaAsset.$inferSelect) | null = null;
    let previewAssetForQuality: (typeof mediaAsset.$inferSelect) | null = null;

    if (jobId && stepKey && variant) {
      const rows = await db
        .select()
        .from(mediaAsset)
        .where(
          and(
            eq(mediaAsset.jobId, jobId),
            eq(mediaAsset.stepKey, stepKey),
            eq(mediaAsset.variant, variant as any),
          ),
        )
        .limit(1);
      existingVariantAsset = rows[0] ?? null;
    }

    if (jobId && stepKey && variant === 'quality') {
      const previewRows = await db
        .select()
        .from(mediaAsset)
        .where(
          and(
            eq(mediaAsset.jobId, jobId),
            eq(mediaAsset.stepKey, stepKey),
            eq(mediaAsset.variant, 'preview'),
          ),
        )
        .limit(1);
      previewAssetForQuality = previewRows[0] ?? null;
    }

    const mediaId = existingVariantAsset?.id ?? nanoid();
    let storedName = existingVariantAsset
      ? path.basename(existingVariantAsset.storagePath)
      : `${mediaId}${extension}`;

    if (extension && !storedName.endsWith(extension)) {
      storedName = `${mediaId}${extension}`;
    }

    const storagePath = path.join(incidentDir, storedName);

    if (existingVariantAsset && existingVariantAsset.storagePath !== storagePath) {
      try {
        await fs.unlink(existingVariantAsset.storagePath);
      } catch {
        // Best-effort cleanup; file might have been deleted already.
      }
    }

    await fs.writeFile(storagePath, buffer);

    const nowSeconds = Math.floor(Date.now() / 1000);

    const recordBase = {
      incidentId,
      techId,
      jobId,
      stepKey,
      variant: variant ?? null,
      priority,
      type: type as 'photo' | 'video' | 'audio',
      category,
      filename: originalName ?? storedName,
      mimeType: file.type || null,
      storagePath,
      url: `/api/media/${mediaId}`,
      metadata: metadata ? JSON.stringify(metadata) : null,
      sizeBytes: buffer.length,
      uploadedAt: nowSeconds,
      displayOrder: existingVariantAsset?.displayOrder ?? 0,
      deletedAt: null,
    };

    if (existingVariantAsset) {
      await db
        .update(mediaAsset)
        .set(recordBase)
        .where(eq(mediaAsset.id, mediaId));
    } else {
      await db.insert(mediaAsset).values({
        id: mediaId,
        ...recordBase,
      });
    }

    let supersededPreviewId: string | null = null;
    if (variant === 'quality' && previewAssetForQuality && previewAssetForQuality.id !== mediaId) {
      let previewMetadata: Record<string, unknown> = {};
      if (typeof previewAssetForQuality.metadata === 'string') {
        try {
          previewMetadata = JSON.parse(previewAssetForQuality.metadata);
        } catch {
          previewMetadata = {};
        }
      }

      previewMetadata = {
        ...previewMetadata,
        supersededBy: mediaId,
        supersededAt: Date.now(),
      };

      await db
        .update(mediaAsset)
        .set({
          metadata: JSON.stringify(previewMetadata),
          deletedAt: previewAssetForQuality.deletedAt ?? nowSeconds,
        })
        .where(eq(mediaAsset.id, previewAssetForQuality.id));

      supersededPreviewId = previewAssetForQuality.id;
    }

    return NextResponse.json({
      success: true,
      mediaId,
      url: `/api/media/${mediaId}`,
      filename: storedName,
      originalName: originalName ?? storedName,
      size: buffer.length,
      variant: variant ?? null,
      jobId,
      stepKey,
      priority,
      supersededPreviewId,
    });
  } catch (error) {
    if (error instanceof IncidentNotFoundError) {
      return NextResponse.json({ error: 'Incident not found' }, { status: 404 });
    }
    if (error instanceof IncidentForbiddenError) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Media upload error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
