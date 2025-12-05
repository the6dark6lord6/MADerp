# MAD Services - Résumé Exécutif

## 🎯 Vision

**"Le UBER de la mécanique mobile"** - Plateforme habilitante avec transparence intrinsèque

---

## 💡 Innovation Clé: Prompts Contextuels Spatio-Temporels

### Le Problème Traditionnel

**Systèmes de gestion classiques**:
- Checklists arbitraires déconnectées du contexte
- Micro-gestion qui aliène les professionnels
- Disputes fréquentes ("j'ai oublié", "je n'ai pas pu", etc.)
- Surface d'argumentation énorme

### Notre Solution: Just-in-Time Prompting

**Prompts au bon moment/lieu**:
```
ARRIVÉE sur site (geofence)
  → "Photo AVANT maintenant (impossible à reprendre plus tard!)"
  
TRAVAIL EN COURS
  → Aucun prompt (le pro travaille)
  
TERMINÉ (tech déclenche)  
  → "Photo APRÈS + rapport avant de partir"
  
DÉPART (geofence exit)
  → Validation auto OU alerte si manques (dernière chance!)
```

### Pourquoi C'est Différent

**Dimensions critiques**:

1. **Temporel**: 
   - Photo "avant" = impossible après réparation
   - Photo "après" = impossible avant réparation
   - Horodatage automatique = ordre non-falsifiable

2. **Spatial**:
   - Photo km 507 Baie-James = impossible à refaire à Notre-Dame-du-Nord (500km plus loin)
   - Geofencing = dernière chance de capture avant impossibilité physique

3. **Résultat**:
   - **Zéro surface d'argumentation** - Les faits sont là, horodatés/géolocalisés
   - **Transparence intrinsèque** - Timeline visible par tous en temps réel
   - **Aide contextuelle** - Pas de gardiennage, juste des rappels intelligents

---

## 📊 Transparence pour Tous

### Vue Client (Temps Réel)
```
Votre intervention #1234
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ 14:15 Tech Jean arrivé
✅ 14:17 Photo problème reçue
⏳ 14:18 Réparation en cours...
✅ 16:05 Photo résultat reçue
✅ 16:07 Rapport reçu
✅ 16:10 Terminé

→ Client voit progression live
→ Aucune zone grise
→ Confiance totale
```

### Vue Tech (Même Données)
```
Intervention #1234
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ Photos soumises au bon moment
✅ Rapport soumis avant départ
✅ Facturation en cours
💰 Paiement prévu: [montant]

→ Tech sait qu'il a tout fait
→ Pas de stress post-intervention
→ Paiement automatique garanti
```

### Vue Manager (Même Données)
```
Intervention #1234 - Jean T.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Km: 120km (Matagami → Km 507)
Temps: 1h52 (arrivée → départ)
Photos: 2/2 ✅
Rapport: Soumis ✅
Status: ✅ Facturable sans révision

→ Manager voit compliance
→ 90% auto-facturable
→ Intervention seulement si alerte
```

**Résultat**: Tout le monde voit les MÊMES faits, pas d'interprétation, pas de débat.

---

## 🚫 Ce Qu'on NE Fait PAS

### Anti-Patterns Évités

❌ **Checklists arbitraires**
- "Avez-vous vérifié la pression? Cochez ici"
- Gardiennage condescendant
- Déconnecté du contexte réel

❌ **Micro-gestion du process**
- "Étape 1: faire X, Étape 2: faire Y..."
- Les pros savent travailler
- Friction inutile

❌ **Surveillance excessive**
- Alertes pour 5min de pause
- Tracking de chaque mouvement
- Traiter comme des employés suspects

❌ **Blocages arbitraires**
- "Impossible de continuer sans..."
- Validations avant le moment critique
- Workflow rigide déconnecté de la réalité terrain

---

## ✅ Ce Qu'on FAIT

### Patterns Adoptés

✅ **Poka-Yoke contextuel**
- Prompts au bon moment/lieu
- "Aide-mémoire intelligent, pas surveillance"
- Empêche les oublis sans infantiliser

✅ **Autonomie professionnelle**
- Les mécaniciens décident comment travailler
- On demande seulement les preuves pour le client
- Rapport libre, pas formulaire rigide

✅ **Capture automatique**
- GPS, temps → automatique, pas de saisie manuelle
- Horodatage → système, pas le tech
- Geofencing → détection, pas déclaration

✅ **Just-in-Time Prompting**
- Arrivée → Photo avant
- Terminé → Photo après + rapport
- Départ → Validation finale
- Temps → Avertissement précoce si dépassement

---

## 🎨 Expérience Utilisateur

