# 🎨 Plan Refonte Modal Dispatch

**Date**: 2025-11-20  
**Objectif**: Modal souple, pas bloquant, aide la performance

---

## 🎯 Compréhension de la Philosophie

### Principe: **Soutenir, pas bloquer**

**Réalité dispatch**:
- Info arrive dans le désordre
- Appelant décrit problème d'abord, nom après
- Parfois info partielle/disparate
- Dispatcher doit pouvoir **saisir au fur et à mesure**

**Modal doit**:
- ✅ Permettre saisie libre (aucun champ bloquant)
- ✅ Rappeler info manquante au publish
- ✅ Navigation libre entre étapes (breadcrumb)
- ❌ PAS bloquer ou frustrer

---

## ✅ Info MINIMALES (Validation au Publish Seulement)

### Absolument Requis
1. **Compagnie** ou nom individu (particulier rare)
2. **Appelant**: Nom + Téléphone
3. **Facturation**: Email OU SMS (au moins un)
4. **Emplacement**: Adresse OU GPS (une suffit)
5. **Types de bris**: Minimum 1, peut ajouter plusieurs

### Optionnel (Peut Publier Sans)
- Email entreprise
- Contact sur place (peut être même que appelant)
- Responsable (peut être même que appelant)
- GPS précis si adresse fournie
- Description détaillée

---

## 🗺️ Mapbox Geocoding Auto

### Flow Intelligent
```
Dispatcher entre adresse
  ↓
"123 Rue Principale, Rouyn-Noranda"
  ↓
Mapbox Geocoding API (auto en background)
  ↓
Trouve GPS: 48.2426, -79.0219
  ↓
Sauvegarde automatiquement dans form
  ↓
Dispatcher voit: ✓ GPS déduit automatiquement
```

**Si route sans adresse**:
```
Dispatcher entre: "Route 117 km 45"
  ↓
Mapbox peut pas géocoder précisément
  ↓
Warning: "GPS imprécis, demander au chauffeur"
  ↓
Bouton "📍 Envoyer Lien GPS au Chauffeur"
  ↓
Chauffeur clique → Partage position
  ↓
GPS précis sauvegardé
```

---

## 🧭 Structure Nouvelle

### Breadcrumb (Toujours Visible, Cliquable)
```
[1 Entreprise] → [2 Contacts] → [3 Localisation] → [4 Types Bris] → [5 Facturation]
   Cliquable      Cliquable       Cliquable          Cliquable         Actuel
```

**Comportement**:
- Cliquer n'importe quelle étape = y aller directement
- Pas de validation entre étapes
- Étape actuelle = bleue
- Étapes visitées = vertes (avec checkmark si info saisie)
- Étapes non visitées = grises

---

### Étape 1: Entreprise (Info Minimale)

```
┌────────────────────────────────────────────────────┐
│ [1 Entreprise] → 2 Contacts → 3 Localisation...   │
├────────────────────────────────────────────────────┤
│                                                    │
│ Nom de l'entreprise (ou particulier)              │
│ [Transport ABC Inc.                            ]  │
│                                                    │
│ 💡 Aucun champ obligatoire ici                    │
│ Vous pouvez revenir compléter plus tard           │
│                                                    │
│                                 [Continuer →]     │
└────────────────────────────────────────────────────┘
```

**Champs**:
- Nom compagnie/individu
- Téléphone entreprise (optionnel)
- Email entreprise (optionnel)

**Rien de requis** - peut sauter si info pas encore disponible

---

### Étape 2: Contacts (Flexible)

```
┌────────────────────────────────────────────────────┐
│ 1 Entreprise → [2 Contacts] → 3 Localisation...   │
├────────────────────────────────────────────────────┤
│                                                    │
│ Qui a appelé?                                      │
│ Nom:       [Marc Tremblay                      ]  │
│ Téléphone: [819-555-1234                       ]  │
│                                                    │
│ Contact sur place (si différent)                   │
│ Nom:       [Sophie Gagnon                      ]  │
│ Téléphone: [819-555-5678                       ]  │
│ ☑ Même personne que l'appelant                    │
│                                                    │
│ Responsable facturation (si différent)             │
│ Nom:       [Jean Bolduc                        ]  │
│ Téléphone: [819-555-9999                       ]  │
│ ☑ Même que l'appelant                             │
│                                                    │
│ 💡 Au minimum: nom et téléphone de l'appelant     │
│                                                    │
│                      [← Retour] [Continuer →]     │
└────────────────────────────────────────────────────┘
```

