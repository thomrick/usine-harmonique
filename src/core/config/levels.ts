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

/** Demande d'une forme : `target` particules de `shape` portant la bonne note. */
export type ShapeDemand = { readonly shape: Shape; readonly pattern?: never } & NoteExpectation;

/**
 * Demande d'un motif, calé sur la mesure : sur le temps n (compté depuis le temps 1), le bloc doit
 * recevoir, en un seul tick, exactement les formes de `pattern[n % pattern.length]`. Les formes absentes
 * du motif sont ignorées. `target` compte les temps réussis d'affilée : un temps faux ou manqué remet
 * la série à zéro. Les notes ne comptent pas.
 */
export type PatternDemand = {
  readonly pattern: readonly RhythmStep[];
  readonly shape?: never;
  readonly expectedNote?: never;
  readonly expectedChord?: never;
  readonly acceptedNotes?: never;
};

/** Un niveau est une demande du bloc central. Le monde est conservé d'un niveau à l'autre. */
export type LevelDefinition = {
  readonly id: string;
  readonly name: string;
  readonly target: number;
  /** Machines posables pendant ce niveau. */
  readonly tools: readonly PlaceableKind[];
  /** Consigne courte affichée dans le HUD. */
  readonly hint?: string;
} & (ShapeDemand | PatternDemand);

/** Niveau 1 « Premiers Cercles » : 20 cercles Do, la note de base d'une Source. */
export const LEVEL_1: LevelDefinition = {
  id: "level-1",
  name: "Premiers Cercles",
  shape: "circle",
  expectedNote: 0,
  target: 20,
  tools: ["source", "belt"],
  hint: "Pose une Source sur un gisement de cercles, puis relie-la par des tapis à un Collecteur du bloc central.",
};

/**
 * Niveau 2 « Premier Rythme » : 30 triangles, de n'importe quelle note (le charleston n'a pas
 * de hauteur). Les cercles du Niveau 1 continuent de jouer la mélodie par-dessus.
 */
export const LEVEL_2: LevelDefinition = {
  id: "level-2",
  name: "Premier Rythme",
  shape: "triangle",
  target: 30,
  tools: ["source", "belt"],
  hint: "Les triangles jouent le charleston : pose une Source sur un gisement de triangles et relie-la au bloc central. Tes cercles continuent de jouer la mélodie.",
};

/**
 * Niveau 3 « Ligne de Basse » : 20 carrés Do. Contrairement au charleston, la basse a une
 * hauteur : on demande la note de base d'une Source, comme pour les cercles du Niveau 1.
 */
export const LEVEL_3: LevelDefinition = {
  id: "level-3",
  name: "Ligne de Basse",
  shape: "square",
  expectedNote: 0,
  target: 20,
  tools: ["source", "belt"],
  hint: "Les carrés jouent la basse : pose une Source sur un gisement de carrés et relie-la au bloc central. Mélodie, charleston et basse jouent ensemble.",
};

/**
 * Niveau 4 « Cercle et Charleston » : à chaque temps, un triangle et un cercle au même tick.
 * Première demande de motif : on apprend à arriver ensemble (lignes de même longueur).
 */
export const LEVEL_4: LevelDefinition = {
  id: "level-4",
  name: "Cercle et Charleston",
  pattern: [["triangle", "circle"]],
  target: 16,
  tools: ["source", "belt"],
  hint: "À chaque temps, un triangle et un cercle doivent arriver au bloc au même instant : donne la même longueur à leurs lignes. Les carrés ne comptent pas ici.",
};

/**
 * Niveau 5 « Contretemps » : triangle seul sur les temps 1 et 3, triangle + carré sur les temps 2 et 4.
 * Introduit la cadence d'une Source (un temps sur deux) et le placement d'une forme sur un temps précis.
 */
export const LEVEL_5: LevelDefinition = {
  id: "level-5",
  name: "Contretemps",
  pattern: [["triangle"], ["triangle", "square"]],
  target: 16,
  tools: ["source", "belt"],
  hint: "Le carré ne joue que sur les temps 2 et 4, avec le triangle. C sur une Source : une particule à chaque temps (●) ou un temps sur deux (○). La longueur des tapis choisit le temps. Les cercles ne comptent pas ici.",
};

/**
 * Niveau 6 « Le Groove » : triangle + cercle sur les temps 1 et 3, triangle + carré sur les temps 2 et 4.
 * Réunit les deux niveaux précédents : cercles et carrés à la blanche, sur des temps opposés.
 */
export const LEVEL_6: LevelDefinition = {
  id: "level-6",
  name: "Le Groove",
  pattern: [
    ["triangle", "circle"],
    ["triangle", "square"],
  ],
  target: 16,
  tools: ["source", "belt"],
  hint: "Triangle + cercle sur les temps 1 et 3, triangle + carré sur les temps 2 et 4 : cercles et carrés un temps sur deux, chacun sur son temps.",
};

/** Progression, dans l'ordre de jeu. */
export const LEVELS: readonly LevelDefinition[] = [LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4, LEVEL_5, LEVEL_6];

export const findLevel = (id: string): LevelDefinition | undefined => LEVELS.find((level) => level.id === id);
