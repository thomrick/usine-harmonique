import type { Direction } from "../grid";
import type { PlaceableKind } from "../machines";
import type { Octave, Timbre } from "../types";
import { A_MINOR_PENTATONIC, C_MAJOR_PENTATONIC, D_DORIAN_PENTATONIC, F_MAJOR_PENTATONIC, type ScaleDefinition } from "./scales";

export interface SourceSpec {
  readonly x: number;
  readonly y: number;
  readonly dir: Direction;
  readonly interval: number;
  readonly degree: number;
  /** Octave des particules émises (0 si absent). */
  readonly octaveOffset?: Octave;
  readonly timbre: Timbre;
}

/** Attente d'un collecteur, en index absolus (docs/04 §Extensions des types). */
export type CollectorExpectation =
  | { readonly expectedNote: number; readonly expectedChord?: never; readonly acceptedNotes?: never }
  | { readonly expectedChord: readonly number[]; readonly expectedNote?: never; readonly acceptedNotes?: never }
  /** N'importe quelle note simple de l'ensemble, sans ordre imposé. */
  | { readonly acceptedNotes: readonly number[]; readonly expectedNote?: never; readonly expectedChord?: never };

export type CollectorSpec = {
  readonly x: number;
  readonly y: number;
  readonly target: number;
  /** Une note n'est valide que si elle est collectée à un tick multiple de `beatPeriod`. */
  readonly beatPeriod?: number;
  /**
   * Parmi les `target` dernières notes valides, nombre minimal d'échos (copies d'un Boucleur).
   * Seul un Boucleur crée des échos : cette exigence rend la machine indispensable.
   */
  readonly minEchoes?: number;
} & CollectorExpectation;

export interface LevelDefinition {
  readonly id: string;
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly bpm: number;
  readonly scale: ScaleDefinition;
  readonly tools: readonly PlaceableKind[];
  readonly sources: readonly SourceSpec[];
  readonly collectors: readonly CollectorSpec[];
  /**
   * Fenêtre de stabilité : la victoire exige en plus `stableTicks` ticks consécutifs
   * sans BLOCKED (Sources comprises), COLLECT_FAIL ni FUSE_FAIL. Absent : aucune exigence.
   */
  readonly stableTicks?: number;
  /** Nombre de passages des Boucleurs (DEFAULT_LOOP_CYCLES si absent). */
  readonly loopCycles?: number;
  /** Consigne courte affichée dans le HUD. */
  readonly hint?: string;
}

/** Niveau 1 « Premier Accord » — voir docs/02-mvp-specs.md §2. */
export const LEVEL_1: LevelDefinition = {
  id: "level-1",
  name: "Premier Accord",
  width: 10,
  height: 6,
  bpm: 110,
  scale: C_MAJOR_PENTATONIC,
  tools: ["belt", "transposer"],
  sources: [{ x: 1, y: 2, dir: "RIGHT", interval: 4, degree: 0, timbre: "sine" }],
  collectors: [{ x: 8, y: 2, expectedNote: 2, target: 8 }],
  hint: "Chaque Transpositeur monte la note d'un degré dans la gamme.",
};

/**
 * Niveau 2 « Contrepoint » — voir docs/04-levels-progression.md.
 * Source rapide (un La toutes les 2 ticks) : un Diviseur la sépare en deux voix, Do en haut, Mi en bas.
 */
export const LEVEL_2: LevelDefinition = {
  id: "level-2",
  name: "Contrepoint",
  width: 12,
  height: 8,
  bpm: 115,
  scale: A_MINOR_PENTATONIC,
  tools: ["belt", "transposer", "splitter"],
  sources: [{ x: 1, y: 3, dir: "RIGHT", interval: 2, degree: 0, timbre: "sine" }],
  collectors: [
    { x: 10, y: 1, expectedNote: 1, target: 6 },
    { x: 10, y: 6, expectedNote: 3, target: 6 },
  ],
  hint: "Le Diviseur envoie les particules à gauche puis à droite, en alternance.",
};

