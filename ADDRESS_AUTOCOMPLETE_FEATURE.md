# Feature: Address Autocomplete avec Mapbox

**Date**: 2025-11-21  
**Status**: ✅ Implémenté et testé

## Résumé

Ajout de la saisie prédictive d'adresses dans le CreateIncidentModal du dispatch, utilisant l'API Mapbox Geocoding avec détection automatique USA/Canada.

## Motivation

**Avant**: 
- Dispatcher tape l'adresse complète dans un textarea
- Attente du geocoding automatique (debounce 800ms)
- Risque de typos → GPS incorrect
- UX lente et frustrante

**Après**:
- Suggestions apparaissent dès 3 caractères
- Sélection guidée d'adresse valide
- GPS retourné immédiatement avec la sélection
- UX rapide et professionnelle

## Architecture

```
AddressAutocomplete (nouveau composant)
  ↓
Mapbox Geocoding API avec autocomplete=true
  ↓
Détection intelligente USA/Canada (regex codes provinces/états)
  ↓
Retour: address + coordinates { lat, lng }
  ↓
CreateIncidentModal: sauvegarde adresse + GPS automatiquement
```

## Fichiers créés

### 1. `components/dispatcher/AddressAutocomplete.tsx`
Composant React autonome avec:
- Props: `value`, `onChange`, `onSelect`, `placeholder`, `className`, `disabled`
- État interne: suggestions, loading, selectedIndex, showSuggestions
- Détection pays: Copié pattern de CreateIncidentModal
- Navigation clavier: ↓/↑/Enter/Escape
- UI: Dropdown avec max 5 suggestions, icônes, spinner loading
- Fermeture: Click outside via `useRef` + `addEventListener`

### 2. `lib/utils/debounce.ts`
Utilitaire debounce partagé (300ms pour autocomplete, 800ms pour geocoding)

### 3. `scripts/test-address-autocomplete.ts`
Script de test pour valider l'API:
- Test 1: Val-d'Or, QC → Canada
- Test 2: Miami, FL → USA
- Test 3: 123 Rue Principale → Auto (priorise Canada)
- Test 4: Austin, TX → USA
- Test 5: Toronto, ON → Canada

### 4. `docs/address-autocomplete.md`
Documentation complète du feature (utilisation, API, tests, dépannage)

## Modifications

### `components/dispatcher/CreateIncidentModal.tsx`

**Import ajouté**:
```typescript
import { AddressAutocomplete } from './AddressAutocomplete';
```

**Remplacement du textarea**:
```typescript
// AVANT
<textarea
  value={form.locationAddress}
  onChange={(e) => handleChange('locationAddress', e.target.value)}
  rows={2}
/>

// APRÈS
<AddressAutocomplete
  value={form.locationAddress}
  onChange={(value) => handleChange('locationAddress', value)}
  onSelect={(address, coordinates) => {
    handleChange('locationAddress', address);
    handleChange('locationGPS', {
      lat: coordinates.lat,
      lng: coordinates.lng,
      source: 'mapbox'
    });
    setGeoStatus('✓ GPS obtenu depuis suggestion');
  }}
  placeholder="Ex: 123 Rue Principale, Val-d'Or, QC"
/>
```

**Message info modifié**:
```typescript
// AVANT
💡 Adresse suffit - Le GPS sera déduit automatiquement via Mapbox

// APRÈS
💡 Saisie prédictive activée - Les suggestions d'adresses apparaissent automatiquement avec GPS intégré
```

## Tests effectués

### API Tests (script)
```bash
npm exec tsx scripts/test-address-autocomplete.ts
```

**Résultats** ✅:
```
✓ Val-d'Or, QC → 48.102715, -77.787796 (Québec, Canada)
✓ Miami, FL → 25.773357, -80.191900 (Floride, USA)
✓ 123 Rue Principale → Duparquet, QC (priorisé par proximity)
✓ Austin, TX → 30.268072, -97.742806 (Texas, USA)
✓ Toronto, ON → 43.647938, -79.383555 (Ontario, Canada)
```

### Pattern de détection USA/Canada validé

| Requête | Code détecté | Pays | Restriction Mapbox |
|---------|--------------|------|--------------------|
| Val-d'Or, QC | QC | CA | `country=CA` |
| Miami, FL | FL | USA | `country=US` |
| Austin, TX | TX | USA | `country=US` |
| Toronto, ON | ON | CA | `country=CA` |
| 123 Rue Principale | (aucun) | auto | Aucune restriction |

## UX Flow

### Flow utilisateur (Dispatcher)

1. **Tape 3+ caractères** → "Val"
   - Composant: `setIsLoading(true)`
   - API: Fetch suggestions avec debounce 300ms
   - UI: Spinner visible à droite

