import { Container, Graphics } from "pixi.js";
import {
  hubSlotAt,
  isPitched,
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
import { drawGate, drawHarmonizer, drawLooper, drawMerger } from "./machine-shapes";
import { COLORS, tokenColor } from "./palette";
import { directionOffset, drawChevron, shapePath } from "./shapes";

/**
 * Dessine les machines du monde. Redessine uniquement quand le monde change
 * (`world.version`) ou quand un Diviseur change de côté.
 * Le prochain côté d'un Diviseur suit les événements (temps audible),
 * pas l'état interne de la simulation, qui est en avance.
 */
export class MachineView {
  readonly view = new Container();
  private readonly g = new Graphics();
  /** Prochain côté affiché par Diviseur (absent = gauche, comme un Diviseur neuf). */
  private readonly splitSides = new WeakMap<SplitterMachine, SplitSide>();
  private renderedVersion = -1;
  private dirty = true;

  constructor(
    private readonly world: World,
    private readonly layout: Layout,
  ) {
    this.view.addChild(this.g);
  }

  /** Le Diviseur (x, y) vient d'aiguiller vers `side` : il visera l'autre côté ensuite. */
  setSplit(x: number, y: number, side: SplitSide): void {
    const machine = machineAt(this.world, x, y);
    if (machine?.kind !== "splitter") return;
    this.splitSides.set(machine, side === "LEFT" ? "RIGHT" : "LEFT");
    this.dirty = true;
  }

  update(): void {
    if (!this.dirty && this.renderedVersion === this.world.version) return;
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
      case "gate":
        drawGate(g, machine.dir, machine.steps, c, cell, { left, top, size });
        break;
      case "harmonizer":
        drawHarmonizer(g, machine.dir, c, cell, { left, top, size });
        break;
      case "source": {
        // Sa note (ou sa percussion) ; le rythme est écrit sous la Source (source-labels.ts).
        const color = tokenColor(machine.shape, machine.degree, isPitched(machine.shape));
        g.roundRect(left, top, size, size, cell * 0.2).fill(COLORS.source).stroke({ width: 3, color });
        shapePath(g, machine.shape, c.x, c.y, cell * 0.16).fill(color);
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

  /** Boîte accrochée au bloc central, avec une flèche vers le bloc. */
  private drawCollector(machine: CollectorMachine, layout: Layout, left: number, top: number, size: number): void {
    const { cell } = layout;
    const c = cellCenter(layout, machine.x, machine.y);
    const g = this.g;
    g.roundRect(left, top, size, size, cell * 0.2).fill(COLORS.collector).stroke({ width: 3, color: COLORS.collectorAccent });
    g.circle(c.x, c.y, cell * 0.14).fill({ color: COLORS.collectorAccent, alpha: 0.35 });
    const slot = this.world.hub ? hubSlotAt(this.world.hub, machine.x, machine.y) : null;
    if (!slot) return;
    const toHub = opposite(slot.side);
    const { dx, dy } = directionOffset(toHub);
    drawChevron(g, c.x + dx * cell * 0.3, c.y + dy * cell * 0.3, cell * 0.08, toHub, COLORS.collectorAccent);
  }
}
