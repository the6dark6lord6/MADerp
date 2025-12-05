# 🎯 Concepts Core - Responsabilité & Faute

## 💎 Innovation Clé: Système de Responsabilité Dynamique

Ces concepts sont **fondamentaux** pour MAD Services et le différencient de TOUS les autres CRM.

---

## 🏃 Concept 1: Responsabilité = Bâton de Relais

### Principe Fondamental

**La responsabilité est un bâton qui se transmet** de personne en personne dans la chaîne, du début à la fin (réception paiement).

```
Dispatcher → Tech → Client → Comptabilité → Paiement reçu ✅
    ↓         ↓       ↓            ↓
  [Bâton] [Bâton] [Bâton]     [Bâton]
```

### Métaphore: La Patate Chaude 🔥

**Règle**: Si tu retiens la "patate chaude" trop longtemps, elle brûle!

**Conséquences automatiques**:
- Timer visible pour celui qui a le bâton
- Alertes escalade si trop long
- Doit justifier **pourquoi** et **comment** il bottleneck
- Dashboard montre qui retient quoi depuis combien de temps
- Méta-modérateur temporel automatique

### Exemple de Flow avec Timers

```
1. Intervention créée
   Responsabilité: Dispatcher
   Timer: 15 minutes pour assigner
   ⏰ Si dépassé → Alert: "Pourquoi pas assigné?"

2. Intervention assignée à tech
   Responsabilité: Tech
   Timer: 30 minutes pour accepter
   ⏰ Si dépassé → Alert: "Tech ne répond pas"

3. Tech accepte
   Responsabilité: Tech (en route)
   Timer: Temps trajet estimé + 20%
   ⏰ Si dépassé → Alert: "Retard trajet, justifier"

4. Tech arrive sur site
   Responsabilité: Tech (diagnostic-réparation)
   Timer: Pool temps standard
   ⏰ Si dépassé → Escalade obligatoire (aviseur/répartiteur)

5. Tech termine intervention
   Responsabilité: Tech (documentation)
   Timer: 15 minutes pour soumettre rapport
   ⏰ Si dépassé → Alert: "Rapport manquant"

6. Intervention complétée
   Responsabilité: Dispatcher
   Timer: 24h pour valider et facturer
   ⏰ Si dépassé → Alert: "Facturation en retard"

7. Facture envoyée
   Responsabilité: Client
   Timer: Net 30 jours
   ⏰ Si dépassé → Relances automatiques

8. Paiement reçu ✅
   Responsabilité: AUCUNE (terminé!)
   Bâton remis, cycle complété!
```

### Dashboard "Qui Retient Quoi?"

```
┌─────────────────────────────────────────────────┐
│ 🔥 Patates Chaudes Actives                     │
├─────────────────────────────────────────────────┤
│                                                 │
│ ⚠️ Pierre Dubois (Dispatcher)                  │
│    3 interventions non-assignées               │
│    Depuis: 45 min (limite: 15 min) 🔴         │
│    [Justifier] [Assigner maintenant]           │
│                                                 │
│ ⏰ Jean Tremblay (Tech)                        │
│    En route vers Transport ABC                 │
│    Depuis: 35 min (ETA: 30 min) 🟡            │
│    Statut OK (léger retard)                    │
│                                                 │
│ ✅ Sophie Gagnon (Admin)                       │
│    Aucune patate chaude                        │
│    Performance: 98% on-time                    │
└─────────────────────────────────────────────────┘
```

### Base de Données

```sql
responsibility_chain:
  - id
  - incident_id
  - holder_user_id (qui a le bâton maintenant)
  - holder_role (tech/dispatcher/client/comptabilité)
  - received_at (timestamp)
  - expected_duration_minutes
  - deadline_at (calculated)
  - status (on_time/warning/overdue)
  - next_holder_user_id (à qui passer)

responsibility_handoff:
  - id
  - incident_id
  - from_user_id
  - to_user_id
  - handoff_at
  - duration_held_minutes
  - was_on_time (boolean)
  - justification (si en retard)
```

