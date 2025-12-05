# MAD Services - Next Actions (Prioritized)

**Generated**: 2025-11-11  
**Current Status**: Phase 3 at 85% completion  
**Target**: MVP in 2-3 weeks

---

## 🚨 CRITICAL BLOCKERS (Must Complete for MVP)

### 1. Video/Photo Capture Implementation ⏰ 8 hours

**Status**: ❌ Not started (placeholders only)  
**Priority**: 🔴 P0 - CRITICAL  
**Blocks**: DiagnosticModal, RepairModal, ArrivalModal, FinalizationModal

**Required Components**:

```typescript
// components/media/VideoRecorder.tsx
interface VideoRecorderProps {
  onRecordingComplete: (videoBlob: Blob) => void;
  minDuration: number; // 30 seconds
  maxDuration: number; // 90 seconds
  watermark?: { gps: { lat, lng }, timestamp: Date };
}

// Features:
- Access device camera (MediaRecorder API)
- Show timer during recording
- Enforce 30-90s duration
- Stop recording at 90s automatically
- Preview before submit
- Watermark with GPS + timestamp
- Compress video (target: < 5MB)

// components/media/PhotoCapture.tsx
interface PhotoCaptureProps {
  onPhotosTaken: (photos: Blob[]) => void;
  maxPhotos?: number;
  requireGPSWatermark?: boolean;
}

// Features:
- Access device camera
- Take multiple photos
- Show thumbnails
- Delete/retake option
- Watermark with GPS + timestamp
- Compress images (target: < 1MB each)

// lib/services/media-upload.ts
async function uploadMedia(
  file: Blob,
  type: 'video' | 'photo',
  metadata: MediaMetadata
): Promise<string>

// Features:
- Upload to S3/R2 or local storage (dev)
- Generate unique filename (nanoid)
- Store metadata (GPS, timestamp, techId)
- Return URL for database
- Handle offline (queue for later)
```

**Integration Points**:
```typescript
// Update modals:
DiagnosticModal.tsx (line 34) - Replace prompt with VideoRecorder
RepairModal.tsx (line 38) - Replace prompt with VideoRecorder
RepairModal.tsx (line 66) - Replace prompt with PhotoCapture
ArrivalModal.tsx (photos) - Add PhotoCapture
FinalizationModal.tsx (TODO: create modal with PhotoCapture)
```

**Testing**:
- Test on mobile device (iOS/Android)
- Test camera permissions
- Test 30-90s enforcement
- Test watermark visibility
- Test upload with/without network
- Test offline queue

**Estimated Time**: 8 hours
- VideoRecorder: 3 hours
- PhotoCapture: 2 hours
- Upload service: 2 hours
- Testing: 1 hour

---

### 2. Create FinalizationModal ⏰ 2 hours

**Status**: ❌ Not created (mentioned in docs)  
**Priority**: 🔴 P0 - CRITICAL  
**Blocks**: Completion of interventions

**Requirements**:

```typescript
// components/modals/FinalizationModal.tsx
interface FinalizationModalProps {
  isOpen: boolean;
  onClose?: () => void;
  incidentId: string;
  problemsSummary: Array<{
    problemNumber: number;
    description: string;
    cyclesCount: number;
    resolved: boolean;
  }>;
  onFinalize: (data: FinalizationData) => Promise<void>;
}

interface FinalizationData {
  finalPhotos: Blob[]; // Photos after all repairs
  finalReport: string; // Free text report
  techSignature?: string; // Optional
}

// Features:
- Show problems summary (all solved)
- PhotoCapture for final "after" photos (min 3)
- Textarea for final report (libre, no constraints)
- Optional tech signature (future)
- Submit → FINALIZING state
```

**Flow**:
```
All problems resolved (all "Oui" in RepairModal)
    ↓
Auto-open FinalizationModal
    ↓
Tech submits final photos + report
    ↓
Transition POOL_ACTIVE → FINALIZING
    ↓
Wait for geofence exit → COMPLETED
```

**Estimated Time**: 2 hours

---

### 3. Add Missing Database Tables ⏰ 2 hours

**Status**: ❌ Not created (defined in project_rules)  
**Priority**: 🟠 P1 - HIGH  
**Blocks**: Multi-problem tracking, responsibility chain, fault determination

**Tables to Add**:

