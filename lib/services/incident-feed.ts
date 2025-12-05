import { db } from '@/lib/db';
import { incidentFeedEntry, user } from '@/db/schema';
import { nanoid } from 'nanoid';
import { and, eq, lt } from 'drizzle-orm';

type VisibilityRole = 'tech' | 'dispatcher' | 'admin' | 'client';

interface LogFeedEntryOptions {
  incidentId: string;
  authorId?: string | null;
  authorRole?: 'tech' | 'dispatcher' | 'admin' | 'client' | 'system';
  entryType:
    | 'note'
    | 'state_change'
    | 'media'
    | 'system_alert'
    | 'question'
    | 'answer'
    | 'ai_summary';
  contentText?: string | null;
  contentJson?: Record<string, unknown> | null;
  attachments?: Array<Record<string, unknown>>;
  visibility?: VisibilityRole[];
}

function parseJsonField<T>(value: unknown, fallback: T, label: string): T {
  if (value === null || value === undefined) {
    return fallback;
  }

  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T;
    } catch (error) {
      console.warn(`Failed to parse ${label}:`, error, 'Raw value:', value);
      return fallback;
    }
  }

  return value as T;
}

export async function logIncidentFeedEntry({
  incidentId,
  authorId = null,
  authorRole = 'system',
  entryType,
  contentText,
  contentJson,
  attachments,
  visibility = ['tech', 'dispatcher', 'admin'],
}: LogFeedEntryOptions) {
  await db.insert(incidentFeedEntry).values({
    id: nanoid(),
    incidentId,
    authorId,
    authorRole,
    entryType,
    contentText: contentText || null,
    contentJson: contentJson ?? null,
    attachments: attachments ?? null,
    visibility,
  });
}

export async function listIncidentFeedEntries(
  incidentId: string,
  role: VisibilityRole,
  cursor?: number,
  limit = 50,
) {
  const cursorDate = typeof cursor === 'number' ? new Date(cursor) : null;
  const whereClause = cursorDate
    ? and(
        eq(incidentFeedEntry.incidentId, incidentId),
        lt(incidentFeedEntry.createdAt, cursorDate),
      )
    : eq(incidentFeedEntry.incidentId, incidentId);

  // Join avec user pour récupérer le nom de l'auteur
  const rows = await db
    .select({
      entry: incidentFeedEntry,
      authorName: user.name,
    })
    .from(incidentFeedEntry)
    .leftJoin(user, eq(incidentFeedEntry.authorId, user.id))
    .where(whereClause)
    .orderBy(incidentFeedEntry.createdAt, incidentFeedEntry.id)
    .limit(limit);

  return rows
    .map((row) => {
      const entry = row.entry;
      
      // Safe JSON parsing with fallback
      const parsedContentJson = parseJsonField<Record<string, unknown> | null>(
        entry.contentJson,
        null,
        `contentJson for feed entry ${entry.id}`,
      );
      const parsedAttachments = parseJsonField<Array<Record<string, unknown>>>(
        entry.attachments,
        [],
        `attachments for feed entry ${entry.id}`,
      );

      return {
        ...entry,
        authorName: row.authorName || null, // Nom de l'utilisateur depuis JOIN
        visibility: (entry.visibility as VisibilityRole[] | null) ?? [
          'tech',
          'dispatcher',
          'admin',
        ],
        contentJson: parsedContentJson,
        attachments: parsedAttachments,
      };
    })
    .filter((entry) => entry.visibility.includes(role));
}
