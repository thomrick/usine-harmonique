/** Configuration rythmique de la simulation : 1 tick = 1 double-croche. */
export interface TimingConfig {
  readonly ticksPerBeat: number;
  readonly beatsPerBar: number;
  readonly bpm: number;
}

export const DEFAULT_TIMING: TimingConfig = {
  ticksPerBeat: 4,
  beatsPerBar: 4,
  bpm: 120,
};

/** Fenêtre (en ticks) pendant laquelle le Fusionneur attend la seconde particule. */
export const MERGER_TOLERANCE = 1;

/** Une Source posée sur un gisement émet une particule toutes les `SOURCE_INTERVAL` ticks (une noire). */
export const SOURCE_INTERVAL = 4;

/**
 * Cadences qu'un joueur peut donner à une Source posée, dans l'ordre du cycle : une particule
 * à chaque temps (noire, 4 ticks) ou un temps sur deux (blanche, 8 ticks). Les Sources émettent
 * quand `tick % cadence === 0` : deux Sources de même cadence sont toujours en phase.
 */
export const SOURCE_CADENCES: readonly number[] = [SOURCE_INTERVAL, 2 * SOURCE_INTERVAL];

/** Cadence suivante dans le cycle (une cadence inconnue repart de la première). */
export function nextCadence(interval: number): number {
  const index = SOURCE_CADENCES.indexOf(interval);
  return SOURCE_CADENCES[(index + 1) % SOURCE_CADENCES.length] ?? SOURCE_INTERVAL;
}

/** Nombre de passages d'un Boucleur quand le niveau ne le précise pas (docs/04 §Boucleur). */
export const DEFAULT_LOOP_CYCLES = 3;

export const ticksPerBar = (config: TimingConfig): number =>
  config.ticksPerBeat * config.beatsPerBar;
