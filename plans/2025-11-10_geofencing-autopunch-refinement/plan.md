# Spec Provenance

**Created**: 2025-November-10
**Project**: MAD Services - Système de Gestion d'Interventions Mobiles
**Focus**: Geofencing & Auto-Punch Clock Logic Refinement
**Author**: Requirements gathering with end-user (MAD Services stakeholder)
**Status**: Ready for implementation

---

# Spec Header

## Name
Geofencing & Auto-Punch System - Technical Specification

## Smallest Scope
Complete state machine for automatic punch clock with:
- 4-source GPS hierarchy and voting logic
- 250m geofence triggers for 3 zone types
- Failsafe prompts and escalations
- Complete punch state transitions

## Non-Goals (Out of Scope)
- ❌ Manual odometer entry (except failsafe - deferred to Phase 2)
- ❌ Integration with external electronic logbooks
- ❌ Billing/invoicing system
- ❌ Advanced analytics or reporting
- ❌ Client signature capture

---

# Paths to Supplementary Guidelines

- **Design System**: https://raw.githubusercontent.com/memextech/templates/refs/heads/main/design/minimalist-b2b-professional.md
- **Tech Stack**: https://raw.githubusercontent.com/memextech/templates/refs/heads/main/stack/nextjs_fullstack.md

---

# Decision Snapshot

## GPS Source Hierarchy & Voting

### 4 GPS Sources (Priority Order)
1. **Vehicle GPS** (primary) - Most accurate, dedicated hardware
2. **Starlink GPS** - Satellite-based, reliable in remote areas
3. **Electronic Logbook GPS** - Integrated with vehicle systems
4. **Tech Phone GPS** (fallback) - Always available but least reliable

### Voting Logic for Position Determination

**Single Source Available:**
- Use that source directly
- Flag in metadata for audit: `gps_source: "vehicle" | "starlink" | "logbook" | "phone"`
- No warnings unless accuracy < 50m

**Multiple Sources Available:**
- Calculate centroid of all available positions
- If any position deviates > 100m from centroid → flag for review
- Use centroid as authoritative position
- Log all source positions in `metadata_json` for audit trail

**Conflict Resolution (Discrepancy > 100m):**
- Priority hierarchy breaks ties (vehicle > starlink > logbook > phone)
- Auto-notification to dispatcher: "GPS conflict detected for Tech X"
- Require manual review before billable distance finalized
- System continues using highest-priority source for real-time triggers

**All Sources Unavailable:**
- Failsafe mode activated
- Tech notified: "GPS unavailable - manual odometer entry required on return"
- All auto-punch disabled until GPS restored
- Manual punch with justification required

### Accuracy Thresholds

| GPS Source | Minimum Accuracy | Warning Threshold |
|------------|------------------|-------------------|
| Vehicle GPS | 10m | 30m |
| Starlink | 15m | 40m |
| Logbook | 20m | 50m |
| Tech Phone | 25m | 75m |

- If accuracy worse than minimum → exclude from voting
- If accuracy worse than warning → flag in audit log

---

## Geofencing System (3 Zone Types)

### 1. Service Point Geofence
**Purpose**: Fixed MAD Services locations (bases, garages)

**Configuration**:
- Radius: 250m from lat/lng center
- Stored in `service_points` table
- Admin-configurable per location

**Triggers**:
- Tech enters → availability status change opportunity
- Tech exits → check if assigned to intervention (if yes, start trip tracking)

**Data Structure**:
```typescript
ServicePoint {
  id: string
  name: string
  address: string
  lat: number
  lng: number
  geofence_radius_meters: number // default 250
  active: boolean
}
```

### 2. Tech Dynamic Position Geofence
**Purpose**: Temporary fence at tech's location when intervention assigned

**Lifecycle**:
- **Created**: When dispatcher assigns intervention to tech
- **Center Point**: Tech's GPS position at moment of assignment
- **Duration**: Until intervention completed or reassigned
- **Radius**: 250m

**Triggers**:
- Tech exits → `PUNCH_DEPLACEMENT_VERS_INTERVENTION` auto-created
- Records: start_gps, start_time, km_start_point
- Starts trip tracking at 30-second intervals

**Validation**:
- If tech is AT a service point when assigned → use service point as start instead
- Logic: `start_point = tech_at_service_point ? service_point.location : tech.current_location`

### 3. Intervention Site Geofence
**Purpose**: Customer location where work will be performed

**Configuration**:
- Radius: 250m from incident location
- Created automatically when Fiche_Incident created
- Destroyed when incident status = COMPLETED

**Triggers**:
- **Enter** (while in DEPLACEMENT status):
  - `PUNCH_ARRIVEE` auto-created
  - `PUNCH_DEBUT_INSPECTION` auto-created immediately after
  - Prompt tech: "📸 Photos d'inspection + commentaires requis"
  - Start 10-minute reminder timer

- **Exit** (before PUNCH_FIN_REPARATION):
  - Immediate prompt: "⚠️ Justifiez votre départ"
  - Options: PAUSE | ACHAT_PIECES | EQUIPEMENT_MANQUANT | URGENCE
  - Auto-UNPUNCH current activity
  - Require justification + optional photo

**Data Structure**:
```typescript
InterventionGeofence {
  incident_id: string
  center_lat: number
  center_lng: number
  radius_meters: number // default 250
  active: boolean
  created_at: timestamp
}
```

---

## Complete Punch State Machine

### Core Principles

**Offline-First with Optimistic Progression**:
- System pre-calculates expected state transitions
- Operates offline using heartbeat assumptions
- Reconciles when connection returns
- Flags discrepancies exceeding adaptive tolerance for manager audit

**No Manual Tech Overrides**:
- Techs cannot manually force state changes
- All state transitions are either auto-triggered OR require manager approval
- Eliminates race conditions and manipulation

**Proactive Time Management**:
- Midcourse check-in (50% time mark)
- 10-minute advance warning with Y/N prompt
- Auto-unclock only if tech doesn't respond to warnings

### State Diagram

