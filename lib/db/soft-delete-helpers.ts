/**
 * Soft Delete Helpers
 * 
 * Helper functions to filter out soft-deleted records
 */

import { SQL, sql } from 'drizzle-orm';
import { incident, mediaAsset, user, invoice } from '@/db/schema';

/**
 * Filter for active (non-deleted) incidents
 */
export function activeIncidents() {
  return sql`${incident.deletedAt} IS NULL`;
}

/**
 * Filter for active media
 */
export function activeMedia() {
  return sql`${mediaAsset.deletedAt} IS NULL`;
}

/**
 * Filter for active users
 */
export function activeUsers() {
  return sql`${user.deletedAt} IS NULL`;
}

/**
 * Filter for deleted (in recycle bin) incidents
 */
export function deletedIncidents() {
  return sql`${incident.deletedAt} IS NOT NULL`;
}

/**
 * Filter for deleted media
 */
export function deletedMedia() {
  return sql`${mediaAsset.deletedAt} IS NOT NULL`;
}

/**
 * Filter for deleted users
 */
export function deletedUsers() {
  return sql`${user.deletedAt} IS NOT NULL`;
}
