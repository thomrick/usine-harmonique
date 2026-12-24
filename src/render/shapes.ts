import type { Graphics } from "pixi.js";
import { isPitched, type Direction, type MusicNoteToken, type Shape, sheetBars, type SheetToken } from "../core";
import { COLORS, tokenColor } from "./palette";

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

/** Ajoute le contour d'une forme centrée en (cx, cy), de rayon `r`, à remplir ou tracer ensuite. */
export function shapePath(g: Graphics, shape: Shape, cx: number, cy: number, r: number): Graphics {
  switch (shape) {
    case "circle":
      return g.circle(cx, cy, r);
    case "square":
      return g.rect(cx - r * 0.85, cy - r * 0.85, r * 1.7, r * 1.7);
    case "triangle":
      return g.poly([cx, cy - r * 1.1, cx + r, cy + r * 0.75, cx - r, cy + r * 0.75]);
    case "diamond":
    case "hexagon":
      return g.poly(shapeOutline(shape).flatMap(([px, py]) => [cx + px * r, cy + py * r]));
  }
}

/** Forme unitaire (rayon 1, blanche, teintée ensuite) d'une particule. */
export function drawTokenShape(g: Graphics, shape: Shape): void {
  shapePath(g.clear(), shape, 0, 0, 1).fill(0xffffff);
}

/**
 * Mesure centrée en (cx, cy) : une bande de papier fermée par deux barres de mesure, avec ses 8 cases ;
 * une case imprimée prend la couleur de sa Note. `slots` vide : le motif seul (gisement, Source).
 * Imprimée, elle a ses barres à la couleur de l'Imprimeur.
 */
export function drawBar(g: Graphics, slots: readonly (MusicNoteToken | null)[], cx: number, cy: number, width: number, height: number, alpha = 1, printed = false): void {
  const [left, top] = [cx - width / 2, cy - height / 2];
  const pitch = width / 8;
  g.rect(left, top, width, height).fill({ color: COLORS.bar, alpha });
  slots.forEach((note, i) => {
    const color = note ? tokenColor(note.shape, note.degree, isPitched(note.shape)) : COLORS.barSlot;
    const inset = height * (note ? 0.08 : 0.32);
    g.rect(left + pitch * (i + 0.14), top + inset, pitch * 0.72, height - 2 * inset).fill({ color, alpha });
  });
  for (const x of [left - pitch * 0.35, left + width - pitch * 0.15]) {
    g.rect(x, top - height * 0.18, pitch * 0.5, height * 1.36).fill({ color: printed ? COLORS.printerAccent : COLORS.bar, alpha });
  }
}

/** Mesure ou Portée : ses Mesures l'une sur l'autre, tenues par une attache de chaque côté. `height` : hauteur d'une Mesure seule ; `max` : d'une Portée. */
export function drawSheet(g: Graphics, sheet: SheetToken, cx: number, cy: number, width: number, height: number, max: number): void {
  const bars = sheetBars(sheet);
  if (bars.length === 1) return bars.forEach((bar) => drawBar(g, bar.slots, cx, cy, width, height, 1, bar.printed));
  const total = Math.min(max, height * 0.95 * bars.length);
  const row = total / bars.length;
  bars.forEach((bar, i) => drawBar(g, bar.slots, cx, cy - total / 2 + row * (i + 0.5), width, row * 0.68, 1, bar.printed));
  const thick = width * 0.05;
  for (const x of [cx - width / 2 - thick * 2, cx + width / 2 + thick]) g.rect(x, cy - total / 2, thick, total).fill(COLORS.assemblerAccent);
}

type Point = readonly [number, number];

/** Contour unitaire (rayon ≈ 1) d'une forme, en polygone convexe. */
function shapeOutline(shape: Shape): Point[] {
  switch (shape) {
    case "circle":
      return Array.from({ length: 32 }, (_, i): Point => [Math.cos((i / 32) * Math.PI * 2), Math.sin((i / 32) * Math.PI * 2)]);
    case "square":
      return [[-0.85, -0.85], [0.85, -0.85], [0.85, 0.85], [-0.85, 0.85]];
    case "triangle":
      return [[0, -1.1], [1, 0.75], [-1, 0.75]];
    case "diamond":
      return [[0, -1.15], [0.85, 0], [0, 1.15], [-0.85, 0]];
    case "hexagon":
      return Array.from({ length: 6 }, (_, i): Point => [Math.cos((i / 6) * Math.PI * 2), Math.sin((i / 6) * Math.PI * 2)]);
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
 * Accord : la forme découpée en bandes verticales, une couleur par note
 * (de gauche à droite, du grave à l'aigu). Dessiné en couleurs réelles : laisser le tint à blanc.
 */
export function drawChordShape(g: Graphics, shape: Shape, colors: readonly number[]): void {
  g.clear();
  const outline = shapeOutline(shape);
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
