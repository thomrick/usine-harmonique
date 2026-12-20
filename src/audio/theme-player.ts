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
  /** Lecture demandée (et pas annulée depuis) : `play` peut attendre longtemps que le navigateur ouvre l'audio. */
  private wanted = false;

  constructor(private readonly song: Song) {}

  get playing(): boolean {
    return this.voices !== null;
  }

  /** Le navigateur laisse-t-il jouer du son ? (Avant tout geste de l'utilisateur, souvent non.) */
  get audible(): boolean {
    return Tone.getContext().state === "running";
  }

  /**
   * Démarre la boucle. Sans geste de l'utilisateur, le navigateur peut retenir l'audio : la promesse
   * attend alors qu'un appel suivant, fait pendant un geste, ouvre l'audio. Un `stop` entre-temps l'annule.
   */
  async play(): Promise<void> {
    this.wanted = true;
    await Tone.start();
    if (!this.wanted || this.voices) return;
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
    this.wanted = false;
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
