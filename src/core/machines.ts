import { opposite, rotateClockwise, rotateCounterClockwise, type Direction } from "./grid";
import { isChord } from "./notes";
import type { PrinterMachine } from "./printer";
import { isSheet, type ItemToken, type MusicNoteToken, type Octave, type Resource, type SheetToken } from "./types";

/** Machines porteuses : elles transportent ou transforment une particule. */
export type CarrierKind = "belt" | "transposer" | "splitter" | "merger" | "looper" | "assembler";

/** Machines que le joueur peut poser et supprimer (les entrées du Récepteur sont attachées au bloc central). */
export type PlaceableKind = "source" | "printer" | CarrierKind;

/** Toutes les machines, entrées du Récepteur comprises. */
export type MachineKind = PlaceableKind | "collector";

/** Côté d'une machine, relatif à son orientation (sorties du Diviseur, entrées du Fusionneur). */
export type SplitSide = "LEFT" | "RIGHT";

export const SIDES: readonly SplitSide[] = ["LEFT", "RIGHT"];

export const otherSide = (side: SplitSide): SplitSide => (side === "LEFT" ? "RIGHT" : "LEFT");

export interface SourceMachine {
  readonly kind: "source";
  readonly x: number;
  readonly y: number;
  dir: Direction;
  /** Ticks entre deux émissions, fixés par la ressource (`sourceInterval`). */
  readonly interval: number;
  readonly degree: number;
  readonly octaveOffset: Octave;
  /** Ressource extraite du gisement sous la Source. */
  readonly shape: Resource;
  /** Token généré mais pas encore sorti (sortie bloquée), voir docs/02 §5.2. */
  held: ItemToken | null;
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

/** Particule en attente sur une entrée du Fusionneur. */
export interface MergerWaiting {
  readonly token: MusicNoteToken;
  readonly arrivedAt: number;
  /** Déjà utilisée pour mesurer un écart (FUSE_OFFSET) : ne sert pas deux fois. */
  readonly measured: boolean;
}

/**
 * Fusionneur : entrées sur ses côtés gauche et droit, sortie vers l'avant.
 * Les particules en attente sont dans `waiting` ; l'Accord créé occupe la case (world.items).
 */
export interface MergerMachine {
  readonly kind: "merger";
  readonly x: number;
  readonly y: number;
  dir: Direction;
  readonly waiting: Record<SplitSide, MergerWaiting | null>;
  /** Tick de la dernière arrivée par entrée (estimation de la période des branches). */
  readonly lastArrival: Record<SplitSide, number | null>;
  /** Tick d'arrivée de la dernière particule expirée et non mesurée, par entrée. */
  readonly expired: Record<SplitSide, number | null>;
}

/**
 * Boucleur : entrée par l'arrière, sortie principale vers l'avant, copie (écho) vers la droite.
 * Sans état propre : le nombre de passages est porté par la particule (`echo`).
 */
export interface LooperMachine {
  readonly kind: "looper";
  readonly x: number;
  readonly y: number;
  dir: Direction;
}

/**
 * Assembleur : deux entrées de Mesures ou de Portées, sur ses côtés gauche et droit, et une sortie de Portées vers l'avant.
 * La première arrivée attend sa partenaire dans `waiting` ; la Portée créée occupe la case (world.items).
 */
export interface AssemblerMachine {
  readonly kind: "assembler";
  readonly x: number;
  readonly y: number;
  dir: Direction;
  readonly waiting: Record<SplitSide, SheetToken | null>;
}

/**
 * Entrée du Récepteur, attachée au bloc central. Elle n'a pas d'état : le Récepteur est unique, partagé
 * par toutes ses entrées (`World.receiver`, resolve/receiver.ts).
 */
export interface CollectorMachine {
  readonly kind: "collector";
  readonly x: number;
  readonly y: number;
}

export type Machine =
  | SourceMachine
  | BeltMachine
  | TransposerMachine
  | SplitterMachine
  | MergerMachine
  | LooperMachine
  | AssemblerMachine
  | PrinterMachine
  | CollectorMachine;

/** Machines d'une case qui portent une particule (l'Accord, pour le Fusionneur ; la Portée, pour l'Assembleur) ; l'Imprimeur a ses propres règles. */
export type CarrierMachine =
  | BeltMachine
  | TransposerMachine
  | SplitterMachine
  | MergerMachine
  | LooperMachine
  | AssemblerMachine;

export const isCarrier = (machine: Machine | null): machine is CarrierMachine =>
  machine !== null && machine.kind !== "source" && machine.kind !== "collector" && machine.kind !== "printer";

const bySide = <T>(value: T): Record<SplitSide, T> => ({ LEFT: value, RIGHT: value });

/** Remet l'état interne d'un Fusionneur à vide. */
export function clearMerger(merger: MergerMachine): void {
  Object.assign(merger.waiting, bySide(null));
  Object.assign(merger.lastArrival, bySide(null));
  Object.assign(merger.expired, bySide(null));
}

/** Crée une machine posable dans son état initial. */
export function createCarrier(kind: CarrierKind, x: number, y: number, dir: Direction): CarrierMachine {
  switch (kind) {
    case "splitter":
      return { kind, x, y, dir, nextSide: "LEFT" };
    case "merger":
      return { kind, x, y, dir, waiting: bySide(null), lastArrival: bySide(null), expired: bySide(null) };
    case "assembler":
      return { kind, x, y, dir, waiting: bySide(null) };
    default:
      return { kind, x, y, dir };
  }
}

/** Direction absolue d'un côté de sortie du Diviseur. */
export const splitDirection = (dir: Direction, side: SplitSide): Direction =>
  side === "LEFT" ? rotateCounterClockwise(dir) : rotateClockwise(dir);

/** Direction absolue de la sortie secondaire (écho) d'un Boucleur : sa droite. */
export const echoDirection = (dir: Direction): Direction => rotateClockwise(dir);

/** Entrée latérale (Fusionneur, Assembleur) atteinte par une particule qui se déplace vers `moveDir`, ou null (avant / arrière). */
export function mergerInputSide(mergerDir: Direction, moveDir: Direction): SplitSide | null {
  for (const side of SIDES) {
    if (opposite(splitDirection(mergerDir, side)) === moveDir) return side;
  }
  return null;
}

/** Direction dans laquelle la machine fera sortir sa prochaine particule. */
export function exitDirection(machine: CarrierMachine): Direction {
  return machine.kind === "splitter" ? splitDirection(machine.dir, machine.nextSide) : machine.dir;
}

/**
 * Une machine porteuse simple accepte-t-elle `token` qui arrive en se déplaçant vers `moveDir` ?
 * - Tapis : de tous les côtés sauf par sa sortie (pas de face-à-face).
 * - Transpositeur : uniquement par l'arrière, et jamais un Accord, une Mesure ni une Portée.
 * - Diviseur, Boucleur : uniquement par l'arrière (Accords, Mesures et Portées y sont des particules ordinaires).
 * Fusionneur, Assembleur, Imprimeur et Récepteur ont leurs propres règles (voir resolve/).
 */
export function accepts(machine: Machine | null, moveDir: Direction, token: ItemToken): boolean {
  switch (machine?.kind) {
    case "belt":
      return machine.dir !== opposite(moveDir);
    case "transposer":
      return machine.dir === moveDir && !isSheet(token) && !isChord(token);
    case "splitter":
    case "looper":
      return machine.dir === moveDir;
    default:
      return false;
  }
}