```
[INCIDENT_CREATED]
        ↓
    (Tech Assigned)
        ↓
[AWAITING_DEPARTURE] ← Tech dynamic geofence created here
        ↓
    (Exit tech fence OR service point)
        ↓
[PUNCH_DEPLACEMENT] ← Auto GPS tracking every 30s
        ↓                  (offline: optimistic heartbeat)
    (Enter intervention geofence)
        ↓
[PUNCH_ARRIVEE] → [PUNCH_DEBUT_INSPECTION] (immediate)
        ↓
    (Livrables inspection fournis OU 10min timeout)
        ↓
[PROMPT_START_REPAIR] ← Tech must confirm ready
        ↓
    (Tech confirms)
        ↓
[PUNCH_DEBUT_REPARATION] ← Proactive time monitoring starts
        ↓
    @50% → Midcourse check-in (Likert scale)
    @90% → "Fini dans 10min?" Y/N
        ↓
    (Time max exceeded OU livrables réparation fournis)
        ↓
[PROMPT_END_REPAIR] ← Auto if time max, manual otherwise
        ↓
    (Confirmed + all livrables)
        ↓
[PUNCH_FIN_REPARATION]
        ↓
[INCIDENT_COMPLETED]

FAILSAFES (can trigger from any state):
→ GEOFENCE_EXIT_EARLY (requires video justification)
→ TIME_EXCEEDED (requires approval with optional video)
→ GPS_UNAVAILABLE (fallback to manual mode)
→ HEARTBEAT_RECONCILIATION_FAILED (requires manager audit)
```

### Offline-First Transition Mechanics

#### Heartbeat Assumption Model

**Online Mode** (normal operation):
- GPS updates every 30 seconds
- State transitions fire immediately on trigger detection
- All events persisted to remote DB in real-time

**Offline Mode** (connection lost):
- System pre-calculates expected trajectory and milestones
- Assumes tech follows optimal route at average speed
- Optimistically creates state transitions at expected times
- Caches all events locally with `optimistic: true` flag

**Reconciliation** (connection restored):
- Compare actual GPS trail vs. optimistic assumptions
- Calculate deviation: distance (meters) + time (minutes)
- Apply **adaptive tolerance curve** (see below)
- If within tolerance → finalize optimistic events as-is
- If exceeds tolerance → flag for manager audit, lock billing

#### Adaptive Tolerance Curve

Formula for acceptable deviation based on trip distance:

```typescript
function calculateToleranceThreshold(tripDistanceKm: number): Tolerance {
  // Smooth logarithmic curve
  const distanceTolerance = Math.min(
    50 + (tripDistanceKm * 8),  // 50m base + 8m per km
    500                          // Cap at 500m for very long trips
  );
  
  const timeTolerance = Math.min(
    5 + (tripDistanceKm * 0.3),  // 5min base + 18s per km
    30                           // Cap at 30min
  );
  
  return {
    distance_meters: distanceTolerance,
    time_minutes: timeTolerance
  };
}

// Examples:
// 5km trip:   90m / 6.5min tolerance
// 20km trip:  210m / 11min tolerance
// 50km trip:  450m / 20min tolerance
// 100km trip: 500m / 30min tolerance (capped)
```

**Reconciliation Actions**:

```typescript
if (actualDeviation.distance <= tolerance.distance && 
    actualDeviation.time <= tolerance.time) {
  // Within tolerance - auto-accept optimistic events
  finalizeOptimisticEvents(incident);
  logAudit(incident, 'heartbeat_reconciled', { deviation: actualDeviation });
  
} else {
  // Exceeds tolerance - flag for review
  flagForManagerAudit(incident, {
    reason: 'heartbeat_deviation_exceeded',
    expected: optimisticEvents,
    actual: realGPSTrail,
    deviation: actualDeviation,
    tolerance: tolerance
  });
  
  lockBilling(incident); // Cannot finalize invoice until reviewed
  notifyManager(incident.assigned_tech.manager_id, 
    `🚨 Déviation GPS détectée - ${incident.client_company} - Révision requise`
  );
}
```

#### Transaction Atomicity

**Single-Action Transitions** (atomic):
- `PUNCH_DEPLACEMENT` creation on geofence exit
- `PUNCH_ARRIVEE` + `PUNCH_DEBUT_INSPECTION` on geofence entry (both or neither)
- `PUNCH_FIN_REPARATION` on completion confirmation

**Multi-Step Transitions** (partial completion allowed, but configurable):
- Tech gathering deliverables (photos, comments)
- Config: `allow_partial_deliverable_save: true/false` (per intervention type)
- If `true`: Progress cached locally, synced when complete
- If `false`: All-or-nothing submission (default for critical inspections)

**Retry Logic**:
- Failed state transition persists to local queue
- Auto-retry on connection restore (max 3 attempts)
- After 3 failures → escalate to manager with manual resolution

---

### State Definitions & Transitions

#### AWAITING_DEPARTURE
**Entry**: Tech assigned to incident by dispatcher
**Auto-actions**:
- Create tech dynamic geofence (250m around current position OR service point)
- Notify tech: "🔔 Nouvelle intervention assignée - [Client] @ [Address]"
- Display: estimated distance, problem nature, contact info

**Exit triggers**:
- Tech exits their geofence → `PUNCH_DEPLACEMENT`
- Timeout (30min no movement) → escalate to dispatcher

**Failsafes**:
- If tech manually declines → return to unassigned pool
- If tech doesn't respond in 5min → push notification + SMS

---

#### PUNCH_DEPLACEMENT (Travel to site)
**Entry**: Tech exits their starting geofence
**Auto-capture**:
```typescript
{
  punch_type: 'DEPLACEMENT_VERS_INTERVENTION',
  start_time: timestamp,
  start_gps: { lat, lng, source, accuracy },
  start_odometer: null, // Future: vehicle integration
  km_start_point: start_location // service point OR tech position
}
```

**Ongoing actions**:
- GPS ping every 30 seconds
- Store in `gps_tracking` table (incident_id, timestamp, lat, lng, source)
- Calculate live distance traveled
- Display ETA to tech based on current speed + remaining distance

**Exit triggers**:
- Tech enters intervention geofence → `PUNCH_ARRIVEE`
- Timeout (2x expected travel time) → escalate to dispatcher

**Failsafes**:
- GPS lost > 5 minutes → notify tech + dispatcher
- Tech strays > 5km from optimal route → prompt "Route deviation - confirm intentional?"

---

