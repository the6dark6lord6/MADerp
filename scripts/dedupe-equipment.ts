/**
 * Deduplicate equipment entries by client.
 *
 * Rules:
 * - If multiple equipment rows share the same client_id and VIN, keep the oldest (createdAt) and
 *   reattach all incident_equipment rows to it; delete the others.
 * - If no VIN, but same client_id + (unit_number + type), same treatment.
 *
 * Usage:
 *   npx tsx scripts/dedupe-equipment.ts
 */

import { sql, inArray } from 'drizzle-orm';
import { db } from '@/lib/db';
import { equipment, incidentEquipment } from '@/db/schema';

type EqRow = typeof equipment.$inferSelect;

const DB = db; // drizzle client

async function fetchDuplicates() {
  // Duplicates by VIN within same client
  const dupVin = await DB
    .select({
      client_id: equipment.clientId,
      vin: equipment.vin,
      ids: sql<string>`group_concat(${equipment.id})`,
      count: sql<number>`count(*)`,
    })
    .from(equipment)
    .where(sql`${equipment.vin} IS NOT NULL AND ${equipment.vin} <> ''`)
    .groupBy(equipment.clientId, equipment.vin)
    .having(sql`count(*) > 1`);

  // Duplicates by unit_number + type within same client (when VIN missing)
  const dupUnitType = await DB
    .select({
      client_id: equipment.clientId,
      unit_number: equipment.unitNumber,
      type: equipment.type,
      ids: sql<string>`group_concat(${equipment.id})`,
      count: sql<number>`count(*)`,
    })
    .from(equipment)
    .where(sql`(${equipment.vin} IS NULL OR ${equipment.vin} = '') AND ${equipment.unitNumber} IS NOT NULL AND ${equipment.unitNumber} <> ''`)
    .groupBy(equipment.clientId, equipment.unitNumber, equipment.type)
    .having(sql`count(*) > 1`);

  return { dupVin, dupUnitType };
}

async function loadEquipments(ids: string[]): Promise<EqRow[]> {
  if (!ids.length) return [];
  return DB
    .select()
    .from(equipment)
    .where(inArray(equipment.id, ids))
    .orderBy(equipment.createdAt);
}

async function reattachIncidents(oldIds: string[], keepId: string) {
  if (!oldIds.length) return;
  await DB
    .update(incidentEquipment)
    .set({ equipmentId: keepId })
    .where(inArray(incidentEquipment.equipmentId, oldIds));
}

async function deleteEquipment(ids: string[]) {
  if (!ids.length) return;
  await DB.delete(equipment).where(inArray(equipment.id, ids));
}

async function dedupeGroup(idsCsv: string, reason: string) {
  const ids = idsCsv.split(',').filter(Boolean);
  if (ids.length < 2) return { removed: 0 };

  const rows = await loadEquipments(ids);
  if (rows.length < 2) return { removed: 0 };

  // Keep oldest createdAt (fallback: first)
  const sorted = rows.slice().sort((a, b) => {
    const aDate = a.createdAt ? new Date(a.createdAt as any).getTime() : 0;
    const bDate = b.createdAt ? new Date(b.createdAt as any).getTime() : 0;
    return aDate - bDate;
  });

  const keep = sorted[0];
  const remove = sorted.slice(1).map((r) => r.id);

  await reattachIncidents(remove, keep.id);
  await deleteEquipment(remove);

  console.log(
    `[dedupe] ${reason}: kept ${keep.id}, removed ${remove.length} duplicates (${remove.join(
      ', ',
    )})`,
  );

  return { removed: remove.length };
}

async function main() {
  const { dupVin, dupUnitType } = await fetchDuplicates();
  let removed = 0;

  for (const row of dupVin) {
    const res = await dedupeGroup((row as any).ids, `VIN=${(row as any).vin} client=${(row as any).client_id}`);
    removed += res.removed;
  }

  for (const row of dupUnitType) {
    const res = await dedupeGroup(
      (row as any).ids,
      `unit=${(row as any).unit_number} type=${(row as any).type || 'n/a'} client=${(row as any).client_id}`,
    );
    removed += res.removed;
  }

  console.log(`[dedupe] completed. Removed duplicates: ${removed}`);
}

main().catch((err) => {
  console.error('Deduplication failed', err);
  process.exit(1);
});
