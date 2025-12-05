# Demo: Carte Conversationnelle V2 🎨

Comparaison visuelle des améliorations

---

## 📱 V1 - Design Actuel (Liste Simple)

```
┌────────────────────────────────────────┐
│ Conversation incident                  │ Rafraîchir
├────────────────────────────────────────┤
│ ⚙️ Système • 2025-11-21 09:15:30       │
│ PENDING_ACCEPTANCE → PREPARATION       │
├────────────────────────────────────────┤
│ 🔧 Technicien • 2025-11-21 09:20:45    │
│ En route vers le site                  │
├────────────────────────────────────────┤
│ 💬 Technicien • 2025-11-21 10:30:12    │
│ Arrivé sur place. Inspection en cours  │
│ [📷] [📷] [📷]                          │
├────────────────────────────────────────┤
│ 📡 Dispatcher • 2025-11-21 10:35:00    │
│ Temps estimé pour réparation?          │
├────────────────────────────────────────┤
│ 🔧 Technicien • 2025-11-21 10:37:22    │
│ Environ 45 minutes                     │
└────────────────────────────────────────┘
```

**Limitations**:
- ❌ Timestamps absolus difficiles à lire
- ❌ Pas de distinction visuelle par rôle
- ❌ Media preview petits et uniformes
- ❌ Pas de groupement temporel
- ❌ Scroll manuel seulement

---

## ✨ V2 - Design Moderne (Messagerie)

```
┌────────────────────────────────────────────────────────────┐
│ 💬  Conversation Incident                          🔄      │
│     5 messages                                              │
├────────────────────────────────────────────────────────────┤
│                                                             │
│ ────────────── Aujourd'hui ──────────────                  │
│                                                             │
│ ┌───────────────────────────────────────────┐             │
│ │ ⚙️  Système • Il y a 3h                   │             │
│ │ ┌─────────────────────────────────────┐   │             │
│ │ │ 🔄 PENDING_ACCEPTANCE → PREPARATION  │   │             │
│ │ └─────────────────────────────────────┘   │             │
│ └───────────────────────────────────────────┘             │
│                                                             │
│ 🔧  ┌────────────────────────────────────────────┐        │
│     │ Technicien • Il y a 2h45                   │        │
│     │ ┌──────────────────────────────────────┐   │        │
│     │ │ En route vers le site                │   │        │
│     │ └──────────────────────────────────────┘   │        │
│     └────────────────────────────────────────────┘        │
│                                                             │
│ 🔧  ┌────────────────────────────────────────────┐        │
│     │ Technicien • Il y a 1h30                   │        │
│     │ ┌──────────────────────────────────────┐   │        │
│     │ │ Arrivé sur place.                    │   │        │
│     │ │ Inspection en cours                  │   │        │
│     │ │                                      │   │        │
│     │ │ ┌────┐ ┌────┐ ┌────┐                │   │        │
│     │ │ │ 📷 │ │ 📷 │ │ 📷 │                │   │        │
│     │ │ └────┘ └────┘ └────┘                │   │        │
│     │ └──────────────────────────────────────┘   │        │
│     └────────────────────────────────────────────┘        │
│                                                             │
│     ┌────────────────────────────────────────────┐  📡    │
│     │ Dispatcher • Il y a 1h25                   │        │
│     │ ┌──────────────────────────────────────┐   │        │
│     │ │ Temps estimé pour réparation?        │   │        │
│     │ └──────────────────────────────────────┘   │        │
│     └────────────────────────────────────────────┘        │
│                                                             │
│ 🔧  ┌────────────────────────────────────────────┐        │
│     │ Technicien • Il y a 1h23                   │        │
│     │ ┌──────────────────────────────────────┐   │        │
│     │ │ Environ 45 minutes                   │   │        │
│     │ └──────────────────────────────────────┘   │        │
│     └────────────────────────────────────────────┘        │
│                                                             │
│                                    [⬇ Nouveaux messages]   │
└────────────────────────────────────────────────────────────┘
```

