/**
 * DELETE /api/incidents/[id]/delete-debug
 * 
 * Debug endpoint to delete an intervention
 * Only available in development mode
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { incident } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Only allow in development
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json(
      { error: 'Debug endpoints not available in production' },
      { status: 403 }
    );
  }

  const { id } = await params;

  try {
    // Delete the incident
    // All related records (deliverables, events, iterations, etc.) 
    // will be automatically deleted via CASCADE foreign key constraints
    await db.delete(incident).where(eq(incident.id, id));

    return NextResponse.json({
      success: true,
      message: `Intervention ${id} supprimée avec succès`,
    });
  } catch (error) {
    console.error('Error deleting incident:', error);
    return NextResponse.json(
      {
        error: 'Failed to delete incident',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
