# Audit Database - Rapport Complet
Date: 2025-11-22T15:35:48.293Z

======================================================================

## Tables trouvées: 29


### Table: account
Colonnes: 11

```
id: TEXT NOT NULL PRIMARY KEY
accountId: TEXT NOT NULL
providerId: TEXT NOT NULL
userId: TEXT NOT NULL
accessToken: TEXT
refreshToken: TEXT
idToken: TEXT
expiresAt: INTEGER
password: TEXT
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
updatedAt: INTEGER NOT NULL DEFAULT unixepoch()
```
Rows: 1

Foreign Keys: 1
  - userId → user.id

Indexes: 1
  - sqlite_autoindex_account_1 (unique: yes)


### Table: approval_request
Colonnes: 14

```
id: TEXT NOT NULL PRIMARY KEY
incident_id: TEXT NOT NULL
requested_by: TEXT NOT NULL
request_type: TEXT NOT NULL
justification: TEXT NOT NULL
video_url: TEXT
additional_time_minutes: INTEGER
status: TEXT NOT NULL DEFAULT 'pending'
approved_by: TEXT
client_approval_required: INTEGER NOT NULL DEFAULT false
client_approved_by: TEXT
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
respondedAt: INTEGER
response_note: TEXT
```
Rows: 0

Foreign Keys: 3
  - approved_by → user.id
  - requested_by → user.id
  - incident_id → incident.id

Indexes: 1
  - sqlite_autoindex_approval_request_1 (unique: yes)


### Table: billing_snooze_log
Colonnes: 19

```
id: TEXT PRIMARY KEY
invoice_id: TEXT
incident_id: TEXT NOT NULL
snoozed_by: TEXT NOT NULL
snoozed_at: INTEGER NOT NULL DEFAULT unixepoch()
reason_category: TEXT NOT NULL
reason_detail: TEXT
reason_video_url: TEXT
snooze_hours: INTEGER NOT NULL
original_deadline: INTEGER NOT NULL
new_deadline: INTEGER NOT NULL
needs_support: INTEGER NOT NULL DEFAULT 0
support_notified: INTEGER NOT NULL DEFAULT 0
escalated_to: TEXT
escalated_to_role: TEXT
resolved_at: INTEGER
resolution_notes: TEXT
created_at: INTEGER NOT NULL DEFAULT unixepoch()
createdAt: INTEGER
```
Rows: 0

Foreign Keys: 4
  - escalated_to → user.id
  - snoozed_by → user.id
  - incident_id → incident.id
  - invoice_id → invoice.id

Indexes: 1
  - sqlite_autoindex_billing_snooze_log_1 (unique: yes)


### Table: branch
Colonnes: 8

```
id: TEXT NOT NULL PRIMARY KEY
name: TEXT NOT NULL
slug: TEXT NOT NULL
timezone: TEXT NOT NULL DEFAULT 'America/Montreal'
territory: TEXT
notes: TEXT
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
updatedAt: INTEGER NOT NULL DEFAULT unixepoch()
```
Rows: 2

Indexes: 2
  - branch_slug_unique (unique: yes)
  - sqlite_autoindex_branch_1 (unique: yes)


### Table: deliverable
Colonnes: 9

```
id: TEXT NOT NULL PRIMARY KEY
incident_id: TEXT NOT NULL
tech_id: TEXT NOT NULL
type: TEXT NOT NULL
content: TEXT
metadata: TEXT
submitted: INTEGER NOT NULL DEFAULT false
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
submittedAt: INTEGER
```
Rows: 0

Foreign Keys: 2
  - tech_id → user.id
  - incident_id → incident.id

Indexes: 1
  - sqlite_autoindex_deliverable_1 (unique: yes)


### Table: diagnostic_repair_iteration
Colonnes: 15

```
id: TEXT NOT NULL PRIMARY KEY
incident_id: TEXT NOT NULL
tech_id: TEXT NOT NULL
iteration_number: INTEGER NOT NULL
hypothesis: TEXT NOT NULL
hypothesis_video_url: TEXT
hypothesis_photo_urls: TEXT
mode: TEXT NOT NULL
test_description: TEXT
test_outcome: TEXT NOT NULL DEFAULT 'in_progress'
test_notes: TEXT
start_time: INTEGER NOT NULL DEFAULT unixepoch()
end_time: INTEGER
duration_minutes: INTEGER
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
```
Rows: 0

