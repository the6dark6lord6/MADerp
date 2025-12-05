# MAD Services - Architecture Overview

## 🏗️ System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT (PWA)                            │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │        Role-Based Contextual Dashboards                   │  │
│  │  (Each user sees ONLY their dashboard - no menu selection)│  │
│  │                                                           │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     │  │
│  │  │ /tech       │  │ /dispatcher │  │ /admin      │     │  │
│  │  │ MY Tasks    │  │ All Incidents│  │ User Mgmt  │     │  │
│  │  │ Only        │  │ + Tech Map  │  │ + Analytics │     │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘     │  │
│  │                                                           │  │
│  │  ┌─────────────┐  ┌──────────────────────────────┐      │  │
│  │  │ /aviseur    │  │ /superadmin                  │      │  │
│  │  │ Support     │  │ EVERYTHING + System Config   │      │  │
│  │  │ Queue       │  │                              │      │  │
│  │  └─────────────┘  └──────────────────────────────┘      │  │
│  │                                                           │  │
│  │  ┌─────────────────────────────────────────────────┐    │  │
│  │  │         Intervention View (Tech UI)             │    │  │
│  │  │  • GPS Tracking    • Pool Timer                 │    │  │
│  │  │  • State Machine   • Modal System               │    │  │
│  │  └─────────────────────────────────────────────────┘    │  │
│  │                                                           │  │
│  │  ┌─────────────────────────────────────────────────┐    │  │
│  │  │            Modal System (8 Modals)              │    │  │
│  │  │  Acceptance • Readiness • Arrival • Diagnostic  │    │  │
│  │  │  Repair • Pool Progress • Exit Warning          │    │  │
│  │  └─────────────────────────────────────────────────┘    │  │
│  └──────────────────────────────────────────────────────────┘  │
│                            ↕                                    │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                    React Hooks Layer                      │  │
│  │                                                           │  │
│  │  useIntervention (Composite)                             │  │
│  │    ├── useInterventionState                              │  │
│  │    ├── useGPSTracking (120s heartbeat)                   │  │
│  │    ├── useGeofenceDetection                              │  │
│  │    ├── usePoolTimer                                      │  │
│  │    ├── useIterations                                     │  │
│  │    ├── useInterventionPrompts                            │  │
│  │    └── useIncidentData                                   │  │
│  └──────────────────────────────────────────────────────────┘  │
│                            ↕                                    │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │               Context & State Management                  │  │
│  │                                                           │  │
│  │  • ModalContext (global modal state)                     │  │
│  │  • Better Auth Session                                   │  │
│  │  • Offline Queue (IndexedDB) [TODO]                      │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              ↕ HTTP/WebSocket
┌─────────────────────────────────────────────────────────────────┐
│                      API LAYER (Next.js)                        │
│                                                                 │
│  /api/auth/                    Better Auth                     │
│    ├── login, logout, session                                  │
│    └── role-based access control                               │
│                                                                 │
│  /api/gps/track                GPS Consolidation               │
│    └── 4-source voting system (Vehicle, Starlink, E-Log, Phone)│
│                                                                 │
│  /api/incident/[id]            Incident Data                   │
│    └── GET incident details (location, client, type)           │
│                                                                 │
│  /api/intervention/[id]/       Intervention Operations         │
│    ├── /transition             State machine transitions       │
│    ├── /iteration              DIAG-REPAIR cycles              │
│    └── /state                  Current state + progress        │
└─────────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────────┐
│                     SERVICES LAYER (Pure Logic)                 │
│                                                                 │
│  intervention-state-machine.ts                                 │
│    • 5 states: TRAVELING → ARRIVED → POOL_ACTIVE → FINALIZING │
│    • 8 transitions with validation                             │
│    • Pool timer with pause/resume                              │
│                                                                 │
│  gps-consolidation.ts                                          │
│    • 4-source voting logic                                     │
│    • Weighted centroid calculation                             │
│    • Conflict detection (>100m)                                │
│                                                                 │
│  geofencing.ts                                                 │
│    • Haversine distance formula                                │
│    • 3 geofence types (fixed/dynamic/zone)                     │
│    • Enter/exit detection                                      │
└─────────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────────┐
│                  DATABASE (SQLite/Turso)                        │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Auth & Users (4 tables)                                 │  │
│  │    user, session, account, verification                  │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Core Domain (3 tables)                                  │  │
│  │    servicePoint (11 MAD locations)                       │  │
│  │    interventionType (10 types with pool times)           │  │
│  │    incident (main entity)                                │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Tracking & Events (5 tables)                            │  │
│  │    gpsTrackingPoint (4-source GPS with metadata)         │  │
│  │    geofence (3 types: fixed/dynamic/zone)                │  │
│  │    geofenceEvent (audit trail)                           │  │
│  │    punchClockEvent (time tracking)                       │  │
│  │    incidentEvent (append-only events)                    │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Workflow (3 tables)                                     │  │
│  │    diagnosticRepairIteration (DIAG-REPAIR cycles)        │  │
│  │    deliverable (photos/videos with watermarks)           │  │
│  │    approvalRequest (escalations/prolongations)           │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  TODO: New Tables (from project_rules)                   │  │
│  │    problem_diagnosis_repair_cycle (multi-problem)        │  │
│  │    responsibility_chain (bâton de relais)                │  │
│  │    fault_determination (4-scenario billing)              │  │
│  │    missing_equipment_request (readiness check)           │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Data Flow: Tech Intervention Workflow