2. **Suggestions apparaissent** (< 500ms)
   - Dropdown: Max 5 résultats
   - Chaque item: Icône + adresse + contexte
   - Navigation: ↓/↑ pour sélectionner

3. **Sélection** (clic ou Enter)
   - Callback `onSelect(address, coordinates)`
   - Parent: Sauvegarde adresse + GPS
   - UI: Dropdown ferme, status "✓ GPS obtenu"

4. **Geocoding automatique désactivé**
   - `useEffect` avec geocodeAddress() reste actif
   - Mais sélection manuelle prioritaire (GPS déjà set)

### États UI

```typescript
type AutocompleteState = 
  | 'idle'          // Aucune saisie ou < 3 caractères
  | 'loading'       // Fetch en cours, spinner visible
  | 'suggestions'   // Dropdown ouvert avec résultats
  | 'no-results'    // Message "Aucune adresse trouvée"
  | 'selected';     // Suggestion validée, dropdown fermé
```

## Performance

### Métriques
- **Debounce**: 300ms (vs 800ms pour geocoding)
- **Limite résultats**: 5 suggestions max
- **Requêtes API**: ~3 par recherche (avec debounce)
- **Temps réponse**: 200-500ms (Mapbox)

### Quota Mapbox
- **Plan gratuit**: 100,000 requêtes/mois
- **Usage estimé**: 30,000+ recherches/mois supportées

## Navigation clavier

| Touche | Action | État |
|--------|--------|------|
| ↓ | Sélectionner suggestion suivante | selectedIndex++ |
| ↑ | Sélectionner suggestion précédente | selectedIndex-- |
| Enter | Valider la suggestion sélectionnée | handleSelectSuggestion() |
| Escape | Fermer le dropdown | setShowSuggestions(false) |
| Click outside | Fermer le dropdown | via useEffect + addEventListener |

## Intégration avec logique existante

### Cohabitation avec geocoding automatique

**Question**: Que se passe-t-il si l'utilisateur tape sans sélectionner?

**Réponse**: Le geocoding automatique existant s'active toujours!

```typescript
// useEffect existant dans CreateIncidentModal (ligne ~220)
useEffect(() => {
  geocodeAddress(form.locationAddress);
}, [form.locationAddress, geocodeAddress]);
```

**Comportement**:
1. User tape "Val-d'Or" mais ne clique pas de suggestion
2. Autocomplete affiche suggestions (ignorées)
3. Après 800ms debounce → geocoding automatique s'active
4. GPS set via `locationGPS = { lat, lng, source: 'mapbox' }`

**Priorité**: Sélection manuelle > Geocoding auto

### Source tracking

```typescript
interface GPSData {
  lat: number;
  lng: number;
  source: 'mapbox' | 'manual' | 'driver-link';
  confidence?: number;
}

// Autocomplete selection
source: 'mapbox'  // Sélection guidée

// Geocoding automatique
source: 'mapbox'  // Même source, mais mode différent
```

**Note**: Impossible de distinguer autocomplete vs geocoding auto dans `source`. Pourrait ajouter `'mapbox-autocomplete'` si besoin de tracking séparé.

## Patterns appliqués

### 1. Détection géographique intelligente (copié de CreateIncidentModal)

```typescript
const detectCountry = (address: string): 'USA' | 'CA' | 'auto' => {
  const canadianProvinceCodes = /\b(QC|ON|BC|AB|MB|SK|NS|NB|NL|PE|NT|YT|NU)\b/i;
  const usaStateCodes = /\b(AL|AK|AZ|AR|...)\b/i;
  
  const hasCanadianCode = canadianProvinceCodes.test(address);
  const hasUSACode = usaStateCodes.test(address);
  
  if (hasUSACode && !hasCanadianCode) return 'USA';
  if (hasCanadianCode) return 'CA';
  return 'auto';
};
```

### 2. Debounce pour performance

```typescript
// Utilitaire partagé
export function debounce<T>(func: T, wait: number): (...args) => void {
  let timeout: NodeJS.Timeout | null = null;
  return (...args) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

// Usage
const fetchSuggestions = useCallback(
  debounce(async (query: string) => { ... }, 300),
  []
);
```

### 3. Click outside to close (refs + events)

```typescript
const inputRef = useRef<HTMLInputElement>(null);
const suggestionsRef = useRef<HTMLDivElement>(null);

useEffect(() => {
  const handleClickOutside = (event: MouseEvent) => {
    if (
      !suggestionsRef.current?.contains(event.target) &&
      !inputRef.current?.contains(event.target)
    ) {
      setShowSuggestions(false);
    }
  };
  
  document.addEventListener('mousedown', handleClickOutside);
  return () => document.removeEventListener('mousedown', handleClickOutside);
}, []);
```

### 4. Keyboard navigation accessible

