/**
 * Script pour ajouter les nouveaux champs à la table invoice
 * 
 * Nouveaux champs (2025-11-20):
 * - intervention_location
 * - unit_number
 * - problem_description
 * - tech_names
 * - intervention_date
 * - discount_cents
 * - generated_at
 * - due_date
 * - email_sent_at
 * - quickbooks_synced_at
 */

import { db } from '../lib/db';
import { sql } from 'drizzle-orm';

async function addInvoiceFields() {
  console.log('📝 Adding new fields to invoice table...\n');
  
  const fieldsToAdd = [
    { name: 'intervention_location', type: 'TEXT', description: 'Lieu intervention' },
    { name: 'unit_number', type: 'TEXT', description: 'No unité' },
    { name: 'problem_description', type: 'TEXT', description: 'Description problème' },
    { name: 'tech_names', type: 'TEXT', description: 'Noms techs avec titres' },
    { name: 'intervention_date', type: 'INTEGER', description: 'Date intervention' },
    { name: 'discount_cents', type: 'INTEGER DEFAULT 0', description: 'Montant rabais' },
    { name: 'generated_at', type: 'INTEGER', description: 'Timestamp génération' },
    { name: 'due_date', type: 'INTEGER', description: 'Date échéance' },
    { name: 'email_sent_at', type: 'INTEGER', description: 'Timestamp envoi email' },
    { name: 'quickbooks_synced_at', type: 'INTEGER', description: 'Timestamp sync QB' },
  ];
  
  // Check columns existantes
  const pragma = await db.run(sql`PRAGMA table_info(invoice)`);
  const existingColumns = pragma.rows?.map((r: any) => r.name) || [];
  
  for (const field of fieldsToAdd) {
    if (existingColumns.includes(field.name)) {
      console.log(`✓ ${field.name} - already exists`);
      continue;
    }
    
    try {
      await db.run(sql.raw(`ALTER TABLE invoice ADD COLUMN ${field.name} ${field.type}`));
      console.log(`✅ ${field.name} - added (${field.description})`);
    } catch (err: any) {
      console.error(`❌ ${field.name} - error:`, err.message);
    }
  }
  
  console.log('\n✅ Invoice table updated');
}

addInvoiceFields()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Error:', err);
    process.exit(1);
  });
