import { sqliteTable, text, integer, real, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// ============================================================================
// PROBLEM CATALOG (bris typiques, seedable et extensible)
// ============================================================================

export const problemCatalog = sqliteTable(
  'problem_catalog',
  {
    id: text('id').primaryKey(),
    typeBris: text('type_bris').notNull(),
    description: text('description').notNull(),
    repair: text('repair'),
    tempsHeures: real('temps_h').notNull(),
    bom: text('bom', { mode: 'json' }).$type<string[]>().notNull().default(sql`'[]'`),
    priorite: integer('priorite'),
    active: integer('active', { mode: 'boolean' }).notNull().default(true),
    createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
    updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
    createdBy: text('created_by').references(() => user.id),
    updatedBy: text('updated_by').references(() => user.id),
  },
  (table) => ({
    uniqTypeBris: uniqueIndex('problem_catalog_type_bris_uniq').on(table.typeBris),
    idxActive: index('problem_catalog_active_idx').on(table.active),
  }),
);

// ============================================================================
// BRANCHES / SUCCURSALES
// ============================================================================

export const branch = sqliteTable('branch', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  timezone: text('timezone').notNull().default('America/Montreal'),
  territory: text('territory'),
  notes: text('notes'),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ============================================================================
// USERS & AUTH
// ============================================================================

export const user = sqliteTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: integer('emailVerified', { mode: 'boolean' }).notNull().default(false),
  image: text('image'),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  role: text('role', { enum: ['tech', 'dispatcher', 'admin', 'superadmin', 'accounting'] }).notNull().default('tech'),
  phone: text('phone'),
  branchId: text('branch_id').references(() => branch.id),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  banned: integer('banned', { mode: 'boolean' }).notNull().default(false),
  deletedAt: integer('deleted_at', { mode: 'timestamp' }), // Soft delete (2025-11-21)
});

export const session = sqliteTable('session', {
  id: text('id').primaryKey(),
  expiresAt: integer('expiresAt', { mode: 'timestamp' }).notNull(),
  token: text('token').notNull().unique(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId').notNull().references(() => user.id, { onDelete: 'cascade' }),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const account = sqliteTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  expiresAt: integer('expiresAt', { mode: 'timestamp' }),
  password: text('password'),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const verification = sqliteTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: integer('expiresAt', { mode: 'timestamp' }).notNull(),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ============================================================================
// CLIENTS (Company / Customer)
// ============================================================================

export const client = sqliteTable('client', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone'),
  email: text('email'),
  address: text('address'),
  contactName: text('contact_name'),
  contactPhone: text('contact_phone'),
  billingMethod: text('billing_method', {
    enum: ['email', 'sms', 'portal', 'other'],
  }),
  depositRequired: integer('deposit_required', { mode: 'boolean' })
    .notNull()
    .default(true),
  notes: text('notes'),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  nameIdx: index('client_name_idx').on(table.name),
  phoneIdx: index('client_phone_idx').on(table.phone),
  emailIdx: index('client_email_idx').on(table.email),
}));

export const clientUpdateProposal = sqliteTable('client_update_proposal', {
  id: text('id').primaryKey(),
  clientId: text('client_id').notNull().references(() => client.id, { onDelete: 'cascade' }),
  status: text('status', { enum: ['pending', 'approved', 'rejected'] }).notNull().default('pending'),
  payload: text('payload', { mode: 'json' }).$type<Record<string, any>>().notNull().default(sql`'{}'`),
  note: text('note'),
  createdBy: text('created_by').references(() => user.id, { onDelete: 'set null' }),
  reviewedBy: text('reviewed_by').references(() => user.id, { onDelete: 'set null' }),
  reviewedAt: integer('reviewed_at', { mode: 'timestamp' }),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  statusIdx: index('client_update_proposal_status_idx').on(table.status),
  clientIdx: index('client_update_proposal_client_idx').on(table.clientId),
}));

// ============================================================================
// SERVICE POINTS (Fixed MAD Services locations)
// ============================================================================

