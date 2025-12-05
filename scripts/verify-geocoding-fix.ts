/**
 * Vérification du fix de geocoding
 * 
 * Simule la logique améliorée qui détecte les codes d'état USA
 * et ajuste automatiquement les paramètres Mapbox
 * 
 * Usage: npm exec tsx scripts/verify-geocoding-fix.ts
 */

import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), '.env.local') });

interface GeoResult {
  address: string;
  detectedUSA: boolean;
  countryFilter: string;
  found: boolean;
  coordinates?: { lat: number; lng: number };
  placeName?: string;
  distance?: number;
}

async function geocodeWithSmartDetection(address: string): Promise<GeoResult> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (!token) throw new Error('Token manquant');

  // Détecter les codes d'état USA (même logique que le fix)
  const canadianProvinceCodes = /\b(QC|ON|BC|AB|MB|SK|NS|NB|NL|PE|NT|YT|NU)\b/i;
  const usaStateCodes = /\b(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)\b/i;
  
  // USA seulement si code USA présent ET pas de code province canadienne
  const hasCanadianCode = canadianProvinceCodes.test(address);
  const hasUSACode = usaStateCodes.test(address);
  const isUSA = hasUSACode && !hasCanadianCode;

  // Construire paramètres
  const params = new URLSearchParams({
    access_token: token,
    proximity: '-79.0219,48.2426',
    types: 'address,place',
  });

  if (!isUSA) {
    params.set('country', 'CA');
  }

  const response = await fetch(
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json?${params}`
  );

  const data = await response.json();

  const result: GeoResult = {
    address,
    detectedUSA: isUSA,
    countryFilter: isUSA ? 'none' : 'CA',
    found: false,
  };

  if (data.features && data.features.length > 0) {
    const feature = data.features[0];
    const [lng, lat] = feature.center;
    result.found = true;
    result.coordinates = { lat, lng };
    result.placeName = feature.place_name;
  }

  return result;
}

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function main() {
  console.log('✅ Vérification du Fix Geocoding\n');
  console.log('=' .repeat(80) + '\n');

  const testCases = [
    {
      name: 'Adresses Québec (doivent rester au Canada)',
      addresses: ['Val-d\'Or, QC', 'Amos, QC', '111 route 111 Amos, QC'],
    },
    {
      name: 'Adresses USA (doivent trouver USA maintenant)',
      addresses: ['Miami, FL', 'Orlando, FL', '123 Main St, New York, NY'],
    },
    {
      name: 'Adresses ambiguës (doivent prioriser Canada)',
      addresses: ['Toronto', 'Vancouver', 'Montreal'],
    },
  ];

  const allResults: GeoResult[] = [];

  for (const category of testCases) {
    console.log(`📂 ${category.name}\n`);

    for (const address of category.addresses) {
      const result = await geocodeWithSmartDetection(address);
      allResults.push(result);

      const usaFlag = result.detectedUSA ? '🇺🇸' : '🇨🇦';
      console.log(`   ${usaFlag} "${address}"`);
      console.log(`      Détection: ${result.detectedUSA ? 'USA' : 'Canada'} → Filter: ${result.countryFilter}`);

      if (result.found && result.coordinates && result.placeName) {
        console.log(`      ✓ ${result.placeName}`);
        console.log(`      📍 ${result.coordinates.lat.toFixed(6)}, ${result.coordinates.lng.toFixed(6)}`);
      } else {
        console.log(`      ✗ Non trouvé`);
      }

      console.log();
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    console.log('-'.repeat(80) + '\n');
  }

  // Vérification du bug original
  console.log('=' .repeat(80));
  console.log('\n🔍 VÉRIFICATION BUG ORIGINAL: Val-d\'Or vs Miami\n');

  const valdor = allResults.find((r) => r.address.includes('Val-d\'Or'));
  const miami = allResults.find((r) => r.address.includes('Miami'));

  if (valdor?.coordinates && miami?.coordinates) {
    const distance = calculateDistance(
      valdor.coordinates.lat,
      valdor.coordinates.lng,
      miami.coordinates.lat,
      miami.coordinates.lng
    );

    console.log(`Val-d'Or: ${valdor.coordinates.lat.toFixed(6)}, ${valdor.coordinates.lng.toFixed(6)}`);
    console.log(`   → ${valdor.placeName}\n`);
    console.log(`Miami:    ${miami.coordinates.lat.toFixed(6)}, ${miami.coordinates.lng.toFixed(6)}`);
    console.log(`   → ${miami.placeName}\n`);
    console.log(`Distance: ${distance.toFixed(0)} km\n`);

    // Vérifier si Miami est vraiment en Floride
    const isMiamiInFlorida = miami.placeName?.includes('Florida');
    const isReasonableDistance = distance > 2000 && distance < 4000;

    if (isMiamiInFlorida && isReasonableDistance) {
      console.log('✅ BUG CORRIGÉ!');
      console.log('   - Miami retourne maintenant Miami, Floride');
      console.log(`   - Distance réaliste: ${distance.toFixed(0)} km (attendu: ~2500-3500 km)`);
    } else if (!isMiamiInFlorida) {
      console.log('❌ BUG PERSISTE: Miami ne retourne pas la Floride');
      console.log(`   Résultat: ${miami.placeName}`);
    } else {
      console.log('⚠️  Résultat incertain');
      console.log(`   Miami en Floride: ${isMiamiInFlorida}`);
      console.log(`   Distance: ${distance.toFixed(0)} km`);
    }
  }

  console.log('\n' + '=' .repeat(80));
  console.log('\n💡 RÉSUMÉ:\n');
  console.log('Le fix détecte automatiquement les codes d\'état USA (FL, TX, NY, etc.)');
  console.log('et ajuste le paramètre country= en conséquence:');
  console.log('   • Adresses QC/ON/BC → country=CA (restreint au Canada)');
  console.log('   • Adresses FL/NY/TX → pas de restriction (recherche mondiale)');
  console.log('   • Proximity=-79,48 priorise toujours Abitibi pour résultats canadiens\n');
}

main().catch(console.error);