#### PUNCH_ARRIVEE + PUNCH_DEBUT_INSPECTION (Arrival & Start Inspection)
**Entry**: Tech enters intervention geofence (250m)
**Auto-capture**:
```typescript
{
  punch_type: 'ARRIVEE_INTERVENTION',
  end_time: timestamp,
  end_gps: { lat, lng, source, accuracy },
  km_traveled: calculated_from_gps_tracking,
  travel_duration: end_time - start_time
}
// Immediately followed by:
{
  punch_type: 'DEBUT_INSPECTION',
  start_time: timestamp,
  expected_duration: intervention_type.standard_inspect_minutes,
  livrables_required: ['photos_avant', 'commentaire_initial']
}
```

**UI Prompt** (full-screen, cannot dismiss):
```
📸 Inspection Requise

Photos nécessaires:
☐ Vue d'ensemble du véhicule
☐ Zone problématique (gros plan)
☐ Numéro de série / VIN (si applicable)

✍️ Commentaire initial:
[Text area - minimum 20 caractères]

[Confirmer l'inspection]
```

**Timer behavior**:
- Start 10-minute countdown
- At 5min → gentle reminder notification
- At 10min → full-screen reminder + escalation warning
- At 15min → auto-escalate to dispatcher "Tech arrived but no inspection livrables"

**Exit triggers**:
- Livrables submitted → `PROMPT_START_REPAIR`
- Tech exits geofence → `GEOFENCE_EXIT_EARLY` (see failsafes)

---

#### PROMPT_START_REPAIR (Ready to begin work)
**Entry**: Inspection livrables submitted
**Auto-capture**:
```typescript
{
  punch_type: 'FIN_INSPECTION',
  end_time: timestamp,
  duration: calculated,
  livrables_submitted: ['photos_avant', 'commentaire_initial']
}
```

**UI Prompt**:
```
✅ Inspection complétée

Temps estimé pour réparation: [X] minutes
(basé sur: [intervention_type])

Client a pré-payé pour: [Y] minutes

⚠️ Tout dépassement nécessite nouvelle autorisation

[Commencer la réparation]
[Ajuster temps estimé] (requires dispatcher approval)
```

**Exit triggers**:
- Tech confirms → `PUNCH_DEBUT_REPARATION`
- Tech adjusts time → send approval request to dispatcher + responsible client

---

#### PUNCH_DEBUT_REPARATION (Active repair work)
**Entry**: Tech confirms ready to start repair
**Auto-capture**:
```typescript
{
  punch_type: 'DEBUT_REPARATION',
  start_time: timestamp,
  expected_duration: approved_repair_minutes,
  time_max: start_time + approved_repair_minutes,
  midcourse_checkpoint: start_time + (approved_repair_minutes * 0.5), // 50% check-in
  advance_warning: start_time + (approved_repair_minutes * 0.9)  // 10min before limit
}
```

**Proactive Time Management**:

**@ 50% Time Mark (Midcourse Check-In)**:
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Point milieu - Comment ça va?
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⏱️ Temps écoulé: 22min / 45min

📊 Évaluez l'avancement:

1️⃣ Très en retard
2️⃣ Un peu en retard  
3️⃣ Sur la bonne voie ✓
4️⃣ En avance
5️⃣ Presque terminé

[Sélectionner]
```

- Response captured for analytics + risk prediction
- If 1 or 2 selected → notify manager proactively (soft alert)
- If no response in 2min → skip (non-blocking)

**@ 90% Time Mark (10 Minutes Before Limit)**:
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  ⏱️ 10 minutes restantes
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Allez-vous terminer à temps?

[OUI - Je vais finir dans 10min]
[NON - J'ai besoin de plus de temps]
```

**If YES**:
- Continue normal operation
- If they DO finish → normal completion flow
- If they DON'T finish (liars!) → still hit time limit, proceed to TIME_EXCEEDED_FAILSAFE

**If NON**:
- Immediately trigger approval request (before limit reached)
- Prompt for justification + optional video
- Manager approval flow starts
- Clock PAUSES while awaiting approval (not billable)
- If approved → new time limit set, clock resumes
- If denied → must wrap up immediately with current work

**If No Response to 10min Warning**:
- Display persistent banner: "⚠️ Répondez SVP: Fini dans 10min?"
- At time limit → auto-trigger `TIME_EXCEEDED_FAILSAFE` (harder consequences)

**Ongoing monitoring**:
- Display countdown timer to tech (minutes:seconds remaining)
- Color coding: Green (>20%), Yellow (10-20%), Red (<10%)
- At 100% time used (if no advance warning response) → `TIME_EXCEEDED_FAILSAFE`

**Exit triggers**:
- Tech submits repair livrables → `PROMPT_END_REPAIR`
- Time max exceeded without advance request → `TIME_EXCEEDED_FAILSAFE`
- Advance warning "NON" response → approval request flow
- Tech exits geofence → `GEOFENCE_EXIT_EARLY`

**Livrables (prompted at completion)**:
- Photos après réparation
- Description travail effectué
- Pièces utilisées (si applicable)
- Commentaires additionnels

---

#### PROMPT_END_REPAIR (Confirm completion)
**Entry**: Livrables submitted OR time max exceeded (failsafe)
**UI Prompt** (if successful completion):
```
✅ Réparation terminée?

Vérifiez que vous avez:
☑ Photos après réparation
☑ Description du travail
☑ Liste des pièces utilisées

Temps utilisé: [X]min / [Y]min prévus

[Confirmer fin d'intervention]
[Besoin de plus de temps] (triggers approval flow)
```

**Exit triggers**:
- Confirmed + all livrables → `PUNCH_FIN_REPARATION`
- Request more time → dispatcher + client approval flow

---

#### PUNCH_FIN_REPARATION (Intervention complete)
**Entry**: Confirmed completion with all livrables
**Auto-capture**:
```typescript
{
  punch_type: 'FIN_REPARATION',
  end_time: timestamp,
  total_duration: calculated,
  km_billable: calculated_from_gps,
  time_billable: min(actual_duration, approved_duration), // Never auto-bill overages
  livrables_submitted: ['photos_apres', 'description_travail', 'pieces_utilisees'],
  status: 'COMPLETED'
}
```

**Auto-actions**:
- Destroy intervention geofence
- Update incident status → `COMPLETED`
- Generate preliminary invoice data (review required before sending)
- Notify dispatcher: "✅ Intervention complétée - [Tech] @ [Client]"
- Prompt tech: "📍 Retour à la base ou prochaine intervention?"

---

## Failsafe Scenarios

### 1. GEOFENCE_EXIT_EARLY (Exit before completion)

**Trigger**: Tech exits intervention geofence while status ≠ COMPLETED

