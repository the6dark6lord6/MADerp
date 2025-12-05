# Carte temps réel – Préparation

La future carte « triangulation spatio-temporelle » s’appuiera sur :

1. **Succursales / branches** (`branchId` déjà propagé sur `user`, `service_point`, `incident`).
2. **Horaires actifs** (`staff_shift`) pour savoir qui est en service et sur quel territoire.
3. **Positions GPS** (déjà collectées via `/api/gps/track`) et `incident.locationLat/lng`.

## Données nécessaires

| Source | Usage carte |
| --- | --- |
| `staff_shift` | déterminer la liste des techs/dispatchers « en service » selon branch + plage horaire actuelle. |
| `gps_tracking_point` (ou position consolidée) | icônes live des techniciens. |
| `service_point` | afficher les POI fixes (succursales, relais). |
| `incident` | visualiser les interventions en cours ou à venir. |

## Étapes proposées

1. **Hook `useLiveTechLocations`** ✅ : combine `staff_shift` actifs + dernière position GPS (via `/api/map/live-techs`). Retourne { techId, branchId, lat/lng, shiftStart/End } avec polling 30 s.
2. **API `/api/map/live-techs`** ✅ : renvoie les techniciens en service (filtrage `branchId`, fenêtre 6 h pour la fraîcheur GPS) avec garde-fous d’accès (seuls admin/superadmin peuvent consulter d’autres succursales).
3. **APIs incidents & service points** ✅ : `/api/map/live-incidents`, `/api/map/service-points` (mêmes garde-fous + nettoyage lat/lng).
4. **UI carte (`components/map/LiveMap`) + page `/map`** ✅ :
   - Mapbox GL (via `react-map-gl`) avec token `NEXT_PUBLIC_MAPBOX_TOKEN`.
   - Sélecteur de succursale respectant le rôle (tech/dispatcher = lecture seule sur leur branche, admin/superadmin = multi-succursales).
   - Affichage incidents actifs (📍), techniciens en service (👷) et points MAD (🏢) + popups détail.
   - Lecture seule mais base prête pour actions dispatch (sélection contextuelle déjà implémentée).

```
Réalisé
├─ Hook `useLiveTechLocations`
├─ API `/api/map/live-techs`
├─ API `/api/map/live-incidents`
├─ API `/api/map/service-points`
└─ Composant LiveMap + page `/map`

Prochaines itérations possibles
├─ Couches géofencing (cercles issus de `service_point.geofenceRadiusMeters`)
├─ Actions rapides (assigner un tech, ouvrir l’incident, navigation Waze)
└─ WebSocket / polling différencié pour incidents & POI
```

- Le scheduler continue d’alimenter `staff_shift`.
- La carte utilise uniquement les shifts en cours (startTime ≤ now < endTime) pour déterminer qui apparaît « en service ». Les positions GPS de plus de 6 h sont ignorées.
- Tout rôle voit désormais l’onglet « Carte »; seuls admin/superadmin peuvent changer de succursale.
- Pour faire fonctionner Mapbox localement, définir `NEXT_PUBLIC_MAPBOX_TOKEN` dans `.env.local`.

Les étapes suivantes consisteront à brancher des actions (dispatch, navigation, assignations) et à superposer des couches supplémentaires (géofences, incidents planifiés, charge de travail par territoire).