export const servicePoint = sqliteTable('service_point', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  address: text('address').notNull(),
  lat: real('lat').notNull(),
  lng: real('lng').notNull(),
  branchId: text('branch_id').references(() => branch.id),
  geofenceRadiusMeters: integer('geofence_radius_meters').notNull().default(250),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const pageMetadata = sqliteTable(
  'page_metadata',
  {
    id: text('id').primaryKey(),
    route: text('route').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    ogTitle: text('og_title'),
    ogDescription: text('og_description'),
    ogImage: text('og_image'),
    twitterTitle: text('twitter_title'),
    twitterDescription: text('twitter_description'),
    twitterImage: text('twitter_image'),
    updatedBy: text('updated_by').references(() => user.id, { onDelete: 'set null' }),
    createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
    updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  },
  (table) => ({
    routeUnique: uniqueIndex('page_metadata_route_unique').on(table.route),
  }),
);

// ============================================================================
// INTERVENTION TYPES (with standard times and deliverables)
// ============================================================================

export const interventionType = sqliteTable('intervention_type', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  
  // Phase 2: Assessment (temps fixe)
  assessmentMinutes: integer('assessment_minutes').notNull().default(15),
  assessmentToleranceMinutes: integer('assessment_tolerance_minutes').notNull().default(5),
  
  // Phase 3: Diagnostic (configurable par type)
  diagnosticMinutes: integer('diagnostic_minutes').notNull().default(30),
  diagnosticToleranceMinutes: integer('diagnostic_tolerance_minutes').notNull().default(10),
  
  // Phase 4: Repair (configurable par type)
  repairMinutes: integer('repair_minutes').notNull().default(45),
  repairToleranceMinutes: integer('repair_tolerance_minutes').notNull().default(15),
  
  // Phase 5: Finalisation (temps fixe)
  finalizationMinutes: integer('finalization_minutes').notNull().default(15),
  
  // Legacy fields (keep for backward compatibility)
  arrivalDocMinutes: integer('arrival_doc_minutes').notNull().default(15),
  arrivalDocToleranceMinutes: integer('arrival_doc_tolerance_minutes').notNull().default(5),
  diagnosticRepairPoolMinutes: integer('diagnostic_repair_pool_minutes').notNull().default(60),
  
  // Livrables requis (photos minimales)
  requiredPhotos: text('required_photos', { mode: 'json' }).$type<string[]>().notNull().default(sql`'[]'`),
  
  // Vidéo diagnostic requise
  requireDiagnosticVideo: integer('require_diagnostic_video', { mode: 'boolean' }).notNull().default(true),
  
  // Configuration
  allowPartialDeliverableSave: integer('allow_partial_deliverable_save', { mode: 'boolean' }).notNull().default(true),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ============================================================================
// INCIDENTS (Fiche_Incident - core entity)
// ============================================================================

export const incident = sqliteTable('incident', {
  id: text('id').primaryKey(),
  clientId: text('client_id').references(() => client.id, { onDelete: 'set null' }),
  status: text('status', { 
    enum: ['created', 'assigned', 'in_progress', 'completed', 'cancelled'] 
  }).notNull().default('created'),
  
  // Client information
  clientCompany: text('client_company').notNull(),
  clientPhone: text('client_phone').notNull(),
  clientEmail: text('client_email').notNull(),
  problemNature: text('problem_nature').notNull(),
  
  // Contacts
  onsiteContactName: text('onsite_contact_name').notNull(),
  onsiteContactPhone: text('onsite_contact_phone').notNull(),
  responsibleName: text('responsible_name').notNull(),
  responsiblePhone: text('responsible_phone').notNull(),
  
  // Location
  locationLat: real('location_lat').notNull(),
  locationLng: real('location_lng').notNull(),
  locationAddress: text('location_address').notNull(),
  
  // Assignment
  assignedTechId: text('assigned_tech_id').references(() => user.id),
  techPositionAtAssignmentLat: real('tech_position_at_assignment_lat'),
  techPositionAtAssignmentLng: real('tech_position_at_assignment_lng'),
  nearestServicePointId: text('nearest_service_point_id').references(() => servicePoint.id),
  
  // Intervention type & timing
  interventionTypeId: text('intervention_type_id').references(() => interventionType.id),
  approvedInspectMinutes: integer('approved_inspect_minutes'),
  approvedRepairMinutes: integer('approved_repair_minutes'),
  
  // Billing
  kmBillable: real('km_billable'),
  timeBillableMinutes: integer('time_billable_minutes'),
  billingLocked: integer('billing_locked', { mode: 'boolean' }).notNull().default(false),
  branchId: text('branch_id').references(() => branch.id),
  
  // Metadata
  requiresManualReview: integer('requires_manual_review', { mode: 'boolean' }).notNull().default(false),
  reviewReason: text('review_reason'),
  
  // Dev/Test data flag (2025-11-20)
  // Si true, cet incident est visible seulement quand DevMode est actif
  // Permet de tester le système avec de vraies données sans polluer la prod
  isTestData: integer('is_test_data', { mode: 'boolean' }).notNull().default(false),

  // Problems (bris) selected at dispatch (JSON array)
  problems: text('problems', { mode: 'json' }).$type<any[]>().default(sql`'[]'`),
  
  // State machine context (stored as JSON)
  stateContext: text('state_context', { mode: 'json' }),
  
  // Soft delete (2025-11-21)
  deletedAt: integer('deleted_at', { mode: 'timestamp' }),
  
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  completedAt: integer('completedAt', { mode: 'timestamp' }),
});

export const incidentFeedEntry = sqliteTable(
  'incident_feed_entry',
  {
    id: text('id').primaryKey(),
    incidentId: text('incident_id')
      .notNull()
      .references(() => incident.id, { onDelete: 'cascade' }),
    authorId: text('author_id').references(() => user.id, { onDelete: 'set null' }),
    authorRole: text('author_role', {
      enum: ['tech', 'dispatcher', 'admin', 'client', 'system'],
    })
      .notNull()
      .default('system'),
    entryType: text('entry_type', {
      enum: [
        'note',
        'state_change',
        'media',
        'system_alert',
        'question',
        'answer',
        'ai_summary',
      ],
    }).notNull(),
    contentText: text('content_text'),
    contentJson: text('content_json', { mode: 'json' }),
    attachments: text('attachments', { mode: 'json' }),
    visibility: text('visibility', { mode: 'json' })
      .$type<Array<'tech' | 'dispatcher' | 'admin' | 'client'>>()
      .notNull()
      .default(sql`'["tech","dispatcher","admin"]'`),
    createdAt: integer('createdAt', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer('updatedAt', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => ({
    incidentIdx: index('feed_incident_idx').on(table.incidentId),
    incidentCreatedIdx: index('feed_incident_created_idx').on(table.incidentId, table.createdAt),
  }),
);

// ============================================================================
// INCIDENT PROBLEMS (link to equipment and catalog)
// ============================================================================

export const incidentProblem = sqliteTable('incident_problem', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').notNull().references(() => incident.id, { onDelete: 'cascade' }),
  equipmentId: text('equipment_id').references(() => equipment.id, { onDelete: 'set null' }),
  problemCatalogId: text('problem_catalog_id').references(() => problemCatalog.id, { onDelete: 'set null' }),
  typeBris: text('type_bris'),
  description: text('description'),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ============================================================================
// PARTS HISTORY (installations and consumptions)
// ============================================================================

export const equipmentPart = sqliteTable('equipment_part', {
  id: text('id').primaryKey(),
  equipmentId: text('equipment_id').notNull().references(() => equipment.id, { onDelete: 'cascade' }),
  incidentId: text('incident_id').references(() => incident.id, { onDelete: 'set null' }),
  partName: text('part_name').notNull(),
  quantity: integer('quantity').notNull().default(1),
  odometerKm: real('odometer_km'),
  engineHours: real('engine_hours'),
  installedAt: integer('installed_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  equipmentIdx: index('equipment_part_equipment_idx').on(table.equipmentId),
  incidentIdx: index('equipment_part_incident_idx').on(table.incidentId),
}));

export const incidentPart = sqliteTable('incident_part', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').notNull().references(() => incident.id, { onDelete: 'cascade' }),
  equipmentId: text('equipment_id').references(() => equipment.id, { onDelete: 'set null' }),
  partName: text('part_name').notNull(),
  quantity: integer('quantity').notNull().default(1),
  odometerKm: real('odometer_km'),
  engineHours: real('engine_hours'),
  usedAt: integer('used_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  incidentIdx: index('incident_part_incident_idx').on(table.incidentId),
  equipmentIdx: index('incident_part_equipment_idx').on(table.equipmentId),
}));

// ============================================================================
// EQUIPMENT TYPES (normalized)
// ============================================================================

export const equipmentType = sqliteTable('equipment_type', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  mobility: text('mobility', { enum: ['mobile', 'fixed'] }).notNull().default('mobile'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  nameIdx: index('equipment_type_name_idx').on(table.name),
  mobilityIdx: index('equipment_type_mobility_idx').on(table.mobility),
}));

export const equipmentTypeProposal = sqliteTable('equipment_type_proposal', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  mobility: text('mobility', { enum: ['mobile', 'fixed'] }).notNull().default('mobile'),
  status: text('status', { enum: ['pending', 'approved', 'rejected'] }).notNull().default('pending'),
  note: text('note'),
  createdBy: text('created_by').references(() => user.id, { onDelete: 'set null' }),
  reviewedBy: text('reviewed_by').references(() => user.id, { onDelete: 'set null' }),
  reviewedAt: integer('reviewed_at', { mode: 'timestamp' }),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  statusIdx: index('equipment_type_proposal_status_idx').on(table.status),
  nameIdx: index('equipment_type_proposal_name_idx').on(table.name),
}));

// ============================================================================
// EQUIPMENT (client-owned assets)
// ============================================================================

export const equipment = sqliteTable('equipment', {
  id: text('id').primaryKey(),
  clientId: text('client_id').notNull().references(() => client.id, { onDelete: 'cascade' }),
  unitNumber: text('unit_number'), // Optional fleet/unit identifier
  vin: text('vin'),
  type: text('type'), // Truck, trailer, generator, etc.
  equipmentTypeId: text('equipment_type_id').references(() => equipmentType.id),
  mobility: text('mobility', { enum: ['mobile', 'fixed'] }),
  make: text('make'),
  model: text('model'),
  year: integer('year'),
  color: text('color'),
  notes: text('notes'),
  status: text('status', { enum: ['active', 'out_of_service'] }).notNull().default('active'),
  branchId: text('branch_id').references(() => branch.id),
  location: text('location'),
  odometerKm: real('odometer_km'),
  engineHours: real('engine_hours'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  clientIdx: index('equipment_client_idx').on(table.clientId),
  unitIdx: index('equipment_unit_idx').on(table.unitNumber),
  vinIdx: index('equipment_vin_idx').on(table.vin),
  typeIdx: index('equipment_type_idx').on(table.equipmentTypeId),
}));

// Liaison Incident ↔ Equipment (équipements concernés par l'intervention)
export const incidentEquipment = sqliteTable('incident_equipment', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').notNull().references(() => incident.id, { onDelete: 'cascade' }),
  equipmentId: text('equipment_id').notNull().references(() => equipment.id, { onDelete: 'cascade' }),
  role: text('role'), // primary / secondary / other
  notes: text('notes'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  incidentIdx: index('incident_equipment_incident_idx').on(table.incidentId),
  equipmentIdx: index('incident_equipment_equipment_idx').on(table.equipmentId),
}));

// ============================================================================
// GEOFENCES (3 types: service_point, tech_dynamic, intervention_site)
// ============================================================================

export const geofence = sqliteTable('geofence', {
  id: text('id').primaryKey(),
  type: text('type', { 
    enum: ['service_point', 'tech_dynamic', 'intervention_site'] 
  }).notNull(),
  referenceId: text('reference_id').notNull(), // service_point_id, tech_id, or incident_id
  centerLat: real('center_lat').notNull(),
  centerLng: real('center_lng').notNull(),
  radiusMeters: integer('radius_meters').notNull().default(250),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  expiresAt: integer('expiresAt', { mode: 'timestamp' }), // for tech_dynamic and intervention_site
});

// ============================================================================
// GPS TRACKING (30s intervals during travel)
// ============================================================================

export const gpsTrackingPoint = sqliteTable('gps_tracking_point', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').notNull().references(() => incident.id, { onDelete: 'cascade' }),
  techId: text('tech_id').notNull().references(() => user.id),
  timestamp: integer('timestamp', { mode: 'timestamp' }).notNull(),
  lat: real('lat').notNull(),
  lng: real('lng').notNull(),
  accuracyMeters: real('accuracy_meters'),
  source: text('source', { 
    enum: ['vehicle', 'starlink', 'logbook', 'phone', 'consolidated'] 
  }).notNull(),
  speedKmh: real('speed_kmh'),
  headingDegrees: real('heading_degrees'),
  // For conflict detection
  conflict: integer('conflict', { mode: 'boolean' }).notNull().default(false),
  conflictDetails: text('conflict_details', { mode: 'json' }),
  optimistic: integer('optimistic', { mode: 'boolean' }).notNull().default(false),
});

