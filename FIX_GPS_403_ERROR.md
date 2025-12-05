# 🔧 Fix Erreur GPS 403 Forbidden

**Erreur**: `Failed to send GPS: 403`  
**Localisation**: `lib\hooks\useGPSTracking.ts:96`

---

## 🔍 Diagnostic

### Cause Identifiée

L'API `/api/gps/track` vérifie que:
1. ✅ Le tech est connecté
2. ❌ **Le tech est assigné à l'incident** ← PROBLÈME ICI

**Code problématique** (`app/api/gps/track/route.ts` ligne 51):
```typescript
if (!incidentRecord.assignedTechId || incidentRecord.assignedTechId !== resolvedTechId) {
  return NextResponse.json(
    { error: 'Tech not assigned to incident' },
    { status: 403 }
  );
}
```

**Problème**: Le hook GPS démarre avant que le tech soit assigné!

---

## 🎯 Contexte

### 2 Types de GPS Différents

**1. GPS Incident Initial** (Dispatcher):
- Localisation du problème
- Fournie par dispatcher OU chauffeur
- Avant qu'un tech soit assigné
- Utilisée pour trouver tech le plus proche

**2. GPS Tracking Tech** (Tech en intervention):
- Position du tech en temps réel
- Pendant l'intervention
- Pour geofencing et km billable
- Nécessite tech assigné

**Confusion actuelle**: Le hook GPS tracking est utilisé pour les 2!

---

## ✅ Solution Recommandée

### Séparer les 2 Flows GPS

#### Flow 1: GPS Incident (Dispatcher/Chauffeur)

**Nouveau endpoint**: `/api/incidents/[id]/set-location`

**Usage**:
- Dispatcher entre adresse → Mapbox geocode → GPS
- Ou chauffeur clique lien → Partage position → GPS
- **Pas de tech assigné requis**

**API**:
```typescript
// POST /api/incidents/[id]/set-location
{
  locationAddress?: string,
  lat?: number,
  lng?: number,
  source: 'dispatcher' | 'driver-link' | 'mapbox'
}

// Auth: Dispatcher OU token GPS valide
// Pas besoin de tech assigné
```

#### Flow 2: GPS Tracking Tech (Existant)

**Endpoint existant**: `/api/gps/track`

**Usage**:
- Tech en intervention
- Track position temps réel
- **Requis: tech assigné**

**API**: Inchangée, garde la validation

---

## 🔧 Implémentation Fix

### Option A: Quick Fix (10 min)

**Désactiver GPS tracking jusqu'à assignment**:

Dans `components/intervention/InterventionView.tsx` ou composant tech:
```typescript
// Seulement activer GPS si tech assigné
const { position } = useGPSTracking({
  incidentId: incident.id,
  techId: session.user.id,
  enabled: incident.assignedTechId === session.user.id && incident.status === 'in_progress',
  // Pas avant!
});
```

**Avantage**: Simple, rapide  
**Inconvénient**: Pas de GPS pour dispatcher

---

### Option B: Proper Fix (30 min)

**Créer endpoint séparé pour incident GPS**:

**1. Nouveau endpoint** (`app/api/incidents/[id]/set-location/route.ts`):
```typescript
export async function POST(request: NextRequest, { params }) {
  const session = await requireSession(request);
  const { id: incidentId } = await params;
  const body = await request.json();
  
  // Auth: Dispatcher OU owner incident
  // PAS besoin de tech assigné
  
  await db.update(incident)
    .set({
      locationAddress: body.locationAddress,
      locationLat: body.lat,
      locationLng: body.lng,
    })
    .where(eq(incident.id, incidentId));
  
  return NextResponse.json({ success: true });
}
```

**2. Dans modal dispatch**:
```typescript
// Quand Mapbox trouve GPS
const updateIncidentLocation = async (lat, lng) => {
  await fetch(`/api/incidents/${draftId}/set-location`, {
    method: 'POST',
    body: JSON.stringify({
      locationAddress: form.locationAddress,
      lat,
      lng,
      source: 'mapbox'
    })
  });
};
```

**3. Page GPS chauffeur** (`/gps/[token]`):
```typescript
// Chauffeur partage position
const sharePosition = async (position) => {
  await fetch(`/api/gps/driver-share/${token}`, {
    method: 'POST',
    body: JSON.stringify({
      lat: position.coords.latitude,
      lng: position.coords.longitude,
    })
  });
};
```

---

### Option C: Hybrid (20 min)

**Garder GPS tracking tel quel, mais seulement pour tech assigné**:

**1. Modifier condition dans composant**:
```typescript
// N'activer GPS tracking que si assigné
const shouldTrackGPS = useMemo(() => {
  return (
    incident.assignedTechId === session.user.id &&
    ['assigned', 'in_progress'].includes(incident.status)
  );
}, [incident, session]);

const { position } = useGPSTracking({
  incidentId: incident.id,
  techId: session.user.id,
  enabled: shouldTrackGPS, // ← Condition stricte
  interval: 30000,
});
```

**2. Pour dispatcher/chauffeur GPS**:
- Utiliser endpoint séparé (Option B)
- OU stocker temporairement en localStorage
- OU inclure dans form submit seulement

---

## 💡 Recommandation

**Court terme (maintenant)**: Option A + C
- Désactiver GPS tracking si pas assigné
- GPS incident initial = form submit seulement

**Moyen terme (Phase 2)**: Option B
- Endpoint séparé `/api/incidents/[id]/set-location`
- Page GPS chauffeur `/gps/[token]`
- Flow propre et séparé

---

## 🚀 Fix Immédiat (Option A)

Trouver où `useGPSTracking` est utilisé et ajouter condition:

```bash
# Chercher utilisation du hook
grep -r "useGPSTracking" components/ app/
```

Puis ajouter:
```typescript
enabled: incident.assignedTechId === session.user.id && incident.status !== 'created'
```

---

## 📊 Flow Complet GPS

```
DISPATCHER
  ↓ Entre adresse
  ↓ Mapbox geocode → GPS déduit
  ↓ Sauvegarde dans form
  ↓ Publish incident avec GPS

OU

CHAUFFEUR
  ↓ Reçoit lien SMS
  ↓ Clique lien
  ↓ Partage position GPS
  ↓ GPS sauvegardé dans incident

PUIS

TECH ASSIGNÉ
  ↓ Accepte intervention
  ↓ GPS tracking démarre
  ↓ Position temps réel
  ↓ Geofencing actif
```

---

## ✅ Actions Requises

**Immédiat**:
1. Trouver où GPS tracking est activé
2. Ajouter condition `assignedTechId`
3. Tester modal dispatch sans erreur 403

**Phase 2**:
1. Créer endpoint `/api/incidents/[id]/set-location`
2. Créer page `/gps/[token]`
3. Intégrer dans flow

---

Veux-tu que j'applique le fix immédiat (Option A) maintenant?
