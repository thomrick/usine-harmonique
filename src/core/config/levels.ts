import type { PlaceableKind } from "../machines";
import type { Shape } from "../types";

/** Note(s) attendue(s), en index absolus (docs/04 §Index absolu d'une note). Aucun champ : n'importe quelle note. */
export type NoteExpectation =
  | { readonly expectedNote?: never; readonly expectedChord?: never; readonly acceptedNotes?: never }
  | { readonly expectedNote: number; readonly expectedChord?: never; readonly acceptedNotes?: never }
  | { readonly expectedChord: readonly number[]; readonly expectedNote?: never; readonly acceptedNotes?: never }
  /** N'importe quelle note simple de l'ensemble, sans ordre imposé. */
  | { readonly acceptedNotes: readonly number[]; readonly expectedNote?: never; readonly expectedChord?: never };

/**
 * Un niveau est une demande du bloc central : livrer `target` particules de `shape`
 * portant la bonne note. Le monde est conservé d'un niveau à l'autre.
 */
export type LevelDefinition = {
  readonly id: string;
  readonly name: string;
  readonly shape: Shape;
  readonly target: number;
  /** Machines posables pendant ce niveau. */
  readonly tools: readonly PlaceableKind[];
  /** Consigne courte affichée dans le HUD. */
  readonly hint?: string;
} & NoteExpectation;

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

/** Progression, dans l'ordre de jeu. */
export const LEVELS: readonly LevelDefinition[] = [LEVEL_1, LEVEL_2, LEVEL_3];

export const findLevel = (id: string): LevelDefinition | undefined => LEVELS.find((level) => level.id === id);
