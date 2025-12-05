# 🧪 Test Modal Dispatch v2 - Refonte Flexible

**Date**: 2025-11-20  
**Status**: ✅ Implémenté, prêt à tester

---

## ✅ Changements Implémentés

### 1. Aucun Champ Requis Pendant Saisie
- ✅ Tous les astérisques rouges enlevés
- ✅ Validation seulement au "Publier"
- ✅ Peut naviguer librement entre étapes

### 2. Breadcrumb 100% Cliquable
- ✅ Cliquer n'importe quelle étape = y aller
- ✅ États visuels: actif (bleu), complet (vert), vide (gris)
- ✅ Checkmarks ✓ quand info saisie

### 3. Types Multiples de Bris
- ✅ Liste dynamique
- ✅ Bouton "+ Ajouter un type"
- ✅ Bouton [×] pour retirer
- ✅ Description libre optionnelle

### 4. Mapbox Auto-Geocoding
- ✅ Dispatcher entre adresse → GPS déduit auto
- ✅ Status visible: "✓ GPS trouvé automatiquement"
- ✅ Confidence affichée (%)

### 5. GPS Smart Link
- ✅ Bouton "📍 Envoyer Lien GPS au Chauffeur"
- ✅ Génère lien unique
- ✅ Copie dans clipboard
- ⏳ Page `/gps/[token]` (à créer Phase 2)

### 6. Facturation Flexible
- ✅ Radio: Email / SMS / Les deux
- ✅ Au moins un requis au publish
- ✅ Validation intelligente

### 7. Validation au Publish
- ✅ Bandeau vert si tout complet
- ✅ Bandeau jaune si info critique manque
- ✅ Bandeau bleu si info optionnelle manque
- ✅ Option "Publier quand même"

---

## 🧪 Comment Tester

### 1. Accéder au Modal

```
URL: http://localhost:3000/dispatcher
Login: dispatch@madservices.ca | password123
Bouton: + Nouvelle fiche
```

---

### 2. Vérifier Breadcrumb Cliquable

**Test**:
1. Modal s'ouvre sur "1 Entreprise"
2. Cliquer "3 Localisation" directement
3. ✅ Devrait y aller sans validation
4. Cliquer "1 Entreprise" pour revenir
5. ✅ Devrait fonctionner

**États breadcrumb**:
- Bleu = étape actuelle
- Vert avec ✓ = étape avec info
- Gris = étape vide

---

### 3. Tester Info Désordonnée (Scénario Réaliste)

**Simulation appel**:

```
Appelant: "Mon camion est en panne!"
Dispatcher: Va étape "4 Types de Bris"
           Entre: "Système hydraulique défaillant"
           
Appelant: "C'est Transport Bolduc"
Dispatcher: Click breadcrumb "1 Entreprise"
           Entre: "Transport Bolduc Inc."
           
Appelant: "Je suis Marc, 819-555-1234"
Dispatcher: Click breadcrumb "2 Contacts"
           Entre appelant: Marc + 819-555-1234
           Checkbox "Même que l'appelant" pour contact/responsable
           
Appelant: "On est au 123 Rue Principale, Rouyn"
Dispatcher: Click breadcrumb "3 Localisation"
           Entre adresse
           ✓ GPS déduit automatiquement (Mapbox)
           
Dispatcher: Click "5 Facturation"
           Sélectionne "Email"
           Entre: dispatch@bolduc.com
           Click "Publier"
           ✅ Incident créé!
```

---

### 4. Tester Types Multiples

**Dans étape "4 Types de Bris"**:

1. Entrer type 1: "Système hydraulique"
2. Cliquer "+ Ajouter un type de bris"
3. Entrer type 2: "Problème électrique"
4. Cliquer "+ Ajouter un type de bris"
5. Entrer type 3: "Courroie usée"
6. Cliquer [×] sur type 2
7. ✅ Type 2 supprimé, reste 1 et 3

**Vérifier**:
- [ ] Peut ajouter plusieurs types
- [ ] Bouton [×] retire le type
- [ ] Ne peut pas retirer si 1 seul type
- [ ] Description optionnelle fonctionne

---

### 5. Tester Mapbox Geocoding

**Dans étape "3 Localisation"**:

**Test 1 - Adresse précise**:
```
Entre: "630 Boul Rideau, Rouyn-Noranda, QC"
Attendre 1 seconde (debounce)
✅ Devrait voir: "✓ GPS trouvé automatiquement"
✅ GPS: 48.242600, -79.021900 (précision: 95%)
```

**Test 2 - Adresse imprécise**:
```
Entre: "Route 117 km 45"
Attendre 1 seconde
⚠️ Devrait voir: "GPS imprécis, envoyer lien au chauffeur?"
Bouton "📍 Envoyer Lien GPS" apparaît
```

**Test 3 - Adresse invalide**:
```
Entre: "asdfkjh"
Attendre 1 seconde
⚠️ Devrait voir: "Adresse non trouvée, GPS manuel requis"
```

---

### 6. Tester GPS Smart Link

**Prérequis**: Avoir entré téléphone appelant

**Dans étape "3 Localisation"**:
1. Cliquer "📍 Envoyer Lien GPS au Chauffeur"
2. ✅ Alert: "Lien copié!"
3. Lien dans clipboard: `http://localhost:3000/gps/[token]`
4. Status: "✓ Lien copié! Envoyez-le par SMS au chauffeur"

