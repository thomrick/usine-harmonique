import { Container, Graphics, Text } from "pixi.js";
import {
  cellIndex,
  expectationKind,
  expectedNotes,
  machineAt,
  opposite,
  splitDirection,
  type CollectorMachine,
  type Machine,
  type SplitSide,
  type SplitterMachine,
  type World,
} from "../core";
import { cellCenter, type Layout } from "./layout";
import { drawLooper, drawMerger } from "./machine-shapes";
import { COLORS, degreeColor, noteColor } from "./palette";
import { directionOffset, drawChevron } from "./shapes";

/**
 * Dessine les machines du monde. Redessine uniquement quand le monde change
 * (`world.version`), quand la mise en page change, ou quand une jauge bouge.
 * La jauge et le prochain côté d'un Diviseur suivent les événements (temps audible),
 * pas l'état interne de la simulation, qui est en avance.
 */
export class MachineView {
  readonly view = new Container();
  private readonly g = new Graphics();
  private readonly labels = new Map<number, Text>();
  private readonly progress = new Map<number, number>();
  private readonly echoes = new Map<number, number>();
  /** Prochain côté affiché par Diviseur (absent = gauche, comme un Diviseur neuf). */
  private splitSides = new WeakMap<SplitterMachine, SplitSide>();
  private layout: Layout | null = null;
  private renderedVersion = -1;
  private dirty = true;

  constructor(private readonly world: World) {
    this.view.addChild(this.g);
    for (const machine of world.machines) {
      if (machine?.kind !== "collector") continue;
      const label = new Text({ text: "", style: { fill: COLORS.text, fontSize: 14, fontFamily: "system-ui", fontWeight: "600", align: "center" } });
      label.anchor.set(0.5, 0);
      this.labels.set(cellIndex(world, machine.x, machine.y), label);
      this.view.addChild(label);
    }
    this.resetProgress();
  }

  setLayout(layout: Layout): void {
    this.layout = layout;
    this.dirty = true;
  }

  setProgress(x: number, y: number, value: number, echoes = 0): void {
    this.echoes.set(cellIndex(this.world, x, y), echoes);
    this.progress.set(cellIndex(this.world, x, y), value);
    this.dirty = true;
  }

  resetProgress(): void {
    for (const key of this.labels.keys()) this.progress.set(key, 0);
    this.echoes.clear();
    this.splitSides = new WeakMap();
    this.dirty = true;
  }

  /** Le Diviseur (x, y) vient d'aiguiller vers `side` : il visera l'autre côté ensuite. */
  setSplit(x: number, y: number, side: SplitSide): void {
    const machine = machineAt(this.world, x, y);
    if (machine?.kind !== "splitter") return;
    this.splitSides.set(machine, side === "LEFT" ? "RIGHT" : "LEFT");
    this.dirty = true;
  }

  update(): void {
    if (!this.layout || (!this.dirty && this.renderedVersion === this.world.version)) return;
    this.g.clear();
    for (const machine of this.world.machines) {
      if (machine) this.drawMachine(machine, this.layout);
    }
    this.renderedVersion = this.world.version;
    this.dirty = false;
  }

  private drawMachine(machine: Machine, layout: Layout): void {
    const { cell } = layout;
    const c = cellCenter(layout, machine.x, machine.y);
    const inset = cell * 0.1;
    const [left, top, size] = [c.x - cell / 2 + inset, c.y - cell / 2 + inset, cell - 2 * inset];
    const g = this.g;

    switch (machine.kind) {
      case "belt": {
        g.roundRect(left, top, size, size, cell * 0.12).fill(COLORS.belt);
        const { dx, dy } = directionOffset(machine.dir);
        for (const k of [-0.16, 0.12]) {
          drawChevron(g, c.x + dx * cell * k, c.y + dy * cell * k, cell * 0.09, machine.dir, COLORS.beltArrow, 0.8);
        }
        break;
      }
      case "transposer": {
        g.roundRect(left, top, size, size, cell * 0.12).fill(COLORS.transposer).stroke({ width: 2, color: COLORS.transposerAccent });
        const arm = cell * 0.12;
        const thick = Math.max(2, cell * 0.05);
        g.rect(c.x - arm, c.y - thick / 2, arm * 2, thick).fill(COLORS.transposerAccent);
        g.rect(c.x - thick / 2, c.y - arm, thick, arm * 2).fill(COLORS.transposerAccent);
        const { dx, dy } = directionOffset(machine.dir);
        drawChevron(g, c.x + dx * cell * 0.3, c.y + dy * cell * 0.3, cell * 0.07, machine.dir, COLORS.transposerAccent);
        break;
      }
      case "splitter":
        this.drawSplitter(machine, layout, left, top, size);
        break;
      case "merger":
        drawMerger(g, machine.dir, c, cell, { left, top, size });
        break;
      case "looper":
        drawLooper(g, machine.dir, c, cell, { left, top, size });
        break;
      case "source": {
        const color = degreeColor(machine.degree);
        g.circle(c.x, c.y, cell * 0.32).fill({ color, alpha: 0.18 }).stroke({ width: 3, color });
        g.circle(c.x, c.y, cell * 0.11).fill(color);
        const { dx, dy } = directionOffset(machine.dir);
        drawChevron(g, c.x + dx * cell * 0.42, c.y + dy * cell * 0.42, cell * 0.07, machine.dir, color);
        break;
      }
      case "collector":
        this.drawCollector(machine, layout, left, top, size);
        break;
    }
  }

