import { Container, Graphics, Text } from "pixi.js";
import { isPitched, noteLabel, noteIndex, SHAPE_VOICES, type Deposit, type World } from "../core";
import type { Layout } from "./layout";
import { COLORS, DEPOSIT_COLORS, tokenColor } from "./palette";
import { shapePath } from "./shapes";

/**
 * Fond statique de la carte, dessiné une seule fois dans le repère du monde :
 * cases, lignes de grille et gisements (une forme par case, à la couleur de sa note),
 * chacun nommé au-dessus de son centre (« Mi », « Charleston »).
 */
export class GridView {
  readonly view = new Container();

  constructor(world: World, layout: Layout) {
    const { cell } = layout;
    const w = world.width * cell;
    const h = world.height * cell;
    const g = new Graphics();
    g.rect(0, 0, w, h).fill(COLORS.cell);
    const at = (x: number, y: number): Deposit | null =>
      x >= 0 && y >= 0 && x < world.width && y < world.height ? (world.deposits[y * world.width + x] ?? null) : null;

    for (let y = 0; y < world.height; y++) {
      for (let x = 0; x < world.width; x++) {
        const deposit = at(x, y);
        if (!deposit) continue;
        const pitched = isPitched(deposit.shape);
        g.rect(x * cell, y * cell, cell, cell).fill({ color: DEPOSIT_COLORS[deposit.shape], alpha: 0.16 });
        const color = tokenColor(deposit.shape, deposit.degree, pitched);
        shapePath(g, deposit.shape, (x + 0.5) * cell, (y + 0.5) * cell, cell * 0.16).fill({ color, alpha: 0.6 });
        // Centre d'un gisement : ses quatre voisines en font partie (un même objet par gisement).
        if ([at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].every((n) => n === deposit)) {
          this.label(deposit, world, (x + 0.5) * cell, (y - 1) * cell - 4, color);
        }
      }
    }

    for (let x = 0; x <= world.width; x++) g.moveTo(x * cell, 0).lineTo(x * cell, h);
    for (let y = 0; y <= world.height; y++) g.moveTo(0, y * cell).lineTo(w, y * cell);
    g.stroke({ width: 1, color: COLORS.gridLine });
    g.rect(0, 0, w, h).stroke({ width: 4, color: COLORS.cellBorder });
    this.view.addChildAt(g, 0);
  }

  private label(deposit: Deposit, world: World, x: number, y: number, color: number): void {
    const size = world.scale.intervals.length;
    const name = noteLabel(deposit.shape, noteIndex(deposit.degree, deposit.octaveOffset, size), world.scale) ?? SHAPE_VOICES[deposit.shape].label;
    const text = new Text({ text: name, style: { fill: color, fontSize: 16, fontFamily: "system-ui", fontWeight: "700" } });
    text.anchor.set(0.5, 1);
    text.resolution = 2;
    text.position.set(x, y);
    this.view.addChild(text);
  }
}
