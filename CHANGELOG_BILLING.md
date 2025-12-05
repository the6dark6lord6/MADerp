# Changelog - Système de Facturation

## 2025-11-12 - Fondations Facturation Automatique

### ✅ Implémenté

#### 1. Service de Gestion des Responsabilités
**Fichier**: `lib/services/responsibility-service.ts`

**Fonctions**:
- `transferResponsibility()` - Transfert générique de responsabilité
- `transferToBilling()` - Transfert automatique vers facturation après complétion
- `getCurrentResponsibility()` - Obtient la responsabilité active pour un incident
- `markAsOverdue()` - Marque une responsabilité comme en retard

#### 2. Intégration avec State Machine
**Fichier**: `app/api/intervention/[id]/transition/route.ts`

**Changements**:
- Import du service `responsibility-service`
- Détection de la transition `ARRIVE_AT_BASE` → `COMPLETED`
- Appel automatique `transferToBilling()`
- Mise à jour `incident.completedAt`
- Gestion d'erreur gracieuse (ne bloque pas la complétion)

#### 3. Transitions Debug
**Fichier**: `components/intervention/InterventionView.tsx`

**Nouveaux boutons debug**:
- 🚪 **Debug: Quitter Zone** (Cyan)
  - Visible quand: `TRAVELING_TO_BASE` sans timer démarré
  - Action: Démarre timer retour, libère tech de la patate chaude
  
- 🏁 **Debug: Arriver Base** (Purple)
  - Visible quand: `TRAVELING_TO_BASE`
  - Action: Complète intervention, unclock tech, transfert à facturation

#### 4. State Machine Update
**Fichier**: `lib/services/intervention-state-machine.ts`

**Changements**:
- Ajout de `START_TRAVEL_TO_BASE` aux transitions valides pour `TRAVELING_TO_BASE`
- Permet de démarrer le timer de retour quand tech quitte physiquement le site

### 📊 Workflow Complet

```
Tech arrive à la base (ARRIVE_AT_BASE)
  ↓
État: COMPLETED
  ↓
incident.completedAt = NOW
  ↓
transferToBilling() appelé automatiquement
  ↓
Trouve user "accounting" (premier admin pour MVP)
  ↓
Crée enregistrement dans responsibility_chain:
  - currentHolder: accountingUserId
  - currentHolderRole: 'accounting'
  - stage: 'billing_pending'
  - expectedHandoffMinutes: 1440 (24h)
  - previousHolder: techId
  ↓
💰 Tech libéré, patate chaude transférée à facturation
```

### 🎯 Résultat

Quand un tech complète une intervention:
1. ✅ Il est immédiatement "unclocké"
2. ✅ La responsabilité est transférée
3. ✅ Timer de 24h démarre pour la facturation
4. ✅ Tech peut prendre une nouvelle intervention
5. ✅ Équipe facturation voit la nouvelle intervention dans leur queue

### 📝 Documentation

**Spec complète**: `docs/BILLING_SYSTEM_SPEC.md`
- Architecture détaillée
- Workflow complet
- Données disponibles
- Dashboard futur
- Intégrations prévues

### 🔮 Prochaines Étapes (Phase 4+)

- [ ] Dashboard Comptabilité
  - Liste interventions `billing_pending`
  - Affichage timer + overdue
  - Accès rapide aux médias
  
- [ ] Calculs automatiques
  - Km facturables (GPS tracking)
  - Temps facturable (timestamps)
  
- [ ] Génération factures
  - Template PDF professionnel
  - Logo MAD Services
  - Tous les détails
  
- [ ] Notifications
  - Email équipe facturation
  - Rappels overdue

### 🧪 Testing

**Flow debug complet** (< 1 minute):
```bash
1. Dashboard → + Créer intervention test
2. AcceptanceModal → "Accepter"
3. ReadinessModal → X fermer
4. "🚪 Debug: Quitter Geofence"
5. "📍 Debug: Arriver sur Site"
6. "🧪 Skip Photos"
7. "🧪 Skip Vidéo Diagnostic"
8. "🧪 Skip Vidéo Réparation" → "🧪 OUI (Skip Photos)"
9. "🧪 Skip Photos" → "🧪 Skip Audio Report"
10. "🚪 Debug: Quitter Zone"
11. "🏁 Debug: Arriver Base"
    ✅ État: COMPLETED
    ✅ Transféré à facturation
    ✅ Tech libéré
```

### 🔧 Modifications Techniques

**Tables utilisées**:
- `incident` - Status, completedAt, billingLocked
- `responsibility_chain` - Tracking responsabilité
- `user` - Pour trouver user accounting

**Nouveaux services**:
- `responsibility-service.ts` - 140 lignes

**Fichiers modifiés**:
- `intervention-state-machine.ts` - +1 transition valide
- `transition/route.ts` - +15 lignes (intégration billing)
- `InterventionView.tsx` - +40 lignes (2 boutons debug)

### ⚠️ Notes Importantes

1. **Utilisateur Accounting**: Pour MVP, utilise le premier admin trouvé. En production, créer un user dédié "billing-system" ou role "accounting"

2. **Gestion d'erreur**: Si `transferToBilling()` échoue, l'intervention est quand même marquée COMPLETED. La facturation peut être déclenchée manuellement.

3. **Timer 24h**: Défini dans `transferToBilling()`. Ajustable selon besoin business.

4. **Overdue Checking**: Pas encore implémenté. Nécessite un cron job ou polling pour marquer les responsabilités overdue.

### 🎉 Impact Business

- **Tech**: Libéré immédiatement, pas de paperasse post-intervention
- **Dispatcher**: Visibilité sur qui détient la responsabilité
- **Comptabilité**: Queue claire des interventions à facturer
- **Client**: Facture reçue dans les 24h (future)
- **Management**: Dashboard "hot potato" montre les goulots d'étranglement
