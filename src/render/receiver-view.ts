import { Graphics } from "pixi.js";
import { BAR_SLOTS, SLOT_TICKS, type BarToken, type GameEvent, type HubSpec } from "../core";
import type { Layout } from "./layout";
import { COLORS } from "./palette";
import { drawBar } from "./shapes";

/**
 * Lecture du Récepteur, au centre du bloc : la Mesure en cours de jeu, avec un curseur sur la case jouée,
 * et au-dessous, en petit, les Mesures en attente dans l'ordre. Suit les événements, au temps audible.
 */
export class ReceiverView {
  readonly view = new Graphics();
  private playing: BarToken | null = null;
  private elapsed = 0;
  private waiting: BarToken[] = [];

  constructor(
    private readonly hub: HubSpec,
    private readonly layout: Layout,
  ) {}

  /** Événements d'un tick, puis nouveau dessin s'il y a quelque chose à montrer. */
  handle(events: readonly GameEvent[]): void {
    const wasEmpty = !this.playing && this.waiting.length === 0;
    this.elapsed += 1;
    for (const event of events) {
      if (event.type === "COLLECT" && "slots" in event.token) this.waiting.push(event.token);
      if (event.type === "BAR_END") this.playing = null;
      if (event.type === "BAR_START") {
        this.playing = event.token;
        this.elapsed = 0;
        this.waiting = this.waiting.filter((bar) => bar.id !== event.token.id);
      }
    }
    if (wasEmpty && !this.playing) return;
    this.draw();
  }

  private draw(): void {
    const { cell } = this.layout;
    const cx = (this.hub.x + this.hub.size / 2) * cell;
    const cy = (this.hub.y + this.hub.size / 2) * cell;
    const g = this.view.clear();
    if (this.playing) {
      const [width, y] = [cell * 5, cy + cell * 0.9];
      drawBar(g, this.playing.slots, cx, y, width, cell * 1.1, 1, this.playing.printed);
      const slot = Math.min(BAR_SLOTS - 1, Math.floor(this.elapsed / SLOT_TICKS));
      const cursor = cx - width / 2 + ((slot + 0.5) * width) / BAR_SLOTS;
      g.rect(cursor - 2, y - cell * 0.8, 4, cell * 1.6).fill(COLORS.cursor);
    }
    this.waiting.forEach((bar, i) => drawBar(g, bar.slots, cx + (i - (this.waiting.length - 1) / 2) * cell * 1.4, cy + cell * 2.3, cell * 1.1, cell * 0.4, 1, bar.printed));
  }
}
