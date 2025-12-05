# Address Autocomplete - Mapbox Integration

## Vue d'ensemble

Composant React d'autocomplete d'adresses utilisant l'API Mapbox Geocoding avec détection automatique USA/Canada.

## Fonctionnalités

✅ **Suggestions en temps réel** - Apparaissent dès 3 caractères saisis  
✅ **Détection intelligente USA/Canada** - Reconnaît les codes d'états et provinces  
✅ **Coordonnées GPS automatiques** - Retournées avec chaque sélection  
✅ **Navigation clavier** - Flèches haut/bas, Enter, Escape  
✅ **Debounce 300ms** - Réduit les appels API  
✅ **Proximity biasing** - Priorise les résultats près d'Abitibi  

## Détection Pays

### Règles
- **Canada** : Détection codes provinces QC, ON, BC, AB, MB, SK, NS, NB, NL, PE, NT, YT, NU
- **USA** : Détection codes états (tous les 50 états)
- **Auto** : Pas de restriction pays si aucun code détecté

### Exemples

| Requête | Pays détecté | Restriction Mapbox |
|---------|--------------|-------------------|
| "Val-d'Or, QC" | CA | `country=CA` |
| "Miami, FL" | USA | `country=US` |
| "123 Rue Principale" | auto | Aucune (mondial) |
| "Austin, TX" | USA | `country=US` |
| "Toronto, ON" | CA | `country=CA` |

## Utilisation

### Import

```typescript
import { AddressAutocomplete } from '@/components/dispatcher/AddressAutocomplete';
```

### Props

```typescript
interface AddressAutocompleteProps {
  value: string;                    // Valeur actuelle du champ
  onChange: (value: string) => void; // Callback quand le texte change
  onSelect: (                        // Callback quand une suggestion est sélectionnée
    address: string,
    coordinates: { lat: number; lng: number }
  ) => void;
  placeholder?: string;              // Texte placeholder (optionnel)
  className?: string;                // Classes CSS supplémentaires (optionnel)
  disabled?: boolean;                // Désactiver le champ (optionnel)
}
```

### Exemple basique

```typescript
const [address, setAddress] = useState('');
const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

<AddressAutocomplete
  value={address}
  onChange={setAddress}
  onSelect={(address, coordinates) => {
    console.log('Sélectionné:', { address, coordinates });
    setAddress(address);
    setCoords(coordinates);
  }}
  placeholder="Ex: 123 Rue Principale, Val-d'Or, QC"
/>
```

### Exemple avec état complexe (modal)

```typescript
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

## Navigation clavier

| Touche | Action |
|--------|--------|
| ↓ (Flèche bas) | Sélectionner suggestion suivante |
| ↑ (Flèche haut) | Sélectionner suggestion précédente |
| Enter | Valider la suggestion sélectionnée |
| Escape | Fermer le menu des suggestions |
| Clic extérieur | Fermer le menu des suggestions |

## UI/UX

### États visuels

1. **Idle** - Champ normal, pas de suggestions
2. **Loading** - Spinner animé à droite pendant recherche
3. **Suggestions** - Dropdown avec max 5 résultats
4. **No results** - Message "Aucune adresse trouvée"
5. **Selected** - Suggestion surlignée en bleu clair

### Affichage des suggestions

Chaque suggestion affiche:
- 🏠 **Icône** - Bâtiment (place) ou pin (address)
- **Ligne 1** - Nom principal (numéro + rue ou ville)
- **Ligne 2** - Contexte (ville, province/état, pays)
- **GPS** - Coordonnées retournées au parent

## Performance

### Optimisations

- ✅ **Debounce 300ms** - Évite trop d'appels API
- ✅ **Limit 5** - Max 5 suggestions retournées
- ✅ **Proximity** - Priorise Abitibi (-79.0219, 48.2426)
- ✅ **Types filter** - `address,place` seulement
- ✅ **Autocomplete mode** - Suggestions partielles activées

### Quota Mapbox

- **Plan gratuit** : 100,000 requêtes/mois
- **Avec debounce** : ~3 requêtes par recherche moyenne
- **Estimation** : Supporte 30,000+ recherches/mois

## Tests

### Script de test

```bash
npm exec tsx scripts/test-address-autocomplete.ts
```

Tests inclus:
1. Val-d'Or, QC → Canada
2. Miami, FL → USA
3. 123 Rue Principale → Auto (Canada par proximité)
4. Austin, TX → USA
5. Toronto, ON → Canada

### Résultats attendus

```
✓ Val-d'Or, QC → 48.102715, -77.787796 (Québec)
✓ Miami, FL → 25.773357, -80.191900 (Floride)
✓ Austin, TX → 30.268072, -97.742806 (Texas)
✓ Toronto, ON → 43.647938, -79.383555 (Ontario)
```

## Architecture

### Fichiers

```
components/dispatcher/
  AddressAutocomplete.tsx    # Composant React
  CreateIncidentModal.tsx    # Utilise AddressAutocomplete

lib/utils/
  debounce.ts               # Utilitaire debounce

scripts/
  test-address-autocomplete.ts  # Tests API
```

### Dépendances

- **Mapbox Geocoding API** - `https://api.mapbox.com/geocoding/v5/`
- **NEXT_PUBLIC_MAPBOX_TOKEN** - Variable d'environnement requise
- **dotenv** - Pour charger .env.local dans scripts

## Intégration CreateIncidentModal

### Avant (textarea simple)

```typescript
<textarea
  value={form.locationAddress}
  onChange={(e) => handleChange('locationAddress', e.target.value)}
  rows={2}
/>
```

### Après (autocomplete avec GPS)

```typescript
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

### Avantages

1. **UX améliorée** - Pas besoin de taper l'adresse complète
2. **GPS immédiat** - Pas d'attente pour le geocoding
3. **Moins d'erreurs** - Sélection guidée plutôt que saisie libre
4. **Validation implicite** - Adresse validée par Mapbox si sélectionnée

## Dépannage

### Token Mapbox manquant

```
❌ Erreur: Mapbox API error: 401
```

**Solution**: Vérifier `.env.local`
```bash
NEXT_PUBLIC_MAPBOX_TOKEN=pk.eyJ...
```

### Pas de suggestions

**Causes possibles**:
1. Requête trop courte (< 3 caractères)
2. Adresse inexistante
3. Token invalide
4. Quota dépassé

**Debug**:
```typescript
// Voir console du navigateur
console.log('🗺️ Mapbox Autocomplete:', { query, country, results });
```

### Suggestions du mauvais pays

**Cause**: Détection de code province/état incorrecte

**Solution**: Vérifier regex dans `detectCountry()`
```typescript
const canadianProvinceCodes = /\b(QC|ON|BC|...)\b/i;
const usaStateCodes = /\b(AL|AK|AZ|...)\b/i;
```

## Améliorations futures

### Court terme
- [ ] Cache local des suggestions récentes
- [ ] Historique des adresses (localStorage)
- [ ] Icône GPS pour voir sur carte

### Long terme
- [ ] Support multi-langues (fr/en)
- [ ] Intégration avec Google Places API (fallback)
- [ ] Validation adresse côté serveur
- [ ] Autocomplete pour autres champs (ville seule, code postal)

## Références

- [Mapbox Geocoding API](https://docs.mapbox.com/api/search/geocoding/)
- [Mapbox Search Box](https://docs.mapbox.com/mapbox-search-js/guides/search-box/)
- [Project Rules - Mapbox Geocoding Fix](../project_rules#mapbox-geocoding---pattern-détection-usacanada)
