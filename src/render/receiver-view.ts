import { Graphics } from "pixi.js";
import { BAR_SLOTS, machineAt, SLOT_TICKS, type BarToken, type GameEvent, type World } from "../core";
import { cellCenter, type Layout } from "./layout";
import { COLORS } from "./palette";
import { drawBar } from "./shapes";

interface Playback {
  readonly x: number;
  readonly y: number;
  readonly bar: BarToken;
  elapsed: number;
}

/**
 * Mesures en cours de jeu : posées sur leur Récepteur, avec un curseur sur la case jouée et un point
 * par Mesure en attente. Suit les événements, au temps audible.
 */
export class ReceiverView {
  readonly view = new Graphics();
  private readonly playing = new Map<string, Playback>();

  constructor(
    private readonly world: World,
    private readonly layout: Layout,
  ) {}

  /** Événements d'un tick, puis nouveau dessin. */
  handle(events: readonly GameEvent[]): void {
    if (this.playing.size === 0 && !events.some((e) => e.type === "BAR_START")) return;
    for (const playback of this.playing.values()) playback.elapsed += 1;
    for (const event of events) {
      if (event.type === "BAR_END") this.playing.delete(`${event.x}:${event.y}`);
      if (event.type === "BAR_START") this.playing.set(`${event.x}:${event.y}`, { x: event.x, y: event.y, bar: event.token, elapsed: 0 });
    }
    this.view.clear();
    for (const playback of this.playing.values()) this.draw(playback);
  }

  private draw({ x, y, bar, elapsed }: Playback): void {
    const { cell } = this.layout;
    const c = cellCenter(this.layout, x, y);
    const width = cell * 0.9;
    drawBar(this.view, bar.slots, c.x, c.y, width, cell * 0.42);
    const slot = Math.min(BAR_SLOTS - 1, Math.floor(elapsed / SLOT_TICKS));
    const cursor = c.x - width / 2 + ((slot + 0.5) * width) / BAR_SLOTS;
    this.view.rect(cursor - 1.5, c.y - cell * 0.32, 3, cell * 0.64).fill(COLORS.cursor);
    const collector = machineAt(this.world, x, y);
    const waiting = collector?.kind === "collector" ? collector.queue.length : 0;
    for (let i = 0; i < waiting; i++) this.view.circle(c.x + (i - (waiting - 1) / 2) * cell * 0.16, c.y + cell * 0.4, cell * 0.05).fill(COLORS.bar);
  }
}
