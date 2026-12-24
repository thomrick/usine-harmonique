import type { Graphics } from "pixi.js";
import { echoDirection, splitDirection, type Direction } from "../core";
import { COLORS } from "./palette";
import { directionOffset, drawChevron } from "./shapes";

/** Case d'une machine, en pixels (rectangle intérieur, marge déjà retirée). */
export interface MachineBox {
  readonly left: number;
  readonly top: number;
  readonly size: number;
}

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Fusionneur : deux bras latéraux qui convergent au centre, puis une sortie vers l'avant. */
export function drawMerger(g: Graphics, dir: Direction, c: Point, cell: number, box: MachineBox): void {
  const thick = Math.max(2, cell * 0.06);
  g.roundRect(box.left, box.top, box.size, box.size, cell * 0.12).fill(COLORS.merger).stroke({ width: 2, color: COLORS.mergerAccent });
  for (const side of ["LEFT", "RIGHT"] as const) {
    const { dx, dy } = directionOffset(splitDirection(dir, side));
    g.moveTo(c.x + dx * cell * 0.34, c.y + dy * cell * 0.34).lineTo(c.x, c.y);
  }
  g.stroke({ width: thick, color: COLORS.mergerAccent, alpha: 0.7, cap: "round" });
  g.circle(c.x, c.y, cell * 0.1).fill(COLORS.mergerAccent);
  const { dx, dy } = directionOffset(dir);
  drawChevron(g, c.x + dx * cell * 0.3, c.y + dy * cell * 0.3, cell * 0.08, dir, COLORS.mergerAccent);
}

/** Boucleur : un anneau (la boucle), la sortie principale à l'avant et l'écho, plus pâle, à droite. */
export function drawLooper(g: Graphics, dir: Direction, c: Point, cell: number, box: MachineBox): void {
  const thick = Math.max(2, cell * 0.05);
  g.roundRect(box.left, box.top, box.size, box.size, cell * 0.12).fill(COLORS.looper).stroke({ width: 2, color: COLORS.looperAccent });
  g.circle(c.x, c.y, cell * 0.14).stroke({ width: thick, color: COLORS.looperAccent });
  const ahead = directionOffset(dir);
  drawChevron(g, c.x + ahead.dx * cell * 0.32, c.y + ahead.dy * cell * 0.32, cell * 0.08, dir, COLORS.looperAccent);
  const echo = echoDirection(dir);
  const side = directionOffset(echo);
  drawChevron(g, c.x + side.dx * cell * 0.32, c.y + side.dy * cell * 0.32, cell * 0.06, echo, COLORS.looperAccent, 0.55);
}
