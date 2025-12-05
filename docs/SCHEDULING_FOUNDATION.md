# Calendrier & Succursales – Fondation Technique

## Nouvelles tables

| Table | Description |
| --- | --- |
| `branch` | Succursales MAD (nom, slug, territoire, fuseau). Point d’ancrage pour incidents, techs, points de service. |
| `staff_shift` | Plages horaires planifiées. Chaque entrée peut pointer vers un utilisateur, un rôle et une succursale, avec début/fin + notes. |

### Colonnes ajoutées

- `user.branch_id` – rattacher un employé à une succursale principale.
- `service_point.branch_id` – chaque point de service appartient à une succursale.
- `incident.branch_id` – permettra de filtrer et d’orchestrer les fiches par territoire.

## Seeds / Scripts

- `db/seed.ts` crée deux succursales de base (Abitibi, Baie-James) et assigne automatiquement les 11 points de service.
- `scripts/seed-service-points.ts` vérifie la présence des succursales (création si besoin) avant d’ajouter les points.

## Étapes suivantes

1. **Calendrier UI/API**  
   - CRUD sur `staff_shift` (création de plages, duplication semaine, affichage par succursale).  
   - Filtrage « techs en service / dispatch de garde ».

2. **Carte en temps réel**  
   - Utilise `branch_id` pour filtrer et superposer incidents + techs par territoire.  
   - Croise avec `staff_shift` pour distinguer “en service” vs “hors service”.

3. **Automatisation (ex : transfert d’appel, dispatch automatique)**  
   - Le couple `branch + staff_shift` servira à router les alertes et à présenter les bonnes équipes sur la console dispatcher.

Ce socle est prêt à être exploité par les futures vues calendrier et carte. Aucune UI n’a encore été ajoutée : le prochain sprint pourra se concentrer sur les écrans et API dédiés.
