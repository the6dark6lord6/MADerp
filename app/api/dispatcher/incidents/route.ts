/**
 * API Dispatcher Incidents
 * 
 * 2025-11-20: Validation flexible pour soutenir le dispatch
 * - Accepte info minimale
 * - Caller info utilisé comme fallback
 * - GPS optionnel si adresse fournie
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { db } from '@/lib/db';
import { branch, client, equipment, equipmentType, incident, incidentEquipment, incidentEvent, user } from '@/db/schema';
import { desc, eq, ne, and, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { createInitialContext } from '@/lib/services/intervention-state-machine';
import { logIncidentFeedEntry } from '@/lib/services/incident-feed';

const DISPATCH_ROLES = new Set(['dispatcher', 'admin', 'superadmin']);

function assertDispatcher(role: string) {
  if (!DISPATCH_ROLES.has(role)) {
    throw new Error('forbidden');
  }
}

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HIGH_DEPOSIT_THRESHOLD_CENTS = 250000;

function coerceBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    return normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'oui';
  }
  return false;
}

async function ensureClientEquipmentTables() {
  // Création minimale si tables absentes (pour éviter SQLITE_ERROR: no such table)
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS client (
      id text PRIMARY KEY NOT NULL,
      name text NOT NULL,
      phone text,
      email text,
      address text,
      contact_name text,
      contact_phone text,
      billing_method text,
      deposit_required integer DEFAULT (1) NOT NULL,
      notes text,
      createdAt integer DEFAULT (unixepoch()) NOT NULL,
      updatedAt integer DEFAULT (unixepoch()) NOT NULL
    );
  `);

  await db.run(sql`
    CREATE TABLE IF NOT EXISTS equipment (
      id text PRIMARY KEY NOT NULL,
      client_id text NOT NULL,
      unit_number text,
      vin text,
      type text,
      equipment_type_id text,
      mobility text,
      make text,
      model text,
      year integer,
      color text,
      notes text,
      status text DEFAULT ('active'),
      branch_id text,
      location text,
      odometer_km real,
      engine_hours real,
      created_at integer DEFAULT (unixepoch()) NOT NULL,
      updated_at integer DEFAULT (unixepoch()) NOT NULL
    );
  `);

  await db.run(sql`
    CREATE TABLE IF NOT EXISTS incident_equipment (
      id text PRIMARY KEY NOT NULL,
      incident_id text NOT NULL,
      equipment_id text NOT NULL,
      role text,
      notes text,
      created_at integer DEFAULT (unixepoch()) NOT NULL
    );
  `);

  const equipmentColumns = await db.all<{ name: string }>(sql`PRAGMA table_info(equipment);`);
  const has = (col: string) => equipmentColumns.some((c) => c.name === col);
  if (!has('equipment_type_id')) {
    await db.run(sql`ALTER TABLE equipment ADD COLUMN equipment_type_id text;`);
  }
  if (!has('mobility')) {
    await db.run(sql`ALTER TABLE equipment ADD COLUMN mobility text;`);
  }
  if (!has('status')) {
    await db.run(sql`ALTER TABLE equipment ADD COLUMN status text DEFAULT ('active');`);
  }
  if (!has('branch_id')) {
    await db.run(sql`ALTER TABLE equipment ADD COLUMN branch_id text;`);
  }
  if (!has('location')) {
    await db.run(sql`ALTER TABLE equipment ADD COLUMN location text;`);
  }
  if (!has('odometer_km')) {
    await db.run(sql`ALTER TABLE equipment ADD COLUMN odometer_km real;`);
  }
  if (!has('engine_hours')) {
    await db.run(sql`ALTER TABLE equipment ADD COLUMN engine_hours real;`);
  }
}

async function ensureIncidentClientIdColumn() {
  // Older local DBs were created without client_id; add it if missing to match the Drizzle schema
  const columns = await db.all<{ name: string }>(sql`PRAGMA table_info(incident);`);
  const hasClientId = columns.some((col) => col.name === 'client_id');
  if (!hasClientId) {
    await db.run(sql`ALTER TABLE incident ADD COLUMN client_id text;`);
  }
}

async function ensureClientBillingColumns() {
  const columns = await db.all<{ name: string }>(sql`PRAGMA table_info(client);`);
  const hasBillingMethod = columns.some((col) => col.name === 'billing_method');
  const hasDepositRequired = columns.some((col) => col.name === 'deposit_required');

  if (!hasBillingMethod) {
    await db.run(sql`ALTER TABLE client ADD COLUMN billing_method text;`);
  }
  if (!hasDepositRequired) {
    await db.run(sql`ALTER TABLE client ADD COLUMN deposit_required integer DEFAULT (1) NOT NULL;`);
  }
}

interface CreateIncidentPayload {
  companyName: string;
  companyPhone: string;
  companyEmail: string;
  callerName: string;
  callerPhone: string;
  description: string;
  onsiteName: string;
  onsitePhone: string;
  responsibleName: string;
  responsiblePhone: string;
  locationAddress: string;
  locationLat: number;
  locationLng: number;
  branchId: string | null;
  assignedTechId?: string | null;
  nearestServicePointId?: string | null;
  depositRequired: boolean;
  depositStatus: 'pending' | 'received' | 'waived';
  estimatedDeposit?: number | null;
  problems?: any[];
  billingMethod?: 'email' | 'sms' | 'portal' | 'other';
  requiresAdminApproval?: boolean;
  equipment?: {
    unitNumber?: string;
    vin?: string;
    type?: string;
    equipmentTypeId?: string | null;
    mobility?: 'mobile' | 'fixed' | null;
    make?: string;
    model?: string;
    year?: string | number | null;
    color?: string;
    notes?: string;
    role?: string | null;
  };
}

function normalizeString(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim();
}

function parseCoordinate(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = parseFloat(value);
    if (!Number.isNaN(parsed) && Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function normalizeBillingMethod(value: unknown): 'email' | 'sms' | 'portal' | 'other' {
  if (typeof value !== 'string') return 'email';
  const normalized = value.trim().toLowerCase();
  if (normalized === 'sms') return 'sms';
  if (normalized === 'portal' || normalized === 'portail') return 'portal';
  if (normalized === 'other' || normalized === 'autre') return 'other';
  return 'email';
}

function normalizeMobility(value: unknown): 'mobile' | 'fixed' | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'fixed') return 'fixed';
  if (normalized === 'mobile') return 'mobile';
  return null;
}

/**
 * Validation flexible - Info minimale seulement
 */