// ============================================================================
// GEOFENCE EVENTS (enter/exit triggers)
// ============================================================================

export const geofenceEvent = sqliteTable('geofence_event', {
  id: text('id').primaryKey(),
  geofenceId: text('geofence_id').notNull().references(() => geofence.id, { onDelete: 'cascade' }),
  techId: text('tech_id').notNull().references(() => user.id),
  eventType: text('event_type', { enum: ['ENTER', 'EXIT'] }).notNull(),
  timestamp: integer('timestamp', { mode: 'timestamp' }).notNull(),
  gpsPointId: text('gps_point_id').references(() => gpsTrackingPoint.id),
  autoActionTriggered: text('auto_action_triggered'), // e.g., "PUNCH_DEPLACEMENT"
});

// ============================================================================
// PUNCH CLOCK EVENTS (state machine transitions)
// ============================================================================

export const punchClockEvent = sqliteTable('punch_clock_event', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').notNull().references(() => incident.id, { onDelete: 'cascade' }),
  techId: text('tech_id').notNull().references(() => user.id),
  punchType: text('punch_type', { 
    enum: [
      'DEPLACEMENT_VERS_INTERVENTION',
      'ARRIVEE_INTERVENTION',
      'DEBUT_INSPECTION',
      'FIN_INSPECTION',
      'DEBUT_REPARATION',
      'FIN_REPARATION',
      'PAUSE',
      'ACHAT_CLIENT',
      'ACHAT_MAD',
      'UNPAID'
    ] 
  }).notNull(),
  startTime: integer('start_time', { mode: 'timestamp' }).notNull(),
  endTime: integer('end_time', { mode: 'timestamp' }),
  startGpsLat: real('start_gps_lat'),
  startGpsLng: real('start_gps_lng'),
  endGpsLat: real('end_gps_lat'),
  endGpsLng: real('end_gps_lng'),
  kmTraveled: real('km_traveled'),
  durationMinutes: integer('duration_minutes'),
  billable: integer('billable', { mode: 'boolean' }).notNull().default(true),
  reason: text('reason'), // for PAUSE, ACHAT_*, UNPAID
  approvedBy: text('approved_by').references(() => user.id),
  metadata: text('metadata', { mode: 'json' }), // flexible JSON for additional data
  optimistic: integer('optimistic', { mode: 'boolean' }).notNull().default(false),
});