  /** Entrée à l'arrière, deux bras vers les sorties ; le prochain côté est mis en valeur. */
  private drawSplitter(machine: SplitterMachine, layout: Layout, left: number, top: number, size: number): void {
    const { cell } = layout;
    const c = cellCenter(layout, machine.x, machine.y);
    const g = this.g;
    const next = this.splitSides.get(machine) ?? "LEFT";
    const thick = Math.max(2, cell * 0.06);
    g.roundRect(left, top, size, size, cell * 0.12).fill(COLORS.splitter).stroke({ width: 2, color: COLORS.splitterAccent });

    const back = directionOffset(opposite(machine.dir));
    g.moveTo(c.x + back.dx * cell * 0.34, c.y + back.dy * cell * 0.34).lineTo(c.x, c.y);
    g.stroke({ width: thick, color: COLORS.splitterAccent, alpha: 0.6, cap: "round" });
    for (const side of ["LEFT", "RIGHT"] as const) {
      const out = splitDirection(machine.dir, side);
      const { dx, dy } = directionOffset(out);
      const alpha = side === next ? 1 : 0.3;
      g.moveTo(c.x, c.y).lineTo(c.x + dx * cell * 0.22, c.y + dy * cell * 0.22);
      g.stroke({ width: thick, color: COLORS.splitterAccent, alpha, cap: "round" });
      drawChevron(g, c.x + dx * cell * 0.3, c.y + dy * cell * 0.3, cell * 0.07, out, COLORS.splitterAccent, alpha);
    }
    g.circle(c.x, c.y, cell * 0.07).fill(COLORS.splitterAccent);
  }

  private drawCollector(machine: CollectorMachine, layout: Layout, left: number, top: number, size: number): void {
    const { cell } = layout;
    const c = cellCenter(layout, machine.x, machine.y);
    const colors = expectedNotes(machine).map((n) => noteColor(n, this.world.scale.intervals.length));
    const kind = expectationKind(machine);
    // Collecteur à ensemble : une pastille par note acceptée, jauge neutre.
    const color = kind === "set" ? COLORS.text : (colors[0] ?? degreeColor(0));
    const key = cellIndex(this.world, machine.x, machine.y);
    const value = this.progress.get(key) ?? 0;
    const r = cell * 0.28;

    this.g.roundRect(left, top, size, size, cell * 0.2).fill(COLORS.collector).stroke({ width: 4, color });
    if (kind === "set") {
      const dot = cell * 0.06;
      colors.forEach((dotColor, i) => {
        const x = c.x + (i - (colors.length - 1) / 2) * dot * 3;
        this.g.circle(x, top + size * 0.14, dot).fill(dotColor);
      });
    }
    // Collecteur d'Accords : une bordure intérieure par note supplémentaire.
    (kind === "chord" ? colors.slice(1) : []).forEach((extra, i) => {
      const inset = Math.max(4, cell * 0.1) * (i + 1);
      this.g.roundRect(left + inset, top + inset, size - 2 * inset, size - 2 * inset, cell * 0.14).stroke({ width: 3, color: extra });
    });
    this.g.circle(c.x, c.y, r).fill({ color, alpha: 0.15 });
    // Échos exigés : le disque suit la plus en retard des deux jauges.
    const { minEchoes = 0 } = machine;
    const echoes = Math.min(this.echoes.get(key) ?? 0, minEchoes);
    const fraction = Math.min(1, value / machine.target, minEchoes ? echoes / minEchoes : 1);
    if (fraction >= 1) {
      this.g.circle(c.x, c.y, r).fill({ color, alpha: 0.85 });
    } else if (fraction > 0) {
      const start = -Math.PI / 2;
      this.g.moveTo(c.x, c.y).arc(c.x, c.y, r, start, start + fraction * Math.PI * 2).lineTo(c.x, c.y).fill({ color, alpha: 0.85 });
    }

    const label = this.labels.get(key);
    if (label) {
      label.text = `${value} / ${machine.target}` + (minEchoes ? `\néchos ${echoes} / ${minEchoes}` : "");
      label.position.set(c.x, c.y + cell / 2 + 4);
    }
  }
}
