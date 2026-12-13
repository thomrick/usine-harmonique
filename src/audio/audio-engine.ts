import * as Tone from "tone";
import type { GameEvent, LevelDefinition, MusicNoteToken, SplitSide, Timbre } from "../core";
import { createDissonance, createMutedClick, createResolveBell, createSplitClicks, createTimbreVoices } from "./instruments";
import { MixBus } from "./mix-bus";
import { degreeToMidi, midiToNote, tokenToNotes } from "./notes";

/**
 * Sonorise les événements de la simulation au temps audio exact, sans jamais
 * modifier l'état du jeu (docs/03-audio-engine.md) :
 * SPAWN / TRANSPOSE → note de la particule, COLLECT_SUCCESS → cloche dans la réverb,
 * COLLECT_FAIL → note attendue + seconde mineure, BLOCKED → un clic étouffé par tick,
 * SPLIT → clic percussif panoramiqué du côté de l'aiguillage (un par côté et par tick).
 */
export class AudioEngine {
  private readonly bus = new MixBus();
  private readonly voices: Record<Timbre, Tone.PolySynth>;
  private readonly bell: Tone.PolySynth;
  private readonly dissonance: Tone.PolySynth;
  private readonly click: Tone.NoiseSynth;
  private readonly splitClicks: Record<SplitSide, Tone.MembraneSynth>;
  /** Degré attendu par chaque collecteur, lu dans la configuration du niveau. */
  private readonly expectedByCell = new Map<string, number>();

  constructor(private readonly level: LevelDefinition) {
    this.voices = createTimbreVoices(this.bus.input);
    this.bell = createResolveBell(this.bus.reverb);
    this.dissonance = createDissonance(this.bus.input);
    this.click = createMutedClick(this.bus.input);
    this.splitClicks = createSplitClicks(this.bus.input);
    for (const c of level.collectors) this.expectedByCell.set(`${c.x},${c.y}`, c.expectedDegree);
  }

  get ready(): Promise<void> {
    return this.bus.ready;
  }

  /** Joue les événements d'un tick. Une même note sur un même synthé n'est déclenchée qu'une fois. */
  play(events: readonly GameEvent[], time: number): void {
    const played = new Set<string>();
    const trigger = (synth: Tone.PolySynth, key: string, notes: Tone.Unit.Note[], duration: Tone.Unit.Time, velocity: number) => {
      const fresh = notes.filter((note) => !played.has(`${key}:${note}`));
      for (const note of fresh) played.add(`${key}:${note}`);
      if (fresh.length > 0) synth.triggerAttackRelease(fresh, duration, time, velocity);
    };
    let blocked = false;
    const splits = new Set<SplitSide>();

    for (const event of events) {
      switch (event.type) {
        case "SPAWN":
        case "TRANSPOSE":
          trigger(this.voices[event.token.timbre], event.token.timbre, this.notes(event.token), "8n", 0.7);
          break;
        case "COLLECT_SUCCESS":
          trigger(this.bell, "bell", this.notes(event.token), "4n", 0.8);
          break;
        case "COLLECT_FAIL": {
          const expected = this.expectedByCell.get(`${event.x},${event.y}`) ?? event.token.degree;
          const midi = degreeToMidi(expected, 0, this.level.scale);
          trigger(this.dissonance, "fail", [midiToNote(midi), midiToNote(midi + 1)], "16n", 0.8);
          break;
        }
        case "BLOCKED":
          blocked = true;
          break;
        case "SPLIT":
          splits.add(event.side);
          break;
        case "BEAT":
        case "MOVE":
          break;
      }
    }
    if (blocked) this.click.triggerAttackRelease("32n", time, 0.6);
    for (const side of splits) this.splitClicks[side].triggerAttackRelease("A1", "32n", time, 0.5);
  }

  /** Coupe immédiatement toutes les queues sonores. */
  releaseAll(): void {
    for (const voice of Object.values(this.voices)) voice.releaseAll();
    this.bell.releaseAll();
    this.dissonance.releaseAll();
  }

  private notes(token: MusicNoteToken): Tone.Unit.Note[] {
    return tokenToNotes(token, this.level.scale);
  }

  dispose(): void {
    for (const voice of Object.values(this.voices)) voice.dispose();
    this.bell.dispose();
    this.dissonance.dispose();
    this.click.dispose();
    for (const click of Object.values(this.splitClicks)) click.dispose();
    this.bus.dispose();
  }
}