**Logique**:
- Appelant = toujours à remplir (minimum requis)
- Contact sur place = checkbox "même que appelant"
- Responsable = checkbox "même que appelant"
- Si différent, décocher et remplir

---

### Étape 3: Localisation (Avec Mapbox + GPS Link)

```
┌────────────────────────────────────────────────────┐
│ 1 Entreprise → 2 Contacts → [3 Localisation]...   │
├────────────────────────────────────────────────────┤
│                                                    │
│ Adresse de l'incident                              │
│ [123 Rue Principale, Rouyn-Noranda             ]  │
│                                                    │
│ Status GPS:                                        │
│ ✓ Coordonnées trouvées automatiquement            │
│   GPS: 48.2426, -79.0219 (via Mapbox)             │
│                                                    │
│ - OU si route sans adresse -                       │
│                                                    │
│ ⚠️ GPS imprécis pour cette adresse                 │
│                                                    │
│ [📍 Envoyer Lien GPS au Chauffeur]                │
│                                                    │
│ Lien envoyé à: 819-555-1234 ⏳                     │
│ En attente de géolocalisation...                   │
│                                                    │
│ - OU saisie manuelle GPS -                         │
│                                                    │
│ GPS Manuel (optionnel)                             │
│ Lat: [48.2426  ] Lng: [-79.0219  ]                │
│                                                    │
│ 💡 Adresse suffit dans la plupart des cas         │
│                                                    │
│                      [← Retour] [Continuer →]     │
└────────────────────────────────────────────────────┘
```

**Logique Mapbox**:
```typescript
// Quand dispatcher entre adresse
onAddressChange(address) {
  // Debounce 500ms
  // Appel Mapbox Geocoding
  const coords = await mapboxGeocode(address);
  
  if (coords.confidence > 0.8) {
    // GPS précis trouvé
    setGPS(coords.lat, coords.lng);
    showSuccess("✓ GPS trouvé automatiquement");
  } else {
    // GPS imprécis
    showWarning("⚠️ GPS imprécis, demander au chauffeur?");
    showButton("📍 Envoyer Lien GPS");
  }
}
```

---

### Étape 4: Types de Bris (Multiples)

```
┌────────────────────────────────────────────────────┐
│ 1 Entreprise → 2 Contacts → 3 Localisation →      │
│ [4 Types de Bris] → 5 Facturation                 │
├────────────────────────────────────────────────────┤
│                                                    │
│ Nature du problème * (minimum 1)                   │
│                                                    │
│ [Système hydraulique défaillant        ] [×]      │
│ [Problème électrique                   ] [×]      │
│ [+ Ajouter un type de bris]                       │
│                                                    │
│ Description détaillée (optionnel)                  │
│ [Camion ne démarre plus, lumières                 │
│  tableau de bord allumées, bruit moteur...]       │
│                                                    │
│ 💡 Au moins 1 type requis pour publier            │
│                                                    │
│                      [← Retour] [Continuer →]     │
└────────────────────────────────────────────────────┘
```

**Logique**:
- Liste dynamique (peut ajouter/retirer)
- Minimum 1 type requis
- Description libre = complément (optionnel)
- Bouton [×] pour retirer un type

---

### Étape 5: Facturation & Validation

