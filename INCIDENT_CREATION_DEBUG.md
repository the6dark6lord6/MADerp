# Debug: Erreur Création Incident 🔍

**Date**: 2025-11-21  
**Status**: EN COURS  
**Erreur**: `Unexpected end of JSON input`

---

## 🐛 Symptômes

### Erreur Console Browser
```
SyntaxError: Unexpected end of JSON input
at JSON.parse (<anonymous>)
```

### Erreur Affichée à l'Utilisateur
```
Validation échouée
```

---

## 🔍 Cause Possible

L'erreur "Unexpected end of JSON input" signifie:
- Le serveur retourne une réponse **vide**
- OU une réponse **incomplète** (tronquée)
- OU une réponse **non-JSON** (HTML d'erreur)

**Pas** une erreur de validation (qui serait un JSON valide avec status 422).

---

## ✅ Fixes Appliqués

### 1. Meilleure Gestion Réponse

**Avant**:
```typescript
const payload = await response.json().catch(() => ({}));
```

**Problème**: Si réponse vide, `.json()` throw, catch retourne `{}`, mais erreur affichée quand même.

**Après**:
```typescript
let payload: any = {};
let responseText = '';

try {
  responseText = await response.text();  // Lire texte brut d'abord
  payload = responseText ? JSON.parse(responseText) : {};
} catch (parseError) {
  console.error('❌ Failed to parse response:', {
    status: response.status,
    responseText,  // Voir ce que serveur a retourné
    parseError,
  });
  payload = { error: 'Réponse serveur invalide', raw: responseText };
}
```

**Avantages**:
- Voir le contenu brut de la réponse
- Identifier si vide, HTML, ou JSON malformé
- Meilleur message d'erreur

---

### 2. Logging Serveur

**Ajouté dans API**:
```typescript
console.log('📥 Incident data received:', body);

const { payload, errors } = validatePayload(body);
if (!payload) {
  console.error('❌ Validation failed:', errors);
  return NextResponse.json({ error: 'Validation échouée', details: errors });
}
```

---

## 🧪 Debug Steps

### 1. Voir Ce Qui Est Envoyé

Dans console browser, chercher:
```javascript
📤 Sending to API: {
  companyName: "...",
  callerName: "...",
  // ... tous les champs
}
```

### 2. Voir Réponse Brute

Chercher:
```javascript
❌ Failed to parse response: {
  status: 422,
  responseText: "...",  // Ce que serveur a vraiment retourné
  parseError: ...
}
```

### 3. Voir Logs Serveur

Dans terminal serveur:
```
📥 Incident data received: { ... }
❌ Validation failed: ["Format email invalide"]
POST /api/dispatcher/incidents 422 in 30ms
```

---

## 🎯 Scénarios Possibles

### Scénario 1: Validation Échoue
```
Client → Envoie données
Serveur → Valide
Serveur → Retourne 422 avec JSON { error, details }
Client → Parse JSON ✅
Client → Affiche erreur
```
**Attendu avec fix**: Devrait fonctionner

### Scénario 2: Crash Serveur
```
Client → Envoie données
Serveur → Crash avant return
Serveur → Retourne 500 SANS JSON (HTML ou vide)
Client → Parse échoue → "Unexpected end of JSON input"
```
**Fix**: `responseText` montre le contenu brut

### Scénario 3: Middleware Interception
```
Client → Envoie données
Middleware → Bloque/redirige
Serveur → Ne reçoit jamais
Client → Reçoit réponse vide
```
**Fix**: Logs montreront si serveur reçoit la requête

---

## 📋 Checklist Debug

- [x] Améliorer parsing réponse (text → JSON)
- [x] Logger responseText brut
- [x] Logger data reçue côté serveur
- [x] Logger erreurs validation
- [ ] Tester avec page rafraîchie
- [ ] Voir logs console complèts
- [ ] Identifier si serveur reçoit requête
- [ ] Identifier contenu responseText

---

## 🚀 Actions Immédiates

**Toi**:
1. Rafraîchir page (`Ctrl+R`)
2. Ouvrir console (F12)
3. Publier incident
4. Copier TOUT le contenu de:
   - `📤 Sending to API:`
   - `❌ Failed to parse response:` (si visible)
   - `📥 API Response:`

**Moi**: Analyser pour identifier le problème exact

---

**Status**: ⏳ EN ATTENTE LOGS

Le fix est appliqué. Rafraîchis et réessaye - la console va nous dire exactement ce qui ne va pas! 🔍
