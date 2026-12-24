import { Graphics } from "pixi.js";
import { BAR_SLOTS, sheetBars, SLOT_TICKS, isSheet, type GameEvent, type HubSpec, type SheetToken } from "../core";
import type { Layout } from "./layout";
import { COLORS } from "./palette";
import { drawSheet } from "./shapes";

/**
 * Lecture du Récepteur, au centre du bloc : la Mesure ou la Portée en cours de jeu, avec un curseur sur la case jouée,
 * et au-dessous, en petit, celles en attente dans l'ordre. Suit les événements, au temps audible.
 */
export class ReceiverView {
  readonly view = new Graphics();
  private playing: SheetToken | null = null;
  private elapsed = 0;
  private waiting: SheetToken[] = [];

  constructor(
    private readonly hub: HubSpec,
    private readonly layout: Layout,
  ) {}

  /** Événements d'un tick, puis nouveau dessin s'il y a quelque chose à montrer. */
  handle(events: readonly GameEvent[]): void {
    const wasEmpty = !this.playing && this.waiting.length === 0;
    this.elapsed += 1;
    for (const event of events) {
      if (event.type === "COLLECT" && isSheet(event.token)) this.waiting.push(event.token);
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
      drawSheet(g, this.playing, cx, y, width, cell * 0.9, cell * 2.5);
      const slot = Math.min(BAR_SLOTS - 1, Math.floor(this.elapsed / SLOT_TICKS));
      const cursor = cx - width / 2 + ((slot + 0.5) * width) / BAR_SLOTS;
      const height = cell * (sheetBars(this.playing).length > 2 ? 2.7 : 1.8);
      g.rect(cursor - 2, y - height / 2, 4, height).fill(COLORS.cursor);
    }
    this.waiting.forEach((bar, i) => drawSheet(g, bar, cx + (i - (this.waiting.length - 1) / 2) * cell * 1.4, cy + cell * 2.85, cell * 1.1, cell * 0.4, cell * 0.8));
  }
}