Foreign Keys: 2
  - tech_id → user.id
  - incident_id → incident.id

Indexes: 1
  - sqlite_autoindex_diagnostic_repair_iteration_1 (unique: yes)


### Table: fault_determination
Colonnes: 22

```
id: TEXT NOT NULL PRIMARY KEY
incident_id: TEXT NOT NULL
fault_party: TEXT NOT NULL
scenario: TEXT NOT NULL
additional_cost_cad: REAL
additional_time_minutes: INTEGER
evidence_description: TEXT NOT NULL
evidence_video_urls: TEXT
evidence_photo_urls: TEXT
tech_absorbs: INTEGER NOT NULL DEFAULT false
tech_absorbs_amount: REAL
client_charged: INTEGER NOT NULL DEFAULT false
client_charged_amount: REAL
mad_absorbs: INTEGER NOT NULL DEFAULT false
mad_absorbs_amount: REAL
determined_by: TEXT NOT NULL
approved_by: TEXT
status: TEXT NOT NULL DEFAULT 'draft'
notes: TEXT
dispute_reason: TEXT
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
approvedAt: INTEGER
```
Rows: 0

Foreign Keys: 3
  - approved_by → user.id
  - determined_by → user.id
  - incident_id → incident.id

Indexes: 1
  - sqlite_autoindex_fault_determination_1 (unique: yes)


### Table: geofence
Colonnes: 9

```
id: TEXT NOT NULL PRIMARY KEY
type: TEXT NOT NULL
reference_id: TEXT NOT NULL
center_lat: REAL NOT NULL
center_lng: REAL NOT NULL
radius_meters: INTEGER NOT NULL DEFAULT 250
active: INTEGER NOT NULL DEFAULT true
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
expiresAt: INTEGER
```
Rows: 0

Indexes: 1
  - sqlite_autoindex_geofence_1 (unique: yes)


### Table: geofence_event
Colonnes: 7

```
id: TEXT NOT NULL PRIMARY KEY
geofence_id: TEXT NOT NULL
tech_id: TEXT NOT NULL
event_type: TEXT NOT NULL
timestamp: INTEGER NOT NULL
gps_point_id: TEXT
auto_action_triggered: TEXT
```
Rows: 0

Foreign Keys: 3
  - gps_point_id → gps_tracking_point.id
  - tech_id → user.id
  - geofence_id → geofence.id

Indexes: 1
  - sqlite_autoindex_geofence_event_1 (unique: yes)


### Table: gps_tracking_point
Colonnes: 13

```
id: TEXT NOT NULL PRIMARY KEY
incident_id: TEXT NOT NULL
tech_id: TEXT NOT NULL
timestamp: INTEGER NOT NULL
lat: REAL NOT NULL
lng: REAL NOT NULL
accuracy_meters: REAL
source: TEXT NOT NULL
speed_kmh: REAL
heading_degrees: REAL
conflict: INTEGER NOT NULL DEFAULT false
conflict_details: TEXT
optimistic: INTEGER NOT NULL DEFAULT false
```
Rows: 209

Foreign Keys: 2
  - tech_id → user.id
  - incident_id → incident.id

Indexes: 1
  - sqlite_autoindex_gps_tracking_point_1 (unique: yes)


### Table: incident
Colonnes: 32

```
id: TEXT NOT NULL PRIMARY KEY
status: TEXT NOT NULL DEFAULT 'created'
client_company: TEXT NOT NULL
client_phone: TEXT NOT NULL
client_email: TEXT NOT NULL
problem_nature: TEXT NOT NULL
onsite_contact_name: TEXT NOT NULL
onsite_contact_phone: TEXT NOT NULL
responsible_name: TEXT NOT NULL
responsible_phone: TEXT NOT NULL
location_lat: REAL NOT NULL
location_lng: REAL NOT NULL
location_address: TEXT NOT NULL
assigned_tech_id: TEXT
tech_position_at_assignment_lat: REAL
tech_position_at_assignment_lng: REAL
nearest_service_point_id: TEXT
intervention_type_id: TEXT
approved_inspect_minutes: INTEGER
approved_repair_minutes: INTEGER
km_billable: REAL
time_billable_minutes: INTEGER
billing_locked: INTEGER NOT NULL DEFAULT false
requires_manual_review: INTEGER NOT NULL DEFAULT false
review_reason: TEXT
state_context: TEXT
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
updatedAt: INTEGER NOT NULL DEFAULT unixepoch()
completedAt: INTEGER
branch_id: TEXT
is_test_data: INTEGER NOT NULL DEFAULT 0
deleted_at: INTEGER
```
Rows: 11

