import * as Tone from "tone";
import type { GameEvent, LevelDefinition } from "../core";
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

  constructor(
    private readonly level: LevelDefinition,
    onTick: TickHandler,
  ) {
    this.clock = new MasterClock(onTick);
  }

  /** `Tone.start()` + création des synthés, une seule fois, sur un geste utilisateur. */
  initAudio(): Promise<AudioEngine> {
    this.initializing ??= (async () => {
      await Tone.start();
      const engine = new AudioEngine(this.level);
      await engine.ready;
      this.engine = engine;
      return engine;
    })();
    return this.initializing;
  }

  async start(): Promise<void> {
    await this.initAudio();
    this.clock.start(this.level.bpm);
  }

  pause(): void {
    this.clock.pause();
  }

  stop(): void {
    this.clock.stop();
    this.engine?.releaseAll();
  }

  play(events: readonly GameEvent[], time: number): void {
    this.engine?.play(events, time);
  }

  atAudibleTime(callback: () => void, time: number): void {
    MasterClock.atAudibleTime(callback, time);
  }
}
