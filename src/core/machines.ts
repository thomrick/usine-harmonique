import { opposite, rotateClockwise, rotateCounterClockwise, type Direction } from "./grid";
import { createGate, type GateMachine, type HarmonizerMachine } from "./music-machines";
import { isChord } from "./notes";
import type { MusicNoteToken, Octave, Shape } from "./types";

/** Machines porteuses : elles transportent ou transforment une particule. */
export type CarrierKind = "belt" | "transposer" | "splitter" | "merger" | "looper" | "gate" | "harmonizer";

/** Machines que le joueur peut poser et supprimer (les Collecteurs sont attachés au bloc central). */
export type PlaceableKind = "source" | CarrierKind;

/** Toutes les machines, Collecteurs compris. */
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
  /** Ticks entre deux émissions : la cadence, réglable par le joueur (SOURCE_CADENCES). */
  interval: number;
  /** Décalage des émissions dans la cadence, en ticks (par croches, OFFSET_STEP). */
  offset: number;
  readonly degree: number;
  readonly octaveOffset: Octave;
  /** Forme extraite du gisement sous la Source. */
  readonly shape: Shape;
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

/** Collecteur : accroché au bloc central, il absorbe les particules et les livre au bloc. */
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
  | GateMachine
  | HarmonizerMachine
  | CollectorMachine;

/** Machines posées par le joueur ; elles peuvent porter une particule (l'Accord, pour le Fusionneur). */
export type CarrierMachine =
  | BeltMachine
  | TransposerMachine
  | SplitterMachine
  | MergerMachine
  | LooperMachine
  | GateMachine
  | HarmonizerMachine;

export const isCarrier = (machine: Machine | null): machine is CarrierMachine =>
  machine !== null && machine.kind !== "source" && machine.kind !== "collector";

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
    case "gate":
      return createGate(x, y, dir);
    default:
      return { kind, x, y, dir };
  }
}

/** Direction absolue d'un côté de sortie du Diviseur. */
export const splitDirection = (dir: Direction, side: SplitSide): Direction =>
  side === "LEFT" ? rotateCounterClockwise(dir) : rotateClockwise(dir);

/** Direction absolue de la sortie secondaire (écho) d'un Boucleur : sa droite. */
export const echoDirection = (dir: Direction): Direction => rotateClockwise(dir);

/** Entrée du Fusionneur atteinte par une particule qui se déplace vers `moveDir`, ou null (avant / arrière). */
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
 * - Transpositeur : uniquement par l'arrière, et jamais un Accord.
 * - Diviseur, Boucleur, Porte, Harmoniseur : uniquement par l'arrière (un Accord y est une particule ordinaire).
 * - Collecteur : de tous les côtés.
 * Le Fusionneur a ses propres règles (voir resolve/merger.ts).
 */
export function accepts(machine: Machine | null, moveDir: Direction, token: MusicNoteToken): boolean {
  switch (machine?.kind) {
    case "belt":
      return machine.dir !== opposite(moveDir);
    case "transposer":
      return machine.dir === moveDir && !isChord(token);
    case "splitter":
    case "looper":
    case "gate":
    case "harmonizer":
      return machine.dir === moveDir;
    case "collector":
      return true;
    default:
      return false;
  }
}
