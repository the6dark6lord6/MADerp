# Fix: Mapbox Geocoding - Coordonnées GPS Incorrectes 🗺️

**Date**: 2025-11-21  
**Status**: DEBUGGING  
**Priorité**: CRITIQUE (Bug GPS)

---

## 🐛 Problème Identifié

### Symptôme
Deux adresses complètement différentes retournent les **mêmes coordonnées GPS**:

| Adresse | Coordonnées Affichées | Correct? |
|---------|----------------------|----------|
| **Val-d'Or, QC** | GPS: 48.245660, -79.020566 | ❌ Devrait être ~48.10, -77.78 |
| **Floride, FL** | GPS: 48.245660, -79.020566 | ❌ Devrait être ~27-28, -81-82 |

**Conclusion**: Les coordonnées ne changent pas! Bug critique dans le geocoding.

---

## 🔍 Causes Possibles

### 1. State Persistant Entre Ouvertures
Le state `form.locationGPS` pourrait garder les anciennes valeurs même après fermeture du modal.

### 2. Debounce avec Closure
Le `debounce` pourrait capturer une référence à une ancienne adresse.

### 3. Cache Mapbox
Mapbox pourrait retourner des résultats en cache (peu probable).

### 4. Mauvaise Extraction des Coordonnées
```typescript
const [lng, lat] = data.features[0].center;
```
Mapbox retourne `[longitude, latitude]` - ordre correct ✅

---

## ✅ Fixes Appliqués

### Fix #1: Logging Détaillé

**Fichier**: `components/dispatcher/CreateIncidentModal.tsx`

```typescript
// Avant
const [lng, lat] = data.features[0].center;
setForm(prev => ({
  ...prev,
  locationGPS: { lat, lng, source: 'mapbox', confidence }
}));

// Après (avec logging)
const [lng, lat] = data.features[0].center;

console.log('🗺️ Mapbox Geocoding:', {
  address,                    // Adresse recherchée
  result: data.features[0],   // Résultat complet Mapbox
  coordinates: { lat, lng },  // Coordonnées extraites
});

setForm(prev => ({
  ...prev,
  locationGPS: { lat, lng, source: 'mapbox' }
}));
```

**Objectif**: Voir exactement ce que Mapbox retourne pour chaque adresse

---

### Fix #2: Suppression Calcul Précision

**Rationale Utilisateur**:
> "Le calcul de précision est inutile. Quand je parle de précis/pas précis, c'est plus des 300 km sans adresse. Ne pas essayer de calculer de tolérance de précision."

**Changements**:
```typescript
// ❌ AVANT - Calcul précision avec seuil
const confidence = data.features[0].relevance;

if (confidence > 0.8) {
  setGeoStatus('✓ GPS trouvé automatiquement');
} else {
  setGeoStatus('⚠️ GPS imprécis, envoyer lien au chauffeur?');
}

// Affichage
GPS: 48.245660, -79.020566 (précision: 100%)

// ✅ APRÈS - Pas de calcul précision
setForm(prev => ({
  ...prev,
  locationGPS: { lat, lng, source: 'mapbox' }
}));
setGeoStatus('✓ GPS trouvé automatiquement');

// Affichage simplifié
GPS: 48.245660, -79.020566
```

**Résultat**: Plus simple, pas de fausse impression de précision

---

### Fix #3: Reset State Complet

```typescript
// Ajout reset de geoLoading
useEffect(() => {
  if (!isOpen) {
    setForm(initialForm);
    setStepIndex(0);
    setServerError(null);
    setGeoStatus(null);
    setGeoLoading(false);  // ← NOUVEAU
    setGpsLinkSent(false);
    setGpsLinkToken(null);
  }
}, [isOpen]);
```

---

## 🧪 Tests à Effectuer

