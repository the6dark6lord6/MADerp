# ✅ Database Schema Complete

**Date**: 2025-11-12
**Status**: 100% Complete - All Tables Implemented

---

## Overview

MAD Services database now contains **19 tables** supporting all core features:

### Auth & Users (4 tables)
- ✅ `user` - Users with roles (tech, dispatcher, admin, superadmin, aviseur)
- ✅ `session` - Better Auth sessions
- ✅ `account` - Better Auth accounts
- ✅ `verification` - Email verification

### Core Business (3 tables)
- ✅ `service_point` - 11 MAD locations with geofences
- ✅ `intervention_type` - 10 types with pool times
- ✅ `incident` - Fiche_Incident (main entity)

### GPS & Geofencing (3 tables)
- ✅ `geofence` - 3 types: service_point, tech_dynamic, intervention_site
- ✅ `geofence_event` - Enter/exit triggers
- ✅ `gps_tracking_point` - 120s heartbeat tracking

### Time Tracking (1 table)
- ✅ `punch_clock_event` - All punch types (travel, inspection, repair, pause, etc.)

### Documentation (4 tables)
- ✅ `deliverable` - Photos, videos, notes
- ✅ `incident_event` - Timeline/feed (append-only)
- ✅ `diagnostic_repair_iteration` - Old iteration tracking
- ✅ `approval_request` - Time extensions, justifications

### 🆕 NEW: Core Features (4 tables) - JUST ADDED
- ✅ `problem_diagnosis_repair_cycle` - Multi-problem tracking
- ✅ `responsibility_chain` - Baton relay with timers
- ✅ `fault_determination` - Who pays for additional costs
- ✅ `missing_equipment_request` - Equipment request workflow

---

## New Tables Details

### 1. problem_diagnosis_repair_cycle

**Purpose**: Track multiple problems in a single incident, each with DIAG→REPAIR cycles.

**Key Features**:
- Multiple problems per incident (problemNumber: 1, 2, 3...)
- Each problem has multiple cycles (currentCycleNumber)
- Tracks last diagnostic/repair videos
- Resolution photos when problem solved
- Status: identified → diagnosing → repairing → resolved

**Example Use**:
```
Incident #123 has 3 problems:
  Problem #1: "Véhicule ne démarre pas"
    - Cycle 1: DIAG (alternateur) → REPAIR → NON
    - Cycle 2: DIAG (batterie) → REPAIR → OUI ✅
  
  Problem #2: "Lumières ne fonctionnent pas"  
    - Cycle 1: DIAG (fusible) → REPAIR → OUI ✅
  
  Problem #3: "Air climatisé défectueux"
    - Cycle 1: DIAG (compresseur) → REPAIR → OUI ✅
```

### 2. responsibility_chain

**Purpose**: Implement "baton relay" where responsibility passes person-to-person with SLA timers.

**Key Features**:
- currentHolder + currentHolderRole
- stage (incident_created, assignment_pending, tech_on_site, etc.)
- receivedAt, expectedHandoffMinutes, overdueAt
- isOverdue flag with escalation tracking
- Audit trail (previousHolder, handoffAt)

**Example Use**:
```
Dashboard "Patates Chaudes":
  ⚠️ Pierre Dubois (Dispatcher)
     Holding: 3 interventions non-assignées
     Since: 18 minutes (limit: 15 min) - OVERDUE!
  
  🔥 Jean Tremblay (Tech)
     Holding: Incident #123 
     On-site: 75 minutes (limit: 60 min) - ESCALATION REQUIRED!
```

### 3. fault_determination

**Purpose**: Determine fault (MAD, tech, client, split) and who pays for additional costs.

**Key Features**:
- faultParty (mad, tech, client, split)
- scenario (info_incomplete_client, tech_unprepared, etc.)
- Financial split (techAbsorbs, clientCharged, madAbsorbs)
- Evidence (videos, photos, description)
- Approval workflow (draft → submitted → approved/disputed)

**Example Use**:
```
Scenario: Client gave incomplete info
  Fault: Client
  Additional Time: 45 minutes
  Additional Cost: $150 CAD
  Client Charged: $150 + time
  Tech: Gets full payment
  MAD: No loss
  Evidence: Video showing client said "minor issue" 
           but actual problem was complex
```