```
┌────────────────────────────────────────────────────┐
│ ... → [5 Facturation]                              │
├────────────────────────────────────────────────────┤
│                                                    │
│ Comment envoyer la facture?                        │
│                                                    │
│ ( ) Email: [dispatch@transportabc.com          ]  │
│ ( ) SMS:   [819-555-1234                       ]  │
│ ( ) Les deux                                       │
│                                                    │
│ ────────────────────────────────────────────────── │
│                                                    │
│ 📊 Validation Incident                             │
│                                                    │
│ Information complète:                              │
│ ✓ Entreprise: Transport ABC Inc.                  │
│ ✓ Appelant: Marc (819-555-1234)                   │
│ ✓ Localisation: 123 Rue Principale                │
│ ✓ GPS: Déduit automatiquement                     │
│ ✓ Types: 2 problèmes identifiés                   │
│ ✓ Facturation: Email + SMS                        │
│                                                    │
│ Information optionnelle manquante:                 │
│ ○ Email entreprise                                │
│ ○ Contact sur place (si différent)                │
│                                                    │
│ Tout est OK pour publier! ✅                       │
│                                                    │
│                      [← Retour] [Publier →]       │
└────────────────────────────────────────────────────┘
```

**Si info critique manquante**:
```
⚠️ Information critique manquante

Il manque:
□ Nom de l'appelant
□ Téléphone de l'appelant  
□ Moyen de facturation

[Compléter maintenant] [Publier quand même]
```

---

## 🔧 Changements Techniques

### 1. Validation Refonte

**Avant**:
```typescript
// Validation stricte chaque étape
function validateStep(step) {
  if (!field) errors.push("Champ requis");
  // Bloque "Continuer"
}
```

**Après**:
```typescript
// Pas de validation entre étapes
function canNavigate() {
  return true; // Toujours
}

// Validation seulement au publish
function validateForPublish(form) {
  const critical = [];
  const optional = [];
  
  if (!form.companyName) critical.push("Compagnie");
  if (!form.callerName) critical.push("Nom appelant");
  if (!form.callerPhone) critical.push("Téléphone appelant");
  if (!form.billingMethod) critical.push("Moyen facturation");
  if (!form.locationAddress && !form.locationGPS) critical.push("Localisation");
  if (form.problemTypes.length === 0) critical.push("Type de bris");
  
  if (!form.companyEmail) optional.push("Email entreprise");
  
  return { critical, optional };
}
```

---

### 2. Breadcrumb Cliquable

**Avant**:
```typescript
// Navigation linéaire seulement
<button onClick={handleNext}>Continuer</button>
<button onClick={handlePrev}>Retour</button>
```

**Après**:
```typescript
// Navigation libre
<Breadcrumb>
  {steps.map((step, index) => (
    <BreadcrumbItem
      key={step.id}
      label={step.label}
      active={index === currentStep}
      visited={visitedSteps.includes(index)}
      onClick={() => setCurrentStep(index)}
    />
  ))}
</Breadcrumb>
```

---

### 3. Types Multiples

**Avant**:
```typescript
// 1 textarea description
<textarea value={description} />
```

**Après**:
```typescript
const [problemTypes, setProblemTypes] = useState<string[]>(['']);

// Liste dynamique
{problemTypes.map((type, index) => (
  <div key={index}>
    <input value={type} onChange={(e) => updateType(index, e.target.value)} />
    {problemTypes.length > 1 && (
      <button onClick={() => removeType(index)}>×</button>
    )}
  </div>
))}

<button onClick={addType}>+ Ajouter un type</button>

// Description libre optionnelle
<textarea placeholder="Description détaillée (optionnel)" />
```

---

### 4. Mapbox Geocoding Auto

**Implementation**:
```typescript
// Debounced geocoding
const geocodeAddress = useCallback(
  debounce(async (address: string) => {
    if (!address || address.length < 5) return;
    
    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json?` +
        `access_token=${MAPBOX_TOKEN}&` +
        `country=CA&` +
        `proximity=-79.0219,48.2426&` + // Centré sur Rouyn
        `types=address,place`
      );
      
      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        const [lng, lat] = data.features[0].center;
        const confidence = data.features[0].relevance;
        
        if (confidence > 0.8) {
          // GPS précis
          setAutoGPS({ lat, lng, confidence, source: 'mapbox' });
          setGPSStatus('✓ GPS trouvé automatiquement');
        } else {
          // GPS imprécis
          setGPSStatus('⚠️ GPS imprécis, demander au chauffeur?');
          setShowGPSLinkButton(true);
        }
      }
    } catch (error) {
      console.error('Geocoding error:', error);
    }
  }, 500),
  []
);