```
1. ASSIGNMENT
   ┌─────────────────────────────────────────────────────────┐
   │  Dispatcher assigns tech → incident.assignedTechId      │
   │  Tech position captured → techPositionAtAssignmentLat/Lng│
   │  State: CREATED → ASSIGNED                              │
   └─────────────────────────────────────────────────────────┘
                        ↓
                        
2. ACCEPTANCE MODAL (Auto-open when tech opens intervention)
   ┌─────────────────────────────────────────────────────────┐
   │  Tech accepts responsibility                            │
   │  punchClockEvent: clock_in                              │
   │  State: ASSIGNED → TRAVELING                            │
   └─────────────────────────────────────────────────────────┘
                        ↓
                        
3. READINESS CHECK MODAL (After acceptance)
   ┌─────────────────────────────────────────────────────────┐
   │  "As-tu tout ce qu'il te faut?"                         │
   │  YES → Continue                                         │
   │  NO → Create missing_equipment_request → Pause          │
   └─────────────────────────────────────────────────────────┘
                        ↓
                        
4. GPS TRACKING (120s heartbeat - auto-start)
   ┌─────────────────────────────────────────────────────────┐
   │  Every 2 minutes:                                       │
   │    1. Get position from 4 sources                       │
   │    2. Consolidate (centroid + conflict detection)       │
   │    3. Save gpsTrackingPoint                             │
   │    4. Check geofence status (client-side)               │
   └─────────────────────────────────────────────────────────┘
                        ↓
                        
5. ARRIVAL (Geofence enter detected)
   ┌─────────────────────────────────────────────────────────┐
   │  useInterventionPrompts detects: isInZone = true        │
   │  Auto-open ArrivalModal                                 │
   │  Tech submits:                                          │
   │    • VIN photos                                         │
   │    • Odometer photo                                     │
   │    • Unit number photo                                  │
   │    • Damage photos (si applicable)                      │
   │  Transition: TRAVELING → ARRIVED                        │
   └─────────────────────────────────────────────────────────┘
                        ↓
                        
6. START POOL (Tech clicks "Commencer diagnostic")
   ┌─────────────────────────────────────────────────────────┐
   │  Transition: ARRIVED → POOL_ACTIVE                      │
   │  poolStartTime = now                                    │
   │  poolTimer starts (with prompts at 50%, 90%, 100%)      │
   └─────────────────────────────────────────────────────────┘
                        ↓
                        
7. DIAGNOSTIC-REPAIR CYCLES (Itératif)
   ┌─────────────────────────────────────────────────────────┐
   │  FOR EACH PROBLEM:                                      │
   │                                                          │
   │    CYCLE 1 (First attempt):                             │
   │      ├─ DiagnosticModal (auto-open)                     │
   │      │    • Video hypothèse (30-90s)                    │
   │      │    • Submit → Auto-open RepairModal              │
   │      │                                                   │
   │      └─ RepairModal                                     │
   │           • Video réparation (30-90s)                   │
   │           • "Problème réglé?" O/N                       │
   │           │                                              │
   │           ├─ OUI → Photos after → Problem closed ✅     │
   │           │                                              │
   │           └─ NON → CYCLE 2 (retry)                      │
   │                                                          │
   │    CYCLE 2 (If needed):                                 │
   │      ├─ DiagnosticModal (auto-open)                     │
   │      └─ RepairModal → O/N                               │
   │                                                          │
   │    ... Cycles continue until problem resolved           │
   │                                                          │
   │  NEXT PROBLEM → Repeat cycles                           │
   │                                                          │
   │  ALL PROBLEMS RESOLVED → Continue to finalization       │
   └─────────────────────────────────────────────────────────┘
                        ↓
                        
8. POOL PROMPTS (Automatic during pool)
   ┌─────────────────────────────────────────────────────────┐
   │  At 50% pool:                                           │
   │    • PoolProgressModal: "Comment ça avance?"            │
   │    • Options: Sur piste / Plusieurs essais / Bloqué     │
   │                                                          │
   │  At 90% pool:                                           │
   │    • PoolProgressModal: "Allez-vous terminer à temps?"  │
   │    • Options: Oui / Besoin prolongation / Appeler       │
   │                                                          │
   │  At 100% pool:                                          │
   │    • PoolProgressModal: "Temps pool écoulé!"            │
   │    • HORLOGE SUSPENDUE                                  │
   │    • Options obligatoires:                              │
   │        - Appel aviseur (conseils)                       │
   │        - Appel répartiteur (négociation client)         │
   │        - Vidéo justification                            │
   └─────────────────────────────────────────────────────────┘
                        ↓
                        
9. FINALIZATION (All problems resolved)
   ┌─────────────────────────────────────────────────────────┐
   │  Transition: POOL_ACTIVE → FINALIZING                   │
   │  FinalizationModal:                                     │
   │    • Final photos (after repair)                        │
   │    • Rapport final (free text)                          │
   │    • Submit                                             │
   └─────────────────────────────────────────────────────────┘
                        ↓
                        
10. EXIT (Geofence exit detected)
   ┌─────────────────────────────────────────────────────────┐
   │  useInterventionPrompts detects: isInZone = false       │
   │                                                          │
   │  IF hasRequiredDeliverables:                            │
   │    • Transition: FINALIZING → COMPLETED                 │
   │    • punchClockEvent: clock_out                         │
   │    • ✅ Intervention terminée!                          │
   │                                                          │
   │  ELSE:                                                   │
   │    • ExitWarningModal: "Documents manquants!"           │
   │    • Block exit or require justification                │
   └─────────────────────────────────────────────────────────┘
```

