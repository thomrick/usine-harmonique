import * as Tone from "tone";

/**
 * Chaîne master (docs/03-audio-engine.md §2) :
 * sources → Compresseur glue → Limiteur -1 dB → Destination,
 * plus un bus de réverbération unique qui revient dans le compresseur.
 */
export class MixBus {
  readonly input: Tone.Compressor;
  readonly reverb: Tone.Reverb;
  private readonly limiter: Tone.Limiter;

  constructor() {
    this.limiter = new Tone.Limiter(-1).toDestination();
    this.input = new Tone.Compressor({ threshold: -18, ratio: 3, attack: 0.01, release: 0.15 }).connect(this.limiter);
    this.reverb = new Tone.Reverb({ decay: 2.5, wet: 0.35 }).connect(this.input);
  }

  get ready(): Promise<void> {
    return this.reverb.ready;
  }

  dispose(): void {
    this.reverb.dispose();
    this.input.dispose();
    this.limiter.dispose();
  }
}
