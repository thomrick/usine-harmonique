import { BAR_TICKS, type GameEvent, type Shape } from "../core";
import { localized, t } from "../i18n";
import { glyph, type ShapeCss } from "./level-views";
import { Sequence } from "./sequence";

/**
 * Séquenceur, au-dessus de la carte : ce que joue le Récepteur sur une mesure, une ligne par voix, avec
 * sa tête de lecture. Notes de la Mesure pleines, Notes seules en contour ; un liseré rouge marque
 * ce qui casse la série demandée : une Note seule, ou une Mesure entière hors motif.
 */
export class SequencerPanel {
  private readonly rows = document.createElement("div");
  private readonly breaks = document.createElement("div");
  private readonly head = document.createElement("div");
  private readonly sequence = new Sequence();
  private readonly lines = new Map<Shape, HTMLElement[]>();
  private readonly breakCells: HTMLElement[];

  constructor(host: HTMLElement, voices: readonly Shape[], private readonly css: ShapeCss) {
    const panel = document.createElement("section");
    panel.className = "sequencer";
    panel.style.setProperty("--steps", String(BAR_TICKS));
    this.rows.className = "sequencer-rows";
    this.breaks.className = "sequencer-row sequencer-breaks";
    this.head.className = "sequencer-head";
    const label = document.createElement("span");
    label.className = "sequencer-label";
    localized(() => (label.textContent = t().hud.misses));
    this.breakCells = createCells();
    this.breaks.append(label, ...this.breakCells);
    const body = document.createElement("div");
    body.className = "sequencer-body";
    body.append(this.rows, this.breaks, this.head);
    panel.append(body);
    host.append(panel);
    for (const shape of voices) this.sequence.cells(shape);
    this.draw();
  }

  /** Événements d'un tick, au temps audible. */
  handle(events: readonly GameEvent[]): void {
    this.sequence.advance(events);
    this.draw();
  }

  private draw(): void {
    const { sequence } = this;
    for (const shape of sequence.voices) {
      const line = this.lines.get(shape) ?? this.addLine(shape);
      sequence.cells(shape).forEach((cell, i) => {
        line[i]?.classList.toggle("note", cell === "bar");
        line[i]?.classList.toggle("loose", cell === "loose");
      });
    }
    this.breakCells.forEach((cell, i) => cell.classList.toggle("broken", sequence.breaks[i] === true));
    const step = Math.max(0, sequence.step);
    this.head.style.left = `calc(var(--label) + (100% - var(--label)) * ${step} / ${BAR_TICKS})`;
  }

  private addLine(shape: Shape): HTMLElement[] {
    const line = document.createElement("div");
    line.className = "sequencer-row";
    line.style.setProperty("--note", this.css(shape));
    const label = document.createElement("span");
    label.className = "sequencer-label";
    localized(() => (label.innerHTML = `${glyph(shape, this.css)} ${t().voices[shape]}`));
    const cells = createCells();
    line.append(label, ...cells);
    this.rows.append(line);
    this.lines.set(shape, cells);
    return cells;
  }
}

const createCells = (): HTMLElement[] =>
  Array.from({ length: BAR_TICKS }, (_, i) => {
    const cell = document.createElement("span");
    cell.className = `sequencer-cell${i % 4 === 0 ? " beat" : ""}`;
    return cell;
  });
