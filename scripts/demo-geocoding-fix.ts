/**
 * Demo visuelle du fix de geocoding
 * 
 * Affiche un tableau comparatif avant/après le fix
 * 
 * Usage: npm exec tsx scripts/demo-geocoding-fix.ts
 */

import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), '.env.local') });

interface ComparisonResult {
  address: string;
  before: {
    place: string;
    coords: string;
    country: string;
  };
  after: {
    place: string;
    coords: string;
    country: string;
  };
  fixed: boolean;
}

async function geocode(address: string, useCountryFilter: boolean) {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  
  const params = new URLSearchParams({
    access_token: token!,
    proximity: '-79.0219,48.2426',
    types: 'address,place',
  });

  if (useCountryFilter) {
    params.set('country', 'CA');
  } else {
    // Smart detection (logique du fix)
    const canadianProvinceCodes = /\b(QC|ON|BC|AB|MB|SK|NS|NB|NL|PE|NT|YT|NU)\b/i;
    const usaStateCodes = /\b(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)\b/i;
    
    const hasCanadianCode = canadianProvinceCodes.test(address);
    const hasUSACode = usaStateCodes.test(address);
    const isUSA = hasUSACode && !hasCanadianCode;
    
    if (!isUSA) {
      params.set('country', 'CA');
    }
  }

  const response = await fetch(
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json?${params}`
  );

  const data = await response.json();

  if (data.features && data.features.length > 0) {
    const feature = data.features[0];
    const [lng, lat] = feature.center;
    
    const countryMatch = feature.place_name.match(/(Canada|United States)/);
    const country = countryMatch ? countryMatch[1] : 'Unknown';

    return {
      place: feature.place_name.split(',').slice(0, 2).join(','),
      coords: `${lat.toFixed(2)}°N, ${lng.toFixed(2)}°W`,
      country,
    };
  }

  return {
    place: 'Non trouvé',
    coords: 'N/A',
    country: 'N/A',
  };
}

async function main() {
  console.log('\n╔══════════════════════════════════════════════════════════════════════════════╗');
  console.log('║             🗺️  DÉMONSTRATION FIX MAPBOX GEOCODING                          ║');
  console.log('╚══════════════════════════════════════════════════════════════════════════════╝\n');

  const testAddresses = [
    'Val-d\'Or, QC',
    'Miami, FL',
    'Orlando, FL',
    'Amos, QC',
  ];

  const results: ComparisonResult[] = [];

  console.log('⏳ Génération des résultats...\n');

  for (const address of testAddresses) {
    const before = await geocode(address, true); // Avec country=CA forcé (avant)
    await new Promise(resolve => setTimeout(resolve, 100));
    const after = await geocode(address, false); // Avec détection smart (après)
    await new Promise(resolve => setTimeout(resolve, 100));

    const fixed = before.country !== after.country || before.coords !== after.coords;

    results.push({
      address,
      before,
      after,
      fixed,
    });
  }

  // Affichage tableau
  console.log('┌────────────────────┬───────────────────────────────────┬───────────────────────────────────┬────────┐');
  console.log('│ Adresse            │ ❌ AVANT (country=CA forcé)       │ ✅ APRÈS (détection smart)        │ Status │');
  console.log('├────────────────────┼───────────────────────────────────┼───────────────────────────────────┼────────┤');

  for (const result of results) {
    const statusIcon = result.fixed ? '🔧 FIX' : '✓ OK';
    const statusColor = result.fixed ? '🟡' : '🟢';

    // Ligne 1: Adresse et pays
    console.log(
      `│ ${result.address.padEnd(18)} │ ${result.before.country.padEnd(33)} │ ${result.after.country.padEnd(33)} │ ${statusIcon.padEnd(6)} │`
    );

    // Ligne 2: Coordonnées
    console.log(
      `│ ${' '.repeat(18)} │ ${result.before.coords.padEnd(33)} │ ${result.after.coords.padEnd(33)} │ ${statusColor.padEnd(6)} │`
    );

    // Ligne 3: Nom du lieu
    const beforePlace = result.before.place.length > 31 
      ? result.before.place.substring(0, 28) + '...' 
      : result.before.place;
    const afterPlace = result.after.place.length > 31 
      ? result.after.place.substring(0, 28) + '...' 
      : result.after.place;

    console.log(
      `│ ${' '.repeat(18)} │ ${beforePlace.padEnd(33)} │ ${afterPlace.padEnd(33)} │ ${' '.repeat(6)} │`
    );

    console.log('├────────────────────┼───────────────────────────────────┼───────────────────────────────────┼────────┤');
  }

  console.log('└────────────────────┴───────────────────────────────────┴───────────────────────────────────┴────────┘\n');

  // Résumé
  const fixedCount = results.filter(r => r.fixed).length;
  console.log('📊 RÉSUMÉ:\n');
  console.log(`   • Total adresses testées: ${results.length}`);
  console.log(`   • Adresses corrigées: ${fixedCount}`);
  console.log(`   • Adresses inchangées: ${results.length - fixedCount}\n`);

  if (fixedCount > 0) {
    console.log('✅ Le fix améliore les résultats pour les adresses USA!\n');
    console.log('🔍 Détails des corrections:\n');
    
    results.filter(r => r.fixed).forEach(r => {
      console.log(`   "${r.address}"`);
      console.log(`      AVANT: ${r.before.place} (${r.before.country})`);
      console.log(`      APRÈS: ${r.after.place} (${r.after.country})`);
      console.log();
    });
  }

  console.log('╔══════════════════════════════════════════════════════════════════════════════╗');
  console.log('║  💡 Le fix détecte automatiquement les codes USA (FL, NY, TX, etc.)         ║');
  console.log('║     et retire la restriction country=CA pour permettre résultats mondiaux   ║');
  console.log('╚══════════════════════════════════════════════════════════════════════════════╝\n');
}

main().catch(console.error);
