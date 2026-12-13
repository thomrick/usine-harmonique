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

  /** Démarre depuis le tick 0, ou reprend après une pause. */
  start(bpm: number): void {
    const transport = Tone.getTransport();
    transport.bpm.value = bpm;
    if (this.eventId === null) {
      this.tick = 0;
      this.eventId = transport.scheduleRepeat((time) => {
        this.onTick(this.tick, time);
        this.tick += 1;
      }, "16n");
    }
    transport.start();
  }

  /** Suspend le transport en conservant la position et le compteur de ticks. */
  pause(): void {
    Tone.getTransport().pause();
  }

  /** Arrête le transport et remet le compteur de ticks à 0. */
  stop(): void {
    const transport = Tone.getTransport();
    transport.stop();
    Tone.getDraw().cancel(0);
    if (this.eventId !== null) transport.clear(this.eventId);
    this.eventId = null;
    this.tick = 0;
  }

  /** Exécute `callback` au moment où le son `audioTime` est réellement entendu. */
  static atAudibleTime(callback: () => void, audioTime: number): void {
    Tone.getDraw().schedule(callback, audioTime);
  }
}
