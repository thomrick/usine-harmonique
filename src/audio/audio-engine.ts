import { SHAPE_VOICES, shapeNote, tokenNotes, type GameEvent, type ScaleDefinition, type ScoreNote } from "../core";
import { createThemeVoices, type ThemeVoices } from "./theme-voices";

/** Durée jouée d'une note de l'usine, en ticks (une croche). */
const NOTE_TICKS = 2;

/**
 * Sonorise les événements de la simulation au temps audio exact, sans jamais modifier l'état du jeu
 * (docs/03-audio-engine.md), avec les instruments du thème :
 * - le bloc central joue chaque note livrée à son temps musical (PLAY), avec la voix de sa forme :
 *   c'est l'usine, et elle seule, qui joue la musique ;
 * - guide (à la demande du joueur, coupé par défaut) : les notes de la partition qui manquent
 *   (SCORE_MISS) sont jouées tout doucement.
 */
export class AudioEngine {
  private readonly voices: ThemeVoices = createThemeVoices();
  private readonly ghosts: ThemeVoices = createThemeVoices(-14);
  guide = false;

  constructor(
    private readonly scale: ScaleDefinition,
    private readonly tickSeconds: number,
  ) {}

  /** Joue les événements d'un tick. Une même note d'une même voix n'est jouée qu'une fois par tick. */
  play(events: readonly GameEvent[], time: number): void {
    const played = new Set<string>();
    const duration = NOTE_TICKS * this.tickSeconds;
    for (const event of events) {
      if (event.type === "PLAY") {
        const { shape } = event.token;
        for (const index of tokenNotes(event.token, this.scale.intervals.length)) {
          const note = shapeNote(shape, index, this.scale) ?? "C2";
          const key = `${shape}:${note}`;
          if (played.has(key)) continue;
          played.add(key);
          this.voices.play[SHAPE_VOICES[shape].voice](note, duration, time);
        }
      } else if (event.type === "SCORE_MISS" && this.guide) {
        for (const note of event.missing) this.ghost(note, duration, time);
      }
    }
  }

  private ghost({ shape, index }: ScoreNote, duration: number, time: number): void {
    const note = index === null ? "C2" : (shapeNote(shape, index, this.scale) ?? "C2");
    this.ghosts.play[SHAPE_VOICES[shape].voice](note, duration, time);
  }

  dispose(): void {
    this.voices.dispose();
    this.ghosts.dispose();
  }
}
