/**
 * Test Mapbox: Comparaison avec/sans restriction Canada
 * 
 * Compare les résultats de geocoding avec et sans le paramètre country=CA
 * pour identifier le bug mentionné où Val-d'Or et Floride donnent les mêmes coordonnées
 * 
 * Usage: npm exec tsx scripts/test-mapbox-canada-vs-usa.ts
 */

import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), '.env.local') });

interface GeoResult {
  lat: number;
  lng: number;
  placeName: string;
  relevance: number;
}

async function geocodeWithParams(
  address: string,
  params: { country?: string; proximity?: string }
): Promise<GeoResult | null> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (!token) throw new Error('Token manquant');

  const searchParams = new URLSearchParams({
    access_token: token,
    types: 'address,place',
    ...(params.country && { country: params.country }),
    ...(params.proximity && { proximity: params.proximity }),
  });

  const response = await fetch(
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json?${searchParams}`
  );

  const data = await response.json();

  if (data.features && data.features.length > 0) {
    const feature = data.features[0];
    const [lng, lat] = feature.center;
    return {
      lat,
      lng,
      placeName: feature.place_name,
      relevance: feature.relevance,
    };
  }

  return null;
}

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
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
  console.log('🗺️  Test Mapbox: Canada vs USA Geocoding\n');
  console.log('='.repeat(80) + '\n');

  const testCases = [
    { address: 'Val-d\'Or, QC', expectedCountry: 'Canada' },
    { address: 'Miami, FL', expectedCountry: 'USA' },
    { address: 'Orlando, FL', expectedCountry: 'USA' },
    { address: 'Amos, QC', expectedCountry: 'Canada' },
  ];

  for (const testCase of testCases) {
    console.log(`📍 Test: "${testCase.address}" (attendu: ${testCase.expectedCountry})\n`);

    // Test 1: Avec country=CA (config actuelle)
    console.log('   🇨🇦 Avec country=CA (config actuelle):');
    const withCanada = await geocodeWithParams(testCase.address, {
      country: 'CA',
      proximity: '-79.0219,48.2426',
    });

    if (withCanada) {
      console.log(`      ✓ ${withCanada.placeName}`);
      console.log(`      📍 ${withCanada.lat.toFixed(6)}, ${withCanada.lng.toFixed(6)}`);
      console.log(`      🎯 Pertinence: ${withCanada.relevance}`);
    } else {
      console.log('      ✗ Aucun résultat');
    }

    // Test 2: Sans restriction de pays
    console.log('\n   🌎 Sans restriction de pays:');
    const withoutRestriction = await geocodeWithParams(testCase.address, {
      proximity: '-79.0219,48.2426',
    });

    if (withoutRestriction) {
      console.log(`      ✓ ${withoutRestriction.placeName}`);
      console.log(`      📍 ${withoutRestriction.lat.toFixed(6)}, ${withoutRestriction.lng.toFixed(6)}`);
      console.log(`      🎯 Pertinence: ${withoutRestriction.relevance}`);
    } else {
      console.log('      ✗ Aucun résultat');
    }

    // Comparaison
    if (withCanada && withoutRestriction) {
      const isSame =
        Math.abs(withCanada.lat - withoutRestriction.lat) < 0.0001 &&
        Math.abs(withCanada.lng - withoutRestriction.lng) < 0.0001;

      if (isSame) {
        console.log('\n   ✅ Même résultat dans les deux cas');
      } else {
        const distance = calculateDistance(
          withCanada.lat,
          withCanada.lng,
          withoutRestriction.lat,
          withoutRestriction.lng
        );
        console.log(`\n   ⚠️  DIFFÉRENCE: ${distance.toFixed(0)} km entre les deux!`);
      }
    }

    console.log('\n' + '-'.repeat(80) + '\n');

    // Petit délai
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  // Test du bug spécifique: Val-d'Or vs Miami
  console.log('='.repeat(80));
  console.log('\n🔍 ANALYSE SPÉCIFIQUE: Val-d\'Or vs Miami (bug rapporté)\n');

  const valdor = await geocodeWithParams('Val-d\'Or, QC', { country: 'CA' });
  const miamiCanada = await geocodeWithParams('Miami, FL', { country: 'CA' });
  const miamiWorld = await geocodeWithParams('Miami, FL', {});

  if (valdor && miamiCanada) {
    const distance = calculateDistance(
      valdor.lat,
      valdor.lng,
      miamiCanada.lat,
      miamiCanada.lng
    );

    console.log(`Val-d'Or (QC):        ${valdor.lat.toFixed(6)}, ${valdor.lng.toFixed(6)}`);
    console.log(`Miami avec CA filter: ${miamiCanada.lat.toFixed(6)}, ${miamiCanada.lng.toFixed(6)}`);
    console.log(`Distance: ${distance.toFixed(0)} km\n`);

    if (distance < 100) {
      console.log('🚨 BUG CONFIRMÉ: Coordonnées presque identiques!');
    } else {
      console.log('✅ Coordonnées différentes (normal)');
    }
  }

  if (miamiWorld) {
    console.log(`\nMiami sans filter:    ${miamiWorld.lat.toFixed(6)}, ${miamiWorld.lng.toFixed(6)}`);
    console.log(`Place name: ${miamiWorld.placeName}`);

    if (valdor && miamiWorld) {
      const realDistance = calculateDistance(
        valdor.lat,
        valdor.lng,
        miamiWorld.lat,
        miamiWorld.lng
      );
      console.log(`Distance Val-d'Or ↔ Miami (réel): ${realDistance.toFixed(0)} km (attendu: ~3500 km)`);
    }
  }

  console.log('\n' + '='.repeat(80));
  console.log('\n💡 CONCLUSION:\n');
  console.log('Le paramètre country=CA force Mapbox à chercher uniquement au Canada.');
  console.log('Pour "Miami, FL", il trouve "Miami Place" à Winnipeg au lieu de Miami, Floride.');
  console.log('\n🔧 SOLUTIONS POSSIBLES:');
  console.log('   1. Retirer country=CA pour recherche mondiale');
  console.log('   2. Détecter les adresses USA (FL, TX, etc.) et ajuster le paramètre');
  console.log('   3. Utiliser proximity sans country pour prioriser Canada sans exclure USA\n');
}

main().catch(console.error);
