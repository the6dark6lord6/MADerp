import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from '../db/schema';
import { nanoid } from 'nanoid';
import { eq } from 'drizzle-orm';

const client = createClient({
  url: process.env.DATABASE_URL || 'file:.data/mad_crm.db',
});

const db = drizzle(client, { schema });

const servicePoints = [
  {
    name: 'MAD Louvicourt',
    address: '365 Rte 117, Val-d\'Or, QC J9P 7C4',
    lat: 48.071634,
    lng: -77.382723,
    details: 'Pipeline (Ultramar)',
    zone: 'abitibi',
  },
  {
    name: 'MAD Launay',
    address: '815 Rue des Pionniers, Launay, QC J0Y 1W0',
    lat: 48.6446786,
    lng: -78.5349935,
    details: 'Épicerie Dépanneur Rémi',
    zone: 'abitibi',
  },
  {
    name: 'MAD Rivière-Héva',
    address: '675 Rte St Paul N, Rivière-Héva, QC J0Y 2H0',
    lat: 48.238785,
    lng: -78.222029,
    details: 'Shell',
    zone: 'abitibi',
  },
  {
    name: 'MAD Cadillac',
    address: '9594 Av. Larivière, Rouyn-Noranda, QC J0Y 1C0',
    lat: 48.2272274,
    lng: -78.3819,
    details: 'Petro-Canada',
    zone: 'abitibi',
  },
  {
    name: 'MAD Rouyn',
    address: '630 Boul Rideau, Rouyn-Noranda, QC J9X 7G1',
    lat: 48.2426,
    lng: -79.0219,
    details: 'Petro-Canada Gas Station & Petro-Pass Truck Stop',
    zone: 'abitibi',
  },
  {
    name: 'MAD Matagami/Baie-James km 0',
    address: '3125 Bd Industriel, Matagami, QC J0Y 2A0',
    lat: 49.7554,
    lng: -77.6589,
    details: 'Petro-Pass Relais Routiers (24h)',
    zone: 'baie-james',
  },
  {
    name: 'MAD Baie-James Km 381',
    address: '381 James Bay Rd, Eeyou Istchee Baie-James, QC J0Y 3B0',
    lat: 51.3833,
    lng: -76.6667,
    details: 'Relais routier Km 381 (24h)',
    zone: 'baie-james',
  },
  {
    name: 'MAD Baie-James Inuit Airport',
    address: 'KM590 Rte Billy-Diamond, Radisson, QC J0Y 2X0',
    lat: 53.6261817,
    lng: -77.6947245,
    details: 'Grand River Airport / Aéroport de La Grande-Rivière',
    zone: 'baie-james',
  },
  {
    name: 'MAD La Vérendrye',
    address: 'Rte 117, Le Domaine, QC J0W 1E0',
    lat: 47.041429,
    lng: -76.534383,
    details: 'Aire de service Le Domaine Sepaq',
    zone: 'abitibi',
  },
  {
    name: 'MAD Grand-Remous',
    address: '1159 Trans-Canada Hwy, Grand-Remous, QC J9E 3A9',
    lat: 46.4756,
    lng: -75.8751,
    details: 'Relais 117 (Shell)',
    zone: 'abitibi',
  },
  {
    name: 'MAD Notre-Dame-du-Nord',
    address: '86 Rue Ontario, Notre-Dame-du-Nord, QC J0Z 3B0',
    lat: 47.5937245,
    lng: -79.496446,
    details: 'Petro-Canada',
    zone: 'abitibi',
  },
];

async function ensureBranch(slug: string, name: string, territory: string) {
  const existing = await db
    .select()
    .from(schema.branch)
    .where(eq(schema.branch.slug, slug))
    .limit(1);

  if (existing.length > 0) {
    return existing[0].id;
  }

  const id = nanoid();
  await db.insert(schema.branch).values({
    id,
    slug,
    name,
    territory,
  });
  console.info(`🏷️  Branch créée (${name})`);
  return id;
}

async function seedServicePoints() {
  console.info('📍 Insertion des points de service MAD...\n');

  const abitibiBranchId = await ensureBranch(
    'abitibi',
    'Succursale Abitibi',
    'Val-d’Or, Rouyn, La Sarre, Amos',
  );
  const baieJamesBranchId = await ensureBranch(
    'baie-james',
    'Succursale Baie-James',
    'Matagami et route de la Baie-James',
  );

  for (const point of servicePoints) {
    const id = nanoid();
    
    await db.insert(schema.servicePoint).values({
      id,
      name: point.name,
      address: point.address,
      lat: point.lat,
      lng: point.lng,
      branchId: point.zone === 'baie-james' ? baieJamesBranchId : abitibiBranchId,
      geofenceRadiusMeters: 250, // Default 250m
      active: true,
    });
    
    console.info(`✓ ${point.name}`);
    console.info(`  ${point.details}`);
    console.info(`  ${point.address}`);
    console.info(`  GPS: ${point.lat}, ${point.lng}\n`);
  }

  console.info(`✅ ${servicePoints.length} points de service créés!\n`);
  console.info('🗺️  Territoire couvert:');
  console.info('  - Abitibi-Témiscamingue');
  console.info('  - Route de la Baie-James (km 0 → km 590)');
  console.info('  - Réserve faunique La Vérendrye');
  console.info('\n🔵 Geofence par défaut: 250m autour de chaque point');
  
  client.close();
}

seedServicePoints()
  .catch((e) => {
    console.error('❌ Erreur:', e);
    process.exit(1);
  });