// ============================================================================
// INCIDENT EVENTS (feed/timeline - append-only)
// ============================================================================

export const incidentEvent = sqliteTable('incident_event', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').notNull().references(() => incident.id, { onDelete: 'cascade' }),
  userId: text('user_id').references(() => user.id),
  eventType: text('event_type', { 
    enum: [
      'INCIDENT_CREATED',
      'TECH_ASSIGNED',
      'PUNCH_IN',
      'PUNCH_OUT',
      'GPS_TRACKED',
      'PHOTO_ADDED',
      'VIDEO_ADDED',
      'COMMENT_ADDED',
      'STATUS_CHANGED',
      'APPROVAL_REQUESTED',
      'APPROVAL_GRANTED',
      'APPROVAL_DENIED',
      'TIME_EXCEEDED',
      'GEOFENCE_EXIT',
      'DELIVERABLE_SUBMITTED',
      'MIDCOURSE_CHECKIN',
      'ADVANCE_WARNING_RESPONSE'
    ] 
  }).notNull(),
  timestamp: integer('timestamp', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  contentText: text('content_text'),
  photoUrls: text('photo_urls', { mode: 'json' }).$type<string[]>(),
  videoUrl: text('video_url'),
  gpsLat: real('gps_lat'),
  gpsLng: real('gps_lng'),
  metadata: text('metadata', { mode: 'json' }), // flexible JSON for punch_type, km, etc.
});

// ============================================================================
// DIAGNOSTIC-REPAIR ITERATIONS (hypothèse-test cycles itératifs)
// ============================================================================

