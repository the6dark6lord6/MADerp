# API Endpoints - Phase 2

Documentation complète des endpoints API pour geofencing, GPS et state machine.

---

## 📡 GPS Tracking

### POST /api/gps/track

Reçoit et traite les positions GPS du tech.

**Request**:
```json
{
  "incidentId": "inc_123",
  "techId": "tech_456",
  "readings": [
    {
      "lat": 48.071634,
      "lng": -77.382723,
      "accuracyMeters": 10,
      "source": "vehicle",
      "timestamp": "2025-11-10T14:30:00Z",
      "speedKmh": 80,
      "headingDegrees": 45
    },
    {
      "lat": 48.071700,
      "lng": -77.382800,
      "accuracyMeters": 15,
      "source": "starlink",
      "timestamp": "2025-11-10T14:30:00Z",
      "speedKmh": 82
    }
  ]
}
```

**Response** (200):
```json
{
  "success": true,
  "trackingPoint": {
    "id": "gps_789",
    "lat": 48.071667,
    "lng": 77.382761,
    "timestamp": "2025-11-10T14:30:01Z",
    "conflict": false
  },
  "geofenceEvents": [
    {
      "id": "gfe_001",
      "geofenceId": "incident_inc_123",
      "eventType": "enter",
      "timestamp": "2025-11-10T14:30:01Z",
      "distanceFromCenter": 65
    }
  ]
}
```

**Actions**:
- Consolide les lectures GPS (voting logic 4 sources)
- Sauvegarde dans `gps_tracking_point`
- Vérifie geofences actifs
- Détecte transitions enter/exit
- Sauvegarde `geofence_event` si transition
- Retourne events détectés

---

## 🎯 State Machine

### POST /api/intervention/[id]/transition

Exécute une transition state machine.

**Request**:
```json
{
  "transition": "ARRIVE",
  "payload": {
    "arrivalDocMinutes": 15,
    "toleranceMinutes": 5
  },
  "userId": "tech_456"
}
```

**Transitions disponibles**:
- `ACCEPT` / `START_TRAVEL_TO_SITE` - Assignation & départ
- `ARRIVE_AT_SITE` - Geofence enter (début Phase 1)
- `COMPLETE_ASSESSMENT` - Soumission photos arrivée
- `START_POOL` - Démarre automatiquement le pool diagnostic/réparation
- `SWITCH_MODE` - Diagnostic ↔ Réparation
- `PAUSE_POOL` / `RESUME_POOL` - Appel aviseur/répartiteur / reprise
- `SOLUTION_FOUND` - Passe à la finalisation
- `COMPLETE_DIAGNOSTIC` / `COMPLETE_REPAIR` - Soumission livrables diagnostic/réparation
- `COMPLETE_FINALIZATION` - Photos + rapport final
- `START_TRAVEL_TO_BASE` / `ARRIVE_AT_BASE` - Retour & clôture
- `REQUEST_EXTENSION` - Demande prolongation

**Response** (200):
```json
{
  "success": true,
  "state": "ARRIVED",
  "context": {
    "incidentId": "inc_123",
    "state": "ARRIVED",
    "arrivalTime": "2025-11-10T14:30:00Z",
    "arrivalDeadline": "2025-11-10T14:50:00Z",
    "deliverablesSubmitted": {
      "phase1": false,
      "poolVideo": false,
      "phase4": false
    }
  },
  "warnings": []
}
```

**Response** (400 - Failed):
```json
{
  "error": "Transition failed",
  "errors": [
    "Phase 1 deliverables not submitted"
  ],
  "currentState": "ARRIVED"
}
```

**Actions**:
- Valide la transition
- Exécute state machine
- Met à jour `incident.stateContext`
- Crée `incident_event` (audit trail)
- Crée `punch_clock_event` si applicable

---

### GET /api/intervention/[id]/state

Récupère l'état actuel de l'intervention.

