# MAD Services - Système de Gestion d'Interventions Mobiles

## Status: Phase 1 Foundation Complete ✅

Progressive Web App (PWA) pour la gestion d'interventions de réparation de véhicules lourds avec geofencing automatique et système de punch clock intelligent.

---

## 🎯 Phase 1 Complete - Foundation

### ✅ What's Built

**1. Full Stack Setup**
- Next.js 15 (App Router) + TypeScript
- Tailwind CSS (Minimalist B2B Professional design)
- SQLite (local dev) via Drizzle ORM
- Ready for Turso (prod deployment)

**2. Complete Database Schema**
- 14 tables covering entire system:
  - Users & Auth (roles: tech, dispatcher, admin)
  - Service Points (fixed MAD locations with geofences)
  - Intervention Types (with standard times + deliverables)
  - Incidents (Fiche_Incident core entity)
  - Geofences (3 types: service_point, tech_dynamic, intervention_site)
  - GPS Tracking Points (30s intervals, 4-source support)
  - Geofence Events (auto-triggers for enter/exit)
  - Punch Clock Events (complete state machine)
  - Incident Events (append-only audit trail)
  - Deliverables (photos, comments, checklists)
  - Approval Requests (time extensions with video evidence)

**3. Authentication System**
- Better Auth with email/password
- Role-based access (Tech, Dispatcher, Admin)
- Secure session management
- Login/logout UI with minimalist design

**4. Bootstrap Flow**
- Database starts empty (no default accounts)
- First signup becomes superadmin via `/api/auth/bootstrap`
- Super Admin console manages additional users/roles
- Optional service-point seed script available for demos/tests

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Create database and run migrations (empty schema)
npm run db:push

# Start development server
npm run dev
```

App runs at: **http://localhost:3001** (or 3000 if available)

### First-Time Setup

1. Visit `/signup` and create the first account.
2. Log in — the client calls `/api/auth/bootstrap`, detects there is only one user, and promotes it to **superadmin**.
3. Use `/super-admin` to invite or manage additional accounts.

> ⚠️ `npm run db:seed` simply preloads the 11 MAD service points. Users/interventions remain empty so the automatic “first signup becomes superadmin” flow still works.

Optional demo data:

```bash
npm run db:seed  # Inserts the 11 MAD service points
```

---

## 📁 Project Structure

```
mad_crm/
├── app/                    # Next.js App Router pages
│   ├── api/auth/          # Better Auth API routes
│   ├── dashboard/         # Main dashboard (role-based views)
│   ├── login/             # Login page
│   └── globals.css        # Tailwind + custom styles
├── db/
│   ├── schema.ts          # Complete Drizzle schema (14 tables)
│   └── seed.ts            # Test data seeding script
├── lib/
│   ├── auth.ts            # Better Auth server config
│   ├── auth-client.ts     # Better Auth client hooks
│   └── db.ts              # Database client instance
├── plans/                 # Technical specifications
│   └── 2025-11-10_geofencing-autopunch-refinement/
│       ├── plan.md        # Complete geofencing + auto-punch spec
│       └── tasks/         # Implementation tasks
├── .data/                 # SQLite database (gitignored)
├── .env.local             # Environment variables
└── drizzle.config.ts      # Drizzle ORM configuration
```

---

## 🗺️ Roadmap

### ✅ Phase 1: Foundation (COMPLETE)
- [x] Next.js stack setup
- [x] Database schema (all 14 tables)
- [x] Auth system with roles
- [x] Seed data

### 🔨 Phase 2: Geofencing & Auto-Punch (NEXT)
- [ ] GPS consolidation service (4-source voting)
- [ ] Geofence creation/evaluation logic
- [ ] State machine implementation
- [ ] Auto-punch triggers (entry/exit)
- [ ] Real-time GPS tracking (30s intervals)

### 📱 Phase 3: Tech Mobile Interface
- [ ] Fiche_Incident creation
- [ ] Photo capture + compression + watermark
- [ ] Deliverable submission UI
- [ ] Proactive time warnings (50%, 90%)
- [ ] Geofence exit justification

### 🎛️ Phase 4: Dispatcher Dashboard
- [ ] Real-time map view (all techs)
- [ ] Incident assignment workflow
- [ ] Approval request handling
- [ ] Video evidence review
- [ ] Alert panel

### 🔧 Phase 5: Failsafes & Polish
- [ ] Time exceeded failsafe
- [ ] GPS unavailable fallback
- [ ] Heartbeat reconciliation
- [ ] Adaptive tolerance curve
- [ ] Offline sync queue

### 🌐 Phase 6: PWA & Deployment
- [ ] Service worker setup
- [ ] Offline-first caching
- [ ] Push notifications
- [ ] Deploy to Netlify
- [ ] Connect to Turso (prod DB)

---

## 🎨 Design System

Following **Minimalist B2B Professional** guidelines:

- **Font**: Inter (clean, professional)
- **Colors**:
  - Primary: Blue-600 (#2563eb)
  - Text: Slate-900 (#0f172a)
  - Background: White (#ffffff) / Slate-50 (#f8fafc)
  - Borders: Slate-200/300
- **Philosophy**: Clarity, trust, accessibility
- **Target**: Business users under stress/urgency

All UI elements can be easily restyled by modifying Tailwind classes.

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | Next.js 15 (App Router) | SSR, routing, React framework |
| Styling | Tailwind CSS | Utility-first CSS |
| Language | TypeScript | Type safety |
| Database (dev) | SQLite | Local development |
| Database (prod) | Turso (libSQL) | Production with sync |
| ORM | Drizzle | Type-safe database queries |
| Auth | Better Auth | Session management + roles |
| Deployment | Netlify | Serverless functions + edge |

---

## 📋 Database Schema Highlights

### Core Tables

**incident** - Fiche_Incident (central entity)
- Client info, location, problem nature
- Tech assignment + positioning
- Billing data (km, time)
- Manual review flags

**punchClockEvent** - State machine transitions
- All punch types (DEPLACEMENT, ARRIVEE, INSPECTION, etc.)
- GPS positions + timestamps
- Billable/non-billable tracking
- Optimistic offline support

**geofence** - 3 types of zones
- Service points (fixed MAD locations)
- Tech dynamic (created at assignment)
- Intervention site (customer location)

**gpsTrackingPoint** - 30-second GPS logs
- 4-source hierarchy (vehicle, starlink, logbook, phone)
- Conflict detection + resolution
- Heartbeat reconciliation data

**approvalRequest** - Manager approvals
- Time extensions
- Geofence exit justifications
- Video evidence links
- Dual-approval for client billing

---

## 🔐 Environment Variables

Create `.env.local`:

```bash
# Database
DATABASE_URL=file:.data/dev.db

