import * as Tone from "tone";

export type TickHandler = (tick: number, audioTime: number) => void;

/**
 * Horloge maître unique : Tone.Transport cadence la simulation à la double-croche ("16n").
 * `audioTime` est l'instant audio précis fourni par Tone (sample-accurate).
 */
export class MasterClock {
  private tick = 0;
  private eventId: number | null = null;

  constructor(private readonly onTick: TickHandler) {}

  /** Démarre depuis le tick 0 ; un second appel est sans effet sur le compteur. */
  start(bpm: number): void {
    const transport = Tone.getTransport();
    transport.bpm.value = bpm;
    if (this.eventId === null) {
      this.tick = 0;
      this.eventId = transport.scheduleRepeat((time) => {
        // Le tick avance même si son traitement échoue : une erreur ne doit jamais figer l'usine.
        try {
          this.onTick(this.tick, time);
        } catch (error: unknown) {
          console.error(`Tick ${this.tick} :`, error);
        } finally {
          this.tick += 1;
        }
      }, "16n");
    }
    transport.start();
  }

  /** Exécute `callback` au moment où le son `audioTime` est réellement entendu. */
  static atAudibleTime(callback: () => void, audioTime: number): void {
    Tone.getDraw().schedule(callback, audioTime);
  }
}
