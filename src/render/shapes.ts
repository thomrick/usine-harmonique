import type { Graphics } from "pixi.js";
import type { Direction, Timbre } from "../core";

const ANGLE: Readonly<Record<Direction, number>> = {
  RIGHT: 0,
  DOWN: Math.PI / 2,
  LEFT: Math.PI,
  UP: -Math.PI / 2,
};

/** Chevron « > » centré en (cx, cy), orienté vers `dir`. */
export function drawChevron(
  g: Graphics,
  cx: number,
  cy: number,
  size: number,
  dir: Direction,
  color: number,
  alpha = 1,
): void {
  const a = ANGLE[dir];
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const pt = (px: number, py: number): [number, number] => [cx + px * cos - py * sin, cy + px * sin + py * cos];
  const [x0, y0] = pt(-size * 0.5, -size);
  const [x1, y1] = pt(size * 0.5, 0);
  const [x2, y2] = pt(-size * 0.5, size);
  g.moveTo(x0, y0).lineTo(x1, y1).lineTo(x2, y2).stroke({ width: Math.max(2, size * 0.45), color, alpha, cap: "round", join: "round" });
}

/** Décalage unitaire vers la sortie d'une machine. */
export const directionOffset = (dir: Direction): { dx: number; dy: number } => ({
  dx: Math.round(Math.cos(ANGLE[dir])),
  dy: Math.round(Math.sin(ANGLE[dir])),
});

/** Forme unitaire (rayon 1, blanche, teintée ensuite) d'une particule selon son timbre. */
export function drawTokenShape(g: Graphics, timbre: Timbre): void {
  g.clear();
  switch (timbre) {
    case "sine":
      g.circle(0, 0, 1).fill(0xffffff);
      break;
    case "pluck":
      g.rect(-0.85, -0.85, 1.7, 1.7).fill(0xffffff);
      break;
    case "perc":
      g.poly([0, -1.1, 1, 0.75, -1, 0.75]).fill(0xffffff);
      break;
  }
}
