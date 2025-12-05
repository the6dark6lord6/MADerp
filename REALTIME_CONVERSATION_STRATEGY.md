# Stratégie Temps Réel - Conversation Incident 💬

**Date**: 2025-11-21  
**Status**: Phase 1 Implémentée  
**Roadmap**: 3 Phases

---

## 🎯 Vision: Conversation Partagée Temps Réel

### Concept
La carte de conversation d'incident est un **point central partagé** entre tous les utilisateurs concernés par cet incident:

```
Incident #abc123 (Room)
  ├─ Dispatcher (console dispatch)
  ├─ Tech assigné (console tech)
  └─ Comptable (si facturé)

Tous voient la **même conversation**, mises à jour en temps réel
```

**Pas** un room global avec 50 techs! Juste 2-5 personnes par incident. ✅

---

## 📊 Comparaison Approches

| Approche | Temps Réel | Complexité | Coût | Recommandé Pour |
|----------|-----------|-----------|------|-----------------|
| **Polling** | ~5-30s | ⭐ Faible | Gratuit | Phase 1 (MVP) |
| **WebSocket** | <1s | ⭐⭐⭐ Moyenne | Gratuit | Phase 2 (Growth) |
| **SSE** | ~1s | ⭐⭐ Faible-Moyenne | Gratuit | Alternative |
| **Pusher** | <1s | ⭐ Faible | $49-99/mois | Phase 3 (Scale) |

---

## ✅ Phase 1: Polling Amélioré (IMPLÉMENTÉ)

### Changements

**Hook amélioré**: `lib/hooks/useIncidentFeed.ts`

```typescript
// Avant: Pas de polling, seulement fetch initial
useEffect(() => {
  fetchFeed();
}, [fetchFeed]);

// Après: Polling toutes les 5 secondes
export function useIncidentFeed(
  incidentId: string, 
  pollInterval: number = 5000  // ← Configurable
) {
  // ... fetch initial
  
  // Auto-refresh
  useEffect(() => {
    if (pollInterval > 0) {
      const interval = setInterval(() => {
        fetchFeed();
      }, pollInterval);
      return () => clearInterval(interval);
    }
  }, [pollInterval, fetchFeed]);
}
```

**Features**:
- ✅ Refresh toutes les 5 secondes (configurable)
- ✅ Pas de flash loading après premier fetch
- ✅ Peut désactiver avec `pollInterval={0}`
- ✅ Cleanup automatique

---

### Usage

**Intervention active** (rapide):
```typescript
const { entries } = useIncidentFeed(incidentId, 5000); // 5s
```

**Intervention archivée** (moins urgent):
```typescript
const { entries } = useIncidentFeed(incidentId, 30000); // 30s
```

**Sans polling** (si voulu):
```typescript
const { entries } = useIncidentFeed(incidentId, 0); // Manuel seulement
```

---

## 🚀 Phase 2: WebSocket (FUTUR - 2-3 Mois)

### Quand Implémenter?

**Signaux à surveiller**:
- 10+ incidents actifs simultanément
- Feedback "conversation pas assez rapide"
- Tech demandent "typing indicators"
- GPS live tracking devient important

**Pas avant**:
- Product-market fit validé
- Base utilisateurs stable
- Budget dev disponible (2-3 jours)

---

### Architecture Recommandée

```typescript
// Socket Server (server.ts)
io.on('connection', (socket) => {
  socket.on('join-incident', (incidentId) => {
    socket.join(`incident-${incidentId}`);
    
    // Broadcast presence
    socket.to(`incident-${incidentId}`).emit('user-joined', {
      userId: socket.userId,
      userName: socket.userName,
      role: socket.userRole,
    });
  });
  
  socket.on('send-message', async ({ incidentId, text, attachments }) => {
    // Sauver en DB
    const entry = await db.insert(feedEntry).values({...});
    
    // Broadcast à tout le room
    io.to(`incident-${incidentId}`).emit('new-message', entry);
  });
  
  socket.on('typing', ({ incidentId }) => {
    socket.to(`incident-${incidentId}`).emit('user-typing', {
      userId: socket.userId,
      userName: socket.userName,
    });
  });
});
```

**Events**:
- `new-message` - Nouveau message conversation
- `user-joined` - User ouvre l'incident
- `user-left` - User ferme l'incident
- `user-typing` - User tape un message
- `state-changed` - État intervention change
- `gps-update` - Position tech update (optionnel)

---

## 📈 Phase 3: Service Managed (FUTUR - 1 An+)

### Quand Considérer Pusher/Ably?

**Si**:
- 50+ incidents simultanés
- Multiple dispatch centers
- Mobile apps (iOS/Android)
- International (latence)

