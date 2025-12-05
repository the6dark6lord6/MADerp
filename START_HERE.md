# 🚀 DÉMARRER ICI - Test en 2 Minutes

## ✅ Serveur Running

**URL**: http://localhost:3002

---

## 📋 3 Étapes EXACTES

### Étape 1: Créer Utilisateur (30 secondes)

**Aller à**: http://localhost:3002/signup

**Remplir**:
- Email: `jean@madservices.pro`
- Name: `Jean Tremblay`
- Password: `password123`

**Click**: Sign Up

**Résultat**: Login auto → Redirige vers /dashboard

---

### Étape 2: Vérifier l'Incident (30 secondes)

L'incident test est **DÉJÀ CRÉÉ**:
- ID: `NBWT-KylfjowDgwjuz8mA`
- Client: Transport ABC Inc.
- Problème: Alternateur défectueux

**Mais**: Il est assigné à l'ancien tech ID qui n'existe plus.

**Solution**: Réassigner à votre nouveau user.

**Dans terminal**:
```bash
npm run db:studio
```

**Ou créer un NOUVEL incident**:
```bash
npx tsx scripts/create-test-incident.ts
```

---

### Étape 3: Voir l'Intervention (30 secondes)

**Aller à**: http://localhost:3002/tech

**Vous devriez voir**:
- Liste interventions actives
- Click sur une carte
- Ouvre `/intervention/[id]`

---

## 🐛 SI RIEN NE S'AFFICHE DANS /tech

**Raison**: Incident assigné à ancien tech ID

**Fix rapide** - Créer NOUVEL incident assigné au bon user:

1. Vérifier votre user ID:
   ```bash
   npx tsx scripts/list-users.ts
   ```
   Copier l'ID affiché

2. Modifier `scripts/create-test-incident.ts` ligne 32:
   ```typescript
   const techId = users[0].id; // Prend premier user trouvé
   ```

3. Recréer incident:
   ```bash
   npx tsx scripts/create-test-incident.ts
   ```

4. Refresh http://localhost:3002/tech

---

## 🎯 Alternative RAPIDE

**Au lieu de fixer l'assignation**, créons un **endpoint pour lister TOUTES les interventions** (pas juste celles du tech):

### Fix Rapide - Voir Toutes Interventions

Modifier `app/tech/page.tsx` temporairement:

**Ligne ~30, changer**:
```typescript
// AVANT:
eq(incident.assignedTechId, session.user.id),

// APRÈS (voir TOUT):
// eq(incident.assignedTechId, session.user.id), // Commenté pour test
```

**Refresh** → Vous verrez TOUS les incidents!

---

## 💡 Ou Plus Simple: URL Directe

**Utiliser l'URL directe** de l'incident créé:

http://localhost:3002/intervention/NBWT-KylfjowDgwjuz8mA

**Ça devrait marcher** même si pas assigné au bon tech!

---

**Veux-tu que je fixe ça rapidement?**

Options:
1. Je modifie la page /tech pour afficher TOUS les incidents (1 min)
2. Je crée un script qui réassigne l'incident existant (2 min)
3. Tu utilises l'URL directe pour tester (0 min)

**Quelle option?**