```typescript
// 1. problem_diagnosis_repair_cycle
// Purpose: Track multiple problems with separate DIAG-REPAIR cycles
export const problemDiagnosisRepairCycle = sqliteTable('problem_diagnosis_repair_cycle', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').references(() => incident.id).notNull(),
  problemNumber: integer('problem_number').notNull(), // 1, 2, 3...
  problemDescription: text('problem_description').notNull(),
  cycleNumber: integer('cycle_number').notNull(), // 1, 2, 3... (attempts)
  diagnosticVideoUrl: text('diagnostic_video_url'),
  diagnosticSubmittedAt: integer('diagnostic_submitted_at', { mode: 'timestamp' }),
  repairVideoUrl: text('repair_video_url'),
  repairSubmittedAt: integer('repair_submitted_at', { mode: 'timestamp' }),
  isResolved: integer('is_resolved', { mode: 'boolean' }).notNull().default(false),
  photosAfterRepair: text('photos_after_repair', { mode: 'json' }), // Array<string>
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

// 2. responsibility_chain (Bâton de Relais concept)
// Purpose: Track who holds responsibility at each moment
export const responsibilityChain = sqliteTable('responsibility_chain', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').references(() => incident.id).notNull(),
  holderUserId: text('holder_user_id').references(() => user.id).notNull(),
  holderRole: text('holder_role', { 
    enum: ['tech', 'dispatcher', 'client', 'accounting', 'admin'] 
  }).notNull(),
  receivedAt: integer('received_at', { mode: 'timestamp' }).notNull(),
  expectedDurationMinutes: integer('expected_duration_minutes').notNull(),
  deadlineAt: integer('deadline_at', { mode: 'timestamp' }).notNull(),
  status: text('status', { 
    enum: ['on_time', 'warning', 'overdue'] 
  }).notNull().default('on_time'),
  nextHolderUserId: text('next_holder_user_id').references(() => user.id),
  handedOffAt: integer('handed_off_at', { mode: 'timestamp' }),
  durationHeldMinutes: integer('duration_held_minutes'),
  wasOnTime: integer('was_on_time', { mode: 'boolean' }),
  justificationIfLate: text('justification_if_late'),
});

// 3. fault_determination (Billing responsibility)
// Purpose: Determine who pays for unexpected costs
export const faultDetermination = sqliteTable('fault_determination', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').references(() => incident.id).notNull(),
  determinedByUserId: text('determined_by_user_id').references(() => user.id).notNull(),
  determinedAt: integer('determined_at', { mode: 'timestamp' }).notNull(),
  faultParty: text('fault_party', { 
    enum: ['tech', 'client', 'mad', 'none'] 
  }).notNull(),
  billingResponsibility: text('billing_responsibility', { 
    enum: ['tech_absorbs', 'client_pays', 'mad_absorbs', 'client_pays_force_majeure'] 
  }).notNull(),
  reasonCategory: text('reason_category'), // forgot_tools, client_lied, etc.
  explanation: text('explanation').notNull(),
  videoProofUrl: text('video_proof_url'),
  photoProofUrls: text('photo_proof_urls', { mode: 'json' }), // Array<string>
  reviewedByUserId: text('reviewed_by_user_id').references(() => user.id),
  reviewStatus: text('review_status', { 
    enum: ['pending', 'approved', 'rejected', 'escalated'] 
  }).default('pending'),
  financialImpact: real('financial_impact'), // Amount in $
});

// 4. missing_equipment_request (Readiness check follow-up)
// Purpose: Track equipment needed when tech says "No" to readiness
export const missingEquipmentRequest = sqliteTable('missing_equipment_request', {
  id: text('id').primaryKey(),
  incidentId: text('incident_id').references(() => incident.id).notNull(),
  techId: text('tech_id').references(() => user.id).notNull(),
  itemCategory: text('item_category', { 
    enum: ['tool', 'part', 'epi', 'documentation', 'other'] 
  }).notNull(),
  itemDescription: text('item_description').notNull(),
  sourceOption: text('source_option', { 
    enum: ['mad_inventory', 'nearest_supplier', 'client_provides', 'other'] 
  }).notNull(),
  estimatedTimeMinutes: integer('estimated_time_minutes'),
  estimatedCost: real('estimated_cost'),
  requestStatus: text('request_status', { 
    enum: ['pending', 'approved', 'rejected', 'fulfilled'] 
  }).notNull().default('pending'),
  approvedByUserId: text('approved_by_user_id').references(() => user.id),
  billingResponsibility: text('billing_responsibility', { 
    enum: ['tech', 'client', 'mad'] 
  }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  resolvedAt: integer('resolved_at', { mode: 'timestamp' }),
});
```

**Migration Steps**:
1. Add tables to `db/schema.ts`
2. Run `npm run db:generate` (create migration)
3. Run `npm run db:push` (apply to database)
4. Update TypeScript types
5. Test CRUD operations

**Estimated Time**: 2 hours

---

## 🔨 SHORT-TERM (Next 2 Weeks)

### 4. Offline Sync Queue ⏰ 12 hours

