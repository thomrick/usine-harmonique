import * as Tone from "tone";
import { STEPS_PER_BAR, type Song, type SongNote } from "../core";
import { createThemeVoices, type ThemeVoices } from "./theme-voices";

/** Position d'une case dans le Transport (« mesure:temps:double-croche »). */
const transportTime = (step: number): string =>
  `${Math.floor(step / STEPS_PER_BAR)}:${Math.floor((step % STEPS_PER_BAR) / 4)}:${step % 4}`;

/**
 * Lecteur du thème du jeu (menu d'accueil) : une boucle par piste sur le Transport de Tone.
 * À l'arrêt, tout est libéré et le Transport rendu vierge, prêt pour l'horloge de l'usine.
 */
export class ThemePlayer {
  private voices: ThemeVoices | null = null;
  private parts: Tone.Part<SongNote & { time: string }>[] = [];

  constructor(private readonly song: Song) {}

  get playing(): boolean {
    return this.voices !== null;
  }

  /** Démarre la boucle (à appeler sur un geste de l'utilisateur : le navigateur l'exige). */
  async play(): Promise<void> {
    await Tone.start();
    if (this.voices) return;
    const transport = Tone.getTransport();
    transport.stop();
    transport.position = 0;
    transport.bpm.value = this.song.bpm;
    const voices = createThemeVoices();
    this.voices = voices;
    const sixteenth = Tone.Time("16n").toSeconds();
    this.parts = this.song.tracks.map((track) => {
      const play = voices.play[track.voice];
      const events = track.notes.map((note) => ({ ...note, time: transportTime(note.step) }));
      const part = new Tone.Part((time, note) => play(note.note, note.length * sixteenth, time), events);
      part.loop = true;
      part.loopEnd = `${this.song.bars}m`;
      return part.start(0);
    });
    transport.start("+0.05");
  }

  /** Arrête la musique et libère les instruments. */
  stop(): void {
    if (!this.voices) return;
    const transport = Tone.getTransport();
    transport.stop();
    for (const part of this.parts) part.dispose();
    this.parts = [];
    transport.cancel();
    transport.position = 0;
    this.voices.dispose();
    this.voices = null;
  }
}
