import type { Direction } from "../grid";
import type { PlaceableKind } from "../machines";
import type { Timbre } from "../types";
import { C_MAJOR_PENTATONIC, type ScaleDefinition } from "./scales";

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
