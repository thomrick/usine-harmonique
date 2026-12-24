import { Container, Graphics, Text } from "pixi.js";
import { cellAt, isPitched, noteIndex, type Deposit, type World } from "../core";
import { localized, noteText } from "../i18n";
import type { Layout } from "./layout";
import { COLORS, DEPOSIT_COLORS, tokenColor } from "./palette";
import { drawBar, shapePath } from "./shapes";

/**
 * Fond statique de la carte, dessiné une seule fois dans le repère du monde :
 * cases, lignes de grille et gisements (un motif par case, à la couleur de sa ressource),
 * chacun nommé au-dessus de lui (« Mi », « Charleston », « Mesures »).
 */
export class GridView {
  readonly view = new Container();

  constructor(world: World, layout: Layout) {
    const { cell } = layout;
    const w = world.width * cell;
    const h = world.height * cell;
    const g = new Graphics();
    g.rect(0, 0, w, h).fill(COLORS.cell);
    const extents = new Map<Deposit, { left: number; right: number; top: number }>();
    world.deposits.forEach((deposit, index) => {
      if (!deposit) return;
      const { x, y } = cellAt(world, index);
      const extent = extents.get(deposit) ?? { left: x, right: x, top: y };
      extents.set(deposit, { left: Math.min(extent.left, x), right: Math.max(extent.right, x), top: Math.min(extent.top, y) });
      g.rect(x * cell, y * cell, cell, cell).fill({ color: DEPOSIT_COLORS[deposit.shape], alpha: 0.16 });
      const [cx, cy] = [(x + 0.5) * cell, (y + 0.5) * cell];
      if (deposit.shape === "bar") drawBar(g, [], cx, cy, cell * 0.5, cell * 0.2, 0.6);
      else shapePath(g, deposit.shape, cx, cy, cell * 0.16).fill({ color: depositColor(deposit), alpha: 0.6 });
    });
    for (const [deposit, { left, right, top }] of extents) this.label(deposit, world, ((left + right + 1) / 2) * cell, top * cell - 4);

    for (let x = 0; x <= world.width; x++) g.moveTo(x * cell, 0).lineTo(x * cell, h);
    for (let y = 0; y <= world.height; y++) g.moveTo(0, y * cell).lineTo(w, y * cell);
    g.stroke({ width: 1, color: COLORS.gridLine });
    g.rect(0, 0, w, h).stroke({ width: 4, color: COLORS.cellBorder });
    this.view.addChildAt(g, 0);
  }

  private label(deposit: Deposit, world: World, x: number, y: number): void {
    const size = world.scale.intervals.length;
    const text = new Text({ text: "", style: { fill: depositColor(deposit), fontSize: 22, fontFamily: "system-ui", fontWeight: "700" } });
    localized(() => (text.text = noteText(deposit.shape, noteIndex(deposit.degree, deposit.octaveOffset, size), world.scale)));
    text.anchor.set(0.5, 1);
    text.resolution = 2;
    text.position.set(x, y);
    this.view.addChild(text);
  }
}

const depositColor = (deposit: Deposit): number => tokenColor(deposit.shape, deposit.degree, isPitched(deposit.shape));
