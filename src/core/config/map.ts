import type { Direction, Vec2 } from "../grid";
import type { Octave, Resource } from "../types";
import type { ScaleDefinition } from "./scales";

/**
 * Bloc central : un carré de `size` cases ; chaque côté offre `size` emplacements de Récepteur.
 * Un Récepteur est déjà attaché à chaque emplacement ouvert ; le joueur n'en pose pas.
 */
export interface HubSpec {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  /** Emplacements ouverts (donc équipés d'un Récepteur) par côté au début de la partie, centrés. */
  readonly openSlotsPerSide: number;
}

export interface Disc {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

/** Gisement : un disque de cases autour de (x, y), élargi de lobes, qui donne des Notes ou des Mesures. */
export interface DepositSpec extends Disc {
  readonly shape: Resource;
  /** Disques accolés, qui donnent au gisement un contour irrégulier. */
  readonly lobes?: readonly Disc[];
  /** Note extraite (degré, octave) ; la tonique par défaut. Sans effet pour une percussion ou une Mesure. */
  readonly degree?: number;
  readonly octaveOffset?: Octave;
}

/** Source pré-posée sur la carte (tests et scénarios) ; les autres sont posées par le joueur. */
export interface SourceSpec {
  readonly x: number;
  readonly y: number;
  readonly dir: Direction;
  readonly shape: Resource;
  /** Ticks entre deux émissions (`sourceInterval` si absent). */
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
  /** Graine des gisements (0 : carte écrite à la main, pour les tests). */
  readonly seed?: number;
  /** Absent : pas de bloc central ni de Récepteur attaché (cartes de test). */
  readonly hub?: HubSpec;
  readonly deposits: readonly DepositSpec[];
  readonly sources?: readonly SourceSpec[];
  /** Récepteurs pré-posés (tests et scénarios). */
  readonly collectors?: readonly Vec2[];
  /** Nombre de passages des Boucleurs (DEFAULT_LOOP_CYCLES si absent). */
  readonly loopCycles?: number;
}