Foreign Keys: 3
  - intervention_type_id → intervention_type.id
  - nearest_service_point_id → service_point.id
  - assigned_tech_id → user.id

Indexes: 1
  - sqlite_autoindex_incident_1 (unique: yes)


### Table: incident_event
Colonnes: 11

```
id: TEXT NOT NULL PRIMARY KEY
incident_id: TEXT NOT NULL
user_id: TEXT
event_type: TEXT NOT NULL
timestamp: INTEGER NOT NULL DEFAULT unixepoch()
content_text: TEXT
photo_urls: TEXT
video_url: TEXT
gps_lat: REAL
gps_lng: REAL
metadata: TEXT
```
Rows: 79

Foreign Keys: 2
  - user_id → user.id
  - incident_id → incident.id

Indexes: 1
  - sqlite_autoindex_incident_event_1 (unique: yes)


### Table: incident_feed_entry
Colonnes: 11

```
id: TEXT NOT NULL PRIMARY KEY
incident_id: TEXT NOT NULL
author_id: TEXT
author_role: TEXT NOT NULL DEFAULT 'system'
entry_type: TEXT NOT NULL
content_text: TEXT
content_json: TEXT
attachments: TEXT
visibility: TEXT NOT NULL DEFAULT '["tech","dispatcher","admin"]'
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
updatedAt: INTEGER NOT NULL DEFAULT unixepoch()
```
Rows: 96

Foreign Keys: 2
  - author_id → user.id
  - incident_id → incident.id

Indexes: 3
  - feed_incident_created_idx (unique: no)
  - feed_incident_idx (unique: no)
  - sqlite_autoindex_incident_feed_entry_1 (unique: yes)


### Table: incident_proposal
Colonnes: 7

```
id: TEXT NOT NULL PRIMARY KEY
incident_id: TEXT NOT NULL
tech_id: TEXT NOT NULL
status: TEXT NOT NULL DEFAULT 'pending'
created_at: INTEGER NOT NULL DEFAULT unixepoch()
responded_at: INTEGER
createdAt: INTEGER
```
Rows: 10

Foreign Keys: 2
  - tech_id → user.id
  - incident_id → incident.id

Indexes: 3
  - incident_proposal_tech_idx (unique: no)
  - incident_proposal_incident_idx (unique: no)
  - sqlite_autoindex_incident_proposal_1 (unique: yes)


### Table: intervention_timing_config
Colonnes: 12

```
id: TEXT NOT NULL PRIMARY KEY
intervention_type_id: TEXT
pool_total_minutes: INTEGER NOT NULL DEFAULT 90
diagnostic_minutes: INTEGER NOT NULL DEFAULT 30
diagnostic_tolerance_minutes: INTEGER NOT NULL DEFAULT 10
repair_minutes: INTEGER NOT NULL DEFAULT 45
repair_tolerance_minutes: INTEGER NOT NULL DEFAULT 15
finalization_minutes: INTEGER NOT NULL DEFAULT 15
created_by: TEXT
updated_by: TEXT
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
updatedAt: INTEGER NOT NULL DEFAULT unixepoch()
```
Rows: 0

Foreign Keys: 3
  - updated_by → user.id
  - created_by → user.id
  - intervention_type_id → intervention_type.id

Indexes: 2
  - timing_config_type_unique (unique: yes)
  - sqlite_autoindex_intervention_timing_config_1 (unique: yes)


### Table: intervention_type
Colonnes: 17

