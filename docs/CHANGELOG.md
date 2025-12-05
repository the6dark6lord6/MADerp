# Changelog MAD Services

## 2025-11-10 - Philosophie Produit Clarifiée + Prompts Contextuels

### 🎯 Changement Majeur: Modèle Plateforme avec Poka-Yoke Contextuel

**Décision**: MAD Services adopte le modèle "UBER de la mécanique" avec **prompts contextuels intelligents** (pas micro-gestion).

**Distinction critique**:
- ❌ Checklist arbitraire = "Cochez 15 items pour prouver que vous savez travailler"
- ✅ Prompts contextuels = "Photo AVANT maintenant (impossible à reprendre plus tard!)"

### ❌ Retiré
- **Checklists détaillées** - Gardiennage "nanny style" qui aliène les mécaniciens
- **Micro-gestion des étapes** - Les pros savent faire leur job
- **Validations excessives** - Friction inutile

### ✅ Conservé (Essentiels)
- **Photos** (avant/après) - Preuve visuelle pour le client
- **Rapport final** - Description libre du travail effectué
- **GPS/Temps** - Facturation transparente (automatique)

### 📝 Nouveau: Rapport Libre

Format simple et naturel:
```
"Problème: courroie alternateur pétée
 Solution: remplacé courroie + tendeur  
 Pièces: courroie Gates K060912
 Recommandations: tout est ok"
```

**Pas de**:
- Champs multiples
- Formulaires complexes
- Validations bloquantes

### 📚 Documentation Ajoutée

**`docs/PHILOSOPHY.md`** - Vision complète du produit:
- Mécaniciens = clients internes
- Modèle Web2 vs corporate
- Poka-Yoke contextuel (pas gardiennage)
- Dimensions spatio-temporelles
- Transparence intrinsèque = zéro argumentation
- UX sans friction
- Patterns et anti-patterns

**`docs/CONTEXTUAL_PROMPTS.md`** - Spécification technique:
- 4 triggers de prompts (arrivée, temps, terminé, départ)
- Modals contextuels just-in-time
- Flow complet avec tous les prompts
- Design principles
- Anti-patterns à éviter
- Implémentation technique (Phase 3)

**`docs/intervention-types.md`** (simplifié):
- 10 types d'intervention
- Temps standards ajustables
- Photos minimales (avant/après)
- Pas de checklist

### 🗄️ Base de Données

**Types d'intervention recréés** avec philosophie simplifiée:
- 10 types actifs
- Tous permettent sauvegarde partielle
- `requiredChecklist` vide pour tous
- `requiredPhotos` minimal (avant/après)

### 🛠️ Scripts

**Nouveaux**:
- `scripts/clear-intervention-types.ts` - Reset des types
- `scripts/seed-intervention-types.ts` - Version simplifiée (désactivé depuis que les types sont créés manuellement)

**Existants**:
- `scripts/list-intervention-types.ts` - Affichage détaillé

### 🎨 Implications UX (à implémenter Phase 3)

**Interface Tech Mobile avec Prompts Contextuels**:

**Séquence**:
1. **Arrivée détectée** → Modal: "Photo AVANT + confirmer problème"
2. **Travail en cours** → Timer visible, aucun prompt
3. **Tech clique "Terminé"** → Modal: "Photo APRÈS + rapport"
4. **Départ détecté** → Validation auto OU alerte si manques

**Avantages**:
- Zéro oubli possible (prompts au bon moment/lieu)
- Impossible de reprendre photo 500km plus loin
- Timeline claire pour tous (client, manager, tech)
- Zéro surface d'argumentation

**Pas de**:
- Checklists arbitraires
- Blocages avant le moment critique
- Prompts hors contexte

### 🎯 Objectifs Business

**Court terme**:
- **Mécaniciens aiment l'app** → Système aide, ne harcèle pas
- **Zéro disputes client** → Timeline transparente, preuves auto-capturées
- **Facturation automatique** → 90% des interventions sans révision manuelle

**Long terme**:
- Rétention mécaniciens élevée
- Recommandations bouche-à-oreille
- Scalabilité (automatisation maximale)
- Réputation de transparence

### 💡 Innovation Clé

**Dimensions spatio-temporelles** = game changer:
- Photo "avant" = **impossible** à reprendre après réparation (temporel)
- Photo sur site = **impossible** à refaire 500km plus loin (spatial)
- Prompts au bon moment = **aide contextuelle**, pas contrôle arbitraire

→ Zéro surface d'argumentation, transparence intrinsèque au système

---

## Prochaines Étapes

**Phase 2** (à venir):
- Geofencing + auto-punch
- GPS consolidation
- State machine simplifié (sans over-engineering)

**Phase 3** (UI):
- Interface tech mobile minimale
- Photos + rapport en 3 clics
- Workflow naturel sans friction

---

**Philosophie**: 
> "Faciliter le travail des pros, pas les contrôler comme des enfants."
