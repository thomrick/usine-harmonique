import { SHAPE_VOICES, shapeNote, themeLoop, tokenNotes, type GameEvent, type ScaleDefinition, type ScoreNote, type SongNote } from "../core";
import { createThemeVoices, type ThemeVoices } from "./theme-voices";

/** Durée jouée d'une note de l'usine, en ticks (une croche). */
const NOTE_TICKS = 2;

/** Notes d'une voix d'accompagnement indexées par case de la boucle de l'usine (4 mesures). */
function byStep(notes: readonly SongNote[]): Map<number, SongNote[]> {
  const steps = new Map<number, SongNote[]>();
  for (const note of notes) steps.set(note.step, [...(steps.get(note.step) ?? []), note]);
  return steps;
}

/**
 * Sonorise les événements de la simulation au temps audio exact, sans jamais modifier l'état du jeu
 * (docs/03-audio-engine.md), avec les instruments du thème :
 * - le bloc central joue chaque note livrée à son temps musical (PLAY), avec la voix de sa forme ;
 * - il joue lui-même l'accompagnement du thème (nappe et arpège), calé sur la boucle de l'usine ;
 * - guide : les notes de la partition qui manquent (SCORE_MISS) sont jouées tout doucement.
 */
export class AudioEngine {
  private readonly voices: ThemeVoices = createThemeVoices();
  private readonly ghosts: ThemeVoices = createThemeVoices(-14);
  private readonly accompaniment = [
    { play: this.voices.play.arp, steps: byStep(themeLoop("arp")) },
    { play: this.voices.play.pad, steps: byStep(themeLoop("pad")) },
  ];
  private readonly loopLength = 64;
  guide = true;

  constructor(
    private readonly scale: ScaleDefinition,
    private readonly tickSeconds: number,
  ) {}

  /** Joue les événements du tick `tick`. Une même note d'une même voix n'est jouée qu'une fois par tick. */
  play(events: readonly GameEvent[], time: number, tick: number): void {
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
    for (const { play, steps } of this.accompaniment) {
      for (const note of steps.get(tick % this.loopLength) ?? []) play(note.note, note.length * this.tickSeconds, time);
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
