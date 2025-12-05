# React Hooks - Phase 2

Documentation des hooks React pour gérer les interventions.

---

## 🎯 Vue d'Ensemble

**5 Hooks créés**:
1. `useInterventionState` - State machine
2. `useGPSTracking` - GPS automatique
3. `usePoolTimer` - Timer pool avec prompts
4. `useIterations` - Gestion itérations
5. `useIntervention` - Hook composite (all-in-one)

---

## 🎣 useInterventionState

Gère l'état de l'intervention et les transitions state machine.

### Usage

```typescript
import { useInterventionState } from '@/lib/hooks/useInterventionState';

function MyComponent() {
  const {
    state,
    context,
    poolProgress,
    currentPrompt,
    timeRemaining,
    loading,
    error,
    executeTransition,
    refresh,
  } = useInterventionState('inc_123');

  // Execute transition
  const handleArrive = async () => {
    const result = await executeTransition('ARRIVE', {
      arrivalDocMinutes: 15,
      toleranceMinutes: 5,
    }, 'tech_456');
    
    if (result.success) {
      console.info('Transition succeeded!');
    }
  };

  return (
    <div>
      <p>State: {state}</p>
      <p>Progress: {poolProgress}%</p>
      <button onClick={handleArrive}>Arriver</button>
    </div>
  );
}
```

### API

**Returns**:
- `state`: État actuel ('TRAVELING' | 'ARRIVED' | 'POOL_ACTIVE' | 'FINALIZING' | 'COMPLETED')
- `context`: Contexte complet state machine
- `poolProgress`: Pourcentage pool (0-100)
- `currentPrompt`: Prompt à afficher ('none' | '50%' | '90%' | '100%')
- `timeRemaining`: Temps restants { arrival, pool }
- `loading`: Boolean
- `error`: String | null
- `executeTransition(transition, payload, userId)`: Execute transition
- `refresh()`: Force refresh state

**Auto-refresh**: Toutes les 30 secondes

---

## 📡 useGPSTracking

Track position GPS automatiquement et envoie au serveur.

### Usage

```typescript
import { useGPSTracking } from '@/lib/hooks/useGPSTracking';

function MyComponent() {
  const {
    position,
    error,
    tracking,
    startTracking,
    stopTracking,
    trackAndSend,
  } = useGPSTracking({
    incidentId: 'inc_123',
    techId: 'tech_456',
    enabled: true,
    interval: 30000, // 30s
    source: 'phone',
  });

  return (
    <div>
      {position && (
        <p>Position: {position.lat}, {position.lng}</p>
      )}
      <p>Tracking: {tracking ? 'ON' : 'OFF'}</p>
      <button onClick={trackAndSend}>Send Now</button>
    </div>
  );
}
```

### API

**Options**:
- `incidentId`: ID incident (required)
- `techId`: ID tech (required)
- `enabled`: Active/désactive tracking (required)
- `interval`: Intervalle en ms (default: 30000)
- `highAccuracy`: GPS haute précision (default: true)
- `source`: Source GPS ('vehicle' | 'starlink' | 'logbook' | 'phone')

**Returns**:
- `position`: Position actuelle { lat, lng, accuracy, timestamp }
- `error`: String | null
- `tracking`: Boolean - Tracking actif
- `startTracking()`: Démarre tracking
- `stopTracking()`: Arrête tracking
- `trackAndSend()`: Envoie position immédiatement

**Auto-start**: Démarre automatiquement si `enabled=true`

---

## ⏱️ usePoolTimer

Timer pour le pool diagnostic-réparation avec prompts automatiques.

### Usage

```typescript
import { usePoolTimer } from '@/lib/hooks/usePoolTimer';

function MyComponent() {
  const poolTimer = usePoolTimer({
    poolTotalMinutes: 90,
    poolStartTime: new Date('2025-11-10T14:30:00Z'),
    poolUsedMinutes: 0,
    poolPausedTime: null,
    onPrompt50: () => console.info('50%!'),
    onPrompt90: () => console.info('90%!'),
    onPrompt100: () => console.info('100%!'),
  });

  return (
    <div>
      <p>Elapsed: {poolTimer.elapsedFormatted}</p>
      <p>Remaining: {poolTimer.remainingFormatted}</p>
      <p>Progress: {poolTimer.progress}%</p>
      {poolTimer.isTimeExceeded && <p>Time exceeded!</p>}
    </div>
  );
}
```

### API

**Options**:
- `poolTotalMinutes`: Temps total pool (required)
- `poolStartTime`: Date début pool (required)
- `poolUsedMinutes`: Temps déjà utilisé (default: 0)
- `poolPausedTime`: Date pause (null si pas en pause)
- `onPrompt50()`: Callback à 50%
- `onPrompt90()`: Callback à 90%
- `onPrompt100()`: Callback à 100%

