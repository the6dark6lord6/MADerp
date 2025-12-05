# 🧪 Test Service Points Manager

## ✅ Ce Qui A Été Créé

### Pages
1. `/app/super-admin/service-points/page.tsx` - Page gestion service points

### Composants
2. `components/super-admin/ServicePointsManager.tsx` - Manager principal
3. `components/super-admin/ServicePointForm.tsx` - Formulaire create/edit

### APIs
4. `GET/POST /api/super-admin/service-points` - Liste et création
5. `PUT/PATCH/DELETE /api/super-admin/service-points/[id]` - Update/delete
6. `GET /api/super-admin/branches` - Liste branches

### Modifications
7. `/app/super-admin/page.tsx` - Ajout lien "Points de Service"

---

## 🧪 Comment Tester

### 1. Accéder à la Console
```
URL: http://localhost:3000/super-admin
Login: Super admin (david@madservices.pro)
```

### 2. Cliquer sur "Points de Service"

Tu devrais voir une carte cliquable:
```
┌─────────────────────────────────┐
│ 📍 Points de Service            │
│ Gérer les garages, relais...    │
│                              → │
└─────────────────────────────────┘
```

---

### 3. Page Service Points

**Stats** (en haut):
```
┌──────────┬──────────┬──────────┐
│ Total    │ Actifs   │ Inactifs │
│   11     │   11     │    0     │
└──────────┴──────────┴──────────┘
```

**Filtres**:
```
[Tous (11)] [Actifs (11)] [Inactifs (0)]  [+ Nouveau Point]
```

**Liste**:
Table avec colonnes:
- Nom
- Adresse
- GPS (lat, lng)
- Geofence (250m)
- Status (✓ Actif / ○ Inactif)
- Actions (Éditer / Désactiver / Supprimer)

---

### 4. Tester LECTURE (GET)

Tu devrais voir **11 service points**:
- MAD Louvicourt
- MAD Launay
- MAD Rivière-Héva
- MAD Cadillac
- MAD Rouyn
- MAD Matagami/Baie-James km 0
- MAD Baie-James Km 381
- MAD Baie-James Inuit Airport
- MAD La Vérendrye
- MAD Grand-Remous
- MAD Notre-Dame-du-Nord

**Vérifier**:
- [ ] Tous les points affichés
- [ ] GPS coordinates visibles
- [ ] Branch names affichés
- [ ] Status "✓ Actif" pour tous

---

### 5. Tester CRÉATION (POST)

1. Cliquer "**+ Nouveau Point**"
2. Modal s'ouvre
3. Remplir formulaire:

```
Nom: MAD Test Point
Adresse: 123 Rue Test, Test, QC
Latitude: 48.0000
Longitude: -79.0000
Succursale: Succursale Abitibi
Rayon Geofence: 250
☑ Point actif
```

4. Cliquer "**Créer**"

**Résultat attendu**:
- ✅ Alert "Point créé"
- ✅ Modal se ferme
- ✅ Point apparaît dans liste
- ✅ Total passe à 12

---

### 6. Tester ÉDITION (PUT)

1. Sur un point existant, cliquer "**Éditer**"
2. Modal s'ouvre avec données pré-remplies
3. Modifier:
   - Nom: "MAD Test Point (Modifié)"
   - Rayon: 300m
4. Cliquer "**Mettre à jour**"

**Résultat attendu**:
- ✅ Alert "Point mis à jour"
- ✅ Modal se ferme
- ✅ Changements visibles dans liste

---

### 7. Tester DÉSACTIVATION (PATCH)

1. Sur un point, cliquer "**Désactiver**"

**Résultat attendu**:
- ✅ Status change: "○ Inactif"
- ✅ Badge gris au lieu de vert
- ✅ Count "Inactifs" incrémente

2. Cliquer filtre "**Inactifs**"

**Résultat attendu**:
- ✅ Voir seulement les points inactifs

3. Cliquer "**Activer**" sur le point

**Résultat attendu**:
- ✅ Status revient "✓ Actif"
- ✅ Badge vert
- ✅ Count "Actifs" incrémente

---

### 8. Tester SUPPRESSION (DELETE)

1. Sur le point test créé, cliquer "**Supprimer**"
2. Confirmation apparaît:
   ```
   Êtes-vous sûr de vouloir supprimer "MAD Test Point"?
   Cette action est irréversible.
   ```
3. Confirmer

**Résultat attendu**:
- ✅ Alert "Point supprimé"
- ✅ Point disparaît de la liste
- ✅ Total revient à 11

---

### 9. Tester FILTRES

**Filtre "Tous"**:
- [ ] Affiche tous les points (actifs + inactifs)

**Filtre "Actifs"**:
- [ ] Affiche seulement points avec active=true
- [ ] Badge vert visible