```
id: TEXT NOT NULL PRIMARY KEY
name: TEXT NOT NULL
assessment_minutes: INTEGER NOT NULL DEFAULT 15
assessment_tolerance_minutes: INTEGER NOT NULL DEFAULT 5
diagnostic_minutes: INTEGER NOT NULL DEFAULT 30
diagnostic_tolerance_minutes: INTEGER NOT NULL DEFAULT 10
repair_minutes: INTEGER NOT NULL DEFAULT 45
repair_tolerance_minutes: INTEGER NOT NULL DEFAULT 15
finalization_minutes: INTEGER NOT NULL DEFAULT 15
arrival_doc_minutes: INTEGER NOT NULL DEFAULT 15
arrival_doc_tolerance_minutes: INTEGER NOT NULL DEFAULT 5
diagnostic_repair_pool_minutes: INTEGER NOT NULL DEFAULT 60
required_photos: TEXT NOT NULL DEFAULT '[]'
require_diagnostic_video: INTEGER NOT NULL DEFAULT true
allow_partial_deliverable_save: INTEGER NOT NULL DEFAULT true
active: INTEGER NOT NULL DEFAULT true
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
```
Rows: 5

Indexes: 1
  - sqlite_autoindex_intervention_type_1 (unique: yes)


### Table: invoice
Colonnes: 45

```
id: TEXT PRIMARY KEY
invoice_number: TEXT NOT NULL
incident_id: TEXT NOT NULL
client_company: TEXT NOT NULL
client_contact: TEXT
client_email: TEXT
client_phone: TEXT
client_address: TEXT
status: TEXT NOT NULL DEFAULT 'draft'
subtotal_cents: INTEGER NOT NULL
tps_cents: INTEGER NOT NULL
tvq_cents: INTEGER NOT NULL
total_cents: INTEGER NOT NULL
line_items: TEXT NOT NULL
adjustments: TEXT
notes: TEXT
terms_net: INTEGER NOT NULL DEFAULT 30
discount_percent: INTEGER DEFAULT 0
issued_at: INTEGER
due_at: INTEGER
paid_at: INTEGER
payment_method: TEXT
payment_reference: TEXT
created_by: TEXT NOT NULL
sent_by: TEXT
approved_by: TEXT
pdf_url: TEXT
quickbooks_id: TEXT
quickbooks_sync_token: TEXT
quickbooks_last_sync_at: INTEGER
created_at: INTEGER NOT NULL DEFAULT unixepoch()
updated_at: INTEGER NOT NULL DEFAULT unixepoch()
createdAt: INTEGER
updatedAt: INTEGER
intervention_location: TEXT
unit_number: TEXT
problem_description: TEXT
tech_names: TEXT
intervention_date: INTEGER
discount_cents: INTEGER DEFAULT 0
generated_at: INTEGER
due_date: INTEGER
email_sent_at: INTEGER
quickbooks_synced_at: INTEGER
deleted_at: INTEGER
```
Rows: 3

Foreign Keys: 4
  - approved_by → user.id
  - sent_by → user.id
  - created_by → user.id
  - incident_id → incident.id

Indexes: 2
  - sqlite_autoindex_invoice_2 (unique: yes)
  - sqlite_autoindex_invoice_1 (unique: yes)


### Table: media_asset
Colonnes: 18

```
id: TEXT NOT NULL PRIMARY KEY
incident_id: TEXT NOT NULL
tech_id: TEXT NOT NULL
type: TEXT NOT NULL
category: TEXT
filename: TEXT NOT NULL
mime_type: TEXT
storage_path: TEXT NOT NULL
url: TEXT NOT NULL
size_bytes: INTEGER
metadata: TEXT
uploaded_at: INTEGER NOT NULL DEFAULT unixepoch()
deleted_at: INTEGER
phase: TEXT
label: TEXT
display_order: INTEGER NOT NULL DEFAULT 0
reviewed_by: TEXT
reviewed_at: INTEGER
```
Rows: 51

Foreign Keys: 2
  - tech_id → user.id
  - incident_id → incident.id

Indexes: 3
  - idx_media_deleted (unique: no)
  - idx_media_incident_phase (unique: no)
  - sqlite_autoindex_media_asset_1 (unique: yes)


### Table: missing_equipment_request
Colonnes: 25

