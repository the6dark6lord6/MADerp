/**
 * Script de test pour vérifier le geocoding Mapbox
 * 
 * Teste différentes adresses pour s'assurer que les coordonnées GPS
 * retournées sont correctes et uniques.
 * 
 * Usage: npm exec tsx scripts/test-mapbox-geocoding.ts
 */

import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env.local for Mapbox token
config({ path: resolve(process.cwd(), '.env.local') });

interface GeocodingResult {
  address: string;
  found: boolean;
  coordinates?: { lat: number; lng: number };
  placeName?: string;
  relevance?: number;
  error?: string;
}

async function geocodeAddress(address: string): Promise<GeocodingResult> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  
  if (!token) {
    return {
      address,
      found: false,
      error: 'NEXT_PUBLIC_MAPBOX_TOKEN manquant dans .env'
    };
  }

  try {
    const response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json?` +
      `access_token=${token}&` +
      `country=CA&` +
      `proximity=-79.0219,48.2426&` +
      `types=address,place`
    );

    if (!response.ok) {
      return {
        address,
        found: false,
        error: `HTTP ${response.status}: ${response.statusText}`
      };
    }

    const data = await response.json();

    if (data.features && data.features.length > 0) {
      const feature = data.features[0];
      const [lng, lat] = feature.center;

      return {
        address,
        found: true,
        coordinates: { lat, lng },
        placeName: feature.place_name,
        relevance: feature.relevance
      };
    } else {
      return {
        address,
        found: false,
        error: 'Aucun résultat trouvé'
      };
    }
  } catch (error) {
    return {
      address,
      found: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

async function main() {
  console.log('🗺️  Test Mapbox Geocoding\n');
  console.log('=' .repeat(80));

  // Adresses de test - incluant celles mentionnées dans les project rules
  const testAddresses = [
    // Villes Québec (Abitibi)
    'Val-d\'Or, QC',
    'Amos, QC',
    'Rouyn-Noranda, QC',
    'La Sarre, QC',
    
    // Adresses spécifiques
    '111 route 111 Amos',
    '123 rue Principale Val-d\'Or',
    
    // Autres provinces pour comparaison
    'Toronto, ON',
    'Vancouver, BC',
    'Montreal, QC',
    
    // Test avec Floride (mentionné dans project rules)
    'Miami, FL',
    'Orlando, FL',
    
    // Edge cases
    '',
    'adresse invalide xyz123',
    'a',
  ];

  const results: GeocodingResult[] = [];

  for (const address of testAddresses) {
    if (!address) {
      console.log('\n⏭️  Saut adresse vide');
      continue;
    }

    console.log(`\n🔍 Test: "${address}"`);
    const result = await geocodeAddress(address);
    results.push(result);

    if (result.found && result.coordinates) {
      console.log(`   ✅ Trouvé: ${result.placeName}`);
      console.log(`   📍 GPS: ${result.coordinates.lat.toFixed(6)}, ${result.coordinates.lng.toFixed(6)}`);
      console.log(`   🎯 Pertinence: ${result.relevance}`);
    } else {
      console.log(`   ❌ Non trouvé: ${result.error}`);
    }

    // Petit délai pour éviter rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  // Analyse des résultats
  console.log('\n\n' + '='.repeat(80));
  console.log('📊 ANALYSE DES RÉSULTATS\n');

  const foundResults = results.filter(r => r.found && r.coordinates);
  console.log(`✅ Adresses trouvées: ${foundResults.length}/${results.length}`);

  // Vérifier les doublons de coordonnées (le bug mentionné)
  console.log('\n🔍 Vérification des doublons de coordonnées...\n');
  
  const coordsMap = new Map<string, string[]>();
  
  foundResults.forEach(result => {
    if (result.coordinates) {
      const key = `${result.coordinates.lat.toFixed(4)},${result.coordinates.lng.toFixed(4)}`;
      const existing = coordsMap.get(key) || [];
      existing.push(result.address);
      coordsMap.set(key, existing);
    }
  });

  let duplicatesFound = false;
  coordsMap.forEach((addresses, coords) => {
    if (addresses.length > 1) {
      duplicatesFound = true;
      console.log(`⚠️  DOUBLON DÉTECTÉ:`);
      console.log(`   Coordonnées: ${coords}`);
      console.log(`   Adresses:`);
      addresses.forEach(addr => console.log(`     - ${addr}`));
      console.log();
    }
  });

  if (!duplicatesFound) {
    console.log('✅ Aucun doublon détecté - toutes les coordonnées sont uniques!\n');
  }

  // Distance entre Val-d'Or et Miami
  const valdor = foundResults.find(r => r.address.includes('Val-d\'Or'));
  const miami = foundResults.find(r => r.address.includes('Miami'));

  if (valdor?.coordinates && miami?.coordinates) {
    const distance = calculateDistance(
      valdor.coordinates.lat,
      valdor.coordinates.lng,
      miami.coordinates.lat,
      miami.coordinates.lng
    );

    console.log('📏 Distances de référence:');
    console.log(`   Val-d'Or ↔ Miami: ${distance.toFixed(0)} km`);
    
    if (distance < 1000) {
      console.log(`   ⚠️  ALERTE: Distance anormalement courte! (devrait être ~3500 km)`);
    } else {
      console.log(`   ✅ Distance cohérente (attendu: ~3500 km)`);
    }
  }

  console.log('\n' + '='.repeat(80));
  console.log('\n💡 Note: Les coordonnées sont arrondies à 4 décimales pour la détection');
  console.log('   de doublons (~11m de précision)');
}

/**
 * Calcule la distance entre deux points GPS (formule de Haversine)
 */
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Rayon de la Terre en km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

main().catch(console.error);
