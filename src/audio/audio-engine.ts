import { SHAPE_VOICES, shapeNote, tokenNotes, type GameEvent, type ScaleDefinition } from "../core";
import { createThemeVoices, type ThemeVoices } from "./theme-voices";

/** Durée jouée d'une note de l'usine, en ticks (une croche). */
const NOTE_TICKS = 2;

/**
 * Sonorise les événements de la simulation au temps audio exact, sans jamais modifier l'état du jeu
 * (docs/03-audio-engine.md), avec les instruments du thème.
 * Seuls les Récepteurs jouent (PLAY) : une Note dès sa réception, ou les Notes d'une Mesure à leur tour,
 * avec la voix de leur forme. C'est l'usine, et elle seule, qui joue la musique.
 */
export class AudioEngine {
  private readonly voices: ThemeVoices = createThemeVoices();

  constructor(
    private readonly scale: ScaleDefinition,
    private readonly tickSeconds: number,
  ) {}

  /** Joue les événements d'un tick. Une même note d'une même voix n'est jouée qu'une fois par tick. */
  play(events: readonly GameEvent[], time: number): void {
    const played = new Set<string>();
    const duration = NOTE_TICKS * this.tickSeconds;
    for (const event of events) {
      if (event.type !== "PLAY") continue;
      const { shape } = event.token;
      for (const index of tokenNotes(event.token, this.scale.intervals.length)) {
        const note = shapeNote(shape, index, this.scale) ?? "C2";
        const key = `${shape}:${note}`;
        if (played.has(key)) continue;
        played.add(key);
        this.voices.play[SHAPE_VOICES[shape].voice](note, duration, time);
      }
    }
  }

  dispose(): void {
    this.voices.dispose();
  }
}
