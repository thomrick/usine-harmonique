import type { GridSize, Vec2 } from "../core";

export interface Layout {
  readonly cell: number;
  readonly originX: number;
  readonly originY: number;
}

const MARGIN_X = 24;
const MARGIN_TOP = 84;
const MARGIN_BOTTOM = 104;
const MAX_CELL = 96;

/**
 * Taille de case et origine pour centrer la grille dans l'écran (sous le HUD).
 * `reservedRight` : largeur (px) occupée à droite par le panneau d'objectifs ; la grille reste
 * centrée à l'écran si elle a la place, sinon elle se décale (ou rétrécit) pour ne pas passer dessous.
 */
export function computeLayout(width: number, height: number, grid: GridSize, reservedRight = 0): Layout {
  const availW = width - 2 * MARGIN_X - reservedRight;
  const availH = height - MARGIN_TOP - MARGIN_BOTTOM;
  const cell = Math.max(16, Math.floor(Math.min(availW / grid.width, availH / grid.height, MAX_CELL)));
  const gridW = cell * grid.width;
  const maxOriginX = Math.max(MARGIN_X, width - reservedRight - MARGIN_X - gridW);
  return {
    cell,
    originX: Math.round(Math.min((width - gridW) / 2, maxOriginX)),
    originY: Math.round(MARGIN_TOP + Math.max(0, availH - cell * grid.height) / 2),
  };
}

/** Centre en pixels d'une case (accepte des coordonnées fractionnaires pour l'interpolation). */
export const cellCenter = (layout: Layout, x: number, y: number): Vec2 => ({
  x: layout.originX + (x + 0.5) * layout.cell,
  y: layout.originY + (y + 0.5) * layout.cell,
});

export function pixelToCell(layout: Layout, px: number, py: number, grid: GridSize): Vec2 | null {
  const x = Math.floor((px - layout.originX) / layout.cell);
  const y = Math.floor((py - layout.originY) / layout.cell);
  return x >= 0 && y >= 0 && x < grid.width && y < grid.height ? { x, y } : null;
}
