# Missing Database Tables Added

**Date**: 2025-11-12
**Status**: ✅ Complete

## Summary

Added 4 missing database tables to support core MAD Services features:
1. `problem_diagnosis_repair_cycle` - Multi-problem tracking with diagnostic/repair iterations
2. `responsibility_chain` - "Baton relay" responsibility tracking with timers
3. `fault_determination` - Fault attribution and billing adjustments
4. `missing_equipment_request` - Equipment request workflow

---

## 1. Problem Diagnosis Repair Cycle

**Purpose**: Track multiple problems within a single incident, each with its own sequence of DIAG→REPAIR cycles.

**Key Fields**:
- `problemNumber` - Sequential number (1, 2, 3...) for multiple problems
- `problemDescription` - What's wrong
- `problemStatus` - identified, diagnosing, repairing, resolved, requires_equipment, escalated
- `currentCycleNumber` - How many DIAG→REPAIR attempts
- `lastDiagnosisVideoUrl` - Latest diagnostic video
- `lastRepairVideoUrl` - Latest repair video
- `problemResolved` - Boolean flag
- `resolutionPhotoUrls` - Photos when problem is resolved
- `totalCycles` - Total complete cycles
- `totalDurationMinutes` - Time spent on this problem

**Use Cases**:
- Track "Véhicule ne démarre pas" as Problem #1
- Track "Lumières ne fonctionnent pas" as Problem #2
- Each problem can have multiple DIAG→REPAIR cycles until resolved
- All problems must be resolved before finalization