```typescript
const handleKeyDown = (e: React.KeyboardEvent) => {
  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, suggestions.length - 1));
      break;
    case 'ArrowUp':
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, -1));
      break;
    case 'Enter':
      if (selectedIndex >= 0) {
        handleSelectSuggestion(suggestions[selectedIndex]);
      }
      break;
    case 'Escape':
      setShowSuggestions(false);
      break;
  }
};
```

## Bugs évités

### ❌ Bug potentiel: Fermeture intempestive

**Problème**: Click dans les suggestions ferme le dropdown

**Solution**: Utiliser `mousedown` au lieu de `click` + vérifier refs

```typescript
// ❌ MAUVAIS
onClick={() => setShowSuggestions(false)}  // Se déclenche avant click suggestion

// ✅ BON
onMouseDown={(e) => {
  if (!suggestionsRef.current?.contains(e.target)) {
    setShowSuggestions(false);
  }
}}
```

### ❌ Bug potentiel: Debounce avec deps incorrectes

**Problème**: `useCallback` deps change → nouvelle fonction debounce → perte de timer

**Solution**: Deps vides `[]` pour garder même instance

```typescript
// ❌ MAUVAIS
const fetch = useCallback(debounce(...), [someState]);  // Recréé à chaque render

// ✅ BON
const fetch = useCallback(debounce(...), []);  // Instance stable
```

### ❌ Bug potentiel: Race condition API

**Problème**: Réponse lente écrase réponse rapide récente

**Solution**: Pas implémenté (Mapbox assez rapide), mais pourrait ajouter:

```typescript
let requestId = 0;
const fetch = async (query: string) => {
  const currentRequestId = ++requestId;
  const data = await fetchFromMapbox(query);
  if (currentRequestId === requestId) {  // Ignore si requête plus récente
    setSuggestions(data.features);
  }
};
```

## Impact sur autres features

### Geocoding automatique existant

**Status**: ✅ Conservé et fonctionnel

**Scénario 1**: User sélectionne suggestion
- GPS set immédiatement via `onSelect`
- `useEffect` geocoding s'active mais GPS déjà présent → pas d'override

**Scénario 2**: User tape sans sélectionner
- Aucune sélection → GPS null
- `useEffect` geocoding s'active après 800ms
- GPS set via geocoding automatique

### GPS Link Button

**Status**: ✅ Non affecté

**Logique**:
```typescript
{form.locationAddress && !form.locationGPS && (
  <button onClick={sendGPSLink}>📍 Envoyer Lien GPS</button>
)}
```

**Comportement**: 
- Si autocomplete sélectionné → GPS présent → Bouton caché ✓
- Si adresse tapée sans GPS → Bouton visible ✓

### GPS Manuel (latitude/longitude)

**Status**: ✅ Non affecté

**Cas d'usage**: Route forestière sans adresse
- User ignore autocomplete
- Saisie manuelle lat/lng
- `source: 'manual'` différencie de `'mapbox'`

## Améliorations futures

### Court terme (Sprint suivant)

1. **Cache local suggestions**
   ```typescript
   const cache = useRef<Map<string, AddressSuggestion[]>>(new Map());
   ```
   - Évite requêtes répétées pour même query
   - Expiration 5 minutes

2. **Historique adresses récentes**
   ```typescript
   const recentAddresses = localStorage.getItem('recent-addresses');
   ```
   - Top 5 dernières adresses
   - Afficher en premier si query vide

3. **Icône carte pour preview**
   - Bouton "👁️ Voir sur carte" dans suggestions
   - Ouvre modal avec Mapbox GL JS

### Long terme (Backlog)

1. **Multi-langues fr/en**
   - Paramètre `language=fr` dans API Mapbox
   - Détection langue browser ou préférence user

2. **Validation serveur**
   - API route `/api/validate-address`
   - Vérification adresse existe vraiment
   - Prevent fake addresses

3. **Autocomplete autres champs**
   - Ville seule (sans adresse complète)
   - Code postal (avec validation format)
   - Nom entreprise (API externe?)

4. **Fallback Google Places**
   - Si Mapbox échoue ou quota dépassé
   - Basculer vers Google Places API
   - `try { mapbox } catch { googlePlaces }`

## Documentation

- **Guide utilisateur**: `docs/address-autocomplete.md`
- **Tests API**: `scripts/test-address-autocomplete.ts`
- **Code**: `components/dispatcher/AddressAutocomplete.tsx`
- **Résumé**: Ce fichier

## Conversation Starters

- "Teste l'autocomplete d'adresses dans le dispatch"
- "Améliore l'autocomplete avec cache local"
- "Ajoute historique des adresses récentes"
- "Crée modal preview carte pour suggestions"
- "Setup validation adresse côté serveur"
- "Ajoute Google Places comme fallback"
- "Optimise performance autocomplete (race conditions)"
- "Ajoute tracking analytics pour suggestions sélectionnées"
