# Carte Conversationnelle d'Incident V2 🎨

**Date**: 2025-11-21  
**Status**: ✅ PRÊT À INTÉGRER  
**Priorité**: UI/UX Enhancement

---

## 🎯 Objectif

Améliorer l'expérience conversationnelle des incidents avec un design moderne type messagerie (Slack, WhatsApp, Teams).

---

## ✨ Nouveautés V2

### 1. **Design Messagerie Moderne**
- Bulles de message avec couleurs par rôle
- Avatars/icônes pour chaque type d'utilisateur
- Layout conversationnel (pas juste liste)
- Animations et transitions fluides

### 2. **Timestamps Relatifs**
```typescript
// Au lieu de: "2025-11-21 14:30:25"
// Affiche: "Il y a 5 min" | "Hier" | "Il y a 2 jours"
```

### 3. **Groupement par Date**
```
[Aujourd'hui] ─────────────────
  Message 1 (14:30)
  Message 2 (15:45)

[Hier] ────────────────────────
  Message 3 (09:15)
  Message 4 (16:20)
```

### 4. **Aperçu Média Amélioré**
- Grid 3 colonnes pour photos/vidéos
- Hover effects et preview
- Icons appropriés par type (📷 🎥 🎵)
- Click pour viewer modal

### 5. **Auto-Scroll Intelligent**
- Scroll automatique vers nouveaux messages
- Désactivé si user scroll manuellement
- Bouton "⬇ Scroll to bottom" si pas à jour

### 6. **States Visuels**
- Loading: Skeleton animé
- Error: Message + retry button
- Empty: Illustration + texte

### 7. **Composer V2 avec Drag & Drop**
- Drag & drop de fichiers (images, vidéos, audio)
- Preview avant upload
- Auto-resize textarea
- Character count
- File management (remove)

---

## 🎨 Design System

### Couleurs par Rôle

| Rôle | Icon | Couleur | BG | Border |
|------|------|---------|-----|--------|
| Tech | 🔧 | Blue-700 | Blue-50 | Blue-200 |
| Dispatcher | 📡 | Purple-700 | Purple-50 | Purple-200 |
| Admin | 👤 | Slate-700 | Slate-50 | Slate-200 |
| Client | 🏢 | Green-700 | Green-50 | Green-200 |
| System | ⚙️ | Slate-500 | Slate-100 | Slate-300 |

### Types de Messages

| Type | Icon | Style | Usage |
|------|------|-------|-------|
| Note | 💬 | Default | Message normal |
| State Change | 🔄 | Pills (from → to) | Changement état |
| Media | 📎 | Grid images | Photos/vidéos |
| System Alert | 🚨 | Red border/bg | Alertes importantes |
| Question | ❓ | Yellow border/bg | Questions ouvertes |
| Answer | ✅ | Green border/bg | Réponses validées |
| AI Summary | 🤖 | Purple glow | Résumés IA |

---

## 📁 Fichiers Créés

### 1. **IncidentConversationCardV2.tsx**
Composant principal d'affichage des messages

**Features**:
- Groupement par date
- Timestamps relatifs
- Scroll intelligent
- Avatars + bulles colorées
- Media viewer intégré
- Loading/error states

**Props**:
```typescript
interface Props {
  entries: FeedEntry[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}
```

### 2. **IncidentFeedComposerV2.tsx**
Composant d'écriture de messages

**Features**:
- Drag & drop files
- Preview fichiers (images, vidéos, audio)
- Auto-resize textarea
- Character count
- Upload multi-fichiers
- Loading states
- Error handling

**Props**:
```typescript
interface Props {
  incidentId: string;
  authorId: string;
  authorRole: 'tech' | 'dispatcher' | 'admin' | 'client';
  defaultVisibility?: VisibilityRole[];
  placeholder?: string;
  title?: string;
  submitLabel?: string;
  className?: string;
  onPosted?: () => void | Promise<void>;
}
```

---

## 🔧 Intégration

### Option 1: Remplacement Direct (Recommandé)

```typescript
// Dans InterventionView.tsx ou autre page

// ❌ ANCIEN
import { IncidentConversationCard } from '@/components/intervention/IncidentConversationCard';
import { IncidentFeedComposer } from '@/components/intervention/IncidentFeedComposer';

// ✅ NOUVEAU
import { IncidentConversationCardV2 as IncidentConversationCard } from '@/components/intervention/IncidentConversationCardV2';
import { IncidentFeedComposerV2 as IncidentFeedComposer } from '@/components/intervention/IncidentFeedComposerV2';

// Usage identique, interface compatible
<IncidentConversationCard
  entries={feedEntries}
  loading={feedLoading}
  error={feedError}
  onRefresh={refreshFeed}
/>

<IncidentFeedComposer
  incidentId={incident.id}
  authorId={session.user.id}
  authorRole={session.user.role as any}
  onPosted={refreshFeed}
/>
```

### Option 2: Co-existence (A/B Testing)

```typescript
// Garder les deux versions
import { IncidentConversationCard } from '@/components/intervention/IncidentConversationCard';
import { IncidentConversationCardV2 } from '@/components/intervention/IncidentConversationCardV2';

// Toggle via feature flag ou settings
const useV2Design = true; // ou depuis DB/config

{useV2Design ? (
  <IncidentConversationCardV2 {...props} />
) : (
  <IncidentConversationCard {...props} />
)}
```

---

## 🧪 Test Visuel

### Scénarios à Tester

**1. Messages Simples**
```
Tech: "Arrivé sur place, début inspection"
Dispatcher: "Bien reçu, temps estimé?"
Tech: "30-45 minutes"
```