**Filtre "Inactifs"**:
- [ ] Affiche seulement points avec active=false
- [ ] Badge gris visible

---

### 10. Tester VALIDATION

#### Champs Requis

Essayer de créer sans remplir:
- [ ] Nom vide → Erreur
- [ ] Adresse vide → Erreur
- [ ] Lat vide → Erreur
- [ ] Lng vide → Erreur

#### Valeurs GPS

Essayer valeurs invalides:
- [ ] Lat > 90 → Devrait alerter
- [ ] Lng > 180 → Devrait alerter

#### Geofence Radius

Essayer:
- [ ] Moins de 50m → HTML validation min=50
- [ ] Plus de 1000m → HTML validation max=1000

---

## 📊 Features Disponibles

### Actions CRUD Complètes

| Action | Méthode | Endpoint | Status |
|--------|---------|----------|--------|
| Liste | GET | `/api/super-admin/service-points` | ✅ |
| Créer | POST | `/api/super-admin/service-points` | ✅ |
| Éditer | PUT | `/api/super-admin/service-points/[id]` | ✅ |
| Activer/Désactiver | PATCH | `/api/super-admin/service-points/[id]` | ✅ |
| Supprimer | DELETE | `/api/super-admin/service-points/[id]` | ✅ |

### Filtres

- ✅ Tous
- ✅ Actifs seulement
- ✅ Inactifs seulement

### Métriques

- ✅ Total count
- ✅ Actifs count
- ✅ Inactifs count

### Formulaire

- ✅ Nom (requis)
- ✅ Adresse (requis)
- ✅ Latitude (requis, -90 à 90)
- ✅ Longitude (requis, -180 à 180)
- ✅ Branch (optionnel, dropdown)
- ✅ Geofence radius (requis, 50-1000m)
- ✅ Active checkbox
- ✅ Validation HTML5
- ✅ Aide GPS (tooltip Google Maps)

---

## 🎨 Design

### Stats Cards
```
┌─────────────┐ ┌─────────────┐ ┌─────────────┐
│ Total       │ │ Actifs      │ │ Inactifs    │
│    11       │ │    11       │ │     0       │
│ Points      │ │ Opération   │ │ Désactivés  │
└─────────────┘ └─────────────┘ └─────────────┘
  Blanc/Gris      Vert            Gris
```

### Filtres/Actions
```
[Tous (11)] [Actifs (11)] [Inactifs (0)]     [+ Nouveau Point]
   Bleu         Vert           Gris              Bleu
```

### Table
```
┌──────────────┬─────────────┬──────────────┬─────────┬────────┬──────────┐
│ Nom          │ Adresse     │ GPS          │ Geofence│ Status │ Actions  │
├──────────────┼─────────────┼──────────────┼─────────┼────────┼──────────┤
│ MAD Rouyn    │ 630 Boul... │ 48.24, -79.02│ 250m    │✓ Actif │ É D S    │
└──────────────┴─────────────┴──────────────┴─────────┴────────┴──────────┘
                                                                  É = Éditer
                                                                  D = Désactiver
                                                                  S = Supprimer
```

### Modal Formulaire
```
┌────────────────────────────────────────┐
│ Nouveau Point de Service          [×] │
├────────────────────────────────────────┤
│                                        │
│ Nom *                                  │
│ [MAD Rouyn                        ]   │
│                                        │
│ Adresse *                              │
│ [630 Boul Rideau, Rouyn...        ]   │
│                                        │
│ Latitude *        Longitude *          │
│ [48.2426     ]   [-79.0219        ]   │
│                                        │
│ 💡 Google Maps → Clic droit → GPS     │
│                                        │
│ Succursale                             │
│ [Succursale Abitibi          ▼]      │
│                                        │
│ Rayon Geofence *                       │
│ [250                              ] m  │
│ Distance détection (50-1000m)          │
│                                        │
│ ☑ Point actif                          │
│                                        │
├────────────────────────────────────────┤
│              [Annuler] [Créer]         │
└────────────────────────────────────────┘
```

---

## 🐛 Troubleshooting

### Erreur "Forbidden"
**Cause**: Pas connecté comme super admin  
**Solution**: Login avec david@madservices.pro

### Points ne s'affichent pas
**Cause**: DB vide ou API erreur  
**Solution**: 
```bash
npm exec tsx scripts/seed-service-points.ts
```

### Branch dropdown vide
**Cause**: Aucune branch en DB  
**Solution**: Normal si reset clean. Les branches sont créées par seed-service-points.ts

### Erreur lors de la création
**Cause**: Valeurs GPS invalides ou champs manquants  
**Solution**: Vérifier console browser (F12) pour détails erreur

### Modal ne se ferme pas
**Cause**: Erreur validation ou submit  
**Solution**: Vérifier tous les champs requis sont remplis

