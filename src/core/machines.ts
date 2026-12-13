import { opposite, rotateClockwise, rotateCounterClockwise, type Direction } from "./grid";
import type { MusicNoteToken, Timbre } from "./types";

/** Machines que le joueur peut poser, tourner et supprimer. */
export type PlaceableKind = "belt" | "transposer" | "splitter";

/** Côté de sortie d'un Diviseur, relatif à son orientation. */
export type SplitSide = "LEFT" | "RIGHT";

export interface SourceMachine {
  readonly kind: "source";
  readonly x: number;
  readonly y: number;
  readonly dir: Direction;
  readonly interval: number;
  readonly degree: number;
  readonly timbre: Timbre;
  /** Token généré mais pas encore sorti (sortie bloquée), voir docs §3.2. */
  held: MusicNoteToken | null;
}

export interface BeltMachine {
  readonly kind: "belt";
  readonly x: number;
  readonly y: number;
  dir: Direction;
}

export interface TransposerMachine {
  readonly kind: "transposer";
  readonly x: number;
  readonly y: number;
  dir: Direction;
}

/** Diviseur : entrée par l'arrière, sorties gauche / droite en alternance stricte. */
export interface SplitterMachine {
  readonly kind: "splitter";
  readonly x: number;
  readonly y: number;
  dir: Direction;
  /** Côté de la prochaine sortie (la première particule part à gauche). */
  nextSide: SplitSide;
}

export interface CollectorMachine {
  readonly kind: "collector";
  readonly x: number;
  readonly y: number;
  readonly expectedDegree: number;
  readonly target: number;
  progress: number;
  /** Verrouillé à true dès que la jauge a atteint la cible. */
  completed: boolean;
}

export type Machine = SourceMachine | BeltMachine | TransposerMachine | SplitterMachine | CollectorMachine;

/** Machines qui peuvent porter une particule. */
export type CarrierMachine = BeltMachine | TransposerMachine | SplitterMachine;

export const isCarrier = (machine: Machine | null): machine is CarrierMachine =>
  machine?.kind === "belt" || machine?.kind === "transposer" || machine?.kind === "splitter";

/** Crée une machine posable dans son état initial. */
export function createCarrier(kind: PlaceableKind, x: number, y: number, dir: Direction): CarrierMachine {
  return kind === "splitter" ? { kind, x, y, dir, nextSide: "LEFT" } : { kind, x, y, dir };
}

/** Direction absolue d'un côté de sortie du Diviseur. */
export const splitDirection = (dir: Direction, side: SplitSide): Direction =>
  side === "LEFT" ? rotateCounterClockwise(dir) : rotateClockwise(dir);

/** Direction dans laquelle la machine fera sortir sa prochaine particule. */
export function exitDirection(machine: CarrierMachine): Direction {
  return machine.kind === "splitter" ? splitDirection(machine.dir, machine.nextSide) : machine.dir;
}

/**
 * Une machine accepte-t-elle une particule qui arrive en se déplaçant vers `moveDir` ?
 * - Tapis : de tous les côtés sauf par sa sortie (pas de face-à-face).
 * - Transpositeur, Diviseur : uniquement par l'arrière.
 * - Collecteur : de tous les côtés.
 */
export function accepts(machine: Machine | null, moveDir: Direction): boolean {
  switch (machine?.kind) {
    case "belt":
      return machine.dir !== opposite(moveDir);
    case "transposer":
    case "splitter":
      return machine.dir === moveDir;
    case "collector":
      return true;
    default:
      return false;
  }
}
