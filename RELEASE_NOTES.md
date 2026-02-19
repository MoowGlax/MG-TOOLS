# Notes de version - MG Tools v0.1.5

## 🚀 Nouveautés

### 🧩 Modules externes & Registre MG Tools
- **Registre de modules distants** : Liste centralisée de modules MG Tools consommée directement par l’application.
- **Installation simplifiée** : Ajout et mise à jour de modules à partir du registre sans toucher au binaire principal.
- **Gestion des disponibilités** : Possibilité de marquer certains modules comme indisponibles (blocage de téléchargement).


### 🎛️ Expérience Modules côté application
- **Badge "Indisponible"** : Les modules bloqués sont clairement identifiés dans la page Modules.
- **Blocage d’installation** : Tentative d’installation d’un module bloqué affiche un message de type *« Module non disponible »*.
- **Boutons désactivés** : Les actions d’installation / mise à jour sont désactivées pour les modules non autorisés.

## 🐛 Corrections
- Correction et safelist des classes Tailwind pour les modules distants.
- Corrections diverses de syntaxe et de linter (modales, serveur HTTP, frontend outils).

---

# Notes de version - MG Tools v0.1.5

## 🚀 Nouveautés

### 🎥 Module STRM Maker
- **Générateur de Bibliothèque** : Créez des fichiers `.strm` compatibles Plex/Emby à partir de votre abonnement IPTV.
- **Support Xtream Codes** : Connexion directe via API Xtream (Host/User/Pass) pour récupérer vos VOD et Séries.
- **Sélection Granulaire** : Choisissez précisément les catégories de Films et Séries à inclure.
- **Organisation Automatique** : Génère une structure de dossiers propre (`Movies/Title (Year).strm`, `Series/Name/Season/Episode.strm`).
- **Performance** : Traitement par lots optimisé pour gérer de grandes bibliothèques.

### 📺 IPTV Checker (Améliorations)
- **Vérification de Masse** : Importez vos listes de comptes (CSV) pour vérifier leur validité en un clic.
- **Export CSV** : Exportez les comptes valides avec leurs dates d'expiration.
- **Statistiques** : Suivi en temps réel des vérifications (Actifs, Expirés, Erreurs).

## 🐛 Corrections
- Amélioration de la détection des colonnes CSV pour l'import IPTV.
- Correction de l'affichage des statistiques dans le vérificateur de masse.

---

# Notes de version - MG Tools v0.1.4

## 🚀 Nouveautés

### 🔒 Sécurité & Chiffrement
- **Gestionnaire SSH Sécurisé** :
  - Migration automatique des profils SSH vers le stockage sécurisé du système (SafeStorage).
  - Vos mots de passe et clés privées sont désormais chiffrés et protégés par le trousseau système.
- **Exportation de Configuration** :
  - **Mode Portable (⚠️)** : Export en clair pour transférer votre configuration vers un autre PC.
  - **Mode Sécurisé (🔒)** : Export chiffré (lié à la machine) pour une sauvegarde locale sûre.

### 🖥️ Nouveaux Modules
- **Module Synology** :
  - Surveillance en temps réel (CPU, RAM, Réseau, Stockage).
  - Actions rapides (Redémarrer, Éteindre).
  - Terminal SSH intégré pour une gestion avancée.
- **Gestionnaire SSH** :
  - Interface dédiée pour gérer vos connexions serveurs.
  - Terminal intégré performant.
- **IPTV Checker** :
  - Testeur de liens Xtream Codes (Host/User/Pass ou URL complète).
  - Vérification de l'état de l'abonnement, date d'expiration, et connexions actives.
  - Infos détaillées sur le serveur (URL réelle, ports, protocole).

### 🎨 Interface & Expérience
- **Notifications Modernes** : Remplacement des popups de validation intrusifs par des notifications toast élégantes (style Deluge/Prowlarr).
- **Confirmations Unifiées** : Harmonisation visuelle de toutes les demandes de confirmation (Export, Reset, Import).
- **Paramètres Avancés** : Nouvelle section dédiée pour la gestion des données et le débogage.

## 🐛 Corrections & Optimisations
- **Stabilité au Démarrage** : Désactivation du cache HTTP/GPU pour résoudre les erreurs "Accès refusé" lors des mises à jour ou redémarrages rapides.
- **Migration Transparente** : Détection et conversion automatique de vos anciennes données vers le nouveau format sécurisé.

---

# Notes de version - MG Tools v0.1.3

## ✨ Nouveautés

### 🎵 YouTube Downloader 2.0
- **Support Playlist Intelligent** : La barre de progression affiche désormais l'avancement global (Item 1/50) pour un meilleur suivi.
- **Annulation Robuste (macOS/Linux)** : Réécriture complète du système d'arrêt des téléchargements.
  - L'annulation stoppe désormais immédiatement `yt-dlp` et tous ses sous-processus (comme `ffmpeg`).
  - Finis les téléchargements fantômes en arrière-plan !
- **Stabilité Accrue** :
  - Gestion améliorée des téléchargements simultanés.
  - Prévention des doublons de téléchargement.

### � Deluge & Prowlarr
- **Deluge - Récupération Locale** : Possibilité de télécharger les fichiers d'un torrent (terminé ou en cours) directement sur votre ordinateur depuis l'interface.
- **Prowlarr - Gestion Avancée** :
  - **Téléchargement Local** : Sauvegardez les fichiers `.torrent` directement sur votre machine au lieu de les envoyer à Deluge.
  - **Plus d'infos** : Affichage enrichi des résultats de recherche.
  - **Accès Rapide** : Bouton direct vers l'interface web complète de Prowlarr.

### �🎨 Interface & Expérience Utilisateur
- **Sidebar Compacte** : Affinement de la barre latérale pour laisser plus de place au contenu.
- **Menu Système (Tray) Enrichi** :
  - Accès direct au **Discord** et **GitHub**.
  - Raccourci pour ouvrir le dossier de **Téléchargements**.
  - Correction de la taille de l'icône dans la barre des tâches sur macOS.

## 🐛 Corrections Techniques
- Correction des erreurs de syntaxe dans l'historique de téléchargement.
- Optimisation de la transmission des ID de processus entre le frontend et le backend.
- Nettoyage du code et corrections de linter (YoutubeToMP3).

---

# Notes de version - MG Tools v0.1.2

## 🚀 Nouveautés

### 📦 Installation Optimisée (Windows)
- Introduction d'un **installeur Web (Online)** léger.
  - Taille de téléchargement initiale réduite.
  - Téléchargement automatique des fichiers nécessaires lors de l'installation.

### 🛠 Refactorisation Majeure
- **Architecture Modulaire** : Réorganisation complète du code pour une meilleure maintenabilité.
  - Séparation claire : `main`, `preload`, `services`.
  - Nettoyage du dossier `src` et organisation des fichiers de configuration.
- **Optimisation des Dépendances** :
  - Suppression des bibliothèques superflues (`execa`, `node-fetch`) au profit des modules natifs Node.js.
  - Réduction de la taille globale de l'application.
- **Standardisation** :
  - Mise en place de scripts de build multi-plateformes.
  - Amélioration de la configuration TypeScript et ESLint.
  - Nettoyage du `.gitignore`.

## 🐛 Corrections
- Correction des chemins d'accès pour l'écran de chargement (`splash.html`).
- Résolution des problèmes de permissions lors du build.
- Amélioration de la robustesse des scripts de déploiement.
