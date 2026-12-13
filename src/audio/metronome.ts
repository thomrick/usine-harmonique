import * as Tone from "tone";
import type { GameEvent } from "../core";

/** Synthé minimal qui sonorise les événements d'horloge. */
export class Metronome {
  private readonly synth = new Tone.MembraneSynth({
    octaves: 2,
    envelope: { attack: 0.001, decay: 0.2, sustain: 0, release: 0.1 },
  }).toDestination();

  constructor() {
    this.synth.volume.value = -8;
  }

  play(events: readonly GameEvent[], time: number): void {
    for (const event of events) {
      if (event.type === "BEAT") {
        this.synth.triggerAttackRelease(event.isDownbeat ? "C3" : "G3", "16n", time);
      }
    }
  }

  dispose(): void {
    this.synth.dispose();
  }
}