---

## ⚖️ Concept 2: Détermination de Faute

### Principe Fondamental

**Quand quelque chose va mal, il faut déterminer QUI est responsable** pour savoir QUI paie.

### 4 Scénarios de Faute

#### 1. Faute Tech ❌ → UNPAID

**Exemples**:
- Tech oublie outils
- Tech fait erreur diagnostic
- Tech endommage équipement client
- Tech ne respecte pas standards

**Conséquence**: 
- Temps/matériel NON facturé au client
- Tech absorbe le coût
- Incident marqué: `billing_responsibility: 'tech'`

#### 2. Faute Client 💰 → BILLABLE

**Exemples**:
- Client a menti sur le problème
- Client n'a pas mentionné historique
- Client refuse accès nécessaire
- Client change les specs en cours

**Conséquence**:
- TOUT facturé au client (temps + déplacements)
- Surcharge possible si abus
- Incident marqué: `billing_responsibility: 'client'`

#### 3. Faute MAD 🏢 → MAD_EXPENSE

**Exemples**:
- Dispatcher donne mauvaises infos
- Pièces promises pas disponibles
- Mauvaise estimation temps
- Erreur administrative

**Conséquence**:
- MAD absorbe coûts additionnels
- Client facturé tarif normal seulement
- Incident marqué: `billing_responsibility: 'mad'`

#### 4. Aucune Faute (Force Majeure) 🌩️ → BILLABLE

**Exemples**:
- Panne imprévue pendant réparation
- Pièce défectueuse (pas la faute du tech)
- Conditions météo extrêmes
- Problème caché impossible à détecter

