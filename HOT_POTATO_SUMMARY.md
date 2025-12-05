# 🔥 Hot Potato Architecture - Quick Summary

## Flow Complet avec Timers

```
📋 PENDING_ACCEPTANCE (10 min)
   ↓ Tech accepte
   
🚗 TRAVELING_TO_SITE (estimé + tolérance)
   Modals: 50%, 90%, 100% (si ≥30km)
   ↓ Geofence enter site
   
📍 ASSESSING (15 min + 5 tolérance = 20 min)
   Modal: 100% SEULEMENT avec 3 boutons spéciaux
   ↓ Photos soumises
   
🔍 DIAGNOSING (configurable ex. 30 min)
   Modals: 50%, 90%, 100%
   ↓ Vidéo hypothèse soumise
   
🔧 REPAIRING (configurable ex. 45 min)
   Modals: 50%, 90%, 100%
   ↓ "Réglé? Oui" + Photos
   
📝 FINALIZING (15 min)
   Modals: 50%, 90%, 100%
   ↓ Rapport soumis
   
🚗 TRAVELING_TO_BASE (estimé + tolérance)
   Modals: 50%, 90%, 100% (si ≥30km)
   ↓ Geofence enter base
   
✅ COMPLETED
```

## Règles Clés

1. **Chaque phase a un timer** ⏱️
2. **Timer démarre APRÈS soumission livrables phase précédente** 
3. **Exception <30km**: Pas de modals 50%/90% pour travel
4. **Assessment**: Modal spécial 100% avec 3 boutons
5. **Tous les modals**: Option "Autre" + champ texte libre
6. **Diagnostic/Repair**: Durées configurables dans admin
7. **Multi-problèmes**: Chaque cycle a son propre timer

## Modal Assessment Spécial (100%)

```
[🔍 Difficulté trouver équipement]
[🚧 Difficulté accéder au lieu]  
[⏱️ Besoin +5 minutes]
[📝 Autre: _______________]
```

→ Notify dispatcher selon choix
→ +5 min accordées automatiquement

## ✅ Prêt pour Implémentation

Spec complète dans `NEW_STATE_MACHINE_HOT_POTATO.md`
