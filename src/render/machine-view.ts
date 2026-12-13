import { Container, Graphics, Text } from "pixi.js";
import { cellIndex, type CollectorMachine, type Machine, type World } from "../core";
import { cellCenter, type Layout } from "./layout";
import { COLORS, degreeColor } from "./palette";
import { directionOffset, drawChevron } from "./shapes";

/**
 * Dessine les machines du monde. Redessine uniquement quand le monde change
 * (`world.version`), quand la mise en page change, ou quand une jauge bouge.
 * La jauge affichée suit les événements (temps audible), pas l'état interne en avance.
 */
export class MachineView {
  readonly view = new Container();
  private readonly g = new Graphics();
  private readonly labels = new Map<number, Text>();
  private readonly progress = new Map<number, number>();
  private layout: Layout | null = null;
  private renderedVersion = -1;
  private dirty = true;

  constructor(private readonly world: World) {
    this.view.addChild(this.g);
    for (const machine of world.machines) {
      if (machine?.kind !== "collector") continue;
      const label = new Text({ text: "", style: { fill: COLORS.text, fontSize: 14, fontFamily: "system-ui", fontWeight: "600" } });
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

  setProgress(x: number, y: number, value: number): void {
    this.progress.set(cellIndex(this.world, x, y), value);
    this.dirty = true;
  }

  resetProgress(): void {
    for (const key of this.labels.keys()) this.progress.set(key, 0);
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
    const left = c.x - cell / 2 + inset;
    const top = c.y - cell / 2 + inset;
    const size = cell - 2 * inset;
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

  private drawCollector(machine: CollectorMachine, layout: Layout, left: number, top: number, size: number): void {
    const { cell } = layout;
    const c = cellCenter(layout, machine.x, machine.y);
    const color = degreeColor(machine.expectedDegree);
    const key = cellIndex(this.world, machine.x, machine.y);
    const value = this.progress.get(key) ?? 0;
    const r = cell * 0.28;

    this.g.roundRect(left, top, size, size, cell * 0.2).fill(COLORS.collector).stroke({ width: 4, color });
    this.g.circle(c.x, c.y, r).fill({ color, alpha: 0.15 });
    const fraction = Math.min(1, value / machine.target);
    if (fraction >= 1) {
      this.g.circle(c.x, c.y, r).fill({ color, alpha: 0.85 });
    } else if (fraction > 0) {
      const start = -Math.PI / 2;
      this.g.moveTo(c.x, c.y).arc(c.x, c.y, r, start, start + fraction * Math.PI * 2).lineTo(c.x, c.y).fill({ color, alpha: 0.85 });
    }

    const label = this.labels.get(key);
    if (label) {
      label.text = `${value} / ${machine.target}`;
      label.position.set(c.x, c.y + cell / 2 + 4);
    }
  }
}