---

## 🎯 State Machine Visualization

```
                    ┌──────────────┐
                    │   CREATED    │
                    │  (incident)  │
                    └──────┬───────┘
                           │ ASSIGN (dispatcher)
                           ↓
                    ┌──────────────┐
                    │   ASSIGNED   │
                    │ (tech notified)
                    └──────┬───────┘
                           │ ACCEPT (AcceptanceModal)
                           ↓
                    ┌──────────────┐
                    │  TRAVELING   │◄─────────────┐
                    │ (en route)   │              │
                    └──────┬───────┘              │
                           │ ARRIVE (geofence)    │
                           ↓                      │ GPS
                    ┌──────────────┐              │ Tracking
                    │   ARRIVED    │              │ (120s)
                    │ (Phase 1 doc)│              │
                    └──────┬───────┘              │
                           │ START_POOL           │
                           ↓                      │
                    ┌──────────────┐              │
              ┌────►│ POOL_ACTIVE  │◄────┐        │
              │     │(Diag-Repair) │     │        │
              │     └──────┬───────┘     │        │
              │            │              │        │
         PAUSE_POOL   SOLUTION_FOUND  SWITCH_MODE │
         (escalation)      │         (diag↔repair)│
              │            ↓              │        │
              │     ┌──────────────┐     │        │
              └─────│ FINALIZING   │─────┘        │
                    │(Photos+Report)               │
                    └──────┬───────┘              │
                           │ COMPLETE (geofence exit)
                           ↓                      │
                    ┌──────────────┐              │
                    │  COMPLETED   │──────────────┘
                    │  ✅ Done     │
                    └──────────────┘
```

---

## 📱 Modal System Architecture