### Interface Tech Mobile (3 Interactions)

**1. À l'arrivée (prompt auto)**:
```
┌─────────────────────────┐
│ 📍 Arrivé!              │
│                         │
│ 📸 Photo problème       │ ← Click = Camera
│ [Prendre]               │
│                         │
│ 📝 Nature: [Alternateur]│ ← Dropdown simple
│                         │
│ [Capturer] ✅           │
└─────────────────────────┘
```

**2. Pendant travail**:
```
┌─────────────────────────┐
│ Intervention #1234      │
│                         │
│ ⏱️ Temps: 1h23         │ ← Timer visible
│ 📍 Sur site            │ ← Status
│                         │
│ [Terminer]             │ ← Quand fini
└─────────────────────────┘
```

**3. À la fin (prompt au clic)**:
```
┌─────────────────────────┐
│ 🔧 Terminé?             │
│                         │
│ 📸 Photo résultat       │ ← Click = Camera
│ [Prendre]               │
│                         │
│ 📝 Rapport:             │
│ ┌─────────────────┐    │
│ │ Remplacé        │    │ ← Textarea libre
│ │ alternateur...  │    │
│ └─────────────────┘    │
│                         │
│ [Soumettre] ✅          │
└─────────────────────────┘
```

**Total: 3 écrans, 2 photos, 1 textarea**. C'est tout.

---

## 💼 Bénéfices Business

### Pour MAD Services

**Opérationnel**:
- 90% interventions auto-facturables (pas de révision manuelle)
- Réduction 90% des disputes client
- Timeline audit complète pour légal/assurance

**Croissance**:
- Rétention mécaniciens élevée (système respectueux)
- Recommandations bouche-à-oreille
- Scalabilité (automatisation maximale)
- Réputation de transparence

### Pour les Mécaniciens

**Workflow**:
- App aide, ne harcèle pas
- Zéro paperasse inutile
- Focus sur le travail, pas la documentation

**Financier**:
- Paiement automatique garanti si compliance
- Pas de disputes sur facturation
- Timeline prouve leur professionnalisme

### Pour les Clients

**Confiance**:
- Voit progression en temps réel
- Photos avant/après garanties
- Rapport détaillé automatique

**Transparence**:
- Facturation claire (km + temps)
- Aucune zone grise
- Timeline horodatée complète

---

## 🔧 État Actuel (Phase 1 Complete)

### ✅ Fait
- Base de données complète (14 tables)
- 10 types d'intervention (simplifiés, sans checklist)
- 11 points de service (Abitibi + Baie-James)
- Auth avec rôles (tech, dispatcher, admin, superadmin)
- Documentation complète philosophie + specs techniques

### 🔨 Prochaines Étapes

**Phase 2 - Geofencing & Auto-Punch**:
- GPS consolidation (4 sources)
- Geofence detection (enter/exit)
- State machine simplifié
- Auto-punch triggers

**Phase 3 - Interface Tech Mobile**:
- **Prompts contextuels** (arrivée, terminé, départ)
- Capture photo native
- Textarea rapport libre
- Timeline temps réel

**Phase 4 - Dispatcher Dashboard**:
- Carte temps réel tous les techs
- Assignation interventions
- Monitoring compliance
- Gestion alertes

---

## 📜 Documentation

**Essentiel à lire**:
1. `docs/PHILOSOPHY.md` - Vision complète et principes
2. `docs/CONTEXTUAL_PROMPTS.md` - Spécifications techniques prompts
3. `docs/intervention-types.md` - Types et livrables
4. `docs/CHANGELOG.md` - Historique décisions

**Scripts utiles**:
```bash
# Gestion types d'intervention
npx tsx scripts/list-intervention-types.ts
npx tsx scripts/seed-intervention-types.ts  # (désactivé — créer manuellement)
npx tsx scripts/clear-intervention-types.ts

# Gestion utilisateurs
npx tsx scripts/list-users.ts
npx tsx scripts/clear-users.ts
npx tsx scripts/set-superadmin.ts
```

---

## 🎯 Règle d'Or

> **"Est-ce que cette feature aide le mécano à mieux servir le client,  
> ou est-ce qu'elle le ralentit pour satisfaire un désir de contrôle?"**

Si c'est la deuxième option → **ne pas implémenter**.

---

## 💡 Slogan Interne

**"Faciliter le travail des pros, pas les contrôler comme des enfants."**

C'est toute la différence entre une plateforme qui réussit et un système que tout le monde déteste.

---

**Dernière mise à jour**: 2025-11-10  
**Version**: 1.0 - Foundation + Philosophy  
**Statut**: Phase 1 Complete, Ready for Phase 2
