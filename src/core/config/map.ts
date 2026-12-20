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

/** Gisement de notes : un disque de cases autour de (x, y), qui donne une forme et une note. */
export interface DepositSpec {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly shape: Shape;
  /** Note extraite (degré, octave) ; la tonique par défaut. Sans effet pour une percussion. */
  readonly degree?: number;
  readonly octaveOffset?: Octave;
}

/** Source pré-posée sur la carte (tests et scénarios) ; les autres sont posées par le joueur. */
export interface SourceSpec {
  readonly x: number;
  readonly y: number;
  readonly dir: Direction;
  readonly shape: Shape;
  /** Ticks entre deux émissions (SOURCE_INTERVAL si absent). */
  readonly interval?: number;
  /** Décalage des émissions dans la cadence, en ticks (0 si absent). */
  readonly offset?: number;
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
  /**
   * Ticks entre l'extraction d'une note et son jeu par le bloc central : le temps musical d'une note
   * est fixé par sa Source, pas par la longueur du trajet (absent : jouée dès sa livraison).
   */
  readonly latency?: number;
}

/** Un gisement de 3 × 3 cases. */
const deposit = (x: number, y: number, shape: Shape, degree = 0, octaveOffset: Octave = 0): DepositSpec => ({
  x, y, radius: 1, shape, degree, octaveOffset,
});

/**
 * Le monde de jeu : 48 × 48 cases, bloc central de 8 × 8 au milieu, 6 Collecteurs par côté.
 * Les gisements entourent le bloc, par famille : batterie à l'est, basse au sud, mélodie à l'ouest
 * et au nord. Chaque gisement donne une note précise ; tous sont à moins de 16 tapis d'un Collecteur
 * (la latence : une mesure).
 */
export const WORLD_MAP: MapDefinition = {
  width: 48,
  height: 48,
  bpm: 100,
  scale: C_MAJOR_PENTATONIC,
  latency: 16,
  hub: { x: 20, y: 20, size: 8, openSlotsPerSide: 6 },
  deposits: [
    // Batterie : charleston, caisse claire, grosse caisse.
    deposit(36, 21, "triangle"),
    deposit(36, 25, "diamond"),
    deposit(36, 29, "hexagon"),
    // Basse : Do et Do aigu.
    deposit(22, 36, "square", 0, 0),
    deposit(26, 36, "square", 0, 1),
    // Mélodie : Do, Ré, Mi à l'ouest ; Sol, La au nord.
    deposit(11, 21, "circle", 0),
    deposit(11, 25, "circle", 1),
    deposit(11, 29, "circle", 2),
    deposit(22, 11, "circle", 3),
    deposit(26, 11, "circle", 4),
  ],
};
