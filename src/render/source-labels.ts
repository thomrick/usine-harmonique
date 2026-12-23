import { Container, Text } from "pixi.js";
import { isPitched, noteIndex, STEPS_PER_BAR, type SourceMachine, type World } from "../core";
import { noteText, onLocaleChange, t } from "../i18n";
import { cellCenter, type Layout } from "./layout";
import { tokenColor } from "./palette";

/** Rythme d'une Source en mots : « croches », « noires », « contretemps », ou les temps joués (« 2 4 », « 3+ »). */
export function rhythmLabel(interval: number, offset: number): string {
  if (interval === 2) return t().rhythm.eighths;
  if (interval === 4) return offset === 0 ? t().rhythm.quarters : t().rhythm.offbeats;
  const ticks = Array.from({ length: STEPS_PER_BAR }, (_, t) => t).filter((t) => (t - offset) % interval === 0);
  return ticks.map((t) => `${Math.floor(t / 4) + 1}${t % 4 === 2 ? "+" : ""}`).join(" ");
}

/** Étiquette sous chaque Source : sa note et son rythme (« Mi · croches »). Recréées quand le monde ou la langue change. */
export class SourceLabels {
  readonly view = new Container();
  private readonly pool: Text[] = [];
  private renderedVersion = -1;

  constructor(
    private readonly world: World,
    private readonly layout: Layout,
  ) {
    onLocaleChange(() => (this.renderedVersion = -1));
  }

  update(): void {
    if (this.renderedVersion === this.world.version) return;
    this.renderedVersion = this.world.version;
    const sources = this.world.machines.filter((m): m is SourceMachine => m?.kind === "source");
    sources.forEach((source, i) => this.place(this.text(i), source));
    for (let i = sources.length; i < this.pool.length; i++) {
      const text = this.pool[i];
      if (text) text.visible = false;
    }
  }

  private place(text: Text, source: SourceMachine): void {
    const { scale } = this.world;
    const pitched = isPitched(source.shape);
    const note = pitched ? noteText(source.shape, noteIndex(source.degree, source.octaveOffset, scale.intervals.length), scale) : null;
    text.text = [note, rhythmLabel(source.interval, source.offset)].filter(Boolean).join(" · ");
    text.style.fill = tokenColor(source.shape, source.degree, pitched);
    const c = cellCenter(this.layout, source.x, source.y);
    text.position.set(c.x, c.y + this.layout.cell * 0.5);
    text.visible = true;
  }

  private text(i: number): Text {
    let text = this.pool[i];
    if (!text) {
      text = new Text({ text: "", style: { fontSize: 11, fontFamily: "system-ui", fontWeight: "700", stroke: { color: 0x0f172a, width: 3 } } });
      text.anchor.set(0.5, 0);
      text.resolution = 3;
      this.pool[i] = text;
      this.view.addChild(text);
    }
    return text;
  }
}