export const diagnosticRepairIteration = sqliteTable('diagnostic_repair_iteration', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').notNull().references(() => incident.id, { onDelete: 'cascade' }),
  techId: text('tech_id').notNull().references(() => user.id),
  iterationNumber: integer('iteration_number').notNull(), // 1, 2, 3...
  
  // Hypothèse
  hypothesis: text('hypothesis').notNull(), // "Alternateur défectueux"
  hypothesisVideoUrl: text('hypothesis_video_url'), // Vidéo expliquant le raisonnement
  hypothesisPhotoUrls: text('hypothesis_photo_urls', { mode: 'json' }).$type<string[]>(),
  
  // Mode (diagnostic vs réparation)
  mode: text('mode', { enum: ['diagnostic', 'repair'] }).notNull(),
  
  // Test/Action
  testDescription: text('test_description'), // "Remplacement alternateur"
  testOutcome: text('test_outcome', { 
    enum: ['success', 'failed', 'in_progress'] 
  }).notNull().default('in_progress'),
  testNotes: text('test_notes'), // "Ça n'a pas réglé le problème"
  
  // Temps
  startTime: integer('start_time', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  endTime: integer('end_time', { mode: 'timestamp' }),
  durationMinutes: integer('duration_minutes'),
  
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ============================================================================
// DELIVERABLES (photos, comments, checklists)
// ============================================================================

export const deliverable = sqliteTable('deliverable', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').notNull().references(() => incident.id, { onDelete: 'cascade' }),
  techId: text('tech_id').notNull().references(() => user.id),
  type: text('type', { 
    enum: ['photo_avant', 'photo_apres', 'commentaire_initial', 'description_travail', 'pieces_utilisees'] 
  }).notNull(),
  content: text('content'), // text content OR file URL
  metadata: text('metadata', { mode: 'json' }), // watermark info, compression details, etc.
  submitted: integer('submitted', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  submittedAt: integer('submittedAt', { mode: 'timestamp' }),
});

export const incidentProposal = sqliteTable(
  'incident_proposal',
  {
    id: text('id').primaryKey(),
    incidentId: text('incident_id')
      .notNull()
      .references(() => incident.id, { onDelete: 'cascade' }),
    techId: text('tech_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    status: text('status', {
      enum: ['pending', 'accepted', 'declined', 'revoked'],
    })
      .notNull()
      .default('pending'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
    respondedAt: integer('responded_at', { mode: 'timestamp' }),
  },
  (table) => ({
    incidentIdx: index('incident_proposal_incident_idx').on(table.incidentId),
    techIdx: index('incident_proposal_tech_idx').on(table.techId),
  }),
);

// ============================================================================
// MEDIA ASSETS (stored files for incidents)
// ============================================================================

export const mediaAsset = sqliteTable('media_asset', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id')
    .notNull()
    .references(() => incident.id, { onDelete: 'cascade' }),
  techId: text('tech_id')
    .notNull()
    .references(() => user.id, { onDelete: 'set null' }),
  jobId: text('job_id'),
  stepKey: text('step_key'),
  variant: text('variant', { enum: ['preview', 'quality', 'original'] }),
  priority: text('priority', { enum: ['low', 'normal', 'high'] }).notNull().default('normal'),
  type: text('type', { enum: ['photo', 'video', 'audio'] }).notNull(),
  category: text('category'),
  filename: text('filename').notNull(),
  mimeType: text('mime_type'),
  storagePath: text('storage_path').notNull(),
  url: text('url').notNull(),
  sizeBytes: integer('size_bytes'),
  metadata: text('metadata', { mode: 'json' }),
  uploadedAt: integer('uploaded_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  
  // KISS Refactor 2025-11-21: Soft delete + workflow tracking
  deletedAt: integer('deleted_at', { mode: 'timestamp' }),
  phase: text('phase', { enum: ['arrival', 'diagnostic', 'repair', 'finalization'] }),
  label: text('label'), // 'VIN', 'Odomètre', 'Vidéo diagnostic', etc.
  displayOrder: integer('display_order').notNull().default(0),
  
  // Review/validation tracking
  reviewedBy: text('reviewed_by').references(() => user.id),
  reviewedAt: integer('reviewed_at', { mode: 'timestamp' }),
}, (table) => ({
  incidentPhaseIdx: index('idx_media_incident_phase').on(table.incidentId, table.phase, table.deletedAt),
  deletedIdx: index('idx_media_deleted').on(table.deletedAt),
  jobStepVariantIdx: uniqueIndex('idx_media_job_step_variant').on(table.jobId, table.stepKey, table.variant),
  jobIdx: index('idx_media_job').on(table.jobId),
}));

// ============================================================================
// MISSION CAPTURE SNAPSHOTS (auto-submit flow state)
// ============================================================================

export type MissionCaptureStep = {
  stepKey: string;
  type: 'photo' | 'video' | 'audio';
  status: 'pending' | 'captured' | 'queued' | 'uploaded-preview' | 'uploaded-quality' | 'failed';
  label?: string | null;
  required?: boolean | null;
  clientId?: string | null;
  previewMediaId?: string | null;
  qualityMediaId?: string | null;
  createdAt?: number | null;
  updatedAt: number;
};

export const missionCaptureSnapshot = sqliteTable(
  'mission_capture_snapshot',
  {
    jobId: text('job_id').primaryKey(),
    incidentId: text('incident_id').references(() => incident.id, { onDelete: 'cascade' }),
    submittedBy: text('submitted_by').references(() => user.id, { onDelete: 'set null' }),
    steps: text('steps', { mode: 'json' })
      .$type<MissionCaptureStep[]>()
      .notNull()
      .default(sql`'[]'`),
    updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
    createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  },
  (table) => ({
    incidentIdx: index('mission_capture_incident_idx').on(table.incidentId),
    updatedIdx: index('mission_capture_updated_idx').on(table.updatedAt),
  }),
);

// ============================================================================
// APPROVAL REQUESTS (time extensions, deviation justifications)
// ============================================================================

export const approvalRequest = sqliteTable('approval_request', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').notNull().references(() => incident.id, { onDelete: 'cascade' }),
  requestedBy: text('requested_by').notNull().references(() => user.id),
  requestType: text('request_type', { 
    enum: ['time_extension', 'geofence_exit', 'gps_conflict', 'heartbeat_deviation'] 
  }).notNull(),
  justification: text('justification').notNull(),
  videoUrl: text('video_url'),
  additionalTimeMinutes: integer('additional_time_minutes'),
  status: text('status', { enum: ['pending', 'approved', 'denied'] }).notNull().default('pending'),
  approvedBy: text('approved_by').references(() => user.id),
  clientApprovalRequired: integer('client_approval_required', { mode: 'boolean' }).notNull().default(false),
  clientApprovedBy: text('client_approved_by'),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  respondedAt: integer('respondedAt', { mode: 'timestamp' }),
  responseNote: text('response_note'),
});

// ============================================================================
// PROBLEM DIAGNOSIS REPAIR CYCLE (multi-problems with iterations)
// ============================================================================

export const problemDiagnosisRepairCycle = sqliteTable('problem_diagnosis_repair_cycle', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').notNull().references(() => incident.id, { onDelete: 'cascade' }),
  techId: text('tech_id').notNull().references(() => user.id),
  
  // Problem identification
  problemNumber: integer('problem_number').notNull(), // 1, 2, 3... (multiple problems per incident)
  problemDescription: text('problem_description').notNull(),
  problemStatus: text('problem_status', { 
    enum: ['identified', 'diagnosing', 'repairing', 'resolved', 'requires_equipment', 'escalated'] 
  }).notNull().default('identified'),
  
  // Current cycle tracking
  currentCycleNumber: integer('current_cycle_number').notNull().default(1), // How many DIAG→REPAIR cycles attempted
  
  // Last diagnostic info
  lastDiagnosisVideoUrl: text('last_diagnosis_video_url'),
  lastDiagnosisAt: integer('last_diagnosis_at', { mode: 'timestamp' }),
  lastHypothesis: text('last_hypothesis'),
  
  // Last repair info
  lastRepairVideoUrl: text('last_repair_video_url'),
  lastRepairAt: integer('last_repair_at', { mode: 'timestamp' }),
  lastRepairAction: text('last_repair_action'),
  problemResolved: integer('problem_resolved', { mode: 'boolean' }).notNull().default(false),
  
  // Photos when resolved
  resolutionPhotoUrls: text('resolution_photo_urls', { mode: 'json' }).$type<string[]>(),
  
  // Metadata
  totalCycles: integer('total_cycles').notNull().default(0), // Total number of complete cycles
  totalDurationMinutes: integer('total_duration_minutes').notNull().default(0),
  
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  resolvedAt: integer('resolvedAt', { mode: 'timestamp' }),
});

