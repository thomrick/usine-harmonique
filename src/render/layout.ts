import type { GridSize, Vec2 } from "../core";

/** Géométrie de la grille dans le repère du monde (avant zoom de la caméra). */
export interface Layout {
  readonly cell: number;
  readonly originX: number;
  readonly originY: number;
}

/** Taille d'une case dans le repère du monde ; la caméra applique le zoom. */
export const WORLD_LAYOUT: Layout = { cell: 40, originX: 0, originY: 0 };

/** Centre d'une case (accepte des coordonnées fractionnaires pour l'interpolation). */
export const cellCenter = (layout: Layout, x: number, y: number): Vec2 => ({
  x: layout.originX + (x + 0.5) * layout.cell,
  y: layout.originY + (y + 0.5) * layout.cell,
});

/** Case sous un point du repère du monde, ou null hors de la grille. */
export function pointToCell(layout: Layout, px: number, py: number, grid: GridSize): Vec2 | null {
  const x = Math.floor((px - layout.originX) / layout.cell);
  const y = Math.floor((py - layout.originY) / layout.cell);
  return x >= 0 && y >= 0 && x < grid.width && y < grid.height ? { x, y } : null;
}