**Response** (200):
```json
{
  "success": true,
  "state": "POOL_ACTIVE",
  "context": {
    "incidentId": "inc_123",
    "state": "POOL_ACTIVE",
    "poolMode": "diagnostic",
    "poolStartTime": "2025-11-10T14:50:00Z",
    "poolTotalMinutes": 90,
    "poolUsedMinutes": 45,
    "currentIterationNumber": 2,
    "deliverablesSubmitted": {
      "phase1": true,
      "poolVideo": true,
      "phase4": false
    }
  },
  "poolProgress": 50.0,
  "currentPrompt": "50%",
  "timeRemaining": {
    "arrival": null,
    "pool": 45
  }
}
```

**Utilisation**:
- UI mobile pour afficher état actuel
- Déterminer quel prompt afficher
- Calculer temps restants
- Afficher progression pool

---

## 🔄 Itérations Diagnostic-Réparation

### POST /api/intervention/[id]/iteration

Soumet une itération hypothèse-test.

**Request**:
```json
{
  "techId": "tech_456",
  "iterationNumber": 1,
  "hypothesis": "Alternateur défectueux",
  "hypothesisVideoUrl": "https://storage.example.com/video1.mp4",
  "hypothesisPhotoUrls": ["photo1.jpg", "photo2.jpg"],
  "mode": "diagnostic",
  "testDescription": null,
  "testOutcome": "in_progress",
  "durationMinutes": 10
}
```

**Champs**:
- `mode`: "diagnostic" ou "repair"
- `testOutcome`: "in_progress", "failed", ou "success"
- `hypothesisVideoUrl`: URL vidéo explicatif (optionnel)
- `hypothesisPhotoUrls`: Array de URLs photos (optionnel)

**Response** (200):
```json
{
  "success": true,
  "iteration": {
    "id": "iter_001",
    "iterationNumber": 1,
    "hypothesis": "Alternateur défectueux",
    "mode": "diagnostic",
    "testOutcome": "in_progress",
    "createdAt": "2025-11-10T14:50:00Z"
  }
}
```

**Actions**:
- Sauvegarde dans `diagnostic_repair_iteration`
- Crée `incident_event`
- Si vidéo: met à jour `stateContext.deliverablesSubmitted.poolVideo`

---

### GET /api/intervention/[id]/iteration

Récupère toutes les itérations d'une intervention.

**Response** (200):
```json
{
  "success": true,
  "iterations": [
    {
      "id": "iter_001",
      "iterationNumber": 1,
      "hypothesis": "Alternateur défectueux",
      "mode": "diagnostic",
      "testOutcome": "failed",
      "testDescription": "Remplacement alternateur OEM #12345",
      "durationMinutes": 30,
      "hypothesisVideoUrl": "https://storage.example.com/video1.mp4",
      "hypothesisPhotoUrls": ["photo1.jpg", "photo2.jpg"],
      "createdAt": "2025-11-10T14:50:00Z"
    },
    {
      "id": "iter_002",
      "iterationNumber": 2,
      "hypothesis": "Courroie usée",
      "mode": "diagnostic",
      "testOutcome": "failed",
      "testDescription": "Remplacement courroie",
      "durationMinutes": 20,
      "hypothesisVideoUrl": null,
      "hypothesisPhotoUrls": ["photo3.jpg"],
      "createdAt": "2025-11-10T15:20:00Z"
    },
    {
      "id": "iter_003",
      "iterationNumber": 3,
      "hypothesis": "Régulateur de tension",
      "mode": "repair",
      "testOutcome": "success",
      "testDescription": "Remplacement régulateur",
      "durationMinutes": 40,
      "hypothesisVideoUrl": "https://storage.example.com/video2.mp4",
      "hypothesisPhotoUrls": ["photo4.jpg", "photo5.jpg"],
      "createdAt": "2025-11-10T15:40:00Z"
    }
  ]
}
```

**Utilisation**:
- Afficher historique complet
- Timeline intervention
- Audit trail pour management
- Base de connaissances (patterns d'échecs)

---

## 🛠️ Admin - Timing Config

### GET /api/admin/intervention-config

Retourne l'ensemble des configurations (globales + spécifiques à un type d'intervention).  
**Auth**: `admin` ou `superadmin`.