# Auth
BETTER_AUTH_SECRET=your-secret-key-change-in-production
BETTER_AUTH_URL=http://localhost:3001
```

For production (Turso):
```bash
DATABASE_URL=libsql://your-database.turso.io
TURSO_AUTH_TOKEN=your-auth-token
```

---

## 📖 Key Documentation

- **Geofencing & Auto-Punch Spec**: `plans/2025-11-10_geofencing-autopunch-refinement/plan.md`
- **Project Rules**: `.memex/project_rules.md`
- **Design Guidelines**: Minimalist B2B Professional (referenced in plan)
- **Tech Stack Guide**: nextjs_fullstack.md (referenced in plan)
- **Calendrier & Succursales**: `docs/SCHEDULING_FOUNDATION.md`
- **Carte temps réel**: `docs/MAP_FOUNDATION.md`

---

## 🧪 Development Commands

```bash
# Database
npm run db:generate    # Generate migrations
npm run db:push        # Apply schema changes
npm run db:studio      # Open Drizzle Studio (GUI)
npm run db:seed        # Seed MAD service points only

# Development
npm run dev            # Start dev server
npm run build          # Production build
npm run start          # Start production server
npm run lint           # Run ESLint
```

### 🛠️ Utility Scripts

```bash
# User Management
npx tsx scripts/list-users.ts              # List all users with roles
npx tsx scripts/clear-users.ts             # Delete all users (reset)
npx tsx scripts/set-superadmin.ts          # Set user role to superadmin

# Service Points
npx tsx scripts/seed-service-points.ts     # Legacy helper (same 11 MAD service points as db:seed)
npx tsx scripts/list-service-points.ts     # List all service points (TODO)

# Intervention Types
npx tsx scripts/seed-intervention-types.ts # Disabled placeholder (logs reminder only)
npx tsx scripts/list-intervention-types.ts # List all intervention types
```

**Note**: Scripts in `scripts/` folder use direct database connection and can be run independently.

---

## 🎯 Next Steps

1. **Test authentication**:
   - Sign up with your first account
   - Verify role-based dashboard views
   - Test logout

2. **Review database schema**:
   - Open Drizzle Studio: `npm run db:studio`
   - Explore all 14 tables
   - (Optional) Inspect seeded service points if you ran it

3. **Start Phase 2**:
   - Implement GPS consolidation service
   - Build geofence evaluation logic
   - Create auto-punch state machine

4. **Customize appearance** (when ready):
   - All UI uses Tailwind classes
   - Easy to modify colors, spacing, fonts
   - No component library lock-in

---

## 📝 Notes

- **Language**: French Canadian (Quebec) - all UI text
- **Timezone**: America/Montreal
- **Units**: Kilometers (not miles)
- **Audit Trail**: Append-only (no deletion of events)
- **GPS Retention**: 90 days, then archived

---

## 🤝 Contributing

This is an MVP in active development. Foundation (Phase 1) is complete. Next up: geofencing + auto-punch logic.

---

**Built with 🔧 by Memex AI**

Last Updated: 2025-11-10