// ============================================================================
// RESPONSIBILITY CHAIN (baton relay tracking)
// ============================================================================

export const responsibilityChain = sqliteTable('responsibility_chain', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').notNull().references(() => incident.id, { onDelete: 'cascade' }),
  
  // Current holder
  currentHolder: text('current_holder').notNull().references(() => user.id),
  currentHolderRole: text('current_holder_role', { 
    enum: ['dispatcher', 'tech', 'client', 'accounting', 'aviseur', 'admin'] 
  }).notNull(),
  
  // Responsibility stage
  stage: text('stage', { 
    enum: [
      'incident_created',
      'assignment_pending',
      'tech_acceptance_pending',
      'tech_traveling',
      'tech_on_site',
      'tech_documentation_pending',
      'dispatcher_validation_pending',
      'billing_pending',
      'client_payment_pending',
      'completed'
    ] 
  }).notNull(),
  
  // Timer
  receivedAt: integer('received_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  expectedHandoffMinutes: integer('expected_handoff_minutes').notNull(), // SLA time for this stage
  overdueAt: integer('overdue_at', { mode: 'timestamp' }).notNull(), // When it becomes overdue
  
  // Status
  isOverdue: integer('is_overdue', { mode: 'boolean' }).notNull().default(false),
  handoffAt: integer('handoff_at', { mode: 'timestamp' }), // When baton was passed
  handoffToUserId: text('handoff_to_user_id').references(() => user.id),
  
  // Escalation
  escalated: integer('escalated', { mode: 'boolean' }).notNull().default(false),
  escalationReason: text('escalation_reason'),
  escalationVideoUrl: text('escalation_video_url'),
  
  // Previous holder (for audit trail)
  previousHolder: text('previous_holder').references(() => user.id),
  previousHolderDurationMinutes: integer('previous_holder_duration_minutes'),
  
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ============================================================================
// STAFF SCHEDULING (availability/calendar groundwork)
// ============================================================================

export const staffShift = sqliteTable('staff_shift', {
  id: text('id').primaryKey(),
  branchId: text('branch_id').references(() => branch.id),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  role: text('role', { enum: ['dispatcher', 'tech', 'admin', 'superadmin'] }).notNull(),
  shiftType: text('shift_type'),
  startTime: integer('start_time', { mode: 'timestamp' }).notNull(),
  endTime: integer('end_time', { mode: 'timestamp' }).notNull(),
  timezone: text('timezone').notNull().default('America/Montreal'),
  notes: text('notes'),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ============================================================================
// INTERVENTION TIMING CONFIG (per type overrides)
// ============================================================================

export const interventionTimingConfig = sqliteTable(
  'intervention_timing_config',
  {
    id: text('id').primaryKey(),
    interventionTypeId: text('intervention_type_id').references(() => interventionType.id),
    poolTotalMinutes: integer('pool_total_minutes').notNull().default(90),
    diagnosticMinutes: integer('diagnostic_minutes').notNull().default(30),
    diagnosticToleranceMinutes: integer('diagnostic_tolerance_minutes').notNull().default(10),
    repairMinutes: integer('repair_minutes').notNull().default(45),
    repairToleranceMinutes: integer('repair_tolerance_minutes').notNull().default(15),
    finalizationMinutes: integer('finalization_minutes').notNull().default(15),
    createdBy: text('created_by').references(() => user.id),
    updatedBy: text('updated_by').references(() => user.id),
    createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
    updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  },
  (table) => ({
    timingConfigTypeUnique: uniqueIndex('timing_config_type_unique').on(table.interventionTypeId),
  })
);

// ============================================================================
// FAULT DETERMINATION (who pays for additional costs)
// ============================================================================

export const faultDetermination = sqliteTable('fault_determination', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').notNull().references(() => incident.id, { onDelete: 'cascade' }),
  
  // Determination
  faultParty: text('fault_party', { 
    enum: ['mad', 'tech', 'client', 'split'] 
  }).notNull(),
  
  // Fault scenarios
  scenario: text('scenario', { 
    enum: [
      'info_incomplete_client',        // Client gave incomplete info
      'info_incomplete_dispatcher',    // Dispatcher failed to get info
      'tech_unprepared',               // Tech missing equipment
      'external_factor',               // Road conditions, etc.
      'complexity_underestimated',     // Job more complex than expected
      'equipment_failure'              // MAD equipment failed
    ] 
  }).notNull(),
  
  // Financial impact
  additionalCostCAD: real('additional_cost_cad'),
  additionalTimeMinutes: integer('additional_time_minutes'),
  
  // Evidence
  evidenceDescription: text('evidence_description').notNull(),
  evidenceVideoUrls: text('evidence_video_urls', { mode: 'json' }).$type<string[]>(),
  evidencePhotoUrls: text('evidence_photo_urls', { mode: 'json' }).$type<string[]>(),
  
  // Billing adjustments
  techAbsorbs: integer('tech_absorbs', { mode: 'boolean' }).notNull().default(false),
  techAbsorbsAmount: real('tech_absorbs_amount'),
  clientCharged: integer('client_charged', { mode: 'boolean' }).notNull().default(false),
  clientChargedAmount: real('client_charged_amount'),
  madAbsorbs: integer('mad_absorbs', { mode: 'boolean' }).notNull().default(false),
  madAbsorbsAmount: real('mad_absorbs_amount'),
  
  // Approval
  determinedBy: text('determined_by').notNull().references(() => user.id),
  approvedBy: text('approved_by').references(() => user.id),
  status: text('status', { 
    enum: ['draft', 'submitted', 'approved', 'disputed'] 
  }).notNull().default('draft'),
  
  // Metadata
  notes: text('notes'),
  disputeReason: text('dispute_reason'),
  
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  approvedAt: integer('approvedAt', { mode: 'timestamp' }),
});

// ============================================================================
// MISSING EQUIPMENT REQUEST (when tech needs equipment)
// ============================================================================

export const missingEquipmentRequest = sqliteTable('missing_equipment_request', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').notNull().references(() => incident.id, { onDelete: 'cascade' }),
  problemCycleId: text('problem_cycle_id').references(() => problemDiagnosisRepairCycle.id),
  
  // Requester
  requestedBy: text('requested_by').notNull().references(() => user.id),
  requestedAt: integer('requested_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  
  // Equipment details
  equipmentDescription: text('equipment_description').notNull(),
  equipmentPartNumber: text('equipment_part_number'),
  estimatedCostCAD: real('estimated_cost_cad'),
  urgency: text('urgency', { 
    enum: ['critical', 'high', 'medium', 'low'] 
  }).notNull().default('high'),
  
  // Justification
  justificationText: text('justification_text').notNull(),
  justificationVideoUrl: text('justification_video_url'),
  
  // Why missing
  reasonMissing: text('reason_missing', { 
    enum: [
      'not_standard_equipment',        // Specialized tool
      'unexpected_complication',       // Problem evolved
      'forgot_at_base',                // Tech forgot (tech fault)
      'equipment_broken',              // Equipment failed
      'client_specific_requirement'    // Client needs specific part
    ] 
  }).notNull(),
  
  // Approval workflow
  status: text('status', { 
    enum: ['pending', 'approved', 'denied', 'obtained', 'cancelled'] 
  }).notNull().default('pending'),
  approvedBy: text('approved_by').references(() => user.id),
  approvedAt: integer('approved_at', { mode: 'timestamp' }),
  denialReason: text('denial_reason'),
  
  // Acquisition
  obtainedAt: integer('obtained_at', { mode: 'timestamp' }),
  actualCostCAD: real('actual_cost_cad'),
  supplierName: text('supplier_name'),
  receiptPhotoUrl: text('receipt_photo_url'),
  
  // Billing impact
  billedToClient: integer('billed_to_client', { mode: 'boolean' }).notNull().default(false),
  absorbedByMAD: integer('absorbed_by_mad', { mode: 'boolean' }).notNull().default(false),
  absorbedByTech: integer('absorbed_by_tech', { mode: 'boolean' }).notNull().default(false),
  
  // Time impact
  waitTimeMinutes: integer('wait_time_minutes'), // How long tech waited
  
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ============================================================================
// INVOICES (Facturation)
// ============================================================================

export const invoice = sqliteTable('invoice', {
  id: text('id').primaryKey(),
  invoiceNumber: text('invoice_number').notNull().unique(), // FAC-2024-001245
  incidentId: text('incident_id').notNull().references(() => incident.id),
  
  // Client info (snapshot pour PDF)
  clientCompany: text('client_company').notNull(),
  clientContact: text('client_contact'),
  clientEmail: text('client_email'),
  clientPhone: text('client_phone'),
  clientAddress: text('client_address'),
  
  // Intervention details (2025-11-20 - snapshot éditable)
  interventionLocation: text('intervention_location'),
  unitNumber: text('unit_number'), // No d'unité/équipement
  problemDescription: text('problem_description'),
  techNames: text('tech_names'), // "Sophie Gagnon, Tech Senior • Marc Tremblay, Specialist"
  interventionDate: integer('intervention_date', { mode: 'timestamp' }),
  
  // Facturation
  status: text('status', { 
    enum: ['draft', 'generated', 'sent', 'paid', 'overdue', 'disputed', 'cancelled'] 
  }).notNull().default('draft'),
  
  // Montants (en cents pour précision)
  subtotalCents: integer('subtotal_cents').notNull(), // Avant taxes
  discountPercent: integer('discount_percent').default(0), // Rabais %
  discountCents: integer('discount_cents').default(0), // Montant rabais
  tpsCents: integer('tps_cents').notNull(), // 5%
  tvqCents: integer('tvq_cents').notNull(), // 9.975%
  totalCents: integer('total_cents').notNull(), // Total final
  
  // Lignes de facturation (stored as JSON)
  lineItems: text('line_items', { mode: 'json' }).notNull(),
  
  // Ajustements (fautes, crédits)
  adjustments: text('adjustments', { mode: 'json' }),
  
  // Metadata
  notes: text('notes'),
  termsNet: integer('terms_net').notNull().default(30), // Net 30 jours
  
  // Dates
  generatedAt: integer('generated_at', { mode: 'timestamp' }), // Quand facture générée
  dueDate: integer('due_date', { mode: 'timestamp' }), // Date d'échéance
  paidAt: integer('paid_at', { mode: 'timestamp' }),
  emailSentAt: integer('email_sent_at', { mode: 'timestamp' }), // Quand email envoyé
  
  // Payment
  paymentMethod: text('payment_method', { 
    enum: ['wire', 'check', 'card', 'cash', 'other'] 
  }),
  paymentReference: text('payment_reference'),
  
  // Tracking
  createdBy: text('created_by').notNull().references(() => user.id),
  sentBy: text('sent_by').references(() => user.id),
  approvedBy: text('approved_by').references(() => user.id),
  
  // PDF & QuickBooks
  pdfUrl: text('pdf_url'), // Stored PDF location
  quickbooksId: text('quickbooks_id'), // QB Invoice ID
  quickbooksSyncedAt: integer('quickbooks_synced_at', { mode: 'timestamp' }),
  
  // Soft delete (2025-11-21)
  deletedAt: integer('deleted_at', { mode: 'timestamp' }),
  
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ============================================================================
// BILLING SNOOZE LOG (Support-oriented delays)
// ============================================================================

export const billingSnoozeLog = sqliteTable('billing_snooze_log', {
  id: text('id').primaryKey(),
  invoiceId: text('invoice_id').references(() => invoice.id),
  incidentId: text('incident_id').notNull().references(() => incident.id, { onDelete: 'cascade' }),
  
  // Qui & Quand
  snoozedBy: text('snoozed_by').notNull().references(() => user.id),
  snoozedAt: integer('snoozed_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  
  // Raison (pas blâme, mais feedback)
  reasonCategory: text('reason_category', {
    enum: ['awaiting_client', 'missing_info', 'complex', 'approval', 'technical', 'other']
  }).notNull(),
  reasonDetail: text('reason_detail'), // Description libre
  reasonVideoUrl: text('reason_video_url'), // Vidéo explication (optionnel)
  
  // Snooze duration
  snoozeHours: integer('snooze_hours').notNull(),
  originalDeadline: integer('original_deadline', { mode: 'timestamp' }).notNull(),
  newDeadline: integer('new_deadline', { mode: 'timestamp' }).notNull(),
  
  // Support triggered
  needsSupport: integer('needs_support', { mode: 'boolean' }).notNull().default(false),
  supportNotified: integer('support_notified', { mode: 'boolean' }).notNull().default(false),
  escalatedTo: text('escalated_to').references(() => user.id), // dispatcher, admin, IT
  escalatedToRole: text('escalated_to_role', {
    enum: ['dispatcher', 'admin', 'superadmin']
  }),
  
  // Resolution
  resolvedAt: integer('resolved_at', { mode: 'timestamp' }),
  resolutionNotes: text('resolution_notes'),
  
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ============================================================================
// QUICKBOOKS MAPPING (Sync MAD ↔ QuickBooks)
// ============================================================================

export const quickbooksMapping = sqliteTable('quickbooks_mapping', {
  id: text('id').primaryKey(),
  madEntityType: text('mad_entity_type', {
    enum: ['invoice', 'customer', 'payment']
  }).notNull(),
  madEntityId: text('mad_entity_id').notNull(),
  qbEntityId: text('qb_entity_id').notNull(),
  qbSyncToken: text('qb_sync_token'),
  lastSyncedAt: integer('last_synced_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  syncStatus: text('sync_status', {
    enum: ['synced', 'pending', 'error']
  }).notNull().default('pending'),
  syncError: text('sync_error'),
  createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ============================================================================
// TYPES (for TypeScript inference)
// ============================================================================

export type User = typeof user.$inferSelect;
export type NewUser = typeof user.$inferInsert;
export type ServicePoint = typeof servicePoint.$inferSelect;
export type PageMetadata = typeof pageMetadata.$inferSelect;
export type Incident = typeof incident.$inferSelect;
export type PunchClockEvent = typeof punchClockEvent.$inferSelect;
export type GpsTrackingPoint = typeof gpsTrackingPoint.$inferSelect;
export type IncidentEvent = typeof incidentEvent.$inferSelect;
export type ApprovalRequest = typeof approvalRequest.$inferSelect;
export type ProblemDiagnosisRepairCycle = typeof problemDiagnosisRepairCycle.$inferSelect;
export type ResponsibilityChain = typeof responsibilityChain.$inferSelect;
export type FaultDetermination = typeof faultDetermination.$inferSelect;
export type MissingEquipmentRequest = typeof missingEquipmentRequest.$inferSelect;
export type Invoice = typeof invoice.$inferSelect;
export type NewInvoice = typeof invoice.$inferInsert;
export type BillingSnoozeLog = typeof billingSnoozeLog.$inferSelect;
export type QuickbooksMapping = typeof quickbooksMapping.$inferSelect;
