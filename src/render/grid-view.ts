import { Container, Graphics } from "pixi.js";
import type { GridSize } from "../core";
import type { Layout } from "./layout";
import { COLORS } from "./palette";

/** Fond de grille + halo qui pulse sur chaque temps (BEAT). */
export class GridView {
  readonly view = new Container();
  private readonly cells = new Graphics();
  private readonly glow = new Graphics();
  private energy = 0;

  constructor(private readonly grid: GridSize) {
    this.view.addChild(this.glow, this.cells);
  }

  layout(layout: Layout): void {
    const { cell, originX, originY } = layout;
    const gap = Math.max(1, Math.round(cell * 0.04));
    this.cells.clear();
    for (let y = 0; y < this.grid.height; y++) {
      for (let x = 0; x < this.grid.width; x++) {
        this.cells
          .roundRect(originX + x * cell + gap, originY + y * cell + gap, cell - 2 * gap, cell - 2 * gap, cell * 0.12)
          .fill(COLORS.cell);
      }
    }
    const w = cell * this.grid.width;
    const h = cell * this.grid.height;
    this.glow.clear().roundRect(originX - 6, originY - 6, w + 12, h + 12, 14).stroke({ width: 3, color: COLORS.beatGlow });
  }

  beat(isDownbeat: boolean): void {
    this.energy = isDownbeat ? 1 : 0.5;
  }

  update(dt: number): void {
    this.energy *= Math.exp(-5 * dt);
    this.glow.alpha = 0.08 + 0.5 * this.energy;
  }
}