**Returns**:
- `elapsedMinutes`: Temps écoulé (number)
- `timeRemaining`: Temps restant (number)
- `progress`: Pourcentage 0-100
- `isPaused`: Boolean
- `isTimeExceeded`: Boolean
- `elapsedFormatted`: String "HH:MM:SS"
- `remainingFormatted`: String "HH:MM:SS"
- `currentPrompt`: 'none' | '50%' | '90%' | '100%'

**Update**: Toutes les secondes

---

## 🔄 useIterations

Gère les itérations diagnostic-réparation.

### Usage

```typescript
import { useIterations } from '@/lib/hooks/useIterations';

function MyComponent() {
  const {
    iterations,
    latestIteration,
    nextIterationNumber,
    count,
    outcomeCount,
    totalDuration,
    loading,
    error,
    submitIteration,
    refresh,
  } = useIterations('inc_123');

  const handleSubmit = async () => {
    const result = await submitIteration({
      techId: 'tech_456',
      iterationNumber: nextIterationNumber,
      hypothesis: 'Alternateur défectueux',
      mode: 'diagnostic',
      testOutcome: 'in_progress',
      durationMinutes: 10,
    });

    if (result.success) {
      console.info('Iteration submitted!');
    }
  };

  return (
    <div>
      <p>Iterations: {count}</p>
      <p>Success: {outcomeCount.success}</p>
      <p>Failed: {outcomeCount.failed}</p>
      <button onClick={handleSubmit}>Submit</button>
    </div>
  );
}
```

### API

**Returns**:
- `iterations`: Array de toutes les itérations
- `latestIteration`: Dernière itération | null
- `nextIterationNumber`: Prochain numéro (auto)
- `count`: Nombre total
- `outcomeCount`: { success, failed, inProgress }
- `totalDuration`: Durée totale en minutes
- `loading`: Boolean
- `error`: String | null
- `submitIteration(params)`: Soumet nouvelle itération
- `refresh()`: Force refresh

**Submit params**:
- `techId`: ID tech (required)
- `iterationNumber`: Numéro (required)
- `hypothesis`: Hypothèse (required)
- `mode`: 'diagnostic' | 'repair' (required)
- `hypothesisVideoUrl`: URL vidéo (optional)
- `hypothesisPhotoUrls`: Array URLs photos (optional)
- `testDescription`: Description test (optional)
- `testOutcome`: 'in_progress' | 'failed' | 'success' (default: 'in_progress')
- `durationMinutes`: Durée (optional)

---

## 🎯 useIntervention (Composite)

Hook "all-in-one" qui combine tous les autres hooks.

### Usage

```typescript
import { useIntervention } from '@/lib/hooks/useIntervention';

function InterventionPage() {
  const intervention = useIntervention({
    incidentId: 'inc_123',
    techId: 'tech_456',
    enableGPSTracking: true,
    gpsTrackingInterval: 30000,
  });

  // Tout est disponible!
  const {
    // State
    state,
    context,
    isActive,
    
    // State machine
    executeTransition,
    
    // GPS
    position,
    tracking,
    
    // Pool timer
    poolTimer,
    
    // Iterations
    iterations,
    nextIterationNumber,
    submitIteration,
    
    // Helpers
    canStartPool,
    canFinalize,
    canComplete,
    
    // Meta
    loading,
    error,
  } = intervention;

  return (
    <div>
      <p>State: {state}</p>
      {poolTimer && (
        <p>Pool: {poolTimer.elapsedFormatted} / {poolTimer.remainingFormatted}</p>
      )}
      {position && (
        <p>Position: {position.lat.toFixed(6)}, {position.lng.toFixed(6)}</p>
      )}
      <p>Iterations: {iterations.length}</p>
    </div>
  );
}
```

### API

**Options**:
- `incidentId`: ID incident (required)
- `techId`: ID tech (required)
- `enableGPSTracking`: Boolean (default: true)
- `gpsTrackingInterval`: ms (default: 30000)

**Returns**: Combine tous les hooks + helpers
- Tous les champs de `useInterventionState`
- Tous les champs de `useGPSTracking`
- `poolTimer`: Objet complet de `usePoolTimer`
- Tous les champs de `useIterations`
- `isActive`: Boolean - Intervention active?
- `canStartPool`: Boolean - Peut démarrer pool?
- `canFinalize`: Boolean - Peut finaliser?
- `canComplete`: Boolean - Peut compléter?

---

## 📦 Composant Exemple

### InterventionView

Composant complet utilisant `useIntervention`:

```typescript
import { InterventionView } from '@/components/intervention/InterventionView';

function Page() {
  return (
    <InterventionView 
      incidentId="inc_123" 
      techId="tech_456" 
    />
  );
}
```

**Fichier**: `components/intervention/InterventionView.tsx`

**Features**:
- Affiche état actuel
- GPS tracking status
- Pool timer avec progress bar
- Liste itérations avec stats
- Boutons actions contextuels

---

## 🎨 Patterns d'Utilisation

### Pattern 1: Page Tech Mobile

```typescript
'use client';

import { useIntervention } from '@/lib/hooks/useIntervention';

export default function TechInterventionPage({ 
  params 
}: { 
  params: { id: string } 
}) {
  const intervention = useIntervention({
    incidentId: params.id,
    techId: 'current_tech_id', // From auth session
    enableGPSTracking: true,
  });

  if (intervention.loading) return <LoadingSpinner />;
  if (intervention.error) return <ErrorMessage error={intervention.error} />;

  return (
    <div>
      {/* State-specific UI */}
      {intervention.state === 'TRAVELING' && <TravelingView {...intervention} />}
      {intervention.state === 'ARRIVED' && <ArrivedView {...intervention} />}
      {intervention.state === 'POOL_ACTIVE' && <PoolActiveView {...intervention} />}
      {intervention.state === 'FINALIZING' && <FinalizingView {...intervention} />}
      {intervention.state === 'COMPLETED' && <CompletedView {...intervention} />}
    </div>
  );
}
```

### Pattern 2: Dashboard Dispatcher

```typescript
'use client';

import { useInterventionState } from '@/lib/hooks/useInterventionState';

export default function DispatcherDashboard() {
  const [incidentIds, setIncidentIds] = useState<string[]>([]);

  return (
    <div className="grid grid-cols-3 gap-4">
      {incidentIds.map(id => (
        <InterventionCard key={id} incidentId={id} />
      ))}
    </div>
  );
}

function InterventionCard({ incidentId }: { incidentId: string }) {
  const { state, context, poolProgress, loading } = useInterventionState(incidentId);

  return (
    <div className="card">
      <h3>Intervention {incidentId}</h3>
      <p>État: {state}</p>
      {state === 'POOL_ACTIVE' && (
        <ProgressBar value={poolProgress} />
      )}
    </div>
  );
}
```

### Pattern 3: Standalone GPS Tracking

```typescript
'use client';

import { useGPSTracking } from '@/lib/hooks/useGPSTracking';

export default function GPSDebugView() {
  const gps = useGPSTracking({
    incidentId: 'test',
    techId: 'test',
    enabled: true,
    interval: 5000, // 5s for testing
  });

  return (
    <div>
      {gps.position && (
        <div>
          <p>Lat: {gps.position.lat}</p>
          <p>Lng: {gps.position.lng}</p>
          <p>Accuracy: {gps.position.accuracy}m</p>
          {gps.position.speed && (
            <p>Speed: {(gps.position.speed * 3.6).toFixed(1)} km/h</p>
          )}
        </div>
      )}
      <button onClick={gps.trackAndSend}>Send Now</button>
    </div>
  );
}
```

---

## 🔐 Authentification

**TODO**: Intégrer Better Auth pour obtenir techId/userId automatiquement

```typescript
import { useSession } from '@/lib/auth-client';

function MyComponent() {
  const { data: session } = useSession();
  const techId = session?.user?.id;

  const intervention = useIntervention({
    incidentId: 'inc_123',
    techId: techId!, // From session
  });
}
```

---

## 🧪 Testing

### Test Hook Isolated

```typescript
import { renderHook, waitFor } from '@testing-library/react';
import { useInterventionState } from '@/lib/hooks/useInterventionState';

test('loads intervention state', async () => {
  const { result } = renderHook(() => 
    useInterventionState('inc_test')
  );

  await waitFor(() => {
    expect(result.current.loading).toBe(false);
  });

  expect(result.current.state).toBe('TRAVELING');
});
```

---

## 📊 Performance

### Optimisations

**useInterventionState**:
- Auto-refresh: 30s (configurable)
- Cache: Utilise état local entre refreshes

**useGPSTracking**:
- Intervalle: 30s par défaut (ajustable)
- Batch: Peut envoyer plusieurs lectures ensemble

**usePoolTimer**:
- Update: 1s (nécessaire pour timer précis)
- Callbacks prompts: Appelés une seule fois

**useIterations**:
- Fetch: Une fois au mount + après submit
- Cache: Liste locale

---

**Status**: React Hooks Phase 2 - ✅ COMPLÉTÉ

Tous les hooks sont prêts pour l'UI!