// Trigger on address change
useEffect(() => {
  geocodeAddress(form.locationAddress);
}, [form.locationAddress]);
```

---

### 5. GPS Smart Link

**Bouton dans étape Localisation**:
```typescript
<button onClick={sendGPSLink}>
  📍 Envoyer Lien GPS au Chauffeur
</button>

async function sendGPSLink() {
  // Génère token
  const token = nanoid();
  const link = `${window.location.origin}/gps/${token}`;
  
  // Sauvegarde token avec incidentId (draft)
  await fetch('/api/gps/create-link', {
    method: 'POST',
    body: JSON.stringify({
      token,
      incidentDraftId: draftId,
      phoneNumber: form.callerPhone || form.onsitePhone,
    })
  });
  
  // Option 1: Copy to clipboard
  navigator.clipboard.writeText(link);
  alert('Lien copié! Envoyez-le par SMS au chauffeur.');
  
  // Option 2: SMS auto (si intégration Twilio)
  // await sendSMS(phone, `Partagez votre position: ${link}`);
}
```

**Page GPS** (`/gps/[token]`):
```typescript
// Page simple pour chauffeur
export default function GPSLinkPage({ params }) {
  const [status, setStatus] = useState('idle');
  
  const shareLocation = async () => {
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        // Envoie au serveur
        await fetch('/api/gps/update-location', {
          method: 'POST',
          body: JSON.stringify({
            token: params.token,
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          })
        });
        
        setStatus('success');
      }
    );
  };
  
  return (
    <div>
      <h1>MAD Services - Localisation</h1>
      {status === 'idle' && (
        <button onClick={shareLocation}>
          📍 Partager ma position
        </button>
      )}
      {status === 'success' && (
        <p>✅ Position partagée! Merci.</p>
      )}
    </div>
  );
}
```

---

### 6. Facturation Email/SMS

**Étape 5 (ou intégré dans Validation)**:
```typescript
<div>
  <label>Comment envoyer la facture?</label>
  
  <label>
    <input type="radio" name="billing" value="email" />
    Email: <input value={form.billingEmail} />
  </label>
  
  <label>
    <input type="radio" name="billing" value="sms" />
    SMS: <input value={form.billingSMS} />
  </label>
  
  <label>
    <input type="radio" name="billing" value="both" />
    Les deux
  </label>
</div>

// Validation
if (!billingMethod || (!billingEmail && !billingSMS)) {
  critical.push("Moyen de facturation manquant");
}
```

---

## 📊 Structure Form Data

### Nouveau Schema
```typescript
interface IncidentFormData {
  // Entreprise
  companyName: string;           // REQUIS au publish
  companyPhone?: string;         // Optionnel
  companyEmail?: string;         // Optionnel
  
  // Appelant (REQUIS)
  callerName: string;            // REQUIS
  callerPhone: string;           // REQUIS
  
  // Contact sur place (optionnel)
  onsiteName?: string;           // Optionnel (peut = caller)
  onsitePhone?: string;          // Optionnel (peut = caller)
  onsiteSameAsCaller: boolean;  // Checkbox
  
  // Responsable (optionnel)
  responsibleName?: string;      // Optionnel (peut = caller)
  responsiblePhone?: string;     // Optionnel (peut = caller)
  responsibleSameAsCaller: boolean; // Checkbox
  
  // Localisation (REQUIS: adresse OU GPS)
  locationAddress?: string;      // Requis si pas GPS
  locationGPS?: {                // Requis si pas adresse
    lat: number;
    lng: number;
    source: 'mapbox' | 'manual' | 'driver-link';
    confidence?: number;
  };
  
  // Types bris (REQUIS: minimum 1)
  problemTypes: string[];        // REQUIS (min 1)
  problemDescription?: string;   // Optionnel
  