```
id: TEXT NOT NULL PRIMARY KEY
incident_id: TEXT NOT NULL
problem_cycle_id: TEXT
requested_by: TEXT NOT NULL
requested_at: INTEGER NOT NULL DEFAULT unixepoch()
equipment_description: TEXT NOT NULL
equipment_part_number: TEXT
estimated_cost_cad: REAL
urgency: TEXT NOT NULL DEFAULT 'high'
justification_text: TEXT NOT NULL
justification_video_url: TEXT
reason_missing: TEXT NOT NULL
status: TEXT NOT NULL DEFAULT 'pending'
approved_by: TEXT
approved_at: INTEGER
denial_reason: TEXT
obtained_at: INTEGER
actual_cost_cad: REAL
supplier_name: TEXT
receipt_photo_url: TEXT
billed_to_client: INTEGER NOT NULL DEFAULT false
absorbed_by_mad: INTEGER NOT NULL DEFAULT false
absorbed_by_tech: INTEGER NOT NULL DEFAULT false
wait_time_minutes: INTEGER
updatedAt: INTEGER NOT NULL DEFAULT unixepoch()
```
Rows: 0

Foreign Keys: 4
  - approved_by → user.id
  - requested_by → user.id
  - problem_cycle_id → problem_diagnosis_repair_cycle.id
  - incident_id → incident.id

Indexes: 1
  - sqlite_autoindex_missing_equipment_request_1 (unique: yes)


### Table: page_metadata
Colonnes: 13

```
id: TEXT NOT NULL PRIMARY KEY
route: TEXT NOT NULL
title: TEXT
description: TEXT
role_required: TEXT
icon: TEXT
category: TEXT
display_order: INTEGER NOT NULL DEFAULT 0
active: INTEGER NOT NULL DEFAULT true
metadata: TEXT
updated_by: TEXT
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
updatedAt: INTEGER NOT NULL DEFAULT unixepoch()
```
Rows: 0

Foreign Keys: 1
  - updated_by → user.id

Indexes: 3
  - page_metadata_route_unique (unique: yes)
  - sqlite_autoindex_page_metadata_2 (unique: yes)
  - sqlite_autoindex_page_metadata_1 (unique: yes)


### Table: problem_diagnosis_repair_cycle
Colonnes: 19

```
id: TEXT NOT NULL PRIMARY KEY
incident_id: TEXT NOT NULL
tech_id: TEXT NOT NULL
problem_number: INTEGER NOT NULL
problem_description: TEXT NOT NULL
problem_status: TEXT NOT NULL DEFAULT 'identified'
current_cycle_number: INTEGER NOT NULL DEFAULT 1
last_diagnosis_video_url: TEXT
last_diagnosis_at: INTEGER
last_hypothesis: TEXT
last_repair_video_url: TEXT
last_repair_at: INTEGER
last_repair_action: TEXT
problem_resolved: INTEGER NOT NULL DEFAULT false
resolution_photo_urls: TEXT
total_cycles: INTEGER NOT NULL DEFAULT 0
total_duration_minutes: INTEGER NOT NULL DEFAULT 0
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
resolvedAt: INTEGER
```
Rows: 0

Foreign Keys: 2
  - tech_id → user.id
  - incident_id → incident.id

Indexes: 1
  - sqlite_autoindex_problem_diagnosis_repair_cycle_1 (unique: yes)


### Table: punch_clock_event
Colonnes: 17

```
id: TEXT NOT NULL PRIMARY KEY
incident_id: TEXT NOT NULL
tech_id: TEXT NOT NULL
punch_type: TEXT NOT NULL
start_time: INTEGER NOT NULL
end_time: INTEGER
start_gps_lat: REAL
start_gps_lng: REAL
end_gps_lat: REAL
end_gps_lng: REAL
km_traveled: REAL
duration_minutes: INTEGER
billable: INTEGER NOT NULL DEFAULT true
reason: TEXT
approved_by: TEXT
metadata: TEXT
optimistic: INTEGER NOT NULL DEFAULT false
```
Rows: 0

Foreign Keys: 3
  - approved_by → user.id
  - tech_id → user.id
  - incident_id → incident.id

Indexes: 1
  - sqlite_autoindex_punch_clock_event_1 (unique: yes)


### Table: quickbooks_mapping
Colonnes: 12

```
id: TEXT PRIMARY KEY
mad_entity_type: TEXT NOT NULL
mad_entity_id: TEXT NOT NULL
qb_entity_id: TEXT NOT NULL
qb_sync_token: TEXT
last_synced_at: INTEGER NOT NULL DEFAULT unixepoch()
sync_status: TEXT NOT NULL DEFAULT 'pending'
sync_error: TEXT
created_at: INTEGER NOT NULL DEFAULT unixepoch()
updated_at: INTEGER NOT NULL DEFAULT unixepoch()
createdAt: INTEGER
updatedAt: INTEGER
```
Rows: 0

