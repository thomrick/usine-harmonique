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

export const ticksPerBar = (config: TimingConfig): number =>
  config.ticksPerBeat * config.beatsPerBar;
