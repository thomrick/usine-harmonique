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

export const ticksPerBar = (config: TimingConfig): number =>
  config.ticksPerBeat * config.beatsPerBar;
