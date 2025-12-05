# Types d'Intervention MAD Services

Documentation des types d'intervention standard avec temps alloués et photos minimales requises.

---

## 💡 Philosophie

**Pas de micro-gestion** - Les mécaniciens sont des professionnels autonomes.

**Livrables essentiels**:
- 📸 **Photos** (avant/après) - Preuve visuelle pour le client
- 📝 **Rapport final** - Description libre du travail effectué

**Pas de checklist** - Le mécano sait ce qu'il doit faire, pas besoin de gardiennage.

---

## Vue d'Ensemble

**Total**: 10 types d'intervention de base

### Répartition par Durée
- ⚡ **Interventions rapides** (< 1h): 2 types
- ⏱️ **Interventions moyennes** (1-2h): 6 types  
- 🕐 **Interventions longues** (> 2h): 2 types

---

## 1. Changement de pneu
**⏱️ Temps standard**: 40min total  
**📸 Photos**: Avant, Après  
**📝 Rapport**: Description libre du travail effectué

---

## 2. Dépannage routier (jumpstart)
**⏱️ Temps standard**: 20min total  
**📸 Photos**: Avant, Après  
**📝 Rapport**: Description libre

---

## 3. Réparation freins
**⏱️ Temps standard**: 1h50 total  
**📸 Photos**: Avant, Après  
**📝 Rapport**: Description libre

---

## 4. Réparation système électrique
**⏱️ Temps standard**: 1h30 total  
**📸 Photos**: Avant, Après  
**📝 Rapport**: Description libre

---

## 5. Réparation moteur
**⏱️ Temps standard**: 3h45 total  
**📸 Photos**: Avant, Après  
**📝 Rapport**: Description libre

---

## 6. Réparation transmission
**⏱️ Temps standard**: 2h30 total  
**📸 Photos**: Avant, Après  
**📝 Rapport**: Description libre

---

## 7. Réparation système hydraulique
**⏱️ Temps standard**: 1h40 total  
**📸 Photos**: Avant, Après  
**📝 Rapport**: Description libre

---

## 8. Inspection préventive
**⏱️ Temps standard**: 1h total  
**📸 Photos**: Véhicule complet, Points d'attention  
**📝 Rapport**: Description libre avec recommandations

---

## 9. Réparation système de refroidissement
**⏱️ Temps standard**: 1h20 total  
**📸 Photos**: Avant, Après  
**📝 Rapport**: Description libre

---

## 10. Réparation suspension/direction
**⏱️ Temps standard**: 2h total  
**📸 Photos**: Avant, Après  
**📝 Rapport**: Description libre

---

## Notes d'Utilisation

### Override des Temps Standards
Tous les temps ci-dessus peuvent être **ajustés** lors de la création d'une intervention. Les temps standards servent de point de départ pour estimation et facturation.

### Livrables Minimaux
**Ce qui est requis** (pour le client):
- 2 photos minimum (avant/après) - preuve visuelle
- Rapport final - description en français courant du travail effectué

**Tout le reste est optionnel** - le mécanicien décide ce qui est pertinent à documenter selon la situation.

### Rapport Final
Format libre - le mécanicien écrit comme il parle:
```
"Problème: courroie alternateur pétée
 Solution: remplacé courroie + tendeur
 Pièces: courroie Gates K060912, tendeur OEM #67890  
 Recommandations: tout est ok, vérifier dans 50 000km"
```

Pas de champs multiples, pas de formulaire complexe - juste une description claire pour le client.

### Configuration Admin
Les admins/superadmins peuvent:
- Créer de nouveaux types d'intervention
- Modifier temps standards
- Activer/désactiver des types
- Ajuster politique de photos minimales

---

**Dernière mise à jour**: 2025-11-10  
**Scripts**: 
- Lister: `npx tsx scripts/list-intervention-types.ts`
- Recréer: (créer manuellement — script de seed désactivé)
