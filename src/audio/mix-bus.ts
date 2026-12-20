import * as Tone from "tone";

/**
 * Chaîne master (docs/03-audio-engine.md §2) : voix du Collecteur → Limiteur -1 dB → Destination.
 * Aucun effet : le limiteur ne sert qu'à protéger de la saturation quand plusieurs
 * collecteurs jouent sur le même tick.
 */
export class MixBus {
  readonly input: Tone.Limiter;

  constructor() {
    this.input = new Tone.Limiter(-1).toDestination();
  }

  dispose(): void {
    this.input.dispose();
  }
}
