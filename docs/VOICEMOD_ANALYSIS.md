# Analyse Technique : Module de Transformation Vocale (Type Voicemod)

## 1. Vue d'ensemble
L'objectif est de développer un module de changement de voix en temps réel intégré à l'application Electron "MG Tools". Ce module doit capturer l'audio du microphone, appliquer des effets (pitch, robot, radio, etc.) avec une latence minimale (< 50ms), et idéalement rediriger le flux traité vers une sortie audio (ex: câble virtuel) pour être utilisé dans d'autres applications (Discord, Jeux).

## 2. Technologies Audio & Architecture

### 2.1 API Web Audio (Standard W3C)
C'est la technologie centrale pour le traitement audio dans le navigateur (Chromium/Electron).
*   **AudioContext** : Le graphe de traitement audio.
*   **MediaStreamAudioSourceNode** : Pour capturer le flux micro (`navigator.mediaDevices.getUserMedia`).
*   **AudioNodes** standards :
    *   `GainNode` : Volume.
    *   `DelayNode` : Écho/Reverb.
    *   `BiquadFilterNode` : Égalisation (Radio, Téléphone).
    *   `DynamicsCompressorNode` : Normalisation.
    *   `WaveShaperNode` : Distorsion.

### 2.2 AudioWorklet (Traitement Bas Niveau)
Pour des effets complexes comme le **Pitch Shifting** (changement de hauteur sans changer la vitesse) ou la **Modulation en Anneau** avancée, les nœuds standards ne suffisent pas.
*   **AudioWorklet** permet d'exécuter du code JavaScript/WASM dans un thread audio dédié, garantissant une latence stable et évitant les blocages du thread principal (UI).
*   *Nécessité* : Indispensable pour un Pitch Shifter de qualité (Granular Synthesis ou FFT).

### 2.3 Sortie Audio (Le défi du "Virtual Cable")
Le navigateur peut choisir le périphérique de sortie (`audioElement.setSinkId(deviceId)`), mais il ne peut pas *créer* un périphérique d'entrée virtuel pour le système.
*   **Solution Standard** : L'utilisateur doit installer un driver tiers comme **VB-Cable** (gratuit) ou **Virtual Audio Cable**.
*   **Flux de données** : Micro Réel -> MG Tools (Traitement) -> Sortie vers "Cable Input" -> Les autres apps écoutent "Cable Output".

## 3. Algorithmes & Effets

### 3.1 Effets "Simples" (Nœuds Standards)
*   **Radio / Talkie-Walkie** : Filtre passe-bande (300Hz - 3kHz) + Distorsion (WaveShaper).
*   **Echo / Caverne** : DelayNode + Feedback (Gain).
*   **Robot (Basique)** : Modulation d'amplitude (OscillatorNode connecté au Gain du flux vocal).

### 3.2 Effets "Complexes" (AudioWorklet / Bibliothèques)
*   **Pitch Shifting (Voix grave/aiguë)** :
    *   *Approche Granulaire* : Découper le son en "grains", les rejouer plus vite/lentement avec chevauchement. Latence ~20-50ms.
    *   *Approche FFT (Phase Vocoder)* : Conversion Fréquence/Temps. Plus lourd, meilleure qualité, latence plus élevée.
*   **Auto-Tune / Vocoder** : Nécessite une détection de pitch (autocorrélation) et une correction de phase.

## 4. Comparatif Frameworks Audio

| Framework | Avantages | Inconvénients | Recommandation |
| :--- | :--- | :--- | :--- |
| **Web Audio API (Natif)** | Léger, pas de dépendance, contrôle total. | Verbeux, algorithmes complexes à réinventer. | **Pour POC** |
| **Tone.js** | Abstraction puissante, effets prêts (PitchShift, Reverb), syntaxe claire. | Assez lourd (~150kb), parfois surdimensionné. | **Pour Prod** |
| **SoundTouchJS** | Spécialisé Pitch/Time shifting. | Vieux, moins maintenu. | Non |
| **Jungle (AudioWorklet)** | Pitch shifter léger open-source. | À intégrer manuellement. | **Alternative** |

## 5. Contraintes & Performance

*   **Latence** : < 50ms imperceptible, > 100ms gênant (effet d'écho pour le locuteur).
    *   *Optimisation* : Utiliser des `bufferSize` faibles (256/512 échantillons) dans les processeurs de script.
*   **CPU** : Les traitements FFT/Granulaires sont coûteux. Éviter trop d'effets en série.
*   **Compatibilité** : Electron (Chromium) supporte parfaitement Web Audio et AudioWorklet.

## 6. Plan d'Implémentation (Roadmap)

### Phase 1 : POC (Preuve de Concept) - *Celle réalisée aujourd'hui*
*   Interface simple : Choix Micro Entrée, Choix Sortie (Speakers/Cable).
*   Effets natifs : Gain, Delay, Distorsion (Radio), Modulation (Robot simple).
*   Pas de dépendance externe lourde.

### Phase 2 : Version Alpha
*   Intégration de **Tone.js** pour un Pitch Shifter de qualité.
*   Gestion persistante des périphériques (sauvegarde ID).
*   Visualiseur audio (Canvas).

### Phase 3 : Version Production (Style Voicemod)
*   Soundboard (lecteur d'échantillons mixés au flux).
*   Système de presets sauvegardables.
*   Support des raccourcis clavier globaux (GlobalShortcuts Electron) pour changer de voix en jeu.

## 7. Plan de Test
1.  **Test Fonctionnel** : Vérifier que le son sort sur le périphérique choisi.
2.  **Test Latence** : Mesurer le délai "Boucle locale" (Micro -> Casque).
3.  **Test CPU** : Monitorer l'usage via le Task Manager d'Electron lors de l'activation d'effets.

---
**Note sur la "Preuve de Concept" incluse :**
Le module développé utilisera l'API Web Audio native. Pour tester la sortie vers Discord/Jeux, vous DEVEZ avoir un câble virtuel (ex: VB-Audio Cable) installé et le sélectionner comme "Périphérique de Sortie" dans le module.
