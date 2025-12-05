# 🚀 Comment Tester les Modals - Guide Rapide

## ⚠️ Important: Login Requis

La page intervention nécessite une **session active**.

## 📝 Étapes pour Tester

### 1. Ouvrir la Page de Login

```
http://localhost:3003/login
```

### 2. Se Connecter avec le Compte Test

**Email**: `jean.tremblay@madservices.pro`  
**Password**: `password123`  
**Rôle**: Tech

### 3. Aller à la Page Intervention

Après login, naviguer vers:
```
http://localhost:3003/intervention/c2NI2AVhA_HgpxSiOaZtG
```

### 4. Tester les Modals

Tu verras un **panneau violet** en haut avec 5 boutons:
- 📍 Arrival
- 🔄 Pool 50%
- ⏰ Pool 90%
- 🚨 Pool 100%
- ⚠️ Exit Warning

**Clique chaque bouton pour tester!**

---

## ❓ Si Login Ne Fonctionne Pas

### Option A: Page de Signup

```
http://localhost:3003/signup
```

Créer un nouveau compte:
- Name: Test User
- Email: test@test.com
- Password: password123

### Option B: Liste des Users

Vérifier les users existants:
```bash
npx tsx scripts/list-users.ts
```

---

## 🎯 URLs Importantes

| Page | URL |
|------|-----|
| Login | http://localhost:3003/login |
| Signup | http://localhost:3003/signup |
| Tech Dashboard | http://localhost:3003/tech |
| Intervention Test | http://localhost:3003/intervention/c2NI2AVhA_HgpxSiOaZtG |

---

## ✅ Une Fois Connecté

Tu verras:
1. Header avec ton nom en haut
2. État de l'intervention
3. **Panneau debug violet** (boutons test)
4. Position GPS (si activé)
5. Pool timer
6. Itérations

**Clique les boutons debug pour tester les modals!**

---

## 🐛 Troubleshooting

### "Page ne charge pas"
- ✅ Vérifier que serveur tourne: http://localhost:3003
- ✅ Vérifier dans terminal: devrait dire "Ready in 2s"

### "Redirige vers /login"
- ✅ Tu n'es pas connecté
- ✅ Va sur http://localhost:3003/login
- ✅ Utilise: jean.tremblay@madservices.pro / password123

### "Login ne fonctionne pas"
- ✅ Vérifier email/password corrects
- ✅ Essayer signup: http://localhost:3003/signup
- ✅ Vérifier console navigateur pour erreurs

---

## 🎉 Ready to Test!

**Étapes simples**:
1. http://localhost:3003/login
2. jean.tremblay@madservices.pro / password123
3. http://localhost:3003/intervention/c2NI2AVhA_HgpxSiOaZtG
4. Cliquer les boutons debug!

**C'est tout! 🚀**
