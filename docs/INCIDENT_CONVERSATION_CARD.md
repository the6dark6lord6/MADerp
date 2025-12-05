# Incident Conversation Card (ICC)

Single shared feed per incident. Every action (manual or automated) is logged as a chat-style entry to give all roles a real-time narrative.

## Goals
- **Unified timeline**: tech, dispatcher, admin, client read the same feed (client gets a filtered view).
- **Evidence-aware**: entries can attach photos/videos/audio already stored in state context or media upload service.
- **Role-based visibility**: each entry declares which roles may view it (`tech`, `dispatcher`, `admin`, `client`). Defaults: tech/dispatcher/admin see raw, client only sees approved items.
- **Extensible**: new event types (AI summaries, billing notes, etc.) are just another entry.

## Data Model
`incident_feed_entry`
| column | type | notes |
|--------|------|-------|
| `id` | text PK (nanoid) |
| `incidentId` | text FK -> incident |
| `authorId` | text FK -> user (nullable for system) |
| `authorRole` | text enum (`tech`,`dispatcher`,`admin`,`system`,`client`) |
| `entryType` | text enum (`note`,`state_change`,`media`,`system_alert`,`ai_summary`,`question`,`answer`) |
| `contentText` | text nullable (markdown-safe) |
| `contentJson` | json (structured payload: {state:'DIAGNOSING', from:'ASSESSING'} or {media:[…]}) |
| `visibility` | text[] or bit mask (default `['tech','dispatcher','admin']`) |
| `attachments` | json array of `{type:'photo'|'video'|'audio'|'file', url, thumbnailUrl?, transcript?}` |
| `createdAt` | timestamp |

### Role Filtering
- **Tech**: sees entries with `tech` in `visibility`.
- **Dispatcher/Admin**: same plus ability to toggle hidden entries.
- **Client**: only entries with `client` visibility (manually approved or AI-generated summary).

## Event Types
| Type | Description | Example |
|------|-------------|---------|
| `note` | Free-form comment/question | Tech asks dispatcher for part approval |
| `state_change` | Transition events (`START_POOL`, `COMPLETE_REPAIR`, geofence) auto logged | “System: Pool started (diag:30min)” |
| `media` | Photo/video/audio uploaded | Arrival photos, diagnostic video |
| `system_alert` | Pool 90%, logbook warning, etc. |
| `question` / `answer` | Structured conversation nodes |
| `ai_summary` | Clean transcript/summary for client view |

## APIs
- `GET /api/intervention/[id]/feed?role=tech&cursor=` → returns paginated entries filtered by role.
- `POST /api/intervention/[id]/feed` → create manual entries (tech note, dispatcher instruction). Body includes `visibility`, `contentText`, attachments, etc.
- System-generated entries: state transition route, GPS endpoint, etc., call helper `logIncidentEvent` to append feed entries automatically.
- Admin endpoints to mark an entry as `client_visible` or add AI summary referencing original entry.

## UI
- Chat-like component: avatar (role icon), name, timestamp, bubble with media previews.
- Grouping: entries from same author within 5 minutes can cluster.
- Controls:
  - Tech: compose note, attach media (via existing upload service), mention dispatcher.
  - Dispatcher/Admin: add note, mark entry “client-ready”, filter by type.
  - Client: read-only view of entries marked with `client` visibility (plus AI summaries).
- Media viewer reuse existing `MediaViewer` component.
- Future AI integration: new entries of type `ai_summary` linked via `contentJson.sourceEntryId`.

## Integration Points
- `executeTransition` handler logs `state_change` entries after successful transitions.
- Media uploads (arrival/diagnostic/repair/finalization) log `media` entries referencing `attachments`.
- GPS/geofence events log system alerts (enter/exit).
- Manual notes from UI go through `POST /feed`.

## Next Steps
1. Add `incident_feed_entry` table + Drizzle model.
2. Create helper `logIncidentFeedEntry`.
3. Update state transition + media submissions to call helper.
4. Build `GET/POST /api/intervention/[id]/feed`.
5. Implement shared `IncidentConversationCard` React component and embed in tech view; dispatcher/client reuse with filters.
