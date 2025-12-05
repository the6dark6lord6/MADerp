/**
 * Script de test pour l'autocomplete d'adresses Mapbox
 * 
 * Tests à effectuer:
 * 1. Val-d'Or, QC → doit retourner des suggestions au Québec
 * 2. Miami, FL → doit retourner des suggestions en Floride
 * 3. 123 Rue Principale → doit retourner des suggestions au Canada (par défaut)
 */

import { config } from 'dotenv';
import { resolve } from 'path';

// Charger les variables d'environnement depuis .env.local
config({ path: resolve(process.cwd(), '.env.local') });

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

if (!MAPBOX_TOKEN) {
  console.error('❌ NEXT_PUBLIC_MAPBOX_TOKEN manquant');
  process.exit(1);
}

// Fonction de détection pays (copiée de AddressAutocomplete)
function detectCountry(address: string): 'USA' | 'CA' | 'auto' {
  const canadianProvinceCodes = /\b(QC|ON|BC|AB|MB|SK|NS|NB|NL|PE|NT|YT|NU)\b/i;
  const usaStateCodes = /\b(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)\b/i;
  
  const hasCanadianCode = canadianProvinceCodes.test(address);
  const hasUSACode = usaStateCodes.test(address);
  
  if (hasUSACode && !hasCanadianCode) return 'USA';
  if (hasCanadianCode) return 'CA';
  return 'auto';
}

async function testAutocomplete(query: string) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`🔍 Test: "${query}"`);
  console.log('='.repeat(60));
  
  const country = detectCountry(query);
  console.log(`📍 Pays détecté: ${country}`);
  
  const params = new URLSearchParams({
    access_token: MAPBOX_TOKEN!,
    proximity: '-79.0219,48.2426', // Priorise Abitibi
    types: 'address,place',
    limit: '5',
    autocomplete: 'true',
  });
  
  // Restreindre selon détection
  if (country === 'CA') {
    params.set('country', 'CA');
  } else if (country === 'USA') {
    params.set('country', 'US');
  }
  
  try {
    const response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?${params}`
    );
    
    if (!response.ok) {
      throw new Error(`Mapbox API error: ${response.status}`);
    }
    
    const data = await response.json();
    
    console.log(`\n✓ Résultats: ${data.features?.length || 0} suggestions`);
    
    if (data.features && data.features.length > 0) {
      console.log('\n📍 Top 5 suggestions:');
      data.features.forEach((feature: any, index: number) => {
        const [lng, lat] = feature.center;
        console.log(`  ${index + 1}. ${feature.place_name}`);
        console.log(`     GPS: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
      });
    } else {
      console.log('⚠️  Aucune suggestion trouvée');
    }
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

async function main() {
  console.log('🗺️  Test de l\'autocomplete Mapbox avec détection USA/Canada');
  console.log('='.repeat(60));
  
  // Test 1: Adresse au Québec
  await testAutocomplete('Val-d\'Or, QC');
  
  // Test 2: Adresse en Floride
  await testAutocomplete('Miami, FL');
  
  // Test 3: Adresse partielle (pas de code province/état)
  await testAutocomplete('123 Rue Principale');
  
  // Test 4: Adresse Texas
  await testAutocomplete('Austin, TX');
  
  // Test 5: Adresse Ontario
  await testAutocomplete('Toronto, ON');
  
  console.log('\n' + '='.repeat(60));
  console.log('✅ Tests terminés');
}

main();
