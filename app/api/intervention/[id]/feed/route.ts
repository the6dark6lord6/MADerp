import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import {
  assertIncidentAccess,
  IncidentForbiddenError,
  IncidentNotFoundError,
} from '@/lib/api/incident-access';
import { listIncidentFeedEntries, logIncidentFeedEntry } from '@/lib/services/incident-feed';

type VisibilityRole = 'tech' | 'dispatcher' | 'admin' | 'client';

function mapUserRole(role: string): VisibilityRole {
  if (role === 'superadmin') return 'admin';
  if (role === 'dispatcher' || role === 'admin' || role === 'tech' || role === 'client') {
    return role;
  }
  return 'tech';
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    const { id: incidentId } = await params;
    await assertIncidentAccess(incidentId, session, {
      allowUnassigned: true,
      allowProposalAccess: true,
    });

    const role = mapUserRole(session.user.role);
    const cursorParam = request.nextUrl.searchParams.get('cursor');
    const cursor = cursorParam ? Number(cursorParam) : undefined;

    const entries = await listIncidentFeedEntries(incidentId, role, cursor);

    return NextResponse.json({
      success: true,
      entries,
      nextCursor: entries.length > 0 ? entries[entries.length - 1].createdAt : null,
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
    console.error('Error fetching feed:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    const { id: incidentId } = await params;
    await assertIncidentAccess(incidentId, session);

    const body = await request.json();
    const {
      entryType = 'note',
      contentText,
      contentJson,
      attachments,
      visibility,
    } = body;

    if (!contentText && !contentJson && !attachments) {
      return NextResponse.json(
        { error: 'contentText or contentJson or attachments required' },
        { status: 400 },
      );
    }

    const visibleRoles: VisibilityRole[] | undefined =
      Array.isArray(visibility) && visibility.length > 0
        ? (visibility.filter((role: string) =>
            ['tech', 'dispatcher', 'admin', 'client'].includes(role),
          ) as VisibilityRole[])
        : undefined;

    const authorRole = mapUserRole(session.user.role);

    await logIncidentFeedEntry({
      incidentId,
      authorId: session.user.id,
      authorRole,
      entryType,
      contentText,
      contentJson,
      attachments,
      visibility: visibleRoles,
    });

    return NextResponse.json({ success: true });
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
    console.error('Error creating feed entry:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
