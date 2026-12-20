import type { PlaceableKind } from "../machines";
import type { Shape } from "../types";

/** Note(s) attendue(s), en index absolus (docs/04 §Index absolu d'une note). Aucun champ : n'importe quelle note. */
export type NoteExpectation =
  | { readonly expectedNote?: never; readonly expectedChord?: never; readonly acceptedNotes?: never }
  | { readonly expectedNote: number; readonly expectedChord?: never; readonly acceptedNotes?: never }
  | { readonly expectedChord: readonly number[]; readonly expectedNote?: never; readonly acceptedNotes?: never }
  /** N'importe quelle note simple de l'ensemble, sans ordre imposé. */
  | { readonly acceptedNotes: readonly number[]; readonly expectedNote?: never; readonly expectedChord?: never };

/** Un temps d'un motif rythmique : les formes qui doivent arriver ensemble au bloc central, au même tick. */
export type RhythmStep = readonly Shape[];

/**
 * Une part de la demande : `count` livraisons de `shapes`. Une seule forme : des particules, comptées
 * une à une (avec la note attendue, s'il y en a une). Plusieurs formes : une combinaison, qui arrive
 * en un seul tick sur un temps du motif (niveau avec `pattern`).
 */
export type Quota = { readonly shapes: readonly Shape[]; readonly count: number } & NoteExpectation;

/** Un niveau est une demande du bloc central. Le monde est conservé d'un niveau à l'autre. */
export interface LevelDefinition {
  readonly id: string;
  readonly name: string;
  /** Le niveau est terminé quand toutes les parts sont remplies. */
  readonly quotas: readonly Quota[];
  /**
   * Motif calé sur la mesure : sur le temps n (compté depuis le temps 1), le bloc doit recevoir, en un seul
   * tick, exactement les formes de `pattern[n % pattern.length]` (les formes absentes du motif sont ignorées).
   * Un temps juste compte pour la part de sa combinaison ; un temps faux ou manqué remet les parts à zéro.
   */
  readonly pattern?: readonly RhythmStep[];
  /** Machines posables pendant ce niveau. */
  readonly tools: readonly PlaceableKind[];
  /** Consigne courte affichée dans le HUD. */
  readonly hint?: string;
}

/** Livraisons à faire pour terminer le niveau (somme des parts). */
export const levelTarget = (level: LevelDefinition): number => level.quotas.reduce((sum, quota) => sum + quota.count, 0);

/** Niveau 1 « Premier Rythme » : 10 triangles, le charleston (de n'importe quelle note : il n'a pas de hauteur). */
export const LEVEL_1: LevelDefinition = {
  id: "rythme",
  name: "Premier Rythme",
  quotas: [{ shapes: ["triangle"], count: 10 }],
  tools: ["source", "belt"],
  hint: "Pose une Source sur un gisement de triangles, puis relie-la par des tapis à un Collecteur du bloc central.",
};

/** Niveau 2 « Mélodie » : 10 triangles et 10 cercles ; la ligne de triangles du Niveau 1 continue de servir. */
export const LEVEL_2: LevelDefinition = {
  id: "melodie",
  name: "Mélodie",
  quotas: [
    { shapes: ["triangle"], count: 10 },
    { shapes: ["circle"], count: 10 },
  ],
  tools: ["source", "belt"],
  hint: "Garde ta ligne de triangles et ajoute une ligne de cercles : la guitare joue avec le charleston.",
};

/**
 * Niveau 3 « Contretemps » : triangle sur tous les temps, cercle avec lui sur les temps 2 et 4 ;
 * 10 combinaisons triangle + cercle. Introduit la cadence d'une Source (un temps sur deux).
 */
export const LEVEL_3: LevelDefinition = {
  id: "contretemps",
  name: "Contretemps",
  quotas: [{ shapes: ["triangle", "circle"], count: 10 }],
  pattern: [["triangle"], ["triangle", "circle"]],
  tools: ["source", "belt"],
  hint: "Le cercle ne joue que sur les temps 2 et 4, en même temps que le triangle. C sur une Source : une particule à chaque temps (●) ou un temps sur deux (○). La longueur des tapis choisit l'instant d'arrivée.",
};

/**
 * Niveau 4 « Le Groove » : triangle sur tous les temps, avec un carré sur les temps 1 et 3 et un cercle
 * sur les temps 2 et 4 ; 10 combinaisons de chaque.
 */
export const LEVEL_4: LevelDefinition = {
  id: "groove",
  name: "Le Groove",
  quotas: [
    { shapes: ["triangle", "square"], count: 10 },
    { shapes: ["triangle", "circle"], count: 10 },
  ],
  pattern: [
    ["triangle", "square"],
    ["triangle", "circle"],
  ],
  tools: ["source", "belt"],
  hint: "Ajoute la basse : un carré un temps sur deux, sur les temps 1 et 3, en même temps que le triangle. Les cercles restent sur les temps 2 et 4.",
};

/** Progression, dans l'ordre de jeu. */
export const LEVELS: readonly LevelDefinition[] = [LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4];

export const findLevel = (id: string): LevelDefinition | undefined => LEVELS.find((level) => level.id === id);