**Conséquence**:
- Facturé au client (c'est leur équipement)
- Documenté comme imprévisible
- Incident marqué: `billing_responsibility: 'client'` avec note

### Modal Détermination de Faute

**Trigger**: Quand quelque chose va mal (dépassement, problème, escalade)

```
┌──────────────────────────────────────────┐
│ ⚖️ Détermination de Responsabilité      │
│                                          │
│ Un problème est survenu:                │
│ "Pièce nécessaire manquante"            │
│                                          │
│ Qui est responsable?                    │
│                                          │
│ ○ Faute Tech                            │
│   Le tech aurait dû vérifier            │
│   → Temps NON facturé                   │
│                                          │
│ ○ Faute Client                          │
│   Client n'a pas mentionné besoin       │
│   → Tout facturé + surcharge            │
│                                          │
│ ○ Faute MAD                             │
│   Dispatcher a mal évalué               │
│   → MAD absorbe coût additionnel        │
│                                          │
│ ○ Aucune faute (imprévisible)           │
│   Problème caché, impossible prévoir    │
│   → Facturé client (équipement)         │
│                                          │
│ 📹 Vidéo justification requise          │
│ [Enregistrer] [Joindre fichier]        │
│                                          │
│ 📝 Explication détaillée:               │
│ [Textarea...]                           │
│                                          │
│ [Soumettre Détermination]               │
└──────────────────────────────────────────┘
```

### Règles de Détermination

**Toujours avec preuves**:
- 📹 Vidéo obligatoire
- 📸 Photos contexte
- 📝 Explication détaillée
- ⏰ Timeline horodatée

**Validation**:
- Dispatcher révise
- Admin peut override (avec justification)
- Superadmin final say

**Transparence totale**:
- Client voit détermination
- Tech voit détermination
- Tout le monde voit même facts
- → **Zéro surface d'argumentation**

### Base de Données

```sql
fault_determination:
  - id
  - incident_id
  - determined_by_user_id
  - determined_at
  - fault_party (tech/client/mad/none)
  - billing_responsibility (tech/client/mad)
  - reason_category (enum)
  - explanation (text)
  - video_proof_url
  - photo_proof_urls (JSON)
  - reviewed_by_user_id
  - review_status (pending/approved/contested)
  - financial_impact (montant)

billing_override:
  - id
  - incident_id
  - original_billing
  - new_billing
  - override_by_user_id
  - override_reason
  - approved_by_superadmin
```

---

## 🔧 Concept 3: Modal "Readiness Check"

### Principe

**AVANT de partir**, tech confirme qu'il a TOUT ce qu'il faut.

**Pourquoi critique?**:
- Évite retours inutiles
- Détermination de faute claire dès le début
- Si tech dit "oui j'ai tout" puis manque quelque chose → **Faute Tech**

### Placement dans Flow

```
1. Tech accepte intervention ✅

2. 🔧 MODAL READINESS CHECK (NOUVEAU)
   "As-tu tout ce qu'il te faut?"
   
   → OUI: Part en confiance
   → NON: Déclare ce qui manque
          → Escalade pour obtenir
          → Nouvelle approval avant départ

3. Tech part sur route
```

### Contenu Modal

```
┌──────────────────────────────────────────┐
│ 🔧 Vérification avant départ             │
│                                          │
│ As-tu TOUT ce qu'il te faut pour cette  │
│ intervention?                            │
│                                          │
│ ✅ Outils nécessaires                   │
│ ✅ Pièces (ou possibilité d'acheter)    │
│ ✅ EPI (équipement protection)          │
│ ✅ Autre équipement spécialisé          │
│                                          │
│ [✅ Oui, j'ai tout]  [❌ Il me manque...] │
└──────────────────────────────────────────┘
```

**Si "Oui, j'ai tout"**:
- Tech part
- **ENGAGEMENT**: Si quelque chose manque ensuite → Faute Tech

**Si "Il me manque..."**:
```
┌──────────────────────────────────────────┐
│ ❌ Que te manque-t-il?                   │
│                                          │
│ Catégorie:                              │
│ ○ Outil spécialisé                      │
│ ○ Pièce de rechange                     │
│ ○ EPI spécifique                        │
│ ○ Documentation/specs                   │
│ ○ Autre                                 │
│                                          │
│ Description précise:                    │
│ [Textarea détaillée...]                 │
│                                          │
│ Où peut-on l'obtenir?                   │
│ ○ Magasin local (j'y vais)             │
│ ○ Fournisseur MAD                       │
│ ○ Chez le client                        │
│ ○ Inconnu / besoin aide                │
│                                          │
│ Temps additionnel estimé:               │
│ [__] minutes                            │
│                                          │
│ [Envoyer Demande]                       │
└──────────────────────────────────────────┘
```

### Workflow Escalade

**Tech manque quelque chose**:
1. Soumet demande via modal
2. → **Responsabilité passe à**: Dispatcher + Responsable MAD
3. → **Nouveau timer démarre**: 30min pour résoudre
4. Options:
   - Tech va chercher lui-même (temps facturé)
   - MAD livre sur site
   - Client fournit
   - Intervention reportée

**Approbation requise**:
```
┌──────────────────────────────────────────┐
│ 📋 Demande d'Équipement                  │
│                                          │
│ De: Jean Tremblay (Tech)                │
│ Intervention: Transport ABC              │
│                                          │
│ Manquant: Clé dynamométrique 500 lb-ft  │
│                                          │
│ Solution proposée:                       │
│ Achat magasin local (Canadian Tire)     │
│ Coût estimé: $150                       │
│ Temps additionnel: 45 min               │
│                                          │
│ Qui paie?                               │
│ ○ MAD (investissement)                  │
│ ○ Client (équipement spécialisé)       │
│ ○ Tech (aurait dû avoir)                │
│                                          │
│ [❌ Refuser]  [✅ Approuver]            │
└──────────────────────────────────────────┘
```

### Moteur de Recherche (Phase Future)

**Concept**: Base de données équipement

```
┌──────────────────────────────────────────┐
│ 🔍 Recherche Équipement                  │
│                                          │
│ [Clé dynamométrique 500__________]  🔍  │
│                                          │
│ Résultats:                              │
│                                          │
│ ✅ Disponible chez MAD (Amos)           │
│    Clé dynamométrique Snap-On 500 lb-ft │
│    Distance: 45 min                     │
│    [Réserver]                           │
│                                          │
│ 🏪 Magasin Local (Val-d'Or)            │
│    Canadian Tire - Rayon outils         │
│    Distance: 15 min                     │
│    Coût estimé: $150                    │
│    [Voir carte]                         │
│                                          │
│ 📦 Fournisseur (commande)               │
│    Livraison: 2-3 jours                 │
│    [Pas urgent]                         │
└──────────────────────────────────────────┘
```

### Base de Données

```sql
readiness_check:
  - id
  - incident_id
  - tech_id
  - checked_at
  - has_everything (boolean)
  - missing_items (JSON) // si non
  
missing_equipment_request:
  - id
  - incident_id
  - tech_id
  - item_category (tool/part/epi/other)
  - item_description
  - source_option (store/mad/client/unknown)
  - estimated_time_minutes
  - estimated_cost
  - request_status (pending/approved/rejected)
  - approved_by_user_id
  - billing_responsibility (tech/client/mad)
  
equipment_inventory:
  - id
  - name
  - category
  - location_point_id
  - available (boolean)
  - last_used_by_tech_id
```

---

## 📊 Integration dans le Système

### State Machine Étendu

**Nouveaux états**:
```
TRAVELING → AWAITING_EQUIPMENT → (resolved) → TRAVELING
            ↓
            (timeout 30min)
            ↓
         INTERVENTION_PAUSED
```

**Nouveaux events**:
```
tech_missing_equipment
equipment_request_submitted
equipment_request_approved
equipment_request_rejected
equipment_obtained
```

### Notifications Automatiques

**Tech manque équipement**:
- → Dispatcher: "Tech demande équipement"
- → Responsable MAD: "Approuver demande $XXX"
- → Client (si applicable): "Délai équipement spécialisé"

**Timer responsabilité**:
- → Holder: "Tu as le bâton depuis X min (limite Y min)"
- → Manager: "Pierre retient 3 dossiers > limite"
- → Dashboard: Red flag visible

**Fault déterminée**:
- → Tech: "Faute déterminée: Client → Facturé complet"
- → Client: "Coûts additionnels car info manquante"
- → Comptabilité: "Ajuster facturation selon fault"

---

## 🎯 Valeur de Ces Concepts

### Avantages Business

**Zéro Argumentation**:
- Timeline horodatée montre QUI retient QUAND
- Détermination de faute avec preuves
- Même facts pour tout le monde

**Optimisation Flow**:
- Patate chaude force réactivité
- Bottlenecks visibles immédiatement
- Performance tracking automatique

**Facturation Juste**:
- Celui qui cause coût additionnel PAIE
- Tech protégé si pas sa faute
- Client protégé si pas sa faute
- MAD protégé si pas sa faute

**Accountability**:
- Chacun responsable de son segment
- Justifications requises si retard
- Performance mesurable

### Différenciation Marché

**Aucun autre CRM a ça**:
- Responsabilité dynamique avec timer ✨
- Détermination de faute automatisée ✨
- Méta-modérateur temporel ✨
- Transparence totale timeline ✨

---

## 🗓️ Roadmap Implémentation

### Phase Actuelle (MVP)
- [x] Concepts documentés
- [ ] **Modal Readiness Check (maintenant)**
- [ ] Basic fault determination (manuel)
- [ ] Timer responsabilité simple

### Phase 4
- [ ] Dashboard "Patates Chaudes"
- [ ] Notifications automatiques timer
- [ ] Workflow escalade équipement

### Phase 5
- [ ] Moteur recherche équipement
- [ ] Inventory management
- [ ] Auto-fault determination (ML)

### Phase 6
- [ ] Analytics responsabilité
- [ ] Performance scoring
- [ ] Predictive alerting

---

## ✅ Action Immédiate

**Créer Modal Readiness Check**:

Fichier: `components/modals/ReadinessCheckModal.tsx`

Placement: Entre Acceptance et départ (avant TRAVELING)

Durée: 1 heure

**Tu veux que je l'implémente maintenant?** 🚀
