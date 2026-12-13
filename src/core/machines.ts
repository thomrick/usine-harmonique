import { opposite, type Direction } from "./grid";
import type { MusicNoteToken, Timbre } from "./types";

/** Machines que le joueur peut poser, tourner et supprimer. */
export type PlaceableKind = "belt" | "transposer";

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

export type Machine = SourceMachine | BeltMachine | TransposerMachine | CollectorMachine;

/** Machines qui peuvent porter une particule. */
export type CarrierMachine = BeltMachine | TransposerMachine;

export const isCarrier = (machine: Machine | null): machine is CarrierMachine =>
  machine?.kind === "belt" || machine?.kind === "transposer";

/**
 * Une machine accepte-t-elle une particule qui arrive en se déplaçant vers `moveDir` ?
 * - Tapis : de tous les côtés sauf par sa sortie (pas de face-à-face).
 * - Transpositeur : uniquement par l'arrière.
 * - Collecteur : de tous les côtés.
 */
export function accepts(machine: Machine | null, moveDir: Direction): boolean {
  switch (machine?.kind) {
    case "belt":
      return machine.dir !== opposite(moveDir);
    case "transposer":
      return machine.dir === moveDir;
    case "collector":
      return true;
    default:
      return false;
  }
}