```
┌────────────────────────────────────────────────────────────┐
│                     ModalContext                           │
│  (Global state management)                                 │
│                                                             │
│  State:                                                     │
│    • currentModal: { type, data }                          │
│                                                             │
│  Actions:                                                   │
│    • openModal(type, data)                                 │
│    • closeModal()                                          │
│    • isModalOpen(type?)                                    │
└────────────────────────────────────────────────────────────┘
                           ↕
┌────────────────────────────────────────────────────────────┐
│              useInterventionPrompts Hook                   │
│  (Automatic modal triggering logic)                        │
│                                                             │
│  Triggers based on:                                        │
│    • GPS geofencing (arrival, exit)                        │
│    • Pool timer (50%, 90%, 100%)                           │
│    • State transitions                                     │
│    • Deliverables status                                   │
└────────────────────────────────────────────────────────────┘
                           ↕
┌────────────────────────────────────────────────────────────┐
│                 ModalOrchestrator                          │
│  (Rendering logic - single source of truth)                │
│                                                             │
│  Switch on currentModal.type:                              │
│    case 'acceptance' → <AcceptanceModal />                 │
│    case 'readiness' → <ReadinessCheckModal />              │
│    case 'arrival' → <ArrivalModal />                       │
│    case 'diagnostic' → <DiagnosticModal />                 │
│    case 'repair' → <RepairModal />                         │
│    case 'pool-50' → <PoolProgressModal progress=50 />      │
│    case 'pool-90' → <PoolProgressModal progress=90 />      │
│    case 'pool-100' → <PoolProgressModal progress=100 />    │
│    case 'exit-warning' → <ExitWarningModal />              │
└────────────────────────────────────────────────────────────┘
                           ↕
┌────────────────────────────────────────────────────────────┐
│                     BaseModal                              │
│  (Reusable modal container)                                │
│                                                             │
│  Props:                                                     │
│    • isOpen, onClose                                       │
│    • title, icon, size                                     │
│    • closable (boolean)                                    │
│    • children (modal content)                              │
│                                                             │
│  Features:                                                  │
│    • Backdrop with blur                                    │
│    • Centered positioning                                  │
│    • Smooth animations (fade + zoom)                       │
│    • Mobile-responsive                                     │
│    • Non-closable support (for critical modals)            │
└────────────────────────────────────────────────────────────┘
```

---

## 🌐 GPS & Geofencing Flow

