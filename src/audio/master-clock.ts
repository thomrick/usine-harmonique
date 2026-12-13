import * as Tone from "tone";

export type TickHandler = (tick: number, audioTime: number) => void;

/**
 * Horloge maître : Tone.Transport cadence la simulation à la double-croche.
 * `audioTime` est l'instant audio précis (planifié en avance par Tone).
 */
export class MasterClock {
  private tick = 0;
  private eventId: number | null = null;

  constructor(private readonly onTick: TickHandler) {}

  async start(bpm: number): Promise<void> {
    await Tone.start();
    const transport = Tone.getTransport();
    transport.bpm.value = bpm;
    if (this.eventId === null) {
      this.eventId = transport.scheduleRepeat((time) => {
        this.onTick(this.tick, time);
        this.tick += 1;
      }, "16n");
    }
    transport.start();
  }

  stop(): void {
    const transport = Tone.getTransport();
    transport.stop();
    if (this.eventId !== null) transport.clear(this.eventId);
    this.eventId = null;
    this.tick = 0;
  }

  setBpm(bpm: number): void {
    Tone.getTransport().bpm.value = bpm;
  }

  /** Exécute `callback` au moment où le son `audioTime` est réellement entendu. */
  static atAudibleTime(callback: () => void, audioTime: number): void {
    Tone.getDraw().schedule(callback, audioTime);
  }
}