**Immediate actions**:
1. Auto-UNPUNCH current activity (inspection OR repair)
2. Full-screen prompt (cannot dismiss):

```
⚠️ Vous avez quitté la zone d'intervention

Justifiez votre départ:

○ Pause (repas, urgence personnelle)
   → Clock mis en PAUSE (max 60min)

○ Achat de pièces - Qui est responsable?
   • Faute tech (oubli) → UNPAID
   • Faute client (pièce spéciale) → CLOCK_ACHAT_CLIENT
   • Faute MAD (inventaire) → CLOCK_ACHAT_MAD
   • Imprévisible → CLOCK_ACHAT_CLIENT

○ Équipement manquant - Qui est responsable?
   [Same 4 options as above]

○ Urgence / Autre raison
   → UNPAID + justification requise

✍️ Justification texte (requis):
[Min 50 caractères]

📹 Preuve vidéo (caméra corporelle/dash cam):
[Requis pour: Accident, Panne, Équipement manquant]
[Optionnel pour: Pause, Achat de pièces]
[Soumettre vidéo]

[Soumettre justification]
```

**Video Evidence Requirements**:

| Scenario | Video Required? | Impact on Billing Determination |
|----------|-----------------|----------------------------------|
| Accident (route) | ✅ REQUIRED | Dash cam shows fault → determines if billable |
| Panne véhicule | ✅ REQUIRED | Proves mechanical issue → MAD responsible |
| Équipement manquant | ✅ REQUIRED | Body cam shows what's missing → determines fault |
| Wrong turn | ⚠️ ENCOURAGED | GPS + dash cam proves tech error → UNPAID |
| Achat pièces | ⚠️ ENCOURAGED | Receipt photo + store footage → validates claim |
| Pause (meal/personal) | ❌ OPTIONAL | Personal time, no billing impact |

**Manager Review with Video**:
- Video uploads to incident feed with timestamp
- Manager watches video in-app
- Decision buttons:
  - `APPROVE - Tech Fault → UNPAID`
  - `APPROVE - Client Fault → BILLABLE`
  - `APPROVE - MAD Fault → MAD_EXPENSE`
  - `APPROVE - Unforeseeable → BILLABLE`
  - `REJECT - Insufficient justification`

**Business Rule Examples**:
- **Wrong turn** (dash cam shows tech missed exit) → UNPAID (tech pays)
- **Client wrong address** (GPS shows tech at provided address) → CLOCK_ACHAT_CLIENT
- **Accident** (dash cam shows other driver at fault) → BILLABLE (unforeseeable)
- **Forgot tool** (body cam shows tech without required equipment) → UNPAID (tech fault)

**Re-entry behavior**:
- If PAUSE → auto-resume previous punch state
- If ACHAT_* → require photo proof of purchase + resume
- If UNPAID → require dispatcher approval to resume
- All decisions logged in audit trail with manager ID + timestamp

**Escalations**:
- Exit > 30min without re-entry → notify dispatcher
- PAUSE > 60min → auto-convert to UNPAID + escalate
- Video not submitted when required → block re-entry until uploaded

---

### 2. TIME_EXCEEDED_FAILSAFE (Overtime without approval)

**Trigger**: `current_time > time_max` and repair not completed

**Immediate actions**:
1. Auto-UNPUNCH `PUNCH_DEBUT_REPARATION`
2. Lock incident (cannot continue without approval)
3. Full-screen prompt:

```
⏱️ Temps imparti dépassé

Temps prévu: [Y] minutes
Temps utilisé: [X] minutes

⚠️ Client a pré-payé [Y] minutes seulement

Pour continuer, vous devez:

Option 1: Soumettre livrables actuels
   → Marquer intervention incomplète
   → Facturer seulement temps approuvé

Option 2: Demander autorisation de continuer
   → Client responsable doit approuver
   → Responsable MAD doit approuver
   → Nouveau paiement requis avant reprise

[Soumettre travail actuel]
[Demander autorisation] (requires justification)
```

**Approval flow** (if Option 2):

**Tech submits**:
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Demande de temps additionnel
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Temps additionnel requis: ___ minutes

✍️ Justification (min 100 caractères):
[Décrivez pourquoi plus de temps nécessaire]

📹 Preuve vidéo (REQUISE - caméra corporelle):
Montrez:
• État actuel du travail
• Problème imprévu rencontré
• Pourquoi estimation initiale insuffisante

[📹 Enregistrer vidéo]
[Soumettre demande]
```

**Manager review with video**:
- Video uploads to incident feed
- Manager determines billing responsibility:
  - Tech under-estimated → UNPAID (tech absorbs overage)
  - Unforeseeable problem → BILLABLE (client pays with approval)
  - MAD bad diagnosis → MAD_EXPENSE (company absorbs)

**Dual-approval for client billing**:
1. MAD manager approves first (internal decision)
2. If "Facturer client" → client responsible must also approve + authorize payment
3. Both approvals required before tech can resume
4. If client refuses → tech must stop and submit current work

**Proactive 10min warning advantage**:
- If tech responded "NON" at 10min warning → approval flow already in progress
- Manager has 10min to review before limit hits
- Often approved by time tech reaches limit (minimal downtime)
- If tech ignored 10min warning → approval starts AFTER limit (penalized with downtime)

**Escalations**:
- No manager response in 15min → escalate to senior manager
- Client no response in 15min → dispatcher phone call
- Approval denied → tech must submit current work as-is
- Tech attempts to continue without approval → automatic incident report + disciplinary flag

---

### 3. GPS_UNAVAILABLE_FAILSAFE (All sources down)

**Trigger**: All 4 GPS sources unavailable OR accuracy > 100m for all

**Immediate actions**:
1. Disable all auto-punch functionality
2. Notify tech:
```
📡 GPS indisponible

Toutes les actions automatiques désactivées.

Vous devez:
• Utiliser punch manuel avec justification
• Noter kilométrage odomètre (si applicable)
• Prendre photos avec timestamps

⚠️ Révision manuelle requise pour facturation