```
┌─────────────────────────────────────────────────────────────┐
│              GPS Sources (4 sources)                        │
│                                                              │
│  Priority 1: Vehicle GPS (most reliable)                   │
│  Priority 2: Starlink (satellite)                          │
│  Priority 3: Electronic Logbook                            │
│  Priority 4: Tech Phone (fallback)                         │
└────────────────┬────────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────────────────────────┐
│          GPS Consolidation Service                          │
│                                                              │
│  IF single source:                                          │
│    → Use directly                                           │
│                                                              │
│  IF multiple sources:                                       │
│    1. Calculate centroid (weighted by accuracy)             │
│    2. Check conflict (any source > 100m from centroid?)     │
│    3. IF conflict:                                          │
│         → Use highest priority source                       │
│         → Flag for manual review                            │
│    4. ELSE:                                                 │
│         → Use centroid                                      │
│                                                              │
│  IF no sources:                                             │
│    → Manual entry required                                  │
│    → Justification mandatory                                │
└────────────────┬────────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────────────────────────┐
│         Save to gpsTrackingPoint (database)                 │
│                                                              │
│  Fields:                                                     │
│    • techId, timestamp                                      │
│    • lat, lng, accuracy                                     │
│    • sources (JSON array of all sources)                    │
│    • consolidatedPosition (final lat/lng)                   │
│    • conflictDetected (boolean)                             │
│    • manualEntry (boolean)                                  │
└────────────────┬────────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────────────────────────┐
│          Geofencing Detection (Client-Side)                 │
│                                                              │
│  useGeofenceDetection hook:                                 │
│    • Calculates distance (Haversine formula)                │
│    • Determines isInZone (< 250m)                           │
│    • Reactive to GPS updates (every 120s)                   │
│                                                              │
│  3 Geofence Types:                                          │
│    1. Fixed Service Points (11 locations)                   │
│    2. Dynamic Tech Position (at assignment time)            │
│    3. Intervention Zone (around incident location)          │
└────────────────┬────────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────────────────────────┐
│           Geofence Events (Triggers)                        │
│                                                              │
│  ON ENTER (outside → inside):                               │
│    • Create geofenceEvent (type: 'enter')                   │
│    • Trigger ArrivalModal (if state = TRAVELING)            │
│                                                              │
│  ON EXIT (inside → outside):                                │
│    • Create geofenceEvent (type: 'exit')                    │
│    • Check hasRequiredDeliverables                          │
│    • IF missing → ExitWarningModal                          │
│    • ELSE → Transition to COMPLETED                         │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔐 Authentication & Authorization Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    Better Auth Setup                        │
│                                                              │
│  Configuration:                                             │
│    • Email/password provider                                │
│    • Session duration: 7 days                               │
│    • Role field in session context                          │
│    • BETTER_AUTH_URL: http://localhost:3000                 │
└────────────────┬────────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────────────────────────┐
│                  Login Flow                                 │
│                                                              │
│  1. User enters email + password                            │
│  2. POST /api/auth/sign-in                                  │
│  3. Better Auth validates:                                  │
│       • User exists?                                        │
│       • Password correct? (bcrypt compare)                  │
│       • User active?                                        │
│  4. IF valid:                                               │
│       • Create session (with role)                          │
│       • Return session token                                │
│       • Client stores in cookies                            │
│  5. Automatic redirect based on role (NO MENU SELECTION)   │
└────────────────┬────────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────────────────────────┐
│       Role-Based Contextual Dashboard Routing               │
│  (Automatic redirect - user sees ONLY their dashboard)      │
│                                                              │
│  Switch on user.role:                                       │
│    case 'tech':       redirect('/tech')                     │
│    case 'dispatcher': redirect('/dispatcher')               │
│    case 'admin':      redirect('/admin')                    │
│    case 'superadmin': redirect('/superadmin')               │
│    case 'aviseur':    redirect('/aviseur')                  │
│                                                              │
│  Each dashboard:                                            │
│    • Shows ONLY relevant data for that role                 │
│    • Actions ONLY what that role can do                     │
│    • No menu/navigation to unauthorized sections            │
│    • No UI elements for forbidden features                  │
└────────────────┬────────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────────────────────────┐
│              Role-Based Access Control                      │
│  (Server-side enforcement + client-side UI restriction)     │
│                                                              │
│  Roles (5 types):                                           │
│    • tech → /tech, /intervention/[id]                       │
│    • dispatcher → /dispatcher, /incidents, /map             │
│    • admin → /admin, /users, /analytics                     │
│    • superadmin → /superadmin + ALL routes                  │
│    • aviseur → /aviseur (consult only)                      │
│                                                              │
│  Authorization Pattern (Middleware + API):                  │
│    1. Get session from request                              │
│    2. Extract user.role                                     │
│    3. Check if role can access route/action                 │
│    4. IF authorized → Continue                              │
│    5. ELSE → 403 Forbidden (+ audit log)                    │
│                                                              │
│  Benefits:                                                   │
│    ✅ Zero confusion (no menu choices)                      │
│    ✅ Zero accidental feature exposure                      │
│    ✅ Security enforced at multiple layers                  │
│    ✅ Simplified UX (less cognitive load)                   │
│    ✅ Performance (load only needed data)                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎯 Role-Based Dashboard Details

**IMPORTANT**: Each role sees ONLY their contextual dashboard. No menu selection, no navigation to other dashboards. The interface is determined by role assigned by superadmin.

### Tech Dashboard (`/tech`)
```
┌─────────────────────────────────────────────────┐
│  MY ACTIVE INTERVENTIONS                        │
│                                                 │
│  ┌───────────────────────────────────────────┐ │
│  │ 🚛 Incident #12345 - ASSIGNED             │ │
│  │ Client: TransCan                          │ │
│  │ Location: Km 507, Route Baie-James        │ │
│  │ [Accept] [View Details]                   │ │
│  └───────────────────────────────────────────┘ │
│                                                 │
│  ┌───────────────────────────────────────────┐ │
│  │ 🔧 Incident #12340 - IN PROGRESS          │ │
│  │ Pool: 45 min / 60 min total               │ │
│  │ State: POOL_ACTIVE (Diagnostic)           │ │
│  │ [Continue]                                │ │
│  └───────────────────────────────────────────┘ │
│                                                 │
│  Navigation: [My Tasks] [Profile]             │
└─────────────────────────────────────────────────┘
Access: ONLY my interventions, CANNOT see other techs
```

### Dispatcher Dashboard (`/dispatcher`)
```
┌─────────────────────────────────────────────────┐
│  ALL INCIDENTS + TECH MAP                       │
│                                                 │
│  [Create New Incident]                          │
│                                                 │
│  ┌─────────────────┐  ┌─────────────────────┐ │
│  │ INCIDENTS LIST  │  │ REAL-TIME TECH MAP  │ │
│  │ • Unassigned(3) │  │  🗺️ 5 techs active│ │
│  │ • In Progress(5)│  │  📍 Jean @ Km 507  │ │
│  │ • Escalated (1) │  │  📍 Marc @ Rouyn   │ │
│  └─────────────────┘  └─────────────────────┘ │
│                                                 │
│  ┌─────────────────────────────────────────┐   │
│  │ PENDING APPROVALS (3)                   │   │
│  │ • Time extensions • Equipment requests  │   │
│  └─────────────────────────────────────────┘   │
│                                                 │
│  Navigation: [Incidents] [Map] [Approvals]    │
│              [Videos] [Reports]                │
└─────────────────────────────────────────────────┘
Access: All incidents, all techs, CANNOT manage users/config
```

### Aviseur Dashboard (`/aviseur`)
```
┌─────────────────────────────────────────────────┐
│  TECH SUPPORT CALL QUEUE                        │
│                                                 │
│  📞 Pending Support Requests (2):               │
│                                                 │
│  ┌───────────────────────────────────────────┐ │
│  │ 🆘 Jean - Pool 100% Exceeded              │ │
│  │ Problem: Engine won't start after repair │ │
│  │ [Watch Diagnostic Video] [Provide Advice]│ │
│  └───────────────────────────────────────────┘ │
│                                                 │
│  Navigation: [Call Queue] [History]            │
└─────────────────────────────────────────────────┘
Access: ONLY support queue, CANNOT assign/configure
```

### Admin Dashboard (`/admin`)
```
┌─────────────────────────────────────────────────┐
│  SYSTEM OVERVIEW + USER MANAGEMENT              │
│                                                 │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐       │
│  │ 25 Techs │ │ 15 Active│ │ 3 Reviews│       │
│  │ Active   │ │ Incidents│ │ Pending  │       │
│  └──────────┘ └──────────┘ └──────────┘       │
│                                                 │
│  📊 Analytics • 👥 Users • ⚖️ Fault Reviews   │
│                                                 │
│  Navigation: [Overview] [Users] [Incidents]    │
│              [Analytics] [Reviews]             │
└─────────────────────────────────────────────────┘
Access: Users, analytics, reviews, CANNOT change system config
```

### Superadmin Dashboard (`/superadmin`)
```
┌─────────────────────────────────────────────────┐
│  SYSTEM HEALTH + FULL CONFIGURATION             │
│                                                 │
│  🔧 System Status: ✅ All systems operational   │
│                                                 │
│  ⚙️ Configuration:                              │
│    • Intervention Types [Edit]                 │
│    • Modal Triggers [Edit]                     │
│    • Service Points [Edit]                     │
│    • User Roles [Assign]                       │
│                                                 │
│  Navigation: [All Sections] [System Config]    │
└─────────────────────────────────────────────────┘
Access: EVERYTHING + system configuration
```

**Key Principles**:
- ✅ One role = One dashboard = One route
- ✅ Automatic redirect after login (no menu)
- ✅ UI shows ONLY relevant data
- ✅ Actions ONLY what user can perform
- ✅ Zero exposure to unauthorized features
- ✅ Security: Middleware + API + UI layers

---

## 📊 Database Schema Relationships

```
                    ┌──────────┐
                    │   user   │
                    └─────┬────┘
                          │ 1
                          │
              ┌───────────┼───────────┐
              │           │           │
              │ *         │ *         │ *
    ┌─────────▼──┐  ┌────▼────┐  ┌──▼─────────┐
    │  session   │  │ account │  │  incident  │
    └────────────┘  └─────────┘  └─────┬──────┘
                                        │ 1
                    ┌───────────────────┼─────────────────────────┐
                    │                   │                         │
                    │ *                 │ *                       │ *
          ┌─────────▼────────┐  ┌──────▼──────────┐  ┌──────────▼──────┐
          │ incidentEvent    │  │ gpsTrackingPoint│  │ geofenceEvent   │
          │ (audit trail)    │  │ (4 sources)     │  │ (enter/exit)    │
          └──────────────────┘  └─────────────────┘  └─────────────────┘
                    
                    │ *                 │ *                       │ *
          ┌─────────▼──────────────┐  ┌▼─────────────┐  ┌────────▼───────┐
          │diagnosticRepairIteration│  │ deliverable  │  │approvalRequest │
          │(DIAG-REPAIR cycles)     │  │(photos/videos)│  │(escalations)   │
          └─────────────────────────┘  └──────────────┘  └────────────────┘


                    ┌──────────────┐
                    │servicePoint  │ (11 locations)
                    └──────────────┘

                    ┌─────────────────┐
                    │interventionType │ (10 types)
                    └─────────────────┘

                    ┌──────────────┐
                    │  geofence    │ (3 types)
                    └──────────────┘
