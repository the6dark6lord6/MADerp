# ✅ Modals Diagnostic & Réparation - Flow Simplifié Créé!

## 🎯 Nouveau Design (Meilleur!)

### 2 Modals Ultra-Simples

**DiagnosticModal** 🔍:
- Seule action: 📹 Vidéo hypothèse (30-90s)
- Submit → Auto-open RepairModal

**RepairModal** 🔧:
- Action 1: 📹 Vidéo réparation (30-90s)
- Action 2: ❓ "Problème réglé?" O/N
- Si OUI → Photos réparation
- Si NON → Retour DiagnosticModal

---

## 🔄 Flow Automatique

### Problème Simple (1 Cycle)

```
📍 Arrival → Photos initiales
    ↓
🔍 DIAGNOSTIC (auto-open!)
    Tech: 📹 "Mon hypothèse: alternateur défectueux car..."
    Submit vidéo
    ↓
🔧 REPAIR (auto-open!)
    Tech: 📹 "Je remplace alternateur OEM #67890..."
    Submit vidéo
    ↓
❓ "Problème réglé?"
    Tech: ✅ OUI
    ↓
📸 Photos réparation
    ↓
✅ Problème fermé!
```

### Problème Complexe (Multiple Cycles)

```
🔍 DIAG Cycle 1
    📹 "Hypothèse: alternateur"
    ↓
🔧 REPAIR Cycle 1
    📹 "Remplacement alternateur"
    ❓ Réglé? → ❌ NON
    ↓
🔍 DIAG Cycle 2 (auto-open!)
    📹 "Nouvelle hypothèse: courroie"
    ↓
🔧 REPAIR Cycle 2
    📹 "Remplacement courroie"
    ❓ Réglé? → ✅ OUI
    ↓
📸 Photos
    ↓
✅ Problème fermé!
```

### Multi-Problèmes

```
Problème #1: Démarrage
🔍 → 🔧 → NON → 🔍 → 🔧 → OUI ✅

Problème #2: Freins
🔍 → 🔧 → OUI ✅

Problème #3: Fuite
🔍 → 🔧 → NON → 🔍 → 🔧 → OUI ✅

Tous réglés → Finalization
```

---

## 🎨 Contenu des Modals

### DiagnosticModal

**Affiche**:
- Problème #X (Tentative #Y si > 1)
- Description problème
- Instructions vidéo (4 points)
- Video recorder placeholder
- Submit button

**Interactions**:
- 📹 Enregistrer → Simule vidéo (dev)
- ✅ Soumettre → Passe à repair

**Texte submit button**:
- Sans vidéo: "📹 Enregistrer vidéo d'abord"
- Avec vidéo: "✅ Soumettre Hypothèse → Réparation"

### RepairModal

**Phase 1: Vidéo**
- Hypothèse rappelée
- Instructions vidéo (4 points)
- Video recorder
- Submit vidéo

**Phase 2: Question** (après vidéo)
- ✅ Vidéo confirmée
- ❓ "Le problème est-il réglé?"
- 2 boutons: ❌ Non / ✅ Oui
- Info prochaine étape

**Si OUI**:
- Prompt photos
- Photos réparation
- Problème fermé

**Si NON**:
- Modal ferme
- DiagnosticModal rouvre (nouveau cycle)

---

## 💡 Pourquoi C'est Meilleur

### Simplicité Cognitive

**1 action à la fois**:
- Diagnostic → Juste vidéo
- Réparation → Vidéo puis O/N
- Pas de formulaire complexe

**Flow guidé**:
- Modals s'ouvrent seuls
- Ordre logique
- Impossible de se perdre

### Rapidité

**Moins de friction**:
- Parler dans vidéo (rapide)
- Vs écrire dans textarea (lent)
- 2 clics vs 7 clics

### Qualité Documentation

**Vidéo > Texte**:
- Montre le problème
- Explique le raisonnement
- Capture contexte
- Preuve professionnelle

---

## 🗄️ Structure Données

### Table: problem_cycle

```sql
id
incident_id
problem_number (1, 2, 3...)
problem_description
cycle_number (1, 2, 3...)
diagnostic_video_url
diagnostic_submitted_at
repair_video_url
repair_submitted_at
is_resolved (boolean)
photos_after_repair (JSON array)
created_at
```

### Exemple Timeline

**Problème 1 - 2 cycles**:
```javascript
[
  {
    problem_number: 1,
    problem_description: "Véhicule ne démarre pas",
    cycle_number: 1,
    diagnostic_video_url: "diag1.mp4",
    repair_video_url: "repair1.mp4",
    is_resolved: false,
    photos_after_repair: []
  },
  {
    problem_number: 1,
    problem_description: "Véhicule ne démarre pas",
    cycle_number: 2,
    diagnostic_video_url: "diag2.mp4",
    repair_video_url: "repair2.mp4",
    is_resolved: true,
    photos_after_repair: ["photo1.jpg", "photo2.jpg", "photo3.jpg"]
  }
]
```

---

## 🎯 Implementation Status

### ✅ Créé

- [x] DiagnosticModal.tsx (200+ lignes)
- [x] RepairModal.tsx (220+ lignes)
- [x] Spec complète documentée
- [x] Exported dans index.ts

### ⏳ TODO

- [ ] Integration ModalOrchestrator
- [ ] Integration InterventionView
- [ ] Auto-open logic
- [ ] Video upload real (pas simulation)
- [ ] Photo upload après repair
- [ ] DB schema migration
- [ ] API endpoints new structure

### 📊 Comparaison

**Ancien (IterationModal)**:
- 1 modal complexe
- 250 lignes
- 6-7 champs
- Mode toggle
- Outcome selection

**Nouveau (Diag + Repair)**:
- 2 modals simples
- 420 lignes total
- 1 action par modal
- Flow automatique
- Question O/N simple

**Lignes +70% mais UX 10x meilleure!**

---

## 🚀 Prochaine Étape

**Integration**:
1. Ajouter 'diagnostic' et 'repair' à ModalContext
2. Wire dans ModalOrchestrator
3. Create handlers InterventionView
4. Auto-open après arrival
5. Test flow complet

**Durée**: 1-2 heures

**Tu veux que je continue l'integration?** 🚀

---

**Ces 2 modals vont rendre l'app tellement plus facile à utiliser!** 🎯
