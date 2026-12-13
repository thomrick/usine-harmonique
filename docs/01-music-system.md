# Système Musical — L'Usine Harmonique

## 1. L'ADN Musical d'une Ressource (Le « Pulse »)

Dans ton jeu, une ressource qui circule sur les tapis roulants n'est pas un engrenage ou du minerai, mais une particule sonore définie par 3 attributs simples :

| Attribut physique (Visuel) | Paramètre musical (Audio) | Valeurs possibles |
| --- | --- | --- |
| **La Couleur** | La Hauteur (Degré de la gamme) | Degrés 1 à 5 (ou 1 à 7) de la gamme active du niveau (ex : Do, Ré, Mi, Sol, La). |
| **La Forme** | Le Timbre (Instrument) | • **Cercle** : Synthé doux / Sine (Mélodie)<br>• **Carré** : Basse / Pluck (Groove)<br>• **Triangle** : Percussion / Cloche (Rythme) |
| **La Taille / Aura** | L'Octave & Vélocité | Normale (Octave 4), Grave (Octave 3), Brillante (Octave 5). |

**Pourquoi c'est fort :** Le joueur n'a pas besoin de connaître le solfège. Il voit visuellement des formes colorées circuler, et son oreille entend immédiatement ce qu'il construit.

## 2. La Règle d'Or : Le « Verrouillage Harmonique »

Pour éviter que le joueur ne crée involontairement une bouillie sonore insupportable dès qu'il pose trois tapis :

- Chaque niveau définit une **tonalité** et une **gamme** (par exemple Do Majeur Pentatonique ou La Mineur).
- Une ressource ne stocke pas une fréquence en Hz, mais un **index de degré** (`degree: 0 | 1 | 2 | 3 | 4`). C'est le module `src/audio/` qui traduit ce degré en note réelle selon la gamme du niveau.
- **L'écart entre les machines = Le Rythme :** Puisque 1 case de tapis = 1 double-croche (1 tick), espacer deux machines de 4 cases crée automatiquement un rythme sur les temps (noires). Les espacer de 3 cases crée une syncope !

## 3. Comment les Machines transforment la musique

Chaque machine agit à la fois comme un bloc d'automatisation et comme un module de synthèse :

- **La Source (Émetteur) :** Génère une particule tous les N ticks (ex : tous les 4 ou 8 ticks). Elle joue sa note fondamentale à chaque émission.
- **Le Tapis Roulant (Le Tempo) :** Silencieux par défaut pour ne pas saturer l'espace sonore, il transporte la particule d'une case par tick. *(Optionnel : un tapis « Marqueur » qui fait un léger clic de charleston au passage.)*
- **Le Transpositeur (Transformateur de hauteur) :** Décale le degré de la ressource qui le traverse (+1 ou -1 degré, ou +1 octave) et joue la nouvelle note au passage. Idéal pour créer des arpèges en chaînant 3 transpositeurs.
- **Le Séquenceur / Diviseur (Splitter) :** Alterne la sortie des particules (gauche / droite). Permet de diviser un flux rapide en deux lignes mélodiques complémentaires (questions/réponses).
- **Le Fusionneur (L'Accord) :** Attend de recevoir 2 ou 3 particules simultanément (ou dans la même fenêtre de temps) pour les combiner en une particule d'accord (jouée simultanément) qui valide souvent les objectifs de fin de niveau.
- **Le Collecteur (Le Résolveur) :** Absorbe la particule finale, joue une belle résonance avec réverbération, et remplit la jauge de complétion du niveau.

## 4. Le Feedback d'Erreur : L'Harmonie comme Outil de Debug

C'est là que ton concept devient brillant en tant que jeu de gestion :

- **Usine fluide :** Les notes tombent sur la grille rythmique, les harmonies s'enchaînent proprement, la musique « respire ».
- **Embouteillage / Tapis bloqué :** Une particule bloquée devant une machine pleine émet un son étouffé (filtre passe-bas) ou un léger grésillement percussif à chaque tick où elle essaie d'avancer. Le joueur entend immédiatement où son usine s'engorge, même sans regarder cette zone de l'écran.
- **Mauvaise recette au Collecteur :** Si une particule arrive au collecteur avec la mauvaise note ou forme, il joue une dissonance (demi-ton hors gamme) et rejette la particule.

## 5. Structure de Données (`src/core/types.ts`)

```ts
export type Timbre = 'sine' | 'pluck' | 'perc';

export interface MusicNoteToken {
  id: string;
  degree: number;      // 0 à 4 (index dans la gamme du niveau)
  octaveOffset: -1 | 0 | 1;
  timbre: Timbre;
  chordDegrees?: number[]; // Présent si la particule est un accord fusionné : index absolus triés (voir docs/04)
  echo?: number;       // Passages déjà effectués dans un Boucleur (0 par défaut), règle aussi la vélocité
}
```