```

---

## 🚀 Deployment Architecture (Future)

```
┌─────────────────────────────────────────────────────────────┐
│                         PRODUCTION                          │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │                   Netlify (Frontend)                   │ │
│  │                                                         │ │
│  │  • Next.js Static + SSR                                │ │
│  │  • Edge Functions (API routes)                         │ │
│  │  • CDN (global distribution)                           │ │
│  │  • HTTPS + Custom domain (madservices.pro)             │ │
│  └───────────────────────┬────────────────────────────────┘ │
│                          ↓                                   │
│  ┌────────────────────────────────────────────────────────┐ │
│  │              Turso (libSQL Database)                   │ │
│  │                                                         │ │
│  │  • SQLite-compatible                                   │ │
│  │  • Multi-region replication                            │ │
│  │  • Edge read replicas                                  │ │
│  │  • Point-in-time recovery                              │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │              S3 / R2 (Media Storage)                   │ │
│  │                                                         │ │
│  │  • Videos (diagnostic/repair)                          │ │
│  │  • Photos (VIN, odometer, damages, after)              │ │
│  │  • Watermarked + GPS metadata                          │ │
│  │  • CDN for fast delivery                               │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │                  Sentry (Error Tracking)               │ │
│  │  • Frontend errors                                     │ │
│  │  • Backend errors                                      │ │
│  │  • Performance monitoring                              │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │            Better Auth Session Store                   │ │
│  │  • Turso (same DB)                                     │ │
│  │  • 7-day session expiry                                │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                      CI/CD Pipeline                         │
│                                                              │
│  GitHub Actions:                                            │
│    1. Lint (ESLint)                                         │
│    2. Type check (tsc)                                      │
│    3. Run tests (Vitest)                                    │
│    4. Build (next build)                                    │
│    5. Deploy to Netlify                                     │
│    6. Run DB migrations (Drizzle)                           │
│    7. Notify team (Slack/Discord)                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 📈 Performance Optimization Strategy