[J'ai compris]
```

3. Notify dispatcher: "🚨 GPS down for Tech X - manual review required"

**Manual punch requirements**:
- Mandatory text justification (min 50 characters)
- Timestamp captured from device clock
- Photo required for each punch
- Flagged in billing system: `requires_manual_review: true`

**Recovery**:
- When GPS restored → auto-resume normal operation
- Log gap duration in audit trail
- All manual punches during gap require dispatcher approval before billing

---

### 4. DELIVERABLES_MISSING_FAILSAFE (Cannot close without photos/comments)

**Trigger**: Tech attempts to end repair or close incident without required livrables

**Immediate actions**:
1. Block state transition (cannot proceed)
2. Full-screen checklist:

```
❌ Livrables manquants

Pour terminer cette intervention:

☐ Photos AVANT (inspection)
   → [Ajouter photos maintenant]

☐ Photos APRÈS (réparation)
   → [Ajouter photos maintenant]

☐ Commentaire initial (min 20 caractères)
   → [Ajouter commentaire]

☐ Description travail effectué (min 50 caractères)
   → [Ajouter description]

☐ Liste pièces utilisées
   → [Aucune pièce] [Ajouter pièces]

[Soumettre] (disabled until all checked)
```

**Grace period**: None - hard requirement
**Override**: Dispatcher can mark "livrables_waived" with justification (rare exception)

---

## GPS Tracking Implementation

### Data Model

```typescript
// Real-time tracking during DEPLACEMENT
GPSTrackingPoint {
  id: string
  incident_id: string
  tech_id: string
  timestamp: datetime
  lat: number
  lng: number
  accuracy_meters: number
  source: 'vehicle' | 'starlink' | 'logbook' | 'phone'
  speed_kmh: number | null
  heading_degrees: number | null
}

// Geofence definitions
Geofence {
  id: string
  type: 'service_point' | 'tech_dynamic' | 'intervention_site'
  reference_id: string // service_point_id OR tech_id OR incident_id
  center_lat: number
  center_lng: number
  radius_meters: number
  active: boolean
  created_at: datetime
  expires_at: datetime | null // for tech_dynamic and intervention_site
}

// Geofence events
GeofenceEvent {
  id: string
  geofence_id: string
  tech_id: string
  event_type: 'ENTER' | 'EXIT'
  timestamp: datetime
  gps_point_id: string // reference to triggering GPS point
  auto_action_triggered: string | null // e.g., "PUNCH_DEPLACEMENT"
}
```

### Tracking Intervals

| State | GPS Ping Frequency | Battery Optimization |
|-------|-------------------|----------------------|
| AWAITING_DEPARTURE | 5 minutes | Yes - significant movement only |
| PUNCH_DEPLACEMENT | 30 seconds | No - track full route |
| PUNCH_DEBUT_INSPECTION | 2 minutes | Yes - minimal movement expected |
| PUNCH_DEBUT_REPARATION | 5 minutes | Yes - stationary check |
| PAUSE | 10 minutes | Yes - detect return to site |

### Geofence Evaluation Logic

```typescript
function evaluateGeofenceTransition(
  currentPoint: GPSPoint,
  previousPoint: GPSPoint,
  geofences: Geofence[]
): GeofenceEvent[] {
  const events: GeofenceEvent[] = [];
  
  for (const fence of geofences) {
    const wasInside = isInsideGeofence(previousPoint, fence);
    const isInside = isInsideGeofence(currentPoint, fence);
    
    if (!wasInside && isInside) {
      // ENTER event
      events.push({
        geofence_id: fence.id,
        event_type: 'ENTER',
        timestamp: currentPoint.timestamp,
        gps_point_id: currentPoint.id
      });
    }
    
    if (wasInside && !isInside) {
      // EXIT event
      events.push({
        geofence_id: fence.id,
        event_type: 'EXIT',
        timestamp: currentPoint.timestamp,
        gps_point_id: currentPoint.id
      });
    }
  }
  
  return events;
}

function isInsideGeofence(point: GPSPoint, fence: Geofence): boolean {
  const distance = haversineDistance(
    point.lat, point.lng,
    fence.center_lat, fence.center_lng
  );
  return distance <= fence.radius_meters;
}
```

### GPS Source Aggregation

```typescript
async function getConsolidatedPosition(
  techId: string
): Promise<ConsolidatedGPSPosition> {
  // Fetch from all 4 sources (parallel)
  const [vehicle, starlink, logbook, phone] = await Promise.all([
    getVehicleGPS(techId),
    getStarlinkGPS(techId),
    getLogbookGPS(techId),
    getPhoneGPS(techId)
  ]);
  
  // Filter by accuracy threshold
  const validSources = [vehicle, starlink, logbook, phone]
    .filter(source => source && source.accuracy <= ACCURACY_THRESHOLDS[source.type]);
  
  if (validSources.length === 0) {
    throw new GPSUnavailableError('All GPS sources unavailable or too inaccurate');
  }
  
  if (validSources.length === 1) {
    return {
      lat: validSources[0].lat,
      lng: validSources[0].lng,
      source: validSources[0].type,
      accuracy: validSources[0].accuracy,
      conflict: false
    };
  }
  
  // Multiple sources - calculate centroid
  const centroid = calculateCentroid(validSources);
  
  // Check for conflicts (> 100m deviation)
  const hasConflict = validSources.some(source => {
    const distance = haversineDistance(
      source.lat, source.lng,
      centroid.lat, centroid.lng
    );
    return distance > 100; // meters
  });
  
  if (hasConflict) {
    // Use highest priority source but flag for review
    const primarySource = validSources[0]; // Already sorted by priority
    return {
      lat: primarySource.lat,
      lng: primarySource.lng,
      source: primarySource.type,
      accuracy: primarySource.accuracy,
      conflict: true,
      conflictDetails: validSources.map(s => ({
        source: s.type,
        lat: s.lat,
        lng: s.lng,
        deviation: haversineDistance(s.lat, s.lng, centroid.lat, centroid.lng)
      }))
    };
  }
  
  // No conflict - use centroid
  return {
    lat: centroid.lat,
    lng: centroid.lng,
    source: 'consolidated',
    accuracy: Math.max(...validSources.map(s => s.accuracy)),
    conflict: false
  };
}
```

---

## Distance Calculation Logic

### Billable Distance Formula

```typescript
function calculateBillableDistance(incident: Incident): BillableDistance {
  const techStartPoint = incident.tech_position_at_assignment;
  const nearestServicePoint = findNearestServicePoint(techStartPoint);
  const interventionSite = incident.location;
  
  // Rule: min(tech_current, nearest_service_point) → intervention_site
  const distanceFromTech = haversineDistance(
    techStartPoint.lat, techStartPoint.lng,
    interventionSite.lat, interventionSite.lng
  );
  
  const distanceFromService = haversineDistance(
    nearestServicePoint.lat, nearestServicePoint.lng,
    interventionSite.lat, interventionSite.lng
  );
  
  const billableDistance = Math.min(distanceFromTech, distanceFromService);
  
  return {
    km_billable: billableDistance,
    start_point_used: distanceFromTech < distanceFromService ? 'tech_position' : 'service_point',
    start_point_details: distanceFromTech < distanceFromService ? techStartPoint : nearestServicePoint,
    actual_distance_traveled: calculateActualRouteDistance(incident.gps_tracking_points),
    difference_km: Math.abs(billableDistance - calculateActualRouteDistance(incident.gps_tracking_points))
  };
}
```

### Inter-Intervention Travel Rule

**Scenario**: Tech completes Intervention A, immediately assigned to Intervention B in opposite direction

**Rule**: Distance from A → B is billed to **Client A** (not Client B)

**Logic**:
```typescript
function handleInterInterventionTravel(
  completedIncident: Incident,
  newIncident: Incident
): void {
  const travelDistance = haversineDistance(
    completedIncident.location.lat, completedIncident.location.lng,
    newIncident.location.lat, newIncident.location.lng
  );
  
  // Add return travel to PREVIOUS client's bill
  completedIncident.km_billable += travelDistance;
  completedIncident.notes += `\n[AUTO] Trajet inter-interventions ajouté: ${travelDistance}km vers prochaine intervention`;
  
  // NEW client starts billing from their site (0km travel)
  newIncident.tech_position_at_assignment = completedIncident.location;
  newIncident.km_billable = 0; // Will be calculated if they need return
}
```

### Return to Service Point (No New Job)

**Scenario**: Tech completes intervention, no new assignment, returns to base

**Rule**: Non-billable (tech's responsibility)

```typescript
function handleReturnToBase(
  completedIncident: Incident,
  techDestination: ServicePoint
): void {
  // Do NOT add to billable distance
  // But track for tech payroll / efficiency metrics
  const returnDistance = haversineDistance(
    completedIncident.location.lat, completedIncident.location.lng,
    techDestination.lat, techDestination.lng
  );
  
  createInternalTrackingEvent({
    type: 'RETURN_TO_BASE',
    tech_id: completedIncident.assigned_tech_id,
    from_incident_id: completedIncident.id,
    distance_km: returnDistance,
    billable: false,
    note: 'Tech return to base - non-billable'
  });
}
```

---

## UI/UX Specifications

### Visual Indicators (Mobile Tech View)

#### Status Bar (Always Visible)
```
┌────────────────────────────────────┐
│ 🟢 En route                         │
│ ⏱️ 12:34 (8min restants)           │
│ 📍 2.3km restants                   │
│ 🔋 GPS: ●●●○ (Vehicle)             │
└────────────────────────────────────┘
```

#### Geofence Proximity Indicator
- > 1km away: Gray circle
- 500m-1km: Yellow circle pulsing
- < 500m: Green circle pulsing fast
- Inside: Solid green with checkmark

#### Auto-Punch Notification
```
┌────────────────────────────────────┐
│  ✅ Arrivée détectée                │
│                                    │
│  📸 Photos d'inspection requises   │
│                                    │
│  [Commencer l'inspection]          │
└────────────────────────────────────┘
```

### Desktop Dispatcher View

#### Real-Time Map
- All active techs shown as pins (color-coded by status)
- Geofence circles visible (translucent)
- GPS tracking routes drawn
- Click tech → show current state + ETA

#### Alert Panel (Right Side)
```
⚠️ ALERTS (2)
─────────────────────────
⏱️ Tech: Jean Tremblay
   Temps dépassé: 15min
   Client: ABC Transport
   [Voir détails] [Appeler]

📡 Tech: Marie Côté
   GPS conflit détecté
   Deviation: 120m
   [Voir détails]
```

### Tech Mobile - State-Specific Screens

#### AWAITING_DEPARTURE
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Nouvelle Intervention
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Client: ABC Transport Inc.
Problème: Crevaison - essieu avant
Distance: ~15.2km (23min estimé)

📍 123 Rue Industrielle, Laval

Contact sur place:
Jean Dupont - (450) 555-1234

Responsable:
Marie Lévesque - (450) 555-5678

[Accepter l'intervention]
[Refuser (justification requise)]
```

#### PUNCH_DEPLACEMENT
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  En route vers intervention
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⏱️ Temps écoulé: 12:34
📍 Distance parcourue: 8.7km
🎯 Restant: 6.5km (~10min)

[Carte avec route]

🔔 Problème en chemin?
   [Signaler retard]
   [Signaler problème véhicule]
```

#### PUNCH_DEBUT_INSPECTION
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Inspection Initiale
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⏱️ Temps: 03:45 / 15:00

📸 Photos requises:
☑ Vue d'ensemble      [3 photos]
☑ Zone problématique  [2 photos]
☐ VIN / Numéro série  [Ajouter]

✍️ Commentaire:
[Crevaison essieu avant gauche.
Pneu 11R22.5 endommagé au flanc.
Jante intacte. Pas d'autres dommages
visibles.]

[Confirmer inspection] ←ENABLED when all checked
```

#### PUNCH_DEBUT_REPARATION
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Réparation en cours
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⏱️ Temps restant: 32:15 / 45:00

⚙️ Travail en cours...

[+] Ajouter photo (optionnel)
[+] Ajouter commentaire

⚠️ Besoin de plus de temps?
   [Demander extension]

⚠️ Problème imprévu?
   [Signaler et justifier]
```

---

## Notification Rules

### Tech Notifications (Push + In-App)

| Trigger | Priority | Message | Action Required |
|---------|----------|---------|-----------------|
| New intervention assigned | HIGH | "🔔 Nouvelle intervention - [Client]" | Accept/Decline |
| 80% time used | MEDIUM | "⚠️ 20% temps restant" | Awareness |
| Time exceeded | CRITICAL | "⏱️ Temps dépassé - action requise" | Submit or request extension |
| Geofence exit early | CRITICAL | "⚠️ Zone quittée - justification requise" | Provide justification |
| 10min no deliverables | MEDIUM | "📸 Rappel: photos et commentaires requis" | Submit deliverables |
| GPS unavailable | HIGH | "📡 GPS indisponible - punch manuel requis" | Awareness |
| Dispatcher message | MEDIUM | "💬 Message de [Dispatcher Name]" | Read message |

### Dispatcher Notifications (Push + In-App + Email)

| Trigger | Priority | Message | Action Required |
|---------|----------|---------|-----------------|
| Time exceeded without resolution | CRITICAL | "🚨 [Tech] dépassement temps - [Client]" | Approve extension or close |
| GPS conflict detected | HIGH | "📡 Conflit GPS pour [Tech] - révision requise" | Review and approve billing |
| Tech exits geofence early | HIGH | "⚠️ [Tech] a quitté zone - [Justification]" | Review justification |
| Tech declines intervention | MEDIUM | "❌ [Tech] a refusé - [Reason]" | Reassign |
| 30min no acceptance | HIGH | "⏱️ [Tech] n'a pas répondu à assignation" | Follow up or reassign |
| All GPS sources down | CRITICAL | "🚨 GPS down for [Tech]" | Manual review required |

---

## Implementation Phases

### Phase 1: Foundation (Week 1-2)
- [ ] Database schema for geofences, GPS tracking, punch events
- [ ] GPS consolidation service (4-source voting)
- [ ] Geofence creation/evaluation logic
- [ ] Basic state machine (AWAITING → DEPLACEMENT → ARRIVEE)

### Phase 2: Auto-Punch Core (Week 3-4)
- [ ] Complete state machine implementation
- [ ] Geofence entry/exit triggers
- [ ] Auto-punch creation with metadata capture
- [ ] Real-time GPS tracking (30s intervals during travel)

### Phase 3: Failsafes (Week 5-6)
- [ ] Time exceeded failsafe + approval flow
- [ ] Geofence exit early failsafe + justification
- [ ] GPS unavailable failsafe + manual mode
- [ ] Deliverables missing failsafe + validation

### Phase 4: Distance Calculation (Week 7)
- [ ] Billable distance formula implementation
- [ ] Inter-intervention travel logic
- [ ] Return-to-base tracking (non-billable)
- [ ] Distance audit trail and review UI

### Phase 5: UI/UX Polish (Week 8-9)
- [ ] Tech mobile screens (all states)
- [ ] Dispatcher real-time map view
- [ ] Alert panel with actionable items
- [ ] Notification system (push + in-app)

### Phase 6: Testing & Refinement (Week 10)
- [ ] Field testing with pilot techs
- [ ] Dispatcher training and feedback
- [ ] Edge case validation
- [ ] Performance optimization (battery, data usage)

---

## Verification & Demo Script

### Test Case 1: Happy Path (Normal Intervention)
1. **Setup**: Tech at Service Point A, intervention 20km away
2. **Assign**: Dispatcher assigns intervention to tech
3. **Verify**: Tech dynamic geofence created (250m around Service Point A)
4. **Action**: Tech leaves Service Point A
5. **Verify**: `PUNCH_DEPLACEMENT` auto-created, GPS tracking starts (30s)
6. **Action**: Tech drives to intervention site
7. **Verify**: Route captured, distance calculated
8. **Action**: Tech enters intervention geofence (250m)
9. **Verify**: `PUNCH_ARRIVEE` + `PUNCH_DEBUT_INSPECTION` auto-created
10. **Verify**: Prompt for photos + comments displayed
11. **Action**: Tech submits inspection deliverables
12. **Verify**: `PROMPT_START_REPAIR` displayed with time estimate
13. **Action**: Tech confirms start repair
14. **Verify**: `PUNCH_DEBUT_REPARATION` created, countdown timer starts
15. **Action**: Tech completes repair within time limit
16. **Action**: Tech submits repair deliverables (photos, description)
17. **Verify**: `PROMPT_END_REPAIR` displayed
18. **Action**: Tech confirms completion
19. **Verify**: `PUNCH_FIN_REPARATION` created, incident marked COMPLETED
20. **Verify**: Billable distance = min(20km from service point, X km from tech) = 20km

### Test Case 2: Time Exceeded Failsafe
1. **Setup**: Intervention with 45min repair time limit
2. **Action**: Tech starts repair
3. **Action**: Wait until time = 36min (80%)
4. **Verify**: Yellow warning displayed "⚠️ 20% temps restant"
5. **Action**: Wait until time = 45min (100%)
6. **Verify**: Auto-UNPUNCH triggered
7. **Verify**: Full-screen prompt with 2 options displayed
8. **Action**: Tech selects "Demander autorisation"
9. **Verify**: Approval request sent to dispatcher + client responsible
10. **Action**: Both approve with new time limit (15min extension)
11. **Verify**: Tech can resume, new countdown starts
12. **Action**: Tech completes within new limit
13. **Verify**: Incident closed successfully
14. **Verify**: Billing shows original 45min + approved 15min extension

### Test Case 3: Geofence Exit Early
1. **Setup**: Tech actively working on repair (25min into 45min)
2. **Action**: Tech exits intervention geofence (250m)
3. **Verify**: Auto-UNPUNCH triggered immediately
4. **Verify**: Full-screen justification prompt displayed
5. **Action**: Tech selects "Achat de pièces - Faute client"
6. **Action**: Tech takes photo of parts store
7. **Verify**: Clock switches to `CLOCK_ACHAT_CLIENT` (billable to client)
8. **Action**: Tech drives 5km to parts store, 10min elapsed
9. **Action**: Tech returns to intervention site, enters geofence
10. **Verify**: Auto-resume `PUNCH_DEBUT_REPARATION`
11. **Verify**: Time remaining = original 20min (not reduced by 10min away)
12. **Action**: Tech completes repair
13. **Verify**: Billing shows repair time + 10min achat time (both billable)

### Test Case 4: GPS Conflict Resolution
1. **Setup**: Tech in motion, 4 GPS sources active
2. **Simulate**: Vehicle GPS = (45.5000, -73.6000), Phone GPS = (45.5012, -73.6015) [~150m apart]
3. **Verify**: System detects conflict (> 100m)
4. **Verify**: Uses Vehicle GPS (highest priority)
5. **Verify**: Flags incident for manual review
6. **Verify**: Notification sent to dispatcher "📡 Conflit GPS - [Tech Name]"
7. **Action**: Dispatcher reviews map showing both positions
8. **Action**: Dispatcher confirms Vehicle GPS correct (truck visible on map)
9. **Verify**: Manual review clears flag, billing proceeds

### Test Case 5: Inter-Intervention Travel
1. **Setup**: Tech completes Intervention A at Location 1
2. **Action**: Dispatcher immediately assigns Intervention B at Location 2 (40km south)
3. **Verify**: No return-to-base geofence created
4. **Verify**: Intervention A billing includes 40km travel to Location 2
5. **Verify**: Intervention B starts with 0km travel (already en route)
6. **Action**: Tech completes Intervention B
7. **Verify**: Intervention B billing = 0km + repair time only

---

## Deploy

### Prerequisites
- Turso database configured with geofencing tables
- GPS service integrations (vehicle GPS, Starlink, logbook APIs)
- Push notification service (OneSignal or Firebase)
- Map service (Mapbox or Google Maps)

### Environment Variables
```bash
# GPS Services
VEHICLE_GPS_API_URL=https://...
VEHICLE_GPS_API_KEY=xxx
STARLINK_GPS_API_URL=https://...
STARLINK_GPS_API_KEY=xxx
LOGBOOK_GPS_API_URL=https://...
LOGBOOK_GPS_API_KEY=xxx

# Geofencing
DEFAULT_GEOFENCE_RADIUS_METERS=250
GPS_TRACKING_INTERVAL_SECONDS=30
GPS_CONFLICT_THRESHOLD_METERS=100

# Failsafes
INSPECTION_DELIVERABLE_REMINDER_MINUTES=10
TIME_EXCEEDED_WARNING_PERCENT=80
PAUSE_MAX_DURATION_MINUTES=60
ASSIGNMENT_RESPONSE_TIMEOUT_MINUTES=30

# Notifications
PUSH_NOTIFICATION_SERVICE=onesignal
ONESIGNAL_APP_ID=xxx
ONESIGNAL_API_KEY=xxx
```

### Deployment Steps
1. Deploy database migrations (geofences, GPS tracking, punch events)
2. Configure GPS API integrations
3. Set up background jobs for GPS polling (30s intervals)
4. Deploy PWA with service worker for offline GPS caching
5. Configure push notifications
6. Pilot test with 2-3 techs for 1 week
7. Gather feedback and refine thresholds
8. Full rollout to all techs

### Monitoring
- GPS accuracy metrics dashboard
- Geofence trigger success rate
- Failsafe activation frequency
- Average response time to approval requests
- Battery usage on tech devices
- Data usage per tech per day

---

## Key Handoff Mechanics Summary

### State Transition Rules

**All transitions follow these principles:**

1. **No Manual Tech Overrides** - Techs cannot force state changes; only auto-triggers or manager approvals
2. **Optimistic Offline Mode** - Assumes normal progression, reconciles when online, flags deviations
3. **Adaptive Tolerance** - Stricter for short trips, looser for long trips (smooth curve)
4. **Proactive Warnings** - Midcourse check-in (50%) + advance warning (90%) prevent surprises
5. **Video Evidence** - Required for high-impact scenarios, optional for minor ones, determines billing responsibility
6. **Atomic Transactions** - Critical transitions (arrival, departure) are all-or-nothing
7. **Configurable Deliverables** - Management sets whether partial saves allowed (per intervention type)

### Transition Atomicity Matrix

| Transition | Type | Can Retry? | Offline Behavior |
|------------|------|------------|------------------|
| AWAITING → DEPLACEMENT | Auto (geofence exit) | ✅ Yes | Optimistic creation on expected departure |
| DEPLACEMENT → ARRIVEE | Auto (geofence enter) | ✅ Yes | Optimistic creation on expected arrival |
| ARRIVEE → INSPECTION | Auto (immediate) | ❌ No | Bundled with ARRIVEE (atomic) |
| INSPECTION → REPAIR_PROMPT | Manual (livrables) | ✅ Yes | Cached locally, synced when complete |
| REPAIR_PROMPT → REPARATION | Manual (confirm) | ✅ Yes | Requires explicit confirmation (cannot be optimistic) |
| REPARATION → END_REPAIR | Mixed (time/livrables) | ✅ Yes | Time-based is optimistic, livrables wait for sync |
| END_REPAIR → COMPLETED | Manual (confirm) | ❌ No | Final state, must be confirmed online |

### Reconciliation Decision Tree

```
GPS Heartbeat Returns
        ↓
Calculate Deviation (distance + time)
        ↓
Apply Adaptive Tolerance Formula
        ↓
    Within Tolerance?
        ├─ YES → Finalize optimistic events as-is
        │         Log deviation in audit trail
        │         Continue normal operation
        │
        └─ NO  → Flag for manager audit
                  Lock billing
                  Notify manager
                  Require manual review:
                    ├─ Approve optimistic → Billing proceeds
                    ├─ Adjust timestamps → Recalculate billing
                    └─ Reject incident → Full investigation

```

### Video Evidence Integration

**Camera Sources**:
- Dash cam (forward-facing, vehicle-mounted)
- Body cam (tech-worn, 360° capture)
- Phone camera (fallback, lower quality)

**Video Upload Flow**:
1. Tech records 15-60s clip
2. Compressed locally (H.264, 720p max)
3. Uploaded to incident feed with watermark (timestamp + GPS)
4. Synced when connection available (queued offline)
5. Manager notified when video ready for review

**Storage & Retention**:
- Videos stored in Turso blob storage OR Cloudflare R2
- Linked to incident ID + event ID
- Retained 90 days minimum (legal compliance)
- Can be archived for dispute resolution

---

## Open Questions / Future Enhancements

1. **GPS accuracy in remote areas**: May need region-specific tolerance curves (northern Quebec vs. Montreal)
2. **Battery optimization**: Monitor battery drain from 30s GPS polling; adaptive intervals based on battery level?
3. **Multi-tech interventions**: Two techs on same job - coordinate auto-punch, split billing
4. **Weather conditions**: GPS accuracy degrades in heavy snow - weather-adjusted thresholds?
5. **Highway driving**: High-speed geofence transitions might miss 30s ping - adaptive polling based on speed?
6. **Video processing**: AI analysis to auto-detect scenario type (accident, wrong turn, etc.) and suggest billing category?

---

## Notes
- All timestamps in UTC, converted to America/Montreal for display
- All distances in kilometers (not miles)
- All text in French Canadian (Quebec)
- Audit trail is append-only (no deletion of punch events)
- GPS data retained for 90 days, then archived for legal compliance

