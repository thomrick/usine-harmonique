import { BAR_SLOTS, type Resource } from "../types";

/** Configuration rythmique de la simulation : 1 tick = 1 double-croche. */
export interface TimingConfig {
  readonly ticksPerBeat: number;
  readonly beatsPerBar: number;
  readonly bpm: number;
}

export const DEFAULT_TIMING: TimingConfig = {
  ticksPerBeat: 4,
  beatsPerBar: 4,
  bpm: 100,
};

/** Fenêtre (en ticks) pendant laquelle le Fusionneur attend la seconde particule. */
export const MERGER_TOLERANCE = 1;

/** Durée d'une case de Mesure à la lecture : une croche. */
export const SLOT_TICKS = 2;

/** Durée d'une Mesure à la lecture : 4 temps. */
export const BAR_TICKS = BAR_SLOTS * SLOT_TICKS;

/** Une Source de Notes émet toutes les `SOURCE_INTERVAL` ticks (une noire). */
export const SOURCE_INTERVAL = 4;

/** Rythme d'extraction, fixe : une Note par temps, ou une Mesure par mesure (de quoi occuper un Récepteur). */
export const sourceInterval = (resource: Resource): number => (resource === "bar" ? BAR_TICKS : SOURCE_INTERVAL);

/** Notes empilées au plus dans un emplacement de l'Imprimeur ; au-delà, elles attendent sur le tapis. */
export const PRINTER_STACK_MAX = 8;

/** Mesures en attente au plus dans un Récepteur, en plus de celle qu'il joue ; au-delà, elles attendent sur le tapis. */
export const RECEIVER_QUEUE_MAX = 4;

/** Nombre de passages d'un Boucleur quand la carte ne le précise pas (docs/04 §Boucleur). */
export const DEFAULT_LOOP_CYCLES = 3;

export const ticksPerBar = (config: TimingConfig): number =>
  config.ticksPerBeat * config.beatsPerBar;