function validatePayload(data: Record<string, unknown>): {
  payload?: CreateIncidentPayload;
  errors: string[];
} {
  const errors: string[] = [];
  
  // Extraire caller info (nouveau)
  const callerName = normalizeString(data.callerName);
  const callerPhone = normalizeString(data.callerPhone);
  
  const payload: CreateIncidentPayload = {
    companyName: normalizeString(data.companyName),
    companyPhone: normalizeString(data.companyPhone) || callerPhone,
    companyEmail: normalizeString(data.companyEmail),
    callerName,
    callerPhone,
    description: normalizeString(data.description),
    onsiteName: normalizeString(data.onsiteName) || callerName,
    onsitePhone: normalizeString(data.onsitePhone) || callerPhone,
    responsibleName: normalizeString(data.responsibleName) || callerName || normalizeString(data.companyName),
    responsiblePhone: normalizeString(data.responsiblePhone) || callerPhone || normalizeString(data.companyPhone),
    locationAddress: normalizeString(data.locationAddress),
    locationLat: 0,
    locationLng: 0,
    branchId: normalizeString(data.branchId) || null,
    assignedTechId: normalizeString(data.assignedTechId) || null,
    nearestServicePointId: normalizeString(data.nearestServicePointId) || null,
    depositRequired: data.depositRequired !== false,
    depositStatus:
      data.depositStatus === 'received' || data.depositStatus === 'waived' ? data.depositStatus : 'pending',
    estimatedDeposit:
      typeof data.estimatedDeposit === 'number'
        ? data.estimatedDeposit
        : data.estimatedDeposit
        ? parseFloat(String(data.estimatedDeposit))
        : null,
    requiresAdminApproval: coerceBoolean((data as any)?.requiresAdminApproval),
    billingMethod: normalizeBillingMethod((data as any)?.billingMethod),
    problems: Array.isArray(data.problems) ? (data.problems as any[]) : [],
    equipment: undefined,
  };

  const rawEquipment = typeof (data as any)?.equipment === 'object' && (data as any).equipment
    ? (data as any).equipment
    : null;
  if (rawEquipment) {
    payload.equipment = {
      unitNumber: normalizeString(rawEquipment.unitNumber),
      vin: normalizeString(rawEquipment.vin),
      type: normalizeString(rawEquipment.type),
      equipmentTypeId: normalizeString(rawEquipment.equipmentTypeId) || null,
      mobility: normalizeMobility(rawEquipment.mobility),
      make: normalizeString(rawEquipment.make),
      model: normalizeString(rawEquipment.model),
      year: rawEquipment.year ?? null,
      color: normalizeString(rawEquipment.color),
      notes: normalizeString(rawEquipment.notes),
      role: normalizeString(rawEquipment.role) || 'primary',
    };
  }

  // VALIDATION MINIMALE CRITIQUE
  
  // 1. Compagnie
  if (!payload.companyName) {
    errors.push('Nom de l\'entreprise (ou particulier) requis');
  }

  // 2. Appelant
  if (!callerName) {
    errors.push('Nom de l\'appelant requis');
  }
  if (!callerPhone) {
    errors.push('Téléphone de l\'appelant requis');
  }

  // 3. Description
  if (!payload.description) {
    errors.push('Nature du problème requise');
  }

  // 4. Localisation: adresse OU GPS
  const lat = parseCoordinate(data.locationLat);
  const lng = parseCoordinate(data.locationLng);
  const hasAddress = payload.locationAddress.length > 0;
  const hasGPS = lat !== null && lng !== null;

  if (!hasAddress && !hasGPS) {
    errors.push('Localisation requise (adresse ou GPS)');
  }

  if (hasGPS) {
    payload.locationLat = lat!;
    payload.locationLng = lng!;
  } else if (hasAddress) {
    // GPS déduit via Mapbox côté client
    // Ou coordonnées par défaut (tech ajustera)
    payload.locationLat = 48.2426;
    payload.locationLng = -79.0219;
  }

  // 5. Validation format email si fourni (permissive pour tests)
  // Note: Email entreprise est optionnel, validation seulement si fourni et critique
  if (payload.companyEmail && payload.companyEmail.length > 0) {
    // Validation basique: contient @ et au moins 3 caractères
    if (!payload.companyEmail.includes('@') || payload.companyEmail.length < 3) {
      errors.push('Format email invalide (minimum: x@y)');
    }
  }

  // Note: Facturation (email/SMS) validée côté client
  // Peut être ajoutée plus tard si manquante

  if (
    payload.estimatedDeposit !== null &&
    payload.estimatedDeposit !== undefined &&
    (!Number.isFinite(payload.estimatedDeposit) || payload.estimatedDeposit < 0)
  ) {
    errors.push('Montant de depot invalide');
    payload.estimatedDeposit = null;
  }

  return {
    payload: errors.length ? undefined : payload,
    errors,
  };
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertDispatcher(session.user.role);

    // Assure compatibilité DB locale (colonnes ajoutées récemment)
    await ensureClientBillingColumns();

  const incidents = await db
    .select({
      id: incident.id,
      clientId: incident.clientId,
      status: incident.status,
      clientCompany: incident.clientCompany,
      clientPhone: incident.clientPhone,
      clientEmail: incident.clientEmail,
      clientBillingMethod: client.billingMethod,
      clientDepositRequired: client.depositRequired,
      problemNature: incident.problemNature,
        locationAddress: incident.locationAddress,
        locationLat: incident.locationLat,
        locationLng: incident.locationLng,
        onsiteContactName: incident.onsiteContactName,
        onsiteContactPhone: incident.onsiteContactPhone,
        responsibleName: incident.responsibleName,
        responsiblePhone: incident.responsiblePhone,
        assignedTechId: incident.assignedTechId,
        assignedTechName: user.name,
        assignedTechPhone: user.phone,
        createdAt: incident.createdAt,
        updatedAt: incident.updatedAt,
      })
      .from(incident)
      .leftJoin(user, eq(user.id, incident.assignedTechId))
      .leftJoin(client, eq(client.id, incident.clientId))
      .where(and(
        ne(incident.status, 'cancelled'),
        sql`${incident.deletedAt} IS NULL`
      ))
      .orderBy(desc(incident.createdAt))
      .limit(50);

    return NextResponse.json({
      success: true,
      incidents,
    });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Dispatcher incidents error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(request);
    assertDispatcher(session.user.role);

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Format JSON invalide.' },
        { status: 400 },
      );
    }

    console.log('🛰️ Incident data received:', body);
    
    const validation = validatePayload(body as Record<string, unknown>);
    const payload = validation.payload;
    const errors = validation.errors;

    if (!payload) {
      console.error('❌ Validation failed:', errors);
      return NextResponse.json(
        { error: 'Validation échouée', details: errors },
        { status: 422 },
      );
    }

    const canOverrideDeposit = session.user.role === 'admin' || session.user.role === 'superadmin';
    if (!canOverrideDeposit) {
      payload.depositRequired = true;
    }

    const requiresAdminApproval =
      payload.requiresAdminApproval === true ||
      ((payload.estimatedDeposit ?? 0) > HIGH_DEPOSIT_THRESHOLD_CENTS && payload.depositStatus !== 'received');
    payload.requiresAdminApproval = requiresAdminApproval;

    let resolvedBranchId: string | null = payload.branchId;
    if (payload.branchId) {
      const [branchRecord] = await db
        .select({ id: branch.id })
        .from(branch)
        .where(eq(branch.id, payload.branchId))
        .limit(1);
      if (!branchRecord) {
        return NextResponse.json(
          { error: 'Succursale invalide' },
          { status: 400 },
        );
      }
      resolvedBranchId = branchRecord.id;
    }

    const incidentId = nanoid();
    await ensureClientEquipmentTables();
    await ensureIncidentClientIdColumn();
    await ensureClientBillingColumns();
    const clientId = nanoid();

    await db.insert(client).values({
      id: clientId,
      name: payload.companyName,
      phone: payload.companyPhone,
      email: payload.companyEmail,
      address: payload.locationAddress,
      contactName: payload.responsibleName || payload.onsiteName || payload.callerName,
      contactPhone: payload.responsiblePhone || payload.onsitePhone || payload.callerPhone,
      billingMethod: payload.billingMethod || 'email',
      depositRequired: payload.depositRequired !== false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const context = createInitialContext(incidentId, payload.problems);
    context.depositRequired = payload.depositRequired;
    context.depositStatus = payload.depositStatus || 'pending';
    context.estimatedDepositCents = payload.estimatedDeposit ?? null;
    context.requiresAdminApproval = requiresAdminApproval;
    const now = new Date();

    await db.insert(incident).values({
      id: incidentId,
      clientId,
      status: payload.assignedTechId ? 'assigned' : 'created',
      clientCompany: payload.companyName,
      clientPhone: payload.companyPhone,
      clientEmail: payload.companyEmail,
      problemNature: payload.description,
      onsiteContactName: payload.onsiteName,
      onsiteContactPhone: payload.onsitePhone,
      responsibleName: payload.responsibleName,
      responsiblePhone: payload.responsiblePhone,
      locationLat: payload.locationLat,
      locationLng: payload.locationLng,
      locationAddress: payload.locationAddress,
      branchId: resolvedBranchId,
      assignedTechId: payload.assignedTechId || null,
      nearestServicePointId: payload.nearestServicePointId || null,
      interventionTypeId: null,
      problems: payload.problems ?? [],
      stateContext: JSON.stringify(context),
      requiresManualReview: requiresAdminApproval,
      reviewReason: requiresAdminApproval
        ? 'Depot estime > 2500$ sans depot recu : approbation admin requise'
        : null,
      createdAt: now,
      updatedAt: now,
    });

    let createdEquipmentId: string | null = null;
    const equipmentData = payload.equipment;
    const hasEquipment =
      equipmentData &&
      [
        equipmentData.unitNumber,
        equipmentData.vin,
        equipmentData.type,
        equipmentData.equipmentTypeId,
        equipmentData.make,
        equipmentData.model,
        equipmentData.year,
        equipmentData.color,
        equipmentData.notes,
      ].some((value) => (typeof value === 'string' ? value.trim().length > 0 : !!value));

    if (equipmentData && hasEquipment) {
      let equipmentId: string | null = null;
      let resolvedType: { id: string; mobility: 'mobile' | 'fixed'; name?: string } | null = null;
      if (equipmentData.equipmentTypeId) {
        try {
          const [typeRow] = await db
            .select({ id: equipmentType.id, mobility: equipmentType.mobility, name: equipmentType.name })
            .from(equipmentType)
            .where(eq(equipmentType.id, equipmentData.equipmentTypeId))
            .limit(1);
          if (typeRow) {
            resolvedType = {
              id: typeRow.id,
              mobility: (typeRow.mobility as any) === 'fixed' ? 'fixed' : 'mobile',
              name: (typeRow as any).name,
            };
          }
        } catch (err) {
          console.warn('Equipment type lookup failed', err);
        }
      }
      const parsedYear =
        typeof equipmentData.year === 'number'
          ? equipmentData.year
          : equipmentData.year
          ? Number(equipmentData.year)
          : null;

      // Idempotence: réutiliser un équipement existant du client si même VIN
      // ou même unitNumber + type.
      if (equipmentData.vin || equipmentData.unitNumber) {
        const candidates = await db
          .select({ id: equipment.id })
          .from(equipment)
          .where(
            and(
              eq(equipment.clientId, clientId),
              sql`(${equipmentData.vin ? eq(equipment.vin, equipmentData.vin) : sql`0`}
                OR ${equipmentData.unitNumber ? eq(equipment.unitNumber, equipmentData.unitNumber) : sql`0`}
              )`
            )
          )
          .limit(1);
        equipmentId = candidates[0]?.id ?? null;
      }

      if (!equipmentId) {
        equipmentId = nanoid();
        await db.insert(equipment).values({
          id: equipmentId,
          clientId,
          equipmentTypeId: resolvedType?.id || equipmentData.equipmentTypeId || null,
          mobility: equipmentData.mobility || resolvedType?.mobility || null,
          unitNumber: equipmentData.unitNumber || null,
          vin: equipmentData.vin || null,
          type: equipmentData.type || resolvedType?.name || null,
          make: equipmentData.make || null,
          model: equipmentData.model || null,
          year: parsedYear && Number.isFinite(parsedYear) ? parsedYear : null,
          color: equipmentData.color || null,
          notes: equipmentData.notes || null,
          createdAt: now,
          updatedAt: now,
        });
      }

      await db.insert(incidentEquipment).values({
        id: nanoid(),
        incidentId,
        equipmentId,
        role: equipmentData.role || 'primary',
        notes: equipmentData.notes || null,
        createdAt: now,
      });

      createdEquipmentId = equipmentId;
    }

    await db.insert(incidentEvent).values({
      id: nanoid(),
      incidentId,
      userId: session.user.id,
      eventType: 'INCIDENT_CREATED',
      timestamp: now,
      contentText: `Incident créé par ${session.user.name}`,
    });

    // Ajouter une entrée au feed pour la création
    await logIncidentFeedEntry({
      incidentId,
      authorId: session.user.id,
      authorRole: session.user.role === 'dispatcher' || session.user.role === 'admin' || session.user.role === 'superadmin' 
        ? 'dispatcher' 
        : 'admin',
      entryType: 'note',
      contentText: `a créé l'incident ID: ${incidentId}`,
      visibility: ['tech', 'dispatcher', 'admin'],
    });

    console.log(`✅ Incident créé: ${incidentId} par ${session.user.name}`);

    return NextResponse.json({
      success: true,
      incidentId,
      clientId,
      equipmentId: createdEquipmentId,
      incident: {
        id: incidentId,
        status: 'created',
        clientCompany: payload.companyName,
        createdAt: now,
      },
    });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Create incident error:', error);
    const detail =
      error instanceof Error
        ? error.message
        : typeof error === 'string'
        ? error
        : undefined;
    const stack = error instanceof Error ? error.stack : undefined;
    return NextResponse.json(
      { error: 'Internal server error', detail, stack },
      { status: 500 },
    );
  }
}