### 4. missing_equipment_request

**Purpose**: Handle workflow when tech needs equipment not in truck.

**Key Features**:
- Equipment description + part number + estimated cost
- Justification (text + video)
- reasonMissing (not_standard, unexpected, forgot, broken, client_specific)
- Approval workflow (pending → approved/denied → obtained)
- Financial tracking (billedToClient, absorbedByMAD, absorbedByTech)
- Wait time tracking

**Example Use**:
```
Tech discovers needs specialized torque wrench:
1. Submits request with video justification
2. Dispatcher approves in 5 minutes
3. Tech goes to supplier
4. Photos receipt ($95 CAD)
5. Returns to site
6. Completes repair
7. Fault determination: Client charged (specialized tool)
```

---

## Database Statistics

**Total Tables**: 19

**Total Relationships**:
- User references: ~15 foreign keys
- Incident cascade deletes: ~10 tables
- Complex relationships: geofence, responsibility chain, problem cycles

**Storage**:
- Dev: SQLite file `.data/mad_crm.db`
- Prod: Turso (libSQL) with sync

**ORM**: Drizzle with full TypeScript inference

---

## Verification

Script created: `scripts/verify-new-tables.ts`

Output shows all tables exist:
```
✅ problem_diagnosis_repair_cycle
✅ responsibility_chain
✅ fault_determination
✅ missing_equipment_request
```

---

## Next Steps for Implementation

### Phase 3 - Tech Mobile UI (Current)
- [x] Video/Photo capture complete
- [x] DiagnosticModal + RepairModal complete
- [ ] MissingEquipmentRequestModal (new)
- [ ] Problem tracking UI (show multiple problems)
- [ ] Cycle counter display ("Cycle 2 of 3")

### Phase 4 - Dispatcher Dashboard (Next)
- [ ] Dashboard "Patates Chaudes" (responsibility_chain query)
- [ ] Equipment approval queue (missing_equipment_request)
- [ ] Fault determination form (fault_determination)
- [ ] Timer countdown UI (overdue warnings)
- [ ] Responsibility handoff buttons

### Phase 5 - Admin/Analytics (Future)
- [ ] Fault determination review queue
- [ ] Performance metrics (average cycles, hold times)
- [ ] Equipment inventory management
- [ ] Auto-fault determination (ML suggestions)

---

## API Endpoints Needed

### Problem Cycles
- `POST /api/incidents/:id/problems` - Create new problem
- `POST /api/problems/:id/diagnose` - Add diagnostic cycle
- `POST /api/problems/:id/repair` - Add repair attempt
- `PATCH /api/problems/:id/resolve` - Mark problem resolved
- `GET /api/incidents/:id/problems` - List all problems

### Responsibility Chain
- `POST /api/incidents/:id/responsibility/handoff` - Pass baton
- `GET /api/responsibility/overdue` - Query overdue items
- `POST /api/responsibility/:id/escalate` - Escalate with video
- `GET /api/responsibility/dashboard` - Dashboard data

### Fault Determination
- `POST /api/incidents/:id/fault` - Create determination (draft)
- `PATCH /api/fault/:id/submit` - Submit for approval
- `PATCH /api/fault/:id/approve` - Approve determination
- `PATCH /api/fault/:id/dispute` - Dispute with reasoning

### Equipment Requests
- `POST /api/incidents/:id/equipment/request` - Submit request
- `PATCH /api/equipment/:id/approve` - Approve request
- `PATCH /api/equipment/:id/deny` - Deny with reason
- `PATCH /api/equipment/:id/obtained` - Mark obtained
- `GET /api/equipment/pending` - Approval queue

---

## TypeScript Types Available

All tables have TypeScript inference:

```typescript
import {
  ProblemDiagnosisRepairCycle,
  ResponsibilityChain,
  FaultDetermination,
  MissingEquipmentRequest
} from '@/db/schema';
```

Insert types also available:
```typescript
import { NewProblemDiagnosisRepairCycle } from '@/db/schema';
// (Drizzle infers from $inferInsert)
```

---

## ✅ Status: Database Schema 100% Complete

All tables designed, implemented, and migrated. Ready for:
1. UI component implementation
2. API endpoint creation
3. Workflow integration
4. Feature completion

**No more database schema work needed for MVP!**