**Améliorations**:
- ✅ Timestamps relatifs (Il y a 1h30)
- ✅ Groupement par date (Aujourd'hui, Hier)
- ✅ Avatars colorés par rôle
- ✅ Bulles de message style messagerie
- ✅ Media grid responsive avec hover
- ✅ Auto-scroll intelligent
- ✅ Bouton scroll to bottom si besoin

---

## 📝 Composer V2 - Drag & Drop

### V1 - Simple Form

```
┌────────────────────────────────────────┐
│ Ajouter une note              Tech     │
├────────────────────────────────────────┤
│ ┌────────────────────────────────────┐ │
│ │ Partager une mise à jour...        │ │
│ │                                    │ │
│ │                                    │ │
│ └────────────────────────────────────┘ │
│                                         │
│ Choose files: [Browse...]               │
│                                         │
│                      [Publier]          │
└────────────────────────────────────────┘
```

### V2 - Rich Composer

```
┌─────────────────────────────────────────────────────────┐
│ Ajouter une note                               Tech    │
├─────────────────────────────────────────────────────────┤
│ 💬 Partager une mise à jour terrain...                 │
│                                                         │
│ ┌─────┐ ┌─────┐ ┌─────┐                               │
│ │ 📷  │ │ 🎥  │ │ 🎵  │  [×]                          │
│ │IMG1 │ │VID1 │ │AUD1 │                               │
│ └─────┘ └─────┘ └─────┘                               │
│                                                         │
│ ⚠️ Erreur: Message requis                              │
├─────────────────────────────────────────────────────────┤
│ 📎  85 caractères              [📤 Envoyer]            │
└─────────────────────────────────────────────────────────┘

// En mode Drag & Drop
┌─────────────────────────────────────────────────────────┐
│ ╔═══════════════════════════════════════════════════╗   │
│ ║                                                   ║   │
│ ║            📤                                     ║   │
│ ║    Dépose tes fichiers ici                       ║   │
│ ║                                                   ║   │
│ ╚═══════════════════════════════════════════════════╝   │
└─────────────────────────────────────────────────────────┘
```

**Améliorations**:
- ✅ Drag & drop overlay
- ✅ Preview fichiers avec thumbnails
- ✅ Remove button par fichier
- ✅ Character count
- ✅ Auto-resize textarea
- ✅ Icons par type de média
- ✅ File name tooltip on hover
- ✅ Loading spinner pendant upload
- ✅ Error display inline

---

## 🎨 Couleurs par Rôle

### Tech (Bleu)
```
🔧  ┌──────────────────────┐
    │ Message tech         │  ← bg-blue-50
    │ text-blue-700        │  ← border-blue-200
    └──────────────────────┘
```

### Dispatcher (Violet)
```
    ┌──────────────────────┐  📡
    │ Message dispatcher   │  ← bg-purple-50
    │ text-purple-700      │  ← border-purple-200
    └──────────────────────┘
```

### Client (Vert)
```
    ┌──────────────────────┐  🏢
    │ Message client       │  ← bg-green-50
    │ text-green-700       │  ← border-green-200
    └──────────────────────┘
```

### System (Gris - Centré)
```
        ┌─────────────────┐
        │ Message système │  ← bg-slate-100
        │ text-slate-700  │  ← Centré, italic
        └─────────────────┘
            Il y a 2h
```

### Alerte (Rouge)
```
🔧  ┌──────────────────────────┐
    │ 🚨 MESSAGE URGENT        │  ← bg-red-50
    │ Problème critique        │  ← border-red-200
    └──────────────────────────┘
```

---

## 📊 Types de Messages

### Note Standard
```
🔧  Tech • Il y a 10 min
    ┌────────────────────────────┐
    │ Réparation terminée avec   │
    │ succès. Test en cours.     │
    └────────────────────────────┘
```

### Changement État
```
⚙️  Système • Il y a 5 min
    ┌────────────────────────────┐
    │ 🔄                         │
    │ [REPAIRING] → [FINALIZING] │
    └────────────────────────────┘
```

### Question
```
    ┌────────────────────────────┐  📡
    │ ❓ Question                │
    │ Pièces supplémentaires     │  ← bg-yellow-50
    │ nécessaires?               │  ← border-yellow-200
    └────────────────────────────┘
```

### Réponse
```
🔧  Tech • Il y a 2 min
    ┌────────────────────────────┐
    │ ✅ Réponse                 │
    │ Non, stock suffisant       │  ← bg-green-50
    └────────────────────────────┘  ← border-green-200
```

### Avec Média
```
🔧  Tech • Il y a 30 min
    ┌────────────────────────────────┐
    │ Photos du problème identifié   │
    │                                │
    │ ┌────┐ ┌────┐ ┌────┐          │
    │ │📷 │ │📷 │ │📷 │          │
    │ │    │ │    │ │    │          │
    │ └────┘ └────┘ └────┘          │
    │                                │
    │ [hover pour voir nom fichier]  │
    └────────────────────────────────┘
```

---

## 🔄 États Dynamiques

### Loading (Skeleton)
```
┌─────────────────────────────────┐
│ [●]  ▓▓▓▓▓▓▓▓░░░░░░░░           │
│      ▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░         │
│                                  │
│ [●]  ▓▓▓▓░░░░                   │
│      ▓▓▓▓▓▓▓▓▓▓░░░░             │
└─────────────────────────────────┘
```

### Empty State
```
┌─────────────────────────────────┐
│                                  │
│            💬                    │
│                                  │
│      Aucun message               │
│   Les conversations              │
│   apparaîtront ici               │
│                                  │
└─────────────────────────────────┘
```

### Error State
```
┌─────────────────────────────────┐
│  ⚠️  Erreur de chargement        │
│      Impossible de charger       │
│      les messages                │
│                                  │
│        [Réessayer]               │
└─────────────────────────────────┘
```

---

## 🎯 Use Cases

### 1. Tech Update Terrain
```
🔧 Tech • À l'instant
   ┌──────────────────────────────┐
   │ Problème plus complexe que   │
   │ prévu. Besoin 1h de plus.    │
   │                              │
   │ ┌────┐ ┌────┐               │
   │ │▶️ │ │📷 │               │
   │ └────┘ └────┘               │
   └──────────────────────────────┘
```

### 2. Dispatcher Instructions
```
   ┌──────────────────────────────┐ 📡
   │ Client a rappelé. Priorité   │
   │ élevée pour finir avant 16h. │
   └──────────────────────────────┘
```

### 3. Questions/Réponses
```
   ┌──────────────────────────────┐ 📡
   │ ❓ Équipement remplacé ou    │
   │ réparé?                      │
   └──────────────────────────────┘

🔧 ┌──────────────────────────────┐
   │ ✅ Remplacé. Pièce           │
   │ défectueuse envoyée au       │
   │ fournisseur pour analyse.    │
   └──────────────────────────────┘
```

---

## 📱 Responsive Mobile

### Desktop (Wide)
```
┌──────────────────────────────────────────────────┐
│ 💬 Conversation            🔄                    │
├──────────────────────────────────────────────────┤
│  [Large bubbles, side-by-side with media grid]  │
└──────────────────────────────────────────────────┘
```

### Mobile (Narrow)
```
┌──────────────────────┐
│ 💬 Conv.        🔄   │
├──────────────────────┤
│  [Narrower bubbles]  │
│  [Stacked media]     │
└──────────────────────┘
```

---

## 🚀 Migration Guide

### Étape 1: Import
```typescript
// Avant
import { IncidentConversationCard } from '@/components/intervention/IncidentConversationCard';

// Après (avec alias pour compatibilité)
import { IncidentConversationCardV2 as IncidentConversationCard } from '@/components/intervention/IncidentConversationCardV2';
```

### Étape 2: Props (identiques)
```typescript
// Aucun changement nécessaire!
<IncidentConversationCard
  entries={feedEntries}
  loading={feedLoading}
  error={feedError}
  onRefresh={refreshFeed}
/>
```

### Étape 3: Test
1. ✅ Voir si timestamps relatifs s'affichent
2. ✅ Vérifier couleurs par rôle
3. ✅ Tester drag & drop dans composer
4. ✅ Vérifier auto-scroll
5. ✅ Tester media viewer

---

**Status**: ✅ PRÊT

Les composants V2 sont production-ready et backwards compatible. Migration simple via alias d'import recommandée.
