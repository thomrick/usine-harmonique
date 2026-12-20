import { Graphics } from "pixi.js";
import type { Direction, PlaceableKind } from "../core";
import { cellCenter, type Layout } from "./layout";
import { COLORS } from "./palette";
import { drawChevron } from "./shapes";

export interface Preview {
  readonly x: number;
  readonly y: number;
  readonly tool: PlaceableKind | "delete" | "select";
  readonly dir: Direction;
}

const TOOL_COLORS: Readonly<Record<PlaceableKind, number>> = {
  source: COLORS.text,
  belt: COLORS.beltArrow,
  transposer: COLORS.transposerAccent,
  splitter: COLORS.splitterAccent,
  merger: COLORS.mergerAccent,
  looper: COLORS.looperAccent,
  gate: COLORS.gateAccent,
  harmonizer: COLORS.harmonizerAccent,
};

/** Case survolée : fantôme de la machine à poser ou croix de suppression. */
export class PreviewView {
  readonly view = new Graphics();
  private preview: Preview | null = null;
  private layout: Layout | null = null;

  set(preview: Preview | null, layout: Layout): void {
    this.preview = preview;
    this.layout = layout;
    this.redraw();
  }

  relayout(layout: Layout): void {
    this.layout = layout;
    this.redraw();
  }

  private redraw(): void {
    const g = this.view.clear();
    const { preview, layout } = this;
    if (!preview || !layout) return;
    const { cell } = layout;
    const c = cellCenter(layout, preview.x, preview.y);
    const half = cell / 2 - 2;
    g.roundRect(c.x - half, c.y - half, half * 2, half * 2, cell * 0.14).stroke({ width: 2, color: COLORS.preview, alpha: 0.5 });

    if (preview.tool === "select") {
      g.roundRect(c.x - half, c.y - half, half * 2, half * 2, cell * 0.14).stroke({ width: 4, color: COLORS.preview, alpha: 0.95 });
      return;
    }
    if (preview.tool === "delete") {
      const k = cell * 0.18;
      g.moveTo(c.x - k, c.y - k).lineTo(c.x + k, c.y + k).moveTo(c.x + k, c.y - k).lineTo(c.x - k, c.y + k);
      g.stroke({ width: 4, color: COLORS.fail, alpha: 0.8, cap: "round" });
      return;
    }
    const color = TOOL_COLORS[preview.tool];
    g.roundRect(c.x - half + 4, c.y - half + 4, half * 2 - 8, half * 2 - 8, cell * 0.12).fill({ color, alpha: 0.18 });
    drawChevron(g, c.x, c.y, cell * 0.12, preview.dir, color, 0.9);
  }
}
