import type { Direction, Vec2 } from "../grid";
import type { Octave, Shape } from "../types";
import { C_MAJOR_PENTATONIC, type ScaleDefinition } from "./scales";

/**
 * Bloc central : un carré de `size` cases ; chaque côté offre `size` emplacements de Collecteur.
 * Un Collecteur est déjà attaché à chaque emplacement ouvert ; le joueur n'en pose pas.
 */
export interface HubSpec {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  /** Emplacements ouverts (donc équipés d'un Collecteur) par côté au début de la partie, centrés. */
  readonly openSlotsPerSide: number;
}

/** Gisement de formes : un disque de cases autour de (x, y). */
export interface DepositSpec {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly shape: Shape;
}

/** Source pré-posée sur la carte (tests et scénarios) ; les autres sont posées par le joueur. */
export interface SourceSpec {
  readonly x: number;
  readonly y: number;
  readonly dir: Direction;
  readonly shape: Shape;
  /** Ticks entre deux émissions (SOURCE_INTERVAL si absent). */
  readonly interval?: number;
  /** Degré émis (0, la tonique, si absent). */
  readonly degree?: number;
  readonly octaveOffset?: Octave;
}

export interface MapDefinition {
  readonly width: number;
  readonly height: number;
  readonly bpm: number;
  readonly scale: ScaleDefinition;
  /** Absent : pas de bloc central ni de Collecteur attaché (cartes de test). */
  readonly hub?: HubSpec;
  readonly deposits: readonly DepositSpec[];
  readonly sources?: readonly SourceSpec[];
  /** Collecteurs pré-posés (tests et scénarios). */
  readonly collectors?: readonly Vec2[];
  /** Nombre de passages des Boucleurs (DEFAULT_LOOP_CYCLES si absent). */
  readonly loopCycles?: number;
}

/**
 * Le monde de jeu : 100 × 100 cases, bloc central de 8 × 8 au milieu.
 * Un gisement de chaque forme est proche du bloc ; les autres sont dispersés sur la carte.
 */
export const WORLD_MAP: MapDefinition = {
  width: 100,
  height: 100,
  bpm: 120,
  scale: C_MAJOR_PENTATONIC,
  hub: { x: 46, y: 46, size: 8, openSlotsPerSide: 4 },
  deposits: [
    // Proches du bloc central.
    { x: 38, y: 49, radius: 3, shape: "circle" },
    { x: 50, y: 38, radius: 3, shape: "square" },
    { x: 62, y: 50, radius: 2, shape: "triangle" },
    { x: 58, y: 61, radius: 2, shape: "circle" },
    // Plus loin.
    { x: 20, y: 25, radius: 4, shape: "circle" },
    { x: 85, y: 20, radius: 4, shape: "circle" },
    { x: 15, y: 72, radius: 3, shape: "circle" },
    { x: 76, y: 82, radius: 5, shape: "circle" },
    { x: 50, y: 14, radius: 4, shape: "square" },
    { x: 82, y: 50, radius: 3, shape: "square" },
    { x: 30, y: 86, radius: 4, shape: "square" },
    { x: 70, y: 28, radius: 3, shape: "triangle" },
    { x: 24, y: 50, radius: 3, shape: "triangle" },
    { x: 54, y: 82, radius: 3, shape: "triangle" },
    { x: 90, y: 90, radius: 3, shape: "triangle" },
    { x: 10, y: 10, radius: 3, shape: "triangle" },
  ],
};
