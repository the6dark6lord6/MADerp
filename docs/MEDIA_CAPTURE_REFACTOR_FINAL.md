# Media Capture Refactor – Plan Global (Mobile First)

## Portée
- App entière (tech, client, admin, back-office), web/PWA + natif (Android/iOS).
- Médias: photos, vidéos, audio. Offline-first, 1–2 clics, flux long (segments vidéo 5 min).

## Flow utilisateur
- Écran « Préparer la mission » (punch/acceptation): CTA unique déclenchant cam/mic/GPS avec texte d’usage/rétention. Fallback galerie si refus.
- Après CTA: ouverture directe caméra/mic, un seul bouton principal « Capturer/Enregistrer ». Auto-avancée dans la checklist (coins, VIN, ODO, vidéo, audio).
- Auto-submit: déclenché dès que tous les requis sont au moins `queued`, même offline. Toast global 2 s « Soumission en cours… Annuler » + case « Ne plus afficher ».
- Multi-onglets permissif: pour chaque `(jobId, stepKey)`, on affiche la version la plus récente (horodatage). Historique consultable selon rôles autorisés.

## Permissions (web + natif)
- Web: getUserMedia nécessite un geste; le CTA « Préparer la mission » sert de gesture. Re-check permission à chaque session; CTA « Réactiver » si perdu.
- PWA: recommandé sur Android (permissions plus persistantes); iOS/Safari permissions plus volatiles, quotas IndexedDB plus petits, pas de Background Sync fiable.
- Natif iOS: déclarer `NSCameraUsageDescription`, `NSMicrophoneUsageDescription`, `NSLocationWhenInUseUsageDescription`; pas de « always on », demande juste avant usage. Distribution: App Store public ou Apple Business Manager/MDM (Custom Apps) si interne.

## Profils médias (preview → qualité)
- Photos: preview JPEG 70–80 %, 1280–1600 px (~1–2 Mo); qualité JPEG 85–90 %, 2200–2600 px (~3–6 Mo). Toujours envoyer la preview, puis la qualité remplace la preview côté serveur.
- Vidéos: MP4 H.264 + AAC (HEVC uniquement si stack complète). Segments ≤ 5 min. Preview 540–720p @1.5–2.5 Mbps (~30–70 Mo/5 min); qualité 720–1080p @3–6 Mbps (~60–200 Mo/5 min). Upload chunked + reprise; générer thumbnails + waveform local.
- Audio: Opus/AAC 48–96 kbps, normalisation -16 LUFS, segments 2–3 min (segmenter si plus long).
- Idempotence: `(jobId, stepKey)` identifie la « place » logique; chaque version a un `mediaId` distinct. La qualité remplace la preview.

## Adaptation réseau/batterie
- Réseau upload: <0.5 Mbps → envoyer preview seule; 0.5–2 Mbps → preview immédiate, qualité en tâche de fond; >2–3 Mbps → envoyer qualité rapidement (preview reste pour UX).
- Batterie: <15 % ou économie d’énergie → profil léger (pas de qualité immédiate, vidéo profil preview, audio ≤96 kbps), différer envois lourds jusqu’à >30 % ou secteur. >30 %/secteur → autoriser qualités.

## Offline / file locale / reprise
- Stockage local (IndexedDB ou storage natif): blobs + métadonnées, statuts `queued | uploading | uploaded | failed`. Rehydratation après reload.
- Retry exponentiel + reprise chunked (etag/checksum). Service worker + Background Sync quand dispo; sinon boucle maison.
- Auto-soumission dès que tous les requis sont `queued`; la soumission est rejouée dès que le réseau revient.
- Dédoublonnage: ne conserver que des fichiers à `mediaId` distinct; même `(jobId, stepKey)` écrase la version précédente logique.

## UX mobile
- Cibles tactiles larges, contraste élevé, commandes physiques (volume/power) pour déclencher capture. Galerie/Remplacer en secondaire.
- États par item: « Stocké localement », « Envoi… », « Échec: retenter ». Toasts courts offline/online/upload/erreur. Barre d’avancement globale + détail optionnel.
- Checklist auto-avancée; vignettes (photo/vidéo) + waveform/thumbnail (audio/vidéo); scrubbing possible.

## Rétention / archives / rôles
- Client: garder original/dérivés jusqu’à confirmation serveur; purge locale après paiement (ou compression locale si cache minimal requis).
- Serveur: rétention 7 ans; après paiement, archiver compressé (zip/tar) avec manifest (JSON/CSV + checksums). Garder dernière version qualité + une précédente; previews purgeables après remplacement. Accès limité (submitter/admin/super-admin).

## Sécurité / conformité
- Transparence: finalités (preuve de service, sécurité, audit), durées, accès par rôle. GPS opt-in/configurable.
- Journalisation légère: horodatage et version du texte d’acceptation, pas de contenu persistant dans les logs.
- Contrôles poids: photos preview ~2 Mo, qualité ~6 Mo; vidéo preview segment ~70 Mo (5 min), qualité ~200 Mo; audio segment ~3–5 Mo. Outliers bloqués ou recodés.

## Étapes d’implémentation recommandées
1) Permissions + entrée de flow: écran « Préparer la mission » + CTA unique, texte d’usage/rétention, toast auto-submit 2 s, détecteurs réseau/batterie.  
2) File offline + reprise: modèle `jobId/stepKey/mediaId`, IndexedDB/native, retry + chunked reprise, rehydratation multi-onglets.  
3) Profils médias + double passe: preview puis qualité (photos/vidéos/audio), idempotence `(jobId, stepKey)`.  
4) UX capture 1–2 clics: bouton unique, auto-avancée checklist, galerie/Remplacer, commandes physiques, états/toasts/avancement.  
5) Rétention/archives: purge client post-paiement, archive serveur 7 ans avec manifest, accès restreint.  
6) Plateforme: PWA avec garde-fous iOS; préparer voie native (Android/iOS) si terrain impose (uploads lourds, permissions volatiles).  
7) Validation terrain: POC mobile (Android/iOS) avec vidéos 5 min offline, reprise à la reconnexion, ajustements via feature flags/remote config.
