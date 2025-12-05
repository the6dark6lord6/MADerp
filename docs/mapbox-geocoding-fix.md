# Fix Mapbox Geocoding - Bug Val-d'Or / Miami

**Date**: 2025-11-21  
**Status**: ✅ Corrigé  
**Impact**: Critique - Coordonnées GPS incorrectes pour adresses USA

---

## 🐛 Problème Identifié

### Symptôme
Lorsqu'un dispatcher entre une adresse avec un code d'état USA (ex: "Miami, FL"), le geocoding Mapbox retournait des coordonnées **au Canada** au lieu des États-Unis.

### Exemple du Bug
| Adresse Entrée | Résultat AVANT Fix | Résultat ATTENDU |
|----------------|-------------------|------------------|
| Miami, FL | 🇨🇦 Miami Place, Winnipeg, MB<br>49.79°N, -97.14°W | 🇺🇸 Miami, Florida<br>25.77°N, -80.19°W |
| Orlando, FL | 🇨🇦 Orlando Place, St. John's, NL<br>47.55°N, -52.80°W | 🇺🇸 Orlando, Florida<br>28.54°N, -81.38°W |

**Distance Val-d'Or ↔ "Miami"**: 1422 km (Winnipeg) au lieu de 2492 km (Miami réel)

### Cause Racine

Le paramètre `country=CA` dans l'URL Mapbox API **forçait** la recherche uniquement au Canada:

```typescript
// ❌ Code AVANT (problématique)
const response = await fetch(
  `https://api.mapbox.com/geocoding/v5/mapbox.places/${address}.json?` +
  `access_token=${token}&` +
  `country=CA&` +  // ← Forçait Canada uniquement!
  `proximity=-79.0219,48.2426&` +
  `types=address,place`
);
```

Résultat: Mapbox cherchait "Miami" uniquement au Canada → trouvait "Miami Place" à Winnipeg.

---

## ✅ Solution Implémentée

### Approche: Détection Intelligente des Codes d'État

Le fix détecte automatiquement les codes d'état USA dans l'adresse et ajuste le paramètre `country=` en conséquence.

### Code Après Fix

```typescript
// ✅ Code APRÈS (fix appliqué)
const geocodeAddress = useCallback(
  debounce(async (address: string) => {
    if (!address || address.length < 5) {
      setGeoStatus(null);
      return;
    }

    setGeoLoading(true);
    setGeoStatus('🔍 Recherche GPS...');

    try {
      const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
      
      // Détecter les codes d'état USA dans l'adresse
      const canadianProvinceCodes = /\b(QC|ON|BC|AB|MB|SK|NS|NB|NL|PE|NT|YT|NU)\b/i;
      const usaStateCodes = /\b(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)\b/i;
      
      // USA seulement si code USA présent ET pas de code province canadienne
      const hasCanadianCode = canadianProvinceCodes.test(address);
      const hasUSACode = usaStateCodes.test(address);
      const isUSA = hasUSACode && !hasCanadianCode;
      
      // Construire URL avec ou sans restriction de pays
      const params = new URLSearchParams({
        access_token: token,
        proximity: '-79.0219,48.2426', // Priorise Abitibi
        types: 'address,place',
      });
      
      // Restreindre au Canada seulement si pas d'indicateur USA
      if (!isUSA) {
        params.set('country', 'CA');
      }
      
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json?${params}`
      );

      const data = await response.json();

      if (data.features && data.features.length > 0) {
        const [lng, lat] = data.features[0].center;
        
        console.log('🗺️ Mapbox Geocoding:', {
          address,
          detectedUSA: isUSA,
          result: data.features[0],
          coordinates: { lat, lng },
        });

        setForm(prev => ({
          ...prev,
          locationGPS: { lat, lng, source: 'mapbox' }
        }));
        setGeoStatus('✓ GPS trouvé automatiquement');
      } else {
        console.warn('⚠️ Aucun résultat Mapbox pour:', address);
        setGeoStatus('⚠️ Adresse non trouvée, GPS manuel requis');
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      setGeoStatus('❌ Erreur geocoding');
    } finally {
      setGeoLoading(false);
    }
  }, 800),
  []
);
```

### Logique de Détection

1. **Rechercher codes provinces canadiennes**: QC, ON, BC, AB, MB, SK, NS, NB, NL, PE, NT, YT, NU
2. **Rechercher codes états USA**: AL, AK, AZ, AR, CA, CO, CT, DE, FL, GA, HI, ID, IL, IN, IA, etc.
3. **Décision**:
   - Si code canadien présent → `country=CA` (restreindre au Canada)
   - Si code USA présent ET pas de code canadien → pas de restriction (recherche mondiale)
   - Si aucun code → `country=CA` (comportement par défaut)

### Paramètre `proximity`

Le paramètre `proximity=-79.0219,48.2426` (Abitibi) reste **toujours présent** pour:
- Prioriser les résultats au Québec/Abitibi quand pertinent
- Ne pas exclure d'autres régions si pas de match exact

---

## 📊 Résultats de Validation

### Script de Test Créé

`scripts/verify-geocoding-fix.ts` - Teste différentes adresses et vérifie les coordonnées

### Résultats APRÈS Fix

| Adresse | Détecté | Filter | Résultat | Coordonnées |
|---------|---------|--------|----------|-------------|
| Val-d'Or, QC | 🇨🇦 Canada | CA | ✓ Val-d'Or, Quebec, Canada | 48.10°N, -77.79°W |
| Amos, QC | 🇨🇦 Canada | CA | ✓ Amos, Quebec, Canada | 48.57°N, -78.12°W |
| Miami, FL | 🇺🇸 USA | none | ✓ **Miami, Florida, United States** | **25.77°N, -80.19°W** ✅ |
| Orlando, FL | 🇺🇸 USA | none | ✓ **Orlando, Florida, United States** | **28.54°N, -81.38°W** ✅ |
| New York, NY | 🇺🇸 USA | none | ✓ New York, United States | 40.70°N, -73.99°W |
| Toronto | 🇨🇦 Canada | CA | ✓ Toronto, Ontario, Canada | 43.65°N, -79.38°W |

### Distance Val-d'Or ↔ Miami

- **AVANT Fix**: 1422 km (vers Winnipeg, incorrect)
- **APRÈS Fix**: 2492 km (vers Miami, Floride, correct) ✅

---

## 🎯 Cas d'Usage Couverts

### ✅ Adresses Québec/Canada
```
"Val-d'Or, QC"
"123 rue Principale, Amos, QC"
"Toronto, ON"
"Vancouver, BC"
```
→ Recherche restreinte au Canada (`country=CA`)

### ✅ Adresses USA
```
"Miami, FL"
"123 Main St, Orlando, FL"
"New York, NY"
"Los Angeles, CA"
```
→ Recherche mondiale (pas de restriction)

### ✅ Adresses Ambiguës
```
"Montreal"  (sans province)
"Toronto"   (sans province)
"Vancouver" (sans province)
```
→ Recherche restreinte au Canada par défaut

---

## 🧪 Scripts de Test Disponibles

### 1. Test Général
```bash
npm exec tsx scripts/test-mapbox-geocoding.ts
```
Teste diverses adresses et détecte les doublons de coordonnées.

### 2. Comparaison Canada vs USA
```bash
npm exec tsx scripts/test-mapbox-canada-vs-usa.ts
```
Compare les résultats avec et sans paramètre `country=CA`.

### 3. Vérification du Fix
```bash
npm exec tsx scripts/verify-geocoding-fix.ts
```
Valide que le fix fonctionne correctement avec la nouvelle logique.

---

## 📁 Fichiers Modifiés

- `components/dispatcher/CreateIncidentModal.tsx` - Fix appliqué dans `geocodeAddress()`
- `scripts/test-mapbox-geocoding.ts` - Script de test général
- `scripts/test-mapbox-canada-vs-usa.ts` - Comparaison avec/sans restriction
- `scripts/verify-geocoding-fix.ts` - Validation du fix

---

## 🚀 Déploiement

### Étapes

1. ✅ Fix appliqué dans `CreateIncidentModal.tsx`
2. ✅ Tests de validation passés
3. 🔜 Test en environnement de développement
4. 🔜 Test avec vrais dispatchers
5. 🔜 Déploiement en production

### Validation Manuelle

1. Créer un nouvel incident
2. Entrer une adresse USA (ex: "Miami, FL")
3. Vérifier que GPS affiche ~25°N, -80°W (pas 49°N, -97°W)
4. Entrer une adresse Québec (ex: "Val-d'Or, QC")
5. Vérifier que GPS affiche ~48°N, -77°W

---

## 💡 Leçons Apprises

### Problème avec country=CA

Le paramètre `country=` est une **restriction stricte**, pas une priorisation:
- `country=CA` → Mapbox ignore TOUS les résultats hors Canada
- Même avec des noms évidents comme "Miami, FL"

### Solution: Detection + Conditional Filter

Au lieu de toujours restreindre, détecter l'intention:
- Codes USA détectés → Recherche mondiale
- Codes canadiens ou ambigus → Restreindre au Canada
- Toujours utiliser `proximity=` pour prioriser Abitibi

### Importance de proximity=

Le paramètre `proximity=` **priorise sans exclure**:
- Avec `proximity=-79,48` + `country=CA`: "Montreal" → Montréal, QC
- Avec `proximity=-79,48` sans `country=`: "Montreal" → Montréal, QC (pareil!)
- Mais avec "Miami, FL": trouve Miami, FL (pas exclu)

---

## 🔮 Améliorations Futures

### Détection Plus Sophistiquée

Actuellement basée sur regex simples. Possibilités:

1. **Détecter format postal**:
   - ZIP USA: 12345 ou 12345-6789
   - Code postal CA: A1A 1A1

2. **Mots-clés pays**:
   - "United States", "USA", "États-Unis"
   - "Canada"

3. **Noms de villes uniques**:
   - Base de données villes exclusives à USA/Canada
   - Ex: "Phoenix" → USA (aucune ville Phoenix au Canada)

### Fallback Intelligent

Si geocoding échoue:
1. Retry sans restriction de pays
2. Afficher plusieurs résultats si ambiguïté
3. Permettre sélection manuelle

### UI Feedback

Afficher pays détecté:
```
🔍 Recherche GPS...
🇺🇸 Adresse USA détectée - recherche mondiale
✓ GPS trouvé: Miami, Florida, United States
```

---

## 📞 Contact

Pour questions ou bugs additionnels: voir project rules ou logs de session.
