import * as Tone from "tone";
import type { GameEvent, ScaleDefinition } from "../core";
import { AudioEngine } from "./audio-engine";
import { MasterClock, type TickHandler } from "./master-clock";

/**
 * Point d'entrée du module audio : initialisation paresseuse, horloge et cycle de vie
 * (docs/03-audio-engine.md §5).
 */
export class AudioSystem {
  private engine: AudioEngine | null = null;
  private initializing: Promise<AudioEngine> | null = null;
  private readonly clock: MasterClock;

  private guide = false;

  constructor(
    private readonly scale: ScaleDefinition,
    private readonly bpm: number,
    private readonly tickSeconds: number,
    onTick: TickHandler,
  ) {
    this.clock = new MasterClock(onTick);
  }

  /** `Tone.start()` + création des instruments, une seule fois, sur un geste utilisateur. */
  initAudio(): Promise<AudioEngine> {
    this.initializing ??= (async () => {
      await Tone.start();
      const engine = new AudioEngine(this.scale, this.tickSeconds);
      engine.guide = this.guide;
      this.engine = engine;
      return engine;
    })();
    return this.initializing;
  }

  /** Démarre l'horloge maître : l'usine tourne ensuite sans pause ni arrêt. */
  async start(): Promise<void> {
    await this.initAudio();
    this.clock.start(this.bpm);
  }

  /** Joue les événements d'un tick ; une erreur audio est signalée, sans arrêter l'usine ni son affichage. */
  play(events: readonly GameEvent[], time: number): void {
    try {
      this.engine?.play(events, time);
    } catch (error: unknown) {
      console.error("Audio :", error);
    }
  }

  /** Guide : joue doucement les notes de la partition qui manquent. */
  setGuide(on: boolean): void {
    this.guide = on;
    if (this.engine) this.engine.guide = on;
  }

  atAudibleTime(callback: () => void, time: number): void {
    MasterClock.atAudibleTime(callback, time);
  }
}