Indexes: 1
  - sqlite_autoindex_quickbooks_mapping_1 (unique: yes)


### Table: responsibility_chain
Colonnes: 17

```
id: TEXT NOT NULL PRIMARY KEY
incident_id: TEXT NOT NULL
current_holder: TEXT NOT NULL
current_holder_role: TEXT NOT NULL
stage: TEXT NOT NULL
received_at: INTEGER NOT NULL DEFAULT unixepoch()
expected_handoff_minutes: INTEGER NOT NULL
overdue_at: INTEGER NOT NULL
is_overdue: INTEGER NOT NULL DEFAULT false
handoff_at: INTEGER
handoff_to_user_id: TEXT
escalated: INTEGER NOT NULL DEFAULT false
escalation_reason: TEXT
escalation_video_url: TEXT
previous_holder: TEXT
previous_holder_duration_minutes: INTEGER
updatedAt: INTEGER NOT NULL DEFAULT unixepoch()
```
Rows: 3

Foreign Keys: 4
  - previous_holder → user.id
  - handoff_to_user_id → user.id
  - current_holder → user.id
  - incident_id → incident.id

Indexes: 1
  - sqlite_autoindex_responsibility_chain_1 (unique: yes)


### Table: service_point
Colonnes: 10

```
id: TEXT NOT NULL PRIMARY KEY
name: TEXT NOT NULL
address: TEXT NOT NULL
lat: REAL NOT NULL
lng: REAL NOT NULL
geofence_radius_meters: INTEGER NOT NULL DEFAULT 250
active: INTEGER NOT NULL DEFAULT true
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
updatedAt: INTEGER NOT NULL DEFAULT unixepoch()
branch_id: TEXT
```
Rows: 11

Indexes: 1
  - sqlite_autoindex_service_point_1 (unique: yes)


### Table: session
Colonnes: 8

```
id: TEXT NOT NULL PRIMARY KEY
expiresAt: INTEGER NOT NULL
token: TEXT NOT NULL
ipAddress: TEXT
userAgent: TEXT
userId: TEXT NOT NULL
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
updatedAt: INTEGER NOT NULL DEFAULT unixepoch()
```
Rows: 36

Foreign Keys: 1
  - userId → user.id

Indexes: 2
  - session_token_unique (unique: yes)
  - sqlite_autoindex_session_1 (unique: yes)


### Table: staff_shift
Colonnes: 11

```
id: TEXT NOT NULL PRIMARY KEY
branch_id: TEXT
user_id: TEXT
role: TEXT NOT NULL
shift_type: TEXT
start_time: INTEGER NOT NULL
end_time: INTEGER NOT NULL
timezone: TEXT NOT NULL DEFAULT 'America/Montreal'
notes: TEXT
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
updatedAt: INTEGER NOT NULL DEFAULT unixepoch()
```
Rows: 1

Foreign Keys: 2
  - user_id → user.id
  - branch_id → branch.id

Indexes: 1
  - sqlite_autoindex_staff_shift_1 (unique: yes)


### Table: user
Colonnes: 13

```
id: TEXT NOT NULL PRIMARY KEY
name: TEXT NOT NULL
email: TEXT NOT NULL
emailVerified: INTEGER NOT NULL DEFAULT false
image: TEXT
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
updatedAt: INTEGER NOT NULL DEFAULT unixepoch()
role: TEXT NOT NULL DEFAULT 'tech'
phone: TEXT
active: INTEGER NOT NULL DEFAULT true
banned: INTEGER NOT NULL DEFAULT false
branch_id: TEXT
deleted_at: INTEGER
```
Rows: 4

Indexes: 2
  - user_email_unique (unique: yes)
  - sqlite_autoindex_user_1 (unique: yes)


### Table: verification
Colonnes: 5

```
id: TEXT NOT NULL PRIMARY KEY
identifier: TEXT NOT NULL
value: TEXT NOT NULL
expiresAt: INTEGER NOT NULL
createdAt: INTEGER NOT NULL DEFAULT unixepoch()
```
Rows: 0

Indexes: 1
  - sqlite_autoindex_verification_1 (unique: yes)
