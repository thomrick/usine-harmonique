import * as Tone from "tone";
import type { GameEvent, MusicNoteToken, ScaleDefinition, Timbre } from "../core";
import { createDissonance, createMutedClick, createResolveBell, createTimbreVoices } from "./instruments";
import { tokenToMidi } from "./notes";

const midiToHz = (midi: number): number => Tone.Frequency(midi, "midi").toFrequency();

/**
 * Sonorise les événements de la simulation au temps audio exact :
 * SPAWN / TRANSPOSE → note de la particule, COLLECT_SUCCESS → cloche réverbérée,
 * COLLECT_FAIL → demi-ton dissonant, BLOCKED → clic étouffé (un seul par tick).
 */
export class AudioEngine {
  private readonly reverb = new Tone.Reverb({ decay: 5, wet: 0.55 }).toDestination();
  private readonly voices: Record<Timbre, Tone.PolySynth>;
  private readonly bell: Tone.PolySynth;
  private readonly dissonance: Tone.PolySynth;
  private readonly click: Tone.NoiseSynth;

  constructor(private readonly scale: ScaleDefinition) {
    const out = Tone.getDestination();
    this.voices = createTimbreVoices(out);
    this.bell = createResolveBell(this.reverb);
    this.dissonance = createDissonance(out);
    this.click = createMutedClick(out);
  }

  /** Résolu quand la réverbération est prête. */
  get ready(): Promise<void> {
    return this.reverb.ready;
  }

  play(events: readonly GameEvent[], time: number): void {
    let blockedCount = 0;
    for (const event of events) {
      switch (event.type) {
        case "SPAWN":
        case "TRANSPOSE":
          this.playToken(event.token, time);
          break;
        case "COLLECT_SUCCESS":
          this.bell.triggerAttackRelease(this.frequencies(event.token), "4n", time, 0.8);
          break;
        case "COLLECT_FAIL": {
          const [root] = this.frequencies(event.token);
          if (root !== undefined) {
            this.dissonance.triggerAttackRelease([root, root * Math.pow(2, 1 / 12)], "8n", time);
          }
          break;
        }
        case "BLOCKED":
          blockedCount += 1;
          break;
        case "BEAT":
        case "MOVE":
          break;
      }
    }
    if (blockedCount > 0) {
      this.click.triggerAttackRelease("32n", time, Math.min(1, 0.4 + 0.15 * blockedCount));
    }
  }

  private playToken(token: MusicNoteToken, time: number): void {
    this.voices[token.timbre].triggerAttackRelease(this.frequencies(token), "8n", time, 0.7);
  }

  private frequencies(token: MusicNoteToken): number[] {
    return tokenToMidi(token, this.scale).map(midiToHz);
  }

  dispose(): void {
    for (const voice of Object.values(this.voices)) voice.dispose();
    this.bell.dispose();
    this.dissonance.dispose();
    this.click.dispose();
    this.reverb.dispose();
  }
}