### Test 1: Val-d'Or, QC
1. Ouvrir modal "Créer incident"
2. Étape 3: Localisation
3. Entrer: `1126 7e Rue, Val-d'Or, QC J9P 3R6`
4. Attendre geocoding
5. **Ouvrir console browser (F12)**
6. Chercher: `🗺️ Mapbox Geocoding:`
7. **Vérifier coordonnées**:
   - Latitude: ~48.10 (Val-d'Or est à 48.10°N)
   - Longitude: ~-77.78 (Val-d'Or est à 77.78°W)

### Test 2: Floride, USA
1. Fermer modal
2. Réouvrir modal
3. Étape 3: Localisation  
4. Entrer: `1180 Seven Seas Drive, Lake Buena Vista, FL 32830`
5. Attendre geocoding
6. **Ouvrir console browser**
7. Chercher: `🗺️ Mapbox Geocoding:`
8. **Vérifier coordonnées**:
   - Latitude: ~28.38 (Disney World est à 28.38°N)
   - Longitude: ~-81.56 (Disney World est à 81.56°W)

### Test 3: Comparaison
**Attendu**: Les deux adresses doivent avoir des coordonnées **complètement différentes**!

---

## 🔧 Debug Steps

### 1. Vérifier Logs Console
Après les changements, la console devrait afficher:

```javascript
🗺️ Mapbox Geocoding: {
  address: "1126 7e Rue, Val-d'Or, QC J9P 3R6",
  result: {
    center: [-77.78, 48.10],  // [lng, lat]
    place_name: "1126 7e Rue, Val-d'Or, Quebec J9P 3R6, Canada",
    relevance: 1,
    // ...
  },
  coordinates: {
    lat: 48.10,
    lng: -77.78
  }
}
```

### 2. Vérifier State React
Avec React DevTools, inspecter le state `form.locationGPS`:
- Devrait changer à chaque nouvelle adresse
- Ne devrait PAS garder les anciennes valeurs

### 3. Vérifier Requête Mapbox
Dans l'onglet Network (Réseau):
- Chercher requêtes `api.mapbox.com/geocoding/`
- Vérifier que l'adresse dans l'URL est correcte
- Vérifier la réponse JSON

---

## 🗺️ Mapbox API Format

### Requête
```
GET https://api.mapbox.com/geocoding/v5/mapbox.places/{address}.json?
  access_token={token}&
  country=CA&
  proximity=-79.0219,48.2426&
  types=address,place
```

### Réponse
```json
{
  "features": [
    {
      "center": [-77.78, 48.10],  // [longitude, latitude]
      "place_name": "1126 7e Rue, Val-d'Or, Quebec, Canada",
      "relevance": 1,
      "properties": {},
      "geometry": {
        "coordinates": [-77.78, 48.10],
        "type": "Point"
      }
    }
  ]
}
```

**Note**: Mapbox retourne `[longitude, latitude]` (pas `[lat, lng]`!)

Notre extraction est correcte:
```typescript
const [lng, lat] = data.features[0].center; // ✅
```

---

## 📍 Coordonnées Références

Pour valider les résultats:

| Lieu | Latitude | Longitude |
|------|----------|-----------|
| **Val-d'Or, QC** | ~48.10°N | ~-77.78°W |
| **Rouyn-Noranda, QC** | ~48.24°N | ~-79.02°W |
| **Amos, QC** | ~48.57°N | ~-78.12°W |
| **Orlando, FL** | ~28.54°N | ~-81.38°W |
| **Miami, FL** | ~25.76°N | ~-80.19°W |

**Note**: Les coordonnées affichées `48.245660, -79.020566` correspondent à **Rouyn-Noranda**, pas Val-d'Or!

---

## 🎯 Hypothèse Principale

**Le problème est probablement dans le state qui ne se met pas à jour correctement.**

Possibilités:
1. Le debounce capture une closure avec l'ancienne adresse
2. React ne détecte pas le changement de state
3. Le useEffect avec `geocodeAddress` ne se déclenche pas

**Solution testée**: Ajout de logging détaillé pour identifier où ça bloque.

---

## 🚀 Actions Suivantes

### Immédiat
1. ✅ Redémarrer serveur (changements appliqués)
2. ⏳ Tester avec 2 adresses différentes
3. ⏳ Vérifier logs console
4. ⏳ Identifier où le GPS ne change pas

### Si Logs OK mais GPS Incorrect
- Vérifier si Mapbox retourne la bonne réponse
- Problème = API Mapbox ou token

### Si Logs Montrent Mauvaise Adresse
- Problème = debounce/closure
- Solution = forcer refresh du geocoder

### Si State Ne Change Pas
- Problème = React state update
- Solution = forcer re-render ou key prop

---

## 📊 Diagnostic Rapide

```typescript
// Ajouter temporairement dans le composant
useEffect(() => {
  console.log('📍 GPS State Changed:', form.locationGPS);
}, [form.locationGPS]);

useEffect(() => {
  console.log('📝 Address Changed:', form.locationAddress);
}, [form.locationAddress]);
```

**Attendu**:
- Chaque changement d'adresse devrait logger
- Chaque changement GPS devrait logger AVEC nouvelles coordonnées

---

## 🔄 Workaround Temporaire

Si le bug persiste, option de reset forcé:

```typescript
// Avant geocoding, reset GPS
const geocodeAddress = useCallback(
  debounce(async (address: string) => {
    // Reset GPS avant nouvelle recherche
    setForm(prev => ({
      ...prev,
      locationGPS: null  // ← Force clear
    }));
    
    // ... reste du code
  }, 800),
  []
);
```

---

**Status**: ⏳ EN COURS DE DEBUG

Prochaine étape: Tester avec les logs et identifier où le GPS reste bloqué sur les anciennes valeurs.

**Test maintenant**: Redémarre le serveur et teste avec Val-d'Or puis Floride en regardant la console!