```json
{
  "success": true,
  "configs": [
    {
      "id": "cfg_global",
      "interventionTypeId": null,
      "poolTotalMinutes": 90,
      "diagnosticMinutes": 30,
      "diagnosticToleranceMinutes": 10,
      "repairMinutes": 45,
      "repairToleranceMinutes": 15,
      "finalizationMinutes": 15
    }
  ]
}
```

### POST /api/admin/intervention-config

Crée/mettre à jour une config.  
Omettre `interventionTypeId` pour régler la valeur globale par défaut.

```json
{
  "interventionTypeId": "type_motor",
  "poolTotalMinutes": 120,
  "diagnosticMinutes": 45,
  "diagnosticToleranceMinutes": 15,
  "repairMinutes": 240,
  "repairToleranceMinutes": 30,
  "finalizationMinutes": 20
}
```

Le backend applique automatiquement ces valeurs lors des transitions (`START_POOL`, `COMPLETE_REPAIR`, etc.).

---

## 🧪 Testing

### Script de Test

**Fichier**: `scripts/test-api-endpoints.ts`

**Usage**:
```bash
# Terminal 1: Démarrer le serveur dev
npm run dev

# Terminal 2: Exécuter les tests
npx tsx scripts/test-api-endpoints.ts
```

**Ce qui est testé**:
- POST /api/gps/track
- POST /api/intervention/[id]/transition
- POST /api/intervention/[id]/iteration
- GET /api/intervention/[id]/iteration
- GET /api/intervention/[id]/state

### Test Manuel avec cURL

**GPS Tracking**:
```bash
curl -X POST http://localhost:3001/api/gps/track \
  -H "Content-Type: application/json" \
  -d '{
    "incidentId": "inc_test",
    "techId": "tech_001",
    "readings": [{
      "lat": 48.071634,
      "lng": -77.382723,
      "accuracyMeters": 10,
      "source": "vehicle",
      "timestamp": "'$(date -u +%Y-%m-%dT%H:%M:%SZ)'"
    }]
  }'
```

**State Transition**:
```bash
curl -X POST http://localhost:3001/api/intervention/inc_test/transition \
  -H "Content-Type: application/json" \
  -d '{
    "transition": "ARRIVE",
    "payload": {"arrivalDocMinutes": 15},
    "userId": "tech_001"
  }'
```

**Submit Iteration**:
```bash
curl -X POST http://localhost:3001/api/intervention/inc_test/iteration \
  -H "Content-Type: application/json" \
  -d '{
    "techId": "tech_001",
    "iterationNumber": 1,
    "hypothesis": "Test hypothesis",
    "mode": "diagnostic",
    "testOutcome": "in_progress",
    "durationMinutes": 10
  }'
```

---

## 🔐 Authentification

**TODO**: Ajouter authentification avec Better Auth

Tous les endpoints devraient vérifier:
- Session active
- Rôle approprié (tech pour GPS/iterations, dispatcher pour assignation, etc.)

**Header attendu** (à implémenter):
```
Authorization: Bearer <session_token>
```

---

## 📊 Error Codes

| Code | Signification | Action |
|------|---------------|--------|
| 200 | Success | Requête traitée |
| 400 | Bad Request | Vérifier payload |
| 401 | Unauthorized | Login requis |
| 403 | Forbidden | Rôle insuffisant |
| 404 | Not Found | Incident inexistant |
| 500 | Server Error | Retry + check logs |

---

## 🚀 Prochaines Étapes

### Endpoints Additionnels à Créer

1. **POST /api/intervention** - Créer nouvelle intervention
2. **POST /api/deliverable/upload** - Upload photo/vidéo
3. **POST /api/intervention/[id]/pause** - Pause pool (appel aviseur)
4. **POST /api/intervention/[id]/extend** - Demande prolongation
5. **GET /api/tech/[id]/active-intervention** - Intervention active du tech
6. **GET /api/geofence/active** - Geofences actifs

### React Hooks à Créer

- `useInterventionState` - Manage state + transitions
- `useGPSTracking` - Auto-track position
- `useGeofenceDetection` - Detect enter/exit
- `usePoolTimer` - Timer avec prompts

---

**Status**: Phase 2 API Endpoints - ✅ COMPLÉTÉ

Tous les endpoints core sont implémentés et testables!