**Status**: ❌ Not started  
**Priority**: 🟠 P1 - HIGH (Critical for remote areas)  

**Implementation**:

```typescript
// lib/services/offline-queue.ts
class OfflineQueue {
  private db: IDBDatabase;
  
  async enqueue(
    operation: 'gps_track' | 'submit_iteration' | 'upload_media',
    payload: any
  ): Promise<void>
  
  async processQueue(): Promise<void>
  
  async getQueueSize(): Promise<number>
}

// Features:
- IndexedDB for persistent storage
- Automatic retry with exponential backoff
- Conflict resolution (e.g., stale GPS data)
- Priority queue (critical operations first)
- Progress indicator for user
- Manual sync button
```

**Service Worker**:
```typescript
// public/sw.js
// Register service worker for background sync
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-queue') {
    event.waitUntil(processOfflineQueue());
  }
});
```

**UI Indicators**:
- Offline badge in header
- Queue count bubble
- Sync progress bar
- Manual "Sync Now" button

**Testing**:
- Simulate offline mode (DevTools)
- Test queue persistence (close/reopen app)
- Test sync on reconnection
- Test conflict resolution

**Estimated Time**: 12 hours

---

### 5. Basic Test Suite ⏰ 8 hours

**Status**: ❌ No tests  
**Priority**: 🟡 P2 - MEDIUM (Important for stability)

**Setup**:
```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom
npm install -D @playwright/test
```

**Priority Test Coverage**:

```typescript
// 1. State Machine Tests (CRITICAL)
// lib/services/__tests__/intervention-state-machine.test.ts
describe('InterventionStateMachine', () => {
  test('transitions from TRAVELING to ARRIVED on ARRIVE');
  test('prevents invalid transitions');
  test('calculates pool elapsed time correctly');
  test('pauses pool timer correctly');
  // ... 20+ tests
});

// 2. GPS Consolidation Tests (CRITICAL)
// lib/services/__tests__/gps-consolidation.test.ts
describe('GPSConsolidation', () => {
  test('uses single source directly');
  test('calculates centroid for multiple sources');
  test('detects conflicts > 100m');
  test('uses priority when conflict');
  // ... 15+ tests
});

// 3. Geofencing Tests
// lib/services/__tests__/geofencing.test.ts
describe('Geofencing', () => {
  test('calculates Haversine distance correctly');
  test('detects zone enter');
  test('detects zone exit');
  // ... 10+ tests
});

// 4. Hook Tests
// lib/hooks/__tests__/useInterventionState.test.ts
// lib/hooks/__tests__/useGPSTracking.test.ts
// lib/hooks/__tests__/usePoolTimer.test.ts

// 5. Component Tests
// components/modals/__tests__/DiagnosticModal.test.tsx
// components/modals/__tests__/RepairModal.test.tsx

// 6. E2E Tests (Playwright)
// e2e/tech-workflow.spec.ts
test('complete intervention workflow', async ({ page }) => {
  // Login → Accept → Travel → Arrive → Diagnostic → Repair → Finalize → Exit
});
```

**Target Coverage**: 80%+ for critical services

**Estimated Time**: 8 hours

---

### 6. Environment Variable Validation ⏰ 1 hour

**Status**: ❌ No validation  
**Priority**: 🟡 P2 - LOW

**Implementation**:

```typescript
// lib/env.ts
import { z } from 'zod';

const envSchema = z.object({
  // Better Auth
  BETTER_AUTH_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  NEXT_PUBLIC_BETTER_AUTH_URL: z.string().url(),
  
  // Database
  DATABASE_URL: z.string(),
  DATABASE_AUTH_TOKEN: z.string().optional(),
  
  // Media Storage (future)
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_ACCESS_KEY: z.string().optional(),
  S3_SECRET_KEY: z.string().optional(),
  
  // Environment
  NODE_ENV: z.enum(['development', 'production', 'test']),
});

export const env = envSchema.parse(process.env);

// Usage in app:
import { env } from '@/lib/env';
console.info(env.BETTER_AUTH_URL); // Type-safe!
```

**Add to `next.config.ts`**:
```typescript
// Validate on build
if (process.env.NODE_ENV === 'production') {
  require('./lib/env');
}
```

**Estimated Time**: 1 hour

---

## 📅 MEDIUM-TERM (Next Month)

### 7. Dispatcher Dashboard ⏰ 40 hours

**Priority**: 🔵 P3 - PLANNED (Phase 4)

**IMPORTANT**: Contextual dashboard - dispatcher sees ONLY dispatcher view. No menu selection, automatic redirect to `/dispatcher` after login.

**Features**:
- Real-time map (all techs)
- Active interventions list
- Assign intervention workflow
- Pool timer monitoring
- Escalation call handling
- Video review interface
- "Patate Chaude" dashboard (responsibility tracking)

