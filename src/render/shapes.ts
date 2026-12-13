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

type Point = readonly [number, number];

/** Contour unitaire (rayon ≈ 1) d'un timbre, en polygone convexe. */
function timbreOutline(timbre: Timbre): Point[] {
  switch (timbre) {
    case "sine":
      return Array.from({ length: 32 }, (_, i): Point => [Math.cos((i / 32) * Math.PI * 2), Math.sin((i / 32) * Math.PI * 2)]);
    case "pluck":
      return [[-0.85, -0.85], [0.85, -0.85], [0.85, 0.85], [-0.85, 0.85]];
    case "perc":
      return [[0, -1.1], [1, 0.75], [-1, 0.75]];
  }
}

/** Garde la partie d'un polygone convexe située du côté `keep` de la verticale x = `at`. */
function clipX(points: readonly Point[], at: number, keep: "above" | "below"): Point[] {
  const inside = (p: Point) => (keep === "above" ? p[0] >= at : p[0] <= at);
  const out: Point[] = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length] ?? p;
    if (inside(p)) out.push(p);
    if (inside(p) !== inside(q)) {
      const t = (at - p[0]) / (q[0] - p[0]);
      out.push([at, p[1] + t * (q[1] - p[1])]);
    }
  });
  return out;
}

/**
 * Accord : la forme du timbre découpée en bandes verticales, une couleur par note
 * (de gauche à droite, du grave à l'aigu). Dessiné en couleurs réelles : laisser le tint à blanc.
 */
export function drawChordShape(g: Graphics, timbre: Timbre, colors: readonly number[]): void {
  g.clear();
  const outline = timbreOutline(timbre);
  const xs = outline.map((p) => p[0]);
  const min = Math.min(...xs);
  const width = Math.max(...xs) - min;
  colors.forEach((color, i) => {
    const from = min + (width * i) / colors.length;
    const to = min + (width * (i + 1)) / colors.length;
    const band = clipX(clipX(outline, from, "above"), to, "below");
    if (band.length >= 3) g.poly(band.flat()).fill(color);
  });
}
