import type { Direction } from "../grid";
import type { PlaceableKind } from "../machines";
import type { Timbre } from "../types";
import { A_MINOR_PENTATONIC, C_MAJOR_PENTATONIC, type ScaleDefinition } from "./scales";

export interface SourceSpec {
  readonly x: number;
  readonly y: number;
  readonly dir: Direction;
  readonly interval: number;
  readonly degree: number;
  readonly timbre: Timbre;
}

export interface CollectorSpec {
  readonly x: number;
  readonly y: number;
  readonly expectedDegree: number;
  readonly target: number;
}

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
  collectors: [{ x: 8, y: 2, expectedDegree: 2, target: 8 }],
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
    { x: 10, y: 1, expectedDegree: 1, target: 6 },
    { x: 10, y: 6, expectedDegree: 3, target: 6 },
  ],
};

/** Progression, dans l'ordre de jeu. */
export const LEVELS: readonly LevelDefinition[] = [LEVEL_1, LEVEL_2];

export const findLevel = (id: string): LevelDefinition | undefined => LEVELS.find((level) => level.id === id);