  // Facturation (REQUIS: email OU sms)
  billingMethod: 'email' | 'sms' | 'both'; // REQUIS
  billingEmail?: string;         // Requis si email
  billingSMS?: string;           // Requis si sms
}
```

---

## 🎨 States Visuels

### Breadcrumb States
```css
/* Étape actuelle */
.step-active {
  background: blue-600;
  color: white;
  border: blue-600;
}

/* Étape visitée avec info */
.step-complete {
  background: green-50;
  border: green-500;
  color: green-700;
  icon: ✓
}

/* Étape visitée sans info */
.step-incomplete {
  background: amber-50;
  border: amber-400;
  color: amber-700;
  icon: !
}

/* Étape non visitée */
.step-unvisited {
  background: slate-50;
  border: slate-200;
  color: slate-400;
}
```

### Validation Banner

**Info complète** (tout bon):
```css
.validation-success {
  background: green-50;
  border: green-200;
  color: green-800;
  icon: ✅
}
```

**Info critique manquante**:
```css
.validation-warning {
  background: amber-50;
  border: amber-300;
  color: amber-900;
  icon: ⚠️
}
```

**Info optionnelle manquante**:
```css
.validation-info {
  background: blue-50;
  border: blue-200;
  color: blue-800;
  icon: ℹ️
}
```

---

## ✅ Plan d'Implémentation Phase 1

### Fichiers à Modifier
1. `components/dispatcher/CreateIncidentModal.tsx`
   - Enlever validation stricte
   - Breadcrumb cliquable
   - Types multiples
   - Validation publish intelligente
   - Mapbox geocoding auto

### Nouvelles APIs
2. `app/api/dispatcher/incidents/route.ts`
   - Accepter données partielles
   - Validation flexible serveur
   - Géocodage Mapbox côté serveur

### Variables Environnement
3. `.env.local`
   - Ajouter `NEXT_PUBLIC_MAPBOX_TOKEN`
   - (Déjà existant normalement)

---

## 🧪 Scénarios de Test

### Scénario 1: Info Désordonnée (Réaliste)
```
Dispatcher reçoit appel:
1. "Mon camion est en panne!" 
   → Va étape 4, entre "Système hydraulique"
   
2. "C'est Transport Bolduc"
   → Click breadcrumb étape 1, entre compagnie
   
3. "Je suis Marc, 819-555-1234"
   → Click breadcrumb étape 2, entre appelant
   
4. "123 Rue Principale, Rouyn"
   → Click breadcrumb étape 3, entre adresse
   → Mapbox trouve GPS auto ✓
   
5. Click "Publier"
   → ⚠️ Manque moyen facturation
   → Complète email
   → Publie ✅
```

### Scénario 2: Route Sans Adresse
```
1. Entre: "Route 117 km 45"
2. Mapbox: ⚠️ GPS imprécis
3. Bouton "Envoyer Lien GPS" apparaît
4. Click → Lien copié
5. Envoie SMS au chauffeur
6. Chauffeur partage position
7. GPS mis à jour dans formulaire ✓
8. Peut publier
```

### Scénario 3: Minimum Viable
```
Entre seulement:
- Compagnie: "Transport ABC"
- Appelant: "Marc" + "819-555-1234"
- Adresse: "123 Rue, Rouyn"
- Type: "Hydraulique"
- Facturation: SMS 819-555-1234

Click Publier:
✓ Accepté (info minimale complète)
⚠️ Note optionnelle: Email manquant
```

---

## ❓ Confirmation Avant Code

**Est-ce que cette approche est correcte**?

1. ✅ Aucun champ required pendant saisie
2. ✅ Breadcrumb 100% cliquable
3. ✅ Types multiples avec [+ Ajouter]
4. ✅ Mapbox auto-geocode adresse → GPS
5. ✅ GPS Link pour chauffeur (copie lien pour l'instant, SMS auto plus tard)
6. ✅ Validation intelligente au publish seulement
7. ✅ Warning jaune (pas erreur rouge) si info manquante
8. ✅ Option "Publier quand même" disponible

**Ton accord pour commencer?** 🚀