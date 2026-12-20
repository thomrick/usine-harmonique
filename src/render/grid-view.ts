import { Container, Graphics } from "pixi.js";
import type { World } from "../core";
import type { Layout } from "./layout";
import { COLORS, DEPOSIT_COLORS } from "./palette";
import { shapePath } from "./shapes";

/**
 * Fond statique de la carte, dessiné une seule fois dans le repère du monde :
 * cases, lignes de grille et gisements (une forme par case).
 */
export class GridView {
  readonly view = new Container();

  constructor(world: World, layout: Layout) {
    const { cell } = layout;
    const w = world.width * cell;
    const h = world.height * cell;
    const g = new Graphics();
    g.rect(0, 0, w, h).fill(COLORS.cell);

    for (let y = 0; y < world.height; y++) {
      for (let x = 0; x < world.width; x++) {
        const shape = world.deposits[y * world.width + x];
        if (!shape) continue;
        const color = DEPOSIT_COLORS[shape];
        g.rect(x * cell, y * cell, cell, cell).fill({ color, alpha: 0.16 });
        shapePath(g, shape, (x + 0.5) * cell, (y + 0.5) * cell, cell * 0.16).fill({ color, alpha: 0.55 });
      }
    }

    for (let x = 0; x <= world.width; x++) g.moveTo(x * cell, 0).lineTo(x * cell, h);
    for (let y = 0; y <= world.height; y++) g.moveTo(0, y * cell).lineTo(w, y * cell);
    g.stroke({ width: 1, color: COLORS.gridLine });
    g.rect(0, 0, w, h).stroke({ width: 4, color: COLORS.cellBorder });
    this.view.addChild(g);
  }
}
