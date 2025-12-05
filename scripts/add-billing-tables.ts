/**
 * Script: Ajouter tables de facturation
 * 
 * Ajoute:
 * - invoice
 * - billing_snooze_log
 * - quickbooks_mapping
 */

import { db } from '../lib/db';
import { sql } from 'drizzle-orm';

async function addBillingTables() {
  console.log('🚀 Ajout des tables de facturation...\n');

  try {
    // Table: invoice
    console.log('Création table: invoice');
    await db.run(sql`
      CREATE TABLE IF NOT EXISTS invoice (
        id TEXT PRIMARY KEY,
        invoice_number TEXT NOT NULL UNIQUE,
        incident_id TEXT NOT NULL REFERENCES incident(id),
        
        -- Client info
        client_company TEXT NOT NULL,
        client_contact TEXT,
        client_email TEXT,
        client_phone TEXT,
        client_address TEXT,
        
        -- Status
        status TEXT NOT NULL DEFAULT 'draft',
        
        -- Montants (en cents)
        subtotal_cents INTEGER NOT NULL,
        tps_cents INTEGER NOT NULL,
        tvq_cents INTEGER NOT NULL,
        total_cents INTEGER NOT NULL,
        
        -- Data (JSON)
        line_items TEXT NOT NULL,
        adjustments TEXT,
        
        -- Metadata
        notes TEXT,
        terms_net INTEGER NOT NULL DEFAULT 30,
        discount_percent INTEGER DEFAULT 0,
        
        -- Dates
        issued_at INTEGER,
        due_at INTEGER,
        paid_at INTEGER,
        
        -- Payment
        payment_method TEXT,
        payment_reference TEXT,
        
        -- Tracking
        created_by TEXT NOT NULL REFERENCES user(id),
        sent_by TEXT REFERENCES user(id),
        approved_by TEXT REFERENCES user(id),
        
        -- PDF & QuickBooks
        pdf_url TEXT,
        quickbooks_id TEXT,
        quickbooks_sync_token TEXT,
        quickbooks_last_sync_at INTEGER,
        
        created_at INTEGER NOT NULL DEFAULT (unixepoch()),
        updated_at INTEGER NOT NULL DEFAULT (unixepoch())
      );
    `);
    console.log('✅ Table invoice créée\n');

    // Table: billing_snooze_log
    console.log('Création table: billing_snooze_log');
    await db.run(sql`
      CREATE TABLE IF NOT EXISTS billing_snooze_log (
        id TEXT PRIMARY KEY,
        invoice_id TEXT REFERENCES invoice(id),
        incident_id TEXT NOT NULL REFERENCES incident(id) ON DELETE CASCADE,
        
        -- Qui & Quand
        snoozed_by TEXT NOT NULL REFERENCES user(id),
        snoozed_at INTEGER NOT NULL DEFAULT (unixepoch()),
        
        -- Raison (feedback, pas blâme)
        reason_category TEXT NOT NULL,
        reason_detail TEXT,
        reason_video_url TEXT,
        
        -- Snooze duration
        snooze_hours INTEGER NOT NULL,
        original_deadline INTEGER NOT NULL,
        new_deadline INTEGER NOT NULL,
        
        -- Support
        needs_support INTEGER NOT NULL DEFAULT 0,
        support_notified INTEGER NOT NULL DEFAULT 0,
        escalated_to TEXT REFERENCES user(id),
        escalated_to_role TEXT,
        
        -- Resolution
        resolved_at INTEGER,
        resolution_notes TEXT,
        
        created_at INTEGER NOT NULL DEFAULT (unixepoch())
      );
    `);
    console.log('✅ Table billing_snooze_log créée\n');

    // Table: quickbooks_mapping
    console.log('Création table: quickbooks_mapping');
    await db.run(sql`
      CREATE TABLE IF NOT EXISTS quickbooks_mapping (
        id TEXT PRIMARY KEY,
        mad_entity_type TEXT NOT NULL,
        mad_entity_id TEXT NOT NULL,
        qb_entity_id TEXT NOT NULL,
        qb_sync_token TEXT,
        last_synced_at INTEGER NOT NULL DEFAULT (unixepoch()),
        sync_status TEXT NOT NULL DEFAULT 'pending',
        sync_error TEXT,
        created_at INTEGER NOT NULL DEFAULT (unixepoch()),
        updated_at INTEGER NOT NULL DEFAULT (unixepoch())
      );
    `);
    console.log('✅ Table quickbooks_mapping créée\n');

    console.log('🎉 Toutes les tables de facturation ont été créées avec succès!');
    console.log('\n📊 Résumé:');
    console.log('  - invoice (facturation)');
    console.log('  - billing_snooze_log (snooze support-oriented)');
    console.log('  - quickbooks_mapping (sync QB)');
    
  } catch (error) {
    console.error('❌ Erreur lors de la création des tables:', error);
    throw error;
  }
}

addBillingTables()
  .then(() => {
    console.log('\n✅ Script terminé avec succès');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Script échoué:', error);
    process.exit(1);
  });