### 1. GPS Tracking Optimization
```
Old: 30s heartbeat = 120 calls/hour
New: 120s heartbeat = 30 calls/hour
Savings: 75% reduction in API calls
Battery: ~40% less GPS usage
Memory: No leaks (proper cleanup)
```

### 2. Client-Side Geofencing
```
Server-side: Every GPS point → API call → Distance calc
Client-side: Local calc (Haversine) → API only for persistence
Result: 50% reduction in geofencing API calls
```

### 3. State Management
```
Centralized: ModalContext (React Context)
Reduces: Re-renders, prop drilling
Improves: Maintainability, testability
```

### 4. Database Indexing
```
Indexes on:
  • incident.assignedTechId (frequent lookups)
  • gpsTrackingPoint.techId + timestamp (time series)
  • incidentEvent.incidentId + timestamp (audit queries)
  • session.token (auth lookups)
```

---

## 🔮 Future Enhancements

### Phase 4: Dispatcher Dashboard
- Real-time map with all techs
- Intervention assignment workflow
- Pool timer monitoring
- Escalation management
- Video review interface

### Phase 5: Advanced Features
- Offline sync queue (IndexedDB + Service Worker)
- Push notifications (OneSignal)
- Real-time updates (WebSocket)
- Dashboard analytics (Chart.js)
- Export reports (PDF generation)

### Phase 6: Admin Panel
- User management
- Intervention type config
- Service point management
- Modal triggers config
- System settings

---

## 📞 Questions?

Refer to:
- `CODE_ASSESSMENT.md` - Detailed code quality analysis
- `docs/` - Comprehensive technical documentation
- `project_rules` - Product philosophy & guidelines

**Architecture designed**: November 11, 2025