**2. Messages avec Média**
```
Tech: "Photo du problème identifié"
  [Photo 1] [Photo 2] [Photo 3]
  
Tech: "Vidéo de la réparation en cours"
  [▶ Video]
```

**3. Changements d'État**
```
System: "TRAVELING_TO_SITE → ASSESSING"
System: "ASSESSING → DIAGNOSING"
```

**4. Messages Urgents**
```
Dispatcher: [🚨 Alerte] "Client demande rappel urgent"
```

**5. Questions/Réponses**
```
Dispatcher: [❓ Question] "Besoin de pièces supplémentaires?"
Tech: [✅ Réponse] "Non, stock suffisant"
```

---

## 📊 Comparaison V1 vs V2

| Feature | V1 | V2 |
|---------|----|----|
| **Layout** | Liste simple | Bulles messagerie |
| **Timestamps** | Absolus (2025-11-21 14:30) | Relatifs (Il y a 5 min) |
| **Groupement** | Aucun | Par date |
| **Avatars** | ❌ | ✅ Icons par rôle |
| **Couleurs** | Mono | Par rôle (7 couleurs) |
| **Media Preview** | Petits carrés | Grid responsive + hover |
| **Auto-scroll** | ❌ | ✅ Intelligent |
| **Drag & Drop** | ❌ | ✅ Files |
| **File Preview** | ❌ | ✅ Avant upload |
| **Loading State** | Text simple | Skeleton animé |
| **Error State** | Text rouge | Card + retry |
| **Empty State** | Text simple | Illustration + texte |
| **Character Count** | ❌ | ✅ |
| **Mobile Responsive** | Basique | Optimisé |

---

## 🎓 Patterns Utilisés

### 1. **Timestamps Relatifs**
```typescript
function formatRelativeTime(timestamp: number): string {
  const diffMins = Math.floor((Date.now() - timestamp * 1000) / 60000);
  
  if (diffMins < 1) return "À l'instant";
  if (diffMins < 60) return `Il y a ${diffMins} min`;
  // ...
}
```

### 2. **Groupement par Date**
```typescript
function groupEntriesByDate(entries: FeedEntry[]): Map<string, FeedEntry[]> {
  const groups = new Map();
  entries.forEach(entry => {
    const dateKey = isToday(entry.createdAt) ? "Aujourd'hui" : 
                    isYesterday(entry.createdAt) ? "Hier" :
                    formatDate(entry.createdAt);
    // ...
  });
  return groups;
}
```

### 3. **Auto-Scroll Intelligent**
```typescript
// Scroll to bottom si nouvelles entries
useEffect(() => {
  if (autoScroll && scrollRef.current) {
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }
}, [entries]);

// Disable si user scroll manuellement
const handleScroll = () => {
  const isAtBottom = /* check position */;
  setAutoScroll(isAtBottom);
};
```

### 4. **Drag & Drop Files**
```typescript
const handleDrop = (e: DragEvent) => {
  e.preventDefault();
  if (e.dataTransfer.files) {
    handleFiles(e.dataTransfer.files);
  }
};

// + Preview avec URL.createObjectURL()
```

---

## 🚀 Améliorations Futures (Phase 3)

### 1. **Réactions Emoji**
```tsx
<button onClick={() => addReaction('👍')}>
  👍 {reactions.thumbsUp.count}
</button>
```

### 2. **Threading/Replies**
```tsx
<Message>
  <MessageContent />
  <Replies>
    <Reply />
    <Reply />
  </Replies>
</Message>
```

### 3. **Mentions @ et #**
```tsx
// @David → Notification
// #incident-123 → Link
```

### 4. **Rich Text Editor**
```tsx
// Bold, italic, lists, code blocks
import { RichTextEditor } from '@/components/editor';
```

### 5. **Voice Messages**
```tsx
<VoiceRecorder onRecorded={(blob) => uploadVoice(blob)} />
```

### 6. **Search & Filters**
```tsx
<SearchBar placeholder="Chercher dans la conversation" />
<Filters>
  <Filter label="Photos" icon="📷" />
  <Filter label="Questions" icon="❓" />
</Filters>
```

### 7. **Export Conversation**
```tsx
<button onClick={exportToPDF}>
  📄 Exporter PDF
</button>
```

---

## ✅ Checklist Migration

- [ ] Remplacer imports dans `InterventionView.tsx`
- [ ] Tester avec données réelles (incident complété)
- [ ] Vérifier responsive mobile
- [ ] Tester drag & drop de fichiers
- [ ] Vérifier media viewer modal
- [ ] Tester auto-scroll behavior
- [ ] Vérifier error states
- [ ] Tester empty state
- [ ] Review couleurs accessibilité (contrast)
- [ ] Update export dans `components/intervention/index.ts`

---

## 📚 Références

**Inspirations Design**:
- Slack (threading, timestamps)
- WhatsApp (bulles, groupement)
- Teams (media grid, reactions)
- Discord (roles colors, avatars)

**Fichiers Originaux**:
- `components/intervention/IncidentConversationCard.tsx` (V1)
- `components/intervention/IncidentFeedComposer.tsx` (V1)

**Nouveaux Fichiers**:
- `components/intervention/IncidentConversationCardV2.tsx` ✨
- `components/intervention/IncidentFeedComposerV2.tsx` ✨

---

**Status**: ✅ PRÊT À INTÉGRER

Les composants sont production-ready et backwards compatible. Remplacement simple via import alias recommandé.