**Note**: Page `/gps/[token]` sera créée Phase 2

---

### 7. Tester Validation au Publish

**Scénario A - Info Complète**:
```
Remplir:
✓ Compagnie: Transport ABC
✓ Appelant: Marc + 819-555-1234
✓ Localisation: 123 Rue, Rouyn
✓ Type: Hydraulique
✓ Facturation: Email

Click "Publier"
✅ Bandeau vert: "Information complète"
✅ Bouton vert: "Publier Incident"
✅ Publié sans warning
```

**Scénario B - Info Minimale Manquante**:
```
Remplir seulement:
✓ Compagnie: Transport ABC
✓ Appelant: Marc
× Téléphone: (vide)
✓ Adresse: 123 Rue

Click étape "5 Facturation"
⚠️ Bandeau jaune: "Information critique manquante"
   □ Téléphone de l'appelant
   □ Moyen de facturation
   
Bouton jaune: "Publier quand même →"
```

**Scénario C - Info Optionnelle Manquante**:
```
Remplir:
✓ Compagnie: Transport ABC
✓ Appelant: Marc + 819-555-1234
✓ Adresse: 123 Rue (GPS auto ✓)
✓ Type: Hydraulique
✓ Facturation: SMS
× Email entreprise: (vide)

Bandeau bleu: "Information optionnelle manquante"
   ○ Email entreprise
   
Bouton vert: "Publier Incident" (pas bloquant)
```

---

### 8. Tester Checkboxes Contacts

**Dans étape "2 Contacts"**:

**Test checkbox "Contact sur place"**:
1. Entrer appelant: Marc + 819-555-1234
2. ✅ Contact pré-rempli automatiquement
3. Décocher "Même que l'appelant"
4. Champs activés
5. Entrer: Sophie + 819-555-5678
6. Recocher "Même que l'appelant"
7. ✅ Revient à Marc + 819-555-1234

**Test checkbox "Responsable"**:
- Même logique que contact sur place

---

## ✅ Checklist Test

### Navigation
- [ ] Breadcrumb cliquable
- [ ] Peut aller n'importe quelle étape
- [ ] États visuels corrects (bleu/vert/gris)
- [ ] Checkmarks ✓ apparaissent
- [ ] Boutons Retour/Continuer fonctionnent

### Validation
- [ ] Aucun champ requis pendant saisie
- [ ] Peut naviguer librement
- [ ] Validation seulement au Publier
- [ ] Bandeau vert si complet
- [ ] Bandeau jaune si critique manque
- [ ] Bandeau bleu si optionnel manque
- [ ] Bouton "Publier quand même" disponible

### Types de Bris
- [ ] Peut ajouter plusieurs types
- [ ] Bouton "+ Ajouter" fonctionne
- [ ] Bouton [×] retire type
- [ ] Ne peut pas retirer dernier type
- [ ] Description optionnelle

### Mapbox
- [ ] Adresse → GPS auto
- [ ] Status "✓ GPS trouvé" apparaît
- [ ] Confidence affichée
- [ ] GPS imprécis → Warning
- [ ] Adresse invalide → Erreur

### GPS Link
- [ ] Bouton "Envoyer Lien GPS" visible
- [ ] Click → Lien copié
- [ ] Alert confirmation
- [ ] Status "Lien envoyé" visible

### Facturation
- [ ] Radio Email fonctionne
- [ ] Radio SMS fonctionne
- [ ] Radio "Les deux" fonctionne
- [ ] Validation au publish

### Checkboxes
- [ ] "Même que l'appelant" contact
- [ ] "Même que l'appelant" responsable
- [ ] Auto-fill fonctionne
- [ ] Désactiver/activer champs

---

## 🐛 Troubleshooting

### Breadcrumb ne change pas d'étape
**Cause**: Event handler pas connecté  
**Vérifier**: Console browser pour erreurs

### Mapbox ne trouve pas GPS
**Cause**: Token invalide ou adresse trop vague  
**Vérifier**: Console réseau (F12 → Network)

### GPS Link copie pas
**Cause**: Clipboard API pas disponible (HTTPS requis)  
**Solution**: Alert avec lien à copier manuellement

### Types de bris erreur
**Cause**: Array manipulation  
**Vérifier**: Console pour stack trace

---

## 📊 URLs

| Page | URL |
|------|-----|
| Dispatcher Console | http://localhost:3000/dispatcher |
| Test GPS Link | http://localhost:3000/gps/test-token (Phase 2) |
| Mapbox Geocoding | https://api.mapbox.com/geocoding/v5/... |

---

## 🎯 Prochaines Étapes (Phase 2)

### Page GPS Chauffeur
- [ ] Créer `/app/gps/[token]/page.tsx`
- [ ] Demande géolocalisation navigateur
- [ ] Sauvegarde dans incident
- [ ] Feedback visuel "✅ Position partagée"

### SMS Auto (optionnel)
- [ ] Intégration Twilio
- [ ] Envoyer SMS automatiquement
- [ ] Template message

### Améliorations
- [ ] Auto-save draft pendant saisie
- [ ] Resume si ferme modal
- [ ] History navigation
- [ ] Undo/Redo

---

**Date**: 2025-11-20  
**Version**: 2.0  
**Status**: ✅ Prêt à tester

🧪 **GO TEST LE MODAL!**

URL: http://localhost:3000/dispatcher