---

## 📍 Exemples de Coordonnées GPS

### Comment trouver les coordonnées?

1. Aller sur Google Maps
2. Chercher l'adresse
3. Clic droit sur l'emplacement exact
4. Dans le menu, les coordonnées apparaissent en haut
5. Cliquer pour copier
6. Format: `48.242600, -79.021900`

### Points de Service Courants

```
Rouyn-Noranda (Petro-Canada):
  Lat: 48.2426
  Lng: -79.0219

Val-d'Or (Ultramar):
  Lat: 48.071634
  Lng: -77.382723

Matagami (Relais km 0):
  Lat: 49.7554
  Lng: -77.6589

Radisson (Airport):
  Lat: 53.6261817
  Lng: -77.6947245
```

---

## ✅ Checklist Test

### CRUD Operations
- [ ] **C** - Créer nouveau point
- [ ] **R** - Voir liste de points
- [ ] **U** - Éditer point existant
- [ ] **D** - Supprimer point

### Filtres
- [ ] Filtre "Tous"
- [ ] Filtre "Actifs"
- [ ] Filtre "Inactifs"

### Toggle Active
- [ ] Désactiver point actif
- [ ] Activer point inactif
- [ ] Count update automatique

### Validation
- [ ] Champs requis
- [ ] GPS valide
- [ ] Radius 50-1000m

### UI/UX
- [ ] Modal ouvre/ferme
- [ ] Formulaire pré-rempli en mode edit
- [ ] Alerts success/error
- [ ] Refresh automatique après action
- [ ] Responsive mobile/desktop

---

## 🚀 Scénarios de Test

### Scénario 1: Ajouter Nouveau Point

```
1. Login super admin
2. Aller à /super-admin
3. Cliquer carte "Points de Service"
4. Cliquer "+ Nouveau Point"
5. Remplir:
   - Nom: MAD Amos
   - Adresse: 891 3e Rue E, Amos, QC J9T 2S5
   - Lat: 48.5666
   - Lng: -78.1166
   - Branch: Abitibi
   - Radius: 250
   - ☑ Actif
6. Créer
7. Vérifier dans liste
8. Total: 12
```

### Scénario 2: Modifier Point Existant

```
1. Dans liste, trouver "MAD Rouyn"
2. Cliquer "Éditer"
3. Changer radius: 250 → 300
4. Mettre à jour
5. Vérifier: Geofence = 300m
```

### Scénario 3: Désactiver/Réactiver

```
1. Sur "MAD Test Point"
2. Cliquer "Désactiver"
3. Status: ○ Inactif
4. Filtre "Inactifs" → voir point
5. Cliquer "Activer"
6. Status: ✓ Actif
7. Filtre "Actifs" → voir point
```

### Scénario 4: Supprimer Point

```
1. Sur "MAD Test Point"
2. Cliquer "Supprimer"
3. Confirmer dans dialog
4. Point disparaît
5. Total: 11
```

---

## 📊 URLs

| Page | URL |
|------|-----|
| Console Super Admin | http://localhost:3000/super-admin |
| Service Points Manager | http://localhost:3000/super-admin/service-points |
| API Liste | http://localhost:3000/api/super-admin/service-points |
| API Branches | http://localhost:3000/api/super-admin/branches |

---

## 🎯 Features Bonus (Future)

### Map View
- [ ] Carte interactive avec tous les points
- [ ] Cliquer sur carte pour ajouter point
- [ ] Drag & drop pour ajuster position
- [ ] Visualiser geofence circles

### Import/Export
- [ ] Export CSV de tous les points
- [ ] Import CSV pour bulk create
- [ ] Template CSV téléchargeable

### Statistics
- [ ] Utilisation par point (nb interventions)
- [ ] Points les plus utilisés
- [ ] Coverage map (zones couvertes)

### Advanced
- [ ] Hours d'opération par point
- [ ] Services disponibles par point
- [ ] Notes/Instructions spécifiques

---

## 💡 Notes

### Geofence Radius

**Défaut**: 250m (bon pour garages/stations-service)

**Ajuster selon**:
- Petit parking: 100-150m
- Grande station: 250-300m
- Aire service autoroute: 400-500m
- Zone industrielle: 500-1000m

### Active vs Inactive

**Actif**: Point utilisable pour interventions  
**Inactif**: Point désactivé mais conservé en DB

**Usage**: Désactiver temporairement (fermeture, rénovations) au lieu de supprimer.

### Branches

**Abitibi**: Points zone Abitibi-Témiscamingue  
**Baie-James**: Points route Baie-James

**Optionnel**: Peut créer points sans branch.

---

**Date**: 2025-11-20  
**Status**: ✅ Prêt à tester

🧪 **GO TEST!**