/**
 * Niveau 3 « L'Accord Parfait » — voir docs/04-levels-progression.md.
 * Un Do toutes les 4 ticks ; Source et Collecteur alignés : le joueur construit un losange
 * Diviseur → deux branches → Fusionneur, et règle la longueur des branches.
 */
export const LEVEL_3: LevelDefinition = {
  id: "level-3",
  name: "L'Accord Parfait",
  width: 12,
  height: 8,
  bpm: 105,
  scale: C_MAJOR_PENTATONIC,
  tools: ["belt", "transposer", "splitter", "merger"],
  sources: [{ x: 1, y: 3, dir: "RIGHT", interval: 4, degree: 0, timbre: "sine" }],
  collectors: [{ x: 10, y: 3, expectedChord: [0, 2], target: 6 }],
  hint: "Les deux notes doivent entrer dans le Fusionneur sur le même tick. « +N » : rallonge cette branche de N cases.",
};

/**
 * Niveau 4 « L'Écho Infini » — voir docs/04-levels-progression.md.
 * Un Ré toutes les 8 ticks seulement : une boucle Jonction → Transpositeur → Boucleur, refermée
 * par la sortie droite du Boucleur, fait monter chaque Ré en Mi, Fa puis La (3 passages).
 * Le Collecteur exige 8 échos sur 12 notes, la proportion exacte d'une boucle à 3 passages :
 * sans Boucleur, une simple ligne remplit la jauge de notes mais jamais celle des échos.
 * Une boucle de mauvaise longueur frotte (BLOCKED) : il faut une mesure entière sans accroc.
 */
export const LEVEL_4: LevelDefinition = {
  id: "level-4",
  name: "L'Écho Infini",
  width: 14,
  height: 8,
  bpm: 120,
  scale: D_DORIAN_PENTATONIC,
  tools: ["belt", "transposer", "splitter", "merger", "looper"],
  sources: [{ x: 1, y: 3, dir: "RIGHT", interval: 8, degree: 0, timbre: "sine" }],
  collectors: [{ x: 12, y: 3, acceptedNotes: [1, 2, 3], target: 12, minEchoes: 8 }],
  loopCycles: 3,
  stableTicks: 16,
  hint: "La Source est trop lente : fais-la résonner ! Le Boucleur envoie un écho par sa droite ; ramène-le avant le Transpositeur pour qu'il monte à chaque tour. Si ça frotte, change la longueur de la boucle.",
};

/**
 * Niveau 5 « La Symphonie Mécanique » (examen) — voir docs/04-levels-progression.md.
 * Source A (basse, Fa3 toutes les 8 ticks) et Source B (Fa4 toutes les 2 ticks) à gauche ;
 * Accords, Mélodie et Basse à droite. Victoire : 3 jauges pleines et 2 mesures sans accroc.
 */
export const LEVEL_5: LevelDefinition = {
  id: "level-5",
  name: "La Symphonie Mécanique",
  width: 16,
  height: 10,
  bpm: 118,
  scale: F_MAJOR_PENTATONIC,
  tools: ["belt", "transposer", "splitter", "merger", "looper"],
  sources: [
    { x: 0, y: 4, dir: "RIGHT", interval: 2, degree: 0, octaveOffset: 1, timbre: "sine" },
    { x: 0, y: 9, dir: "RIGHT", interval: 8, degree: 0, octaveOffset: 0, timbre: "pluck" },
  ],
  collectors: [
    { x: 15, y: 3, expectedChord: [7, 8], target: 8 },
    { x: 15, y: 6, acceptedNotes: [6, 7, 8], target: 12 },
    { x: 15, y: 9, expectedNote: 0, beatPeriod: 8, target: 8 },
  ],
  loopCycles: 3,
  stableTicks: 32,
  hint: "Zéro goulot : 2 mesures sans accroc. La Basse ne compte que sur les temps forts (trajet multiple de 8 cases).",
};

/** Progression, dans l'ordre de jeu. */
export const LEVELS: readonly LevelDefinition[] = [LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4, LEVEL_5];

export const findLevel = (id: string): LevelDefinition | undefined => LEVELS.find((level) => level.id === id);