**Access Restrictions**:
- ✅ Can see: All incidents, all techs, approvals, videos
- ❌ Cannot see: System config, user role management

**Components**:
```
app/dispatcher/page.tsx - Contextual dashboard (only for dispatcher role)
  • Auto-redirect if not dispatcher role
  • Show ONLY dispatcher-relevant data
  • Actions ONLY dispatcher can perform

components/dispatcher/
  ├── TechMap.tsx (real-time map)
  ├── InterventionsList.tsx
  ├── AssignModal.tsx
  ├── PoolTimerMonitor.tsx
  ├── VideoReviewer.tsx
  └── ResponsibilityDashboard.tsx
```

**Security Implementation**:
```typescript
// app/dispatcher/page.tsx
export default async function DispatcherDashboard() {
  const session = await auth();
  
  // Enforce role-based access
  if (!session || session.user.role !== 'dispatcher') {
    redirect('/unauthorized');
  }
  
  // Show ONLY dispatcher view
  return <DispatcherDashboardContent />;
}
```

---

### 8. PWA Complete ⏰ 8 hours

**Priority**: 🔵 P3 - PLANNED

**Requirements**:
- Service worker registration
- PWA manifest complete
- Install prompts (iOS/Android)
- Offline page
- Push notifications setup
- App icons (all sizes)

---

### 9. Production Deployment ⏰ 8 hours

**Priority**: 🔵 P3 - PLANNED

**Steps**:
1. Setup Turso production database
2. Configure Netlify deployment
3. Setup CI/CD (GitHub Actions)
4. Configure error tracking (Sentry)
5. Setup monitoring (Uptime Robot)
6. Configure domain (madservices.pro)
7. SSL certificates
8. Environment variables

---

## 📋 Quick Checklist (Copy to Tasks)

```markdown
# MVP Completion Checklist

## Phase 3 Completion (85% → 100%)

### Critical (Week 1)
- [ ] Implement VideoRecorder component
- [ ] Implement PhotoCapture component
- [ ] Implement media upload service
- [ ] Integrate VideoRecorder in DiagnosticModal
- [ ] Integrate VideoRecorder in RepairModal
- [ ] Integrate PhotoCapture in ArrivalModal
- [ ] Create FinalizationModal with PhotoCapture
- [ ] Add missing database tables (4 tables)
- [ ] Test video/photo capture on mobile devices

### High Priority (Week 2)
- [ ] Implement offline queue (IndexedDB)
- [ ] Implement sync manager with retry logic
- [ ] Register service worker for background sync
- [ ] Add offline UI indicators
- [ ] Write state machine tests (20+ tests)
- [ ] Write GPS consolidation tests (15+ tests)
- [ ] Write geofencing tests (10+ tests)
- [ ] Add environment variable validation

### Medium Priority (Week 3-4)
- [ ] Start Dispatcher Dashboard (Phase 4)
- [ ] Complete PWA setup (manifest, icons, install)
- [ ] Setup production deployment (Turso + Netlify)
- [ ] Configure CI/CD pipeline
- [ ] Add error tracking (Sentry)
- [ ] Write component tests
- [ ] Write E2E tests (Playwright)

## Definition of Done (MVP)
- [ ] Tech can complete full intervention workflow
- [ ] All modals working with real video/photo capture
- [ ] Offline mode works (queue + sync)
- [ ] GPS tracking reliable (4 sources + geofencing)
- [ ] State machine tested (80%+ coverage)
- [ ] Dispatcher can view interventions (basic)
- [ ] Production deployment live
- [ ] No critical bugs
```

---

## 🎯 Success Metrics (MVP)

**Technical**:
- [ ] 0 critical bugs
- [ ] 80%+ test coverage (critical services)
- [ ] < 3s page load (3G connection)
- [ ] < 100ms API response time (p95)
- [ ] Offline mode works 100% of the time

**Functional**:
- [ ] Tech can complete intervention without issues
- [ ] GPS accuracy within 50m (95% of time)
- [ ] Video/photo capture works on iOS + Android
- [ ] Modals open automatically at right time
- [ ] State transitions work correctly

**User Experience**:
- [ ] Mobile-friendly (all screens)
- [ ] Clear visual feedback
- [ ] No confusing UI
- [ ] Fast response times
- [ ] Offline indicators visible

---

## 📞 Questions?

- Check `CODE_ASSESSMENT.md` for code quality analysis
- Check `ARCHITECTURE_OVERVIEW.md` for system design
- Check `docs/` for detailed documentation
- Check `project_rules` for product philosophy

**Next Actions List Generated**: November 11, 2025