**Coût vs Bénéfice**:
```
Pusher: $49/mois
  vs
Maintenir infra WebSocket: 1-2 jours/mois (debugging, scaling)
  vs
Developer time: $500-1000/mois

→ Pusher devient rentable si complexité augmente
```

---

## 💡 Pourquoi Polling 5s Est Bon Maintenant

### 1. Perception Temps Réel
```
5 secondes = Perçu comme "rapide"
< 10 secondes = Acceptable pour conversation
> 30 secondes = "C'est lent"
```

**MAD Services**: Dispatcher envoie instruction → Tech voit en 5s max → **Acceptable!** ✅

### 2. Charge Serveur Raisonnable
```
10 incidents actifs × 3 users × 12 req/min = 360 req/min
                                            = 21,600 req/heure
                                            = 518,400 req/jour

Avec cache et Next.js = Facile à gérer ✅
```

### 3. Simplicité
- Aucun serveur custom
- Aucune gestion connexion
- Aucun problème reconnexion
- Deploy n'importe où (Vercel, etc.)

### 4. Fiable
- Pas de "lost messages" si déconnexion
- Toujours en sync avec DB
- Facile à debugger

---

## 🎓 Ce Que Tu As Appris

### Rooms vs Global

**❌ Mauvais** (Global):
```
1 websocket pour TOUT le monde
50 techs + 10 dispatchers = 60 connexions sur 1 room
Tous reçoivent tous les messages
→ Chaos, privacy issue, performance
```

**✅ Bon** (Rooms par Incident):
```
Incident A: Dispatcher 1 + Tech 1 (2 connexions)
Incident B: Dispatcher 2 + Tech 2 (2 connexions)
Incident C: Dispatcher 1 + Tech 3 (2 connexions)

Total: 6 connexions sur 3 rooms séparés
→ Propre, privé, performant
```

---

### Scaling Websocket

**Faux problème**: "50 techs = trop!"
**Vrai calcul**: 
- 50 techs travaillent sur 50 incidents différents
- Chaque incident = 2-3 users
- 50 rooms × 3 users = 150 connexions totales
- **Facile** pour n'importe quel serveur moderne ✅

**Vrai problème si**:
- Multi-serveurs (sticky sessions requis)
- Redis pub/sub pour cross-server
- Mais ça c'est quand tu as 1000+ incidents simultanés

---

## 🔧 Code Implémenté (Phase 1)

### Hook avec Polling 5s

```typescript
export function useIncidentFeed(
  incidentId: string, 
  pollInterval: number = 5000  // 5 secondes par défaut
) {
  // Fetch initial
  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  // Auto-refresh toutes les 5s
  useEffect(() => {
    if (pollInterval > 0) {
      const interval = setInterval(() => {
        fetchFeed();
      }, pollInterval);
      return () => clearInterval(interval);
    }
  }, [pollInterval, fetchFeed]);
}
```

**Usage**:
```typescript
// Intervention active
const { entries } = useIncidentFeed(incidentId); // 5s par défaut

// Intervention archivée  
const { entries } = useIncidentFeed(incidentId, 30000); // 30s

// Désactiver polling
const { entries } = useIncidentFeed(incidentId, 0); // Manuel
```

---

## 📋 Roadmap Temps Réel

### ✅ Phase 1: Polling 5s (FAIT)
- **Quand**: Maintenant
- **Effort**: 30 min
- **Résultat**: Délai 5s max
- **Status**: ✅ IMPLÉMENTÉ

### ⏳ Phase 2: WebSocket (2-3 Mois)
- **Quand**: 10+ incidents simultanés
- **Effort**: 2-3 jours
- **Résultat**: Temps réel <1s, typing indicators, présence
- **Status**: ⏳ PLANIFIÉ

### 🔮 Phase 3: Pusher (1 An+)
- **Quand**: 50+ incidents, mobile apps, multi-regions
- **Effort**: 1 jour integration
- **Résultat**: Infra managée, scaling auto
- **Status**: 🔮 ÉVALUER PLUS TARD

---

## 🎯 Décision

**Ta solution est parfaite**: Polling 5s pour l'instant! ✅

**Pourquoi**:
- Assez rapide pour coordination Dispatch/Tech
- Simple et fiable
- Aucune complexité additionnelle
- Peut migrer vers WebSocket plus tard sans changer l'UI

**Migration future**: Quand le besoin se fait sentir, on swap juste le hook:
```typescript
// Avant
const { entries } = useIncidentFeed(incidentId, 5000);

// Après (même interface!)
const { entries } = useIncidentSocket(incidentId);
```

L'UI reste identique! 🎉

---

**Status**: ✅ IMPLÉMENTÉ

Polling 5s actif. Conversation rafraîchit toutes les 5 secondes automatiquement. Assez rapide, simple, fiable! 🚀