**Relations**:
- `incidentId` → incident (parent)
- `techId` → user (who's working on it)
- `missingEquipmentRequest` references this table

---

## 2. Responsibility Chain

**Purpose**: Implement the "baton relay" system where responsibility passes from person to person with SLA timers.

**Key Fields**:
- `currentHolder` - User ID who currently has the baton
- `currentHolderRole` - dispatcher, tech, client, accounting, aviseur, admin
- `stage` - incident_created, assignment_pending, tech_acceptance_pending, tech_traveling, tech_on_site, tech_documentation_pending, dispatcher_validation_pending, billing_pending, client_payment_pending, completed
- `receivedAt` - When baton was received
- `expectedHandoffMinutes` - SLA time for this stage
- `overdueAt` - Calculated deadline timestamp
- `isOverdue` - Boolean flag
- `handoffAt` - When baton was passed to next person
- `handoffToUserId` - Next person in chain
- `escalated` - If overdue and escalated
- `escalationReason` - Why it's taking longer
- `escalationVideoUrl` - Video justification
- `previousHolder` - Audit trail
- `previousHolderDurationMinutes` - How long previous holder kept it

**Use Cases**:
- Track "dispatcher has held incident for 18 minutes (limit: 15 minutes)" → RED FLAG
- Track "tech has been on site for 75 minutes (limit: 60 minutes)" → ESCALATION PROMPT
- Dashboard showing "Who's Holding What" with countdown timers
- Automatic alerts when approaching overdue
- Force video justification if exceeding time

**Relations**:
- `incidentId` → incident
- `currentHolder` → user
- `handoffToUserId` → user
- `previousHolder` → user

---

## 3. Fault Determination

**Purpose**: Determine who is at fault for additional costs and who pays (MAD, tech, or client).

**Key Fields**:
- `faultParty` - mad, tech, client, split
- `scenario` - info_incomplete_client, info_incomplete_dispatcher, tech_unprepared, external_factor, complexity_underestimated, equipment_failure
- `additionalCostCAD` - Financial impact
- `additionalTimeMinutes` - Time impact
- `evidenceDescription` - Explanation with facts
- `evidenceVideoUrls` - Videos proving fault
- `evidencePhotoUrls` - Photos proving fault
- `techAbsorbs` / `techAbsorbsAmount` - Tech pays portion
- `clientCharged` / `clientChargedAmount` - Client pays portion
- `madAbsorbs` / `madAbsorbsAmount` - MAD pays portion
- `determinedBy` - Who made the determination
- `approvedBy` - Who approved it
- `status` - draft, submitted, approved, disputed
- `disputeReason` - If contested

**Use Cases**:

**Scenario 1: Client gave incomplete info**
- Fault: Client
- Client charged: Additional time + parts
- Tech protected: Gets full payment

**Scenario 2: Tech forgot equipment**
- Fault: Tech
- Tech absorbs: Time spent getting equipment
- Client: No charge for delay
- MAD: No loss

**Scenario 3: Dispatcher failed to ask critical questions**
- Fault: MAD (dispatcher error)
- MAD absorbs: Additional time
- Client: No charge
- Tech: Gets full payment

**Scenario 4: Complexity underestimated (no one's fault)**
- Fault: Split
- Negotiation required
- May require aviseur/admin approval

**Relations**:
- `incidentId` → incident
- `determinedBy` → user
- `approvedBy` → user

---

## 4. Missing Equipment Request

**Purpose**: Handle workflow when tech discovers they need equipment not in their truck.

**Key Fields**:
- `problemCycleId` - Which problem needs equipment
- `requestedBy` - Tech user ID
- `equipmentDescription` - What's needed
- `equipmentPartNumber` - Part # if known
- `estimatedCostCAD` - Approximate cost
- `urgency` - critical, high, medium, low
- `justificationText` - Why needed
- `justificationVideoUrl` - Video explaining situation
- `reasonMissing` - not_standard_equipment, unexpected_complication, forgot_at_base, equipment_broken, client_specific_requirement
- `status` - pending, approved, denied, obtained, cancelled
- `approvedBy` - Dispatcher/admin who approves
- `denialReason` - If denied
- `obtainedAt` - When tech got equipment
- `actualCostCAD` - Real cost
- `supplierName` - Where purchased
- `receiptPhotoUrl` - Receipt photo
- `billedToClient` - Client pays?
- `absorbedByMAD` - MAD pays?
- `absorbedByTech` - Tech pays?
- `waitTimeMinutes` - Delay time

**Use Cases**:

**Critical Need (Approved Fast)**:
```
1. Tech discovers needs specialized torque wrench
2. Submits request with video explanation
3. Dispatcher approves within 5 minutes
4. Tech goes to supplier
5. Photos receipt
6. Returns to site
7. Completes repair
8. Fault determination: Client charged (specialized tool needed for job)
```

**Tech Forgot (Denied/Fault)**:
```
1. Tech forgot air compressor at base
2. Submits request
3. Dispatcher: "That's standard equipment, denied"
4. Tech must absorb time/cost of return trip
5. Fault determination: Tech fault
6. Tech penalized in performance metrics
```

**Unexpected Complication (Approved/MAD Absorbs)**:
```
1. Job revealed hidden damage during repair
2. Need welding equipment (not standard for this type)
3. Approved - complexity underestimated
4. MAD absorbs equipment cost
5. Client charged for labor only
```

**Relations**:
- `incidentId` → incident
- `problemCycleId` → problemDiagnosisRepairCycle
- `requestedBy` → user (tech)
- `approvedBy` → user (dispatcher/admin)

---

## Database Migration

**Command**: `npm run db:push`

**Result**: ✅ All 4 tables created successfully

**Verification**:
```
problem_diagnosis_repair_cycle ✅
responsibility_chain ✅
fault_determination ✅
missing_equipment_request ✅
```

---

## Integration Points

### DiagnosticModal + RepairModal
Now can create/update `problemDiagnosisRepairCycle` records:
- Create new problem on first diagnostic
- Increment `currentCycleNumber` on iteration
- Update `lastDiagnosisVideoUrl` / `lastRepairVideoUrl`
- Set `problemResolved = true` when tech answers "Oui"
- Store `resolutionPhotoUrls` on resolution

### Responsibility System
Create `responsibilityChain` record at key transitions:
- Incident created → Dispatcher holds baton (15min limit)
- Tech assigned → Tech holds baton (30min acceptance limit)
- Tech arrives → Tech holds baton (pool time limit)
- Tech completes → Dispatcher holds baton (24h validation limit)
- Invoice sent → Client holds baton (Net 30 payment limit)

### Dashboard "Patates Chaudes"
Query `responsibilityChain` where `isOverdue = true`:
```sql
SELECT 
  currentHolder.name,
  currentHolderRole,
  stage,
  receivedAt,
  overdueAt,
  (NOW() - receivedAt) as minutesHeld,
  COUNT(*) as itemsHolding
FROM responsibility_chain
WHERE handoffAt IS NULL
GROUP BY currentHolder
ORDER BY minutesHeld DESC
```

### Fault Determination Flow
1. Aviseur/Dispatcher reviews incident
2. Creates `faultDetermination` record (draft)
3. Uploads evidence (videos/photos)
4. Sets financial split (techAbsorbs, clientCharged, madAbsorbs)
5. Submits for approval
6. Admin approves or disputes
7. Accounting uses for billing adjustments

### Equipment Request Flow
1. Tech clicks "Manque Équipement" in RepairModal
2. Opens `MissingEquipmentRequestModal`
3. Tech describes need + records justification video
4. Creates `missingEquipmentRequest` record (pending)
5. Dispatcher receives notification
6. Approves/denies with reasoning
7. If approved: Tech obtains, photos receipt, continues
8. Fault determination references equipment request

---

## Next Steps

### Immediate (UI Components)
- [ ] Create `MissingEquipmentRequestModal.tsx`
- [ ] Add "Manque Équipement" button to RepairModal
- [ ] Create `FaultDeterminationForm.tsx` (admin view)
- [ ] Create Dashboard "Patates Chaudes" component

### Phase 4 (Dispatcher Features)
- [ ] Responsibility chain auto-update on state transitions
- [ ] Timer countdown UI showing overdue items
- [ ] Equipment approval queue
- [ ] Fault determination review queue

### Phase 5 (Advanced)
- [ ] Analytics: Average cycles per problem type
- [ ] Performance metrics: Tech responsibility hold times
- [ ] Auto fault determination suggestions (ML)
- [ ] Equipment inventory integration

---

## TypeScript Types Exported

```typescript
export type ProblemDiagnosisRepairCycle = typeof problemDiagnosisRepairCycle.$inferSelect;
export type ResponsibilityChain = typeof responsibilityChain.$inferSelect;
export type FaultDetermination = typeof faultDetermination.$inferSelect;
export type MissingEquipmentRequest = typeof missingEquipmentRequest.$inferSelect;
```

All types are now available for import in components and API routes.

---

## ✅ Status: Complete

All 4 missing tables have been:
- ✅ Designed with comprehensive fields
- ✅ Added to `db/schema.ts`
- ✅ Pushed to database with `drizzle-kit push`
- ✅ TypeScript types exported
- ✅ Documented with use cases

**Ready for UI component implementation and workflow integration.**
