import type { HubSpec } from "./config/map";
import type { Direction } from "./grid";

/** Emplacement de Collecteur : une case collée à un côté du bloc central. */
export interface HubSlot {
  readonly side: Direction;
  /** Rang sur le côté, de 0 à `size − 1` (de gauche à droite, ou de haut en bas). */
  readonly index: number;
}

/** La case (x, y) fait-elle partie du bloc central ? */
export const isHubCell = (hub: HubSpec, x: number, y: number): boolean =>
  x >= hub.x && x < hub.x + hub.size && y >= hub.y && y < hub.y + hub.size;

/** Emplacement de Collecteur en (x, y), ou null si la case ne touche pas un côté du bloc. */
export function hubSlotAt(hub: HubSpec, x: number, y: number): HubSlot | null {
  const { size } = hub;
  const col = x - hub.x;
  const row = y - hub.y;
  const alongX = col >= 0 && col < size;
  const alongY = row >= 0 && row < size;
  if (alongX && row === -1) return { side: "UP", index: col };
  if (alongX && row === size) return { side: "DOWN", index: col };
  if (alongY && col === -1) return { side: "LEFT", index: row };
  if (alongY && col === size) return { side: "RIGHT", index: row };
  return null;
}

/** Les `open` emplacements ouverts d'un côté sont centrés : rangs [début, début + open). */
export function isSlotOpen(hub: HubSpec, open: number, slot: HubSlot): boolean {
  const start = Math.floor((hub.size - open) / 2);
  return slot.index >= start && slot.index < start + open;
}

/** Cases de tous les emplacements du bloc, ouverts ou non (pour le rendu). */
export function hubSlots(hub: HubSpec): { readonly x: number; readonly y: number; readonly slot: HubSlot }[] {
  const cells: { x: number; y: number; slot: HubSlot }[] = [];
  for (let i = 0; i < hub.size; i++) {
    cells.push({ x: hub.x + i, y: hub.y - 1, slot: { side: "UP", index: i } });
    cells.push({ x: hub.x + i, y: hub.y + hub.size, slot: { side: "DOWN", index: i } });
    cells.push({ x: hub.x - 1, y: hub.y + i, slot: { side: "LEFT", index: i } });
    cells.push({ x: hub.x + hub.size, y: hub.y + i, slot: { side: "RIGHT", index: i } });
  }
  return cells;
}
