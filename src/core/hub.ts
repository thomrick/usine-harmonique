import type { HubSpec } from "./config/map";
import type { Direction, Vec2 } from "./grid";

/** Entrée du Récepteur : une case collée au milieu d'un côté du bloc central. */
export interface HubEntry extends Vec2 {
  readonly side: Direction;
}

/** La case (x, y) fait-elle partie du bloc central ? */
export const isHubCell = (hub: HubSpec, x: number, y: number): boolean =>
  x >= hub.x && x < hub.x + hub.size && y >= hub.y && y < hub.y + hub.size;

/**
 * Les 4 entrées, par ordre de priorité : gauche, haut, droite, bas. C'est l'ordre dans lequel des Mesures
 * arrivées au même tick rejoignent la file.
 */
export function hubEntries({ x, y, size }: HubSpec): readonly HubEntry[] {
  const middle = Math.floor(size / 2);
  return [
    { side: "LEFT", x: x - 1, y: y + middle },
    { side: "UP", x: x + middle, y: y - 1 },
    { side: "RIGHT", x: x + size, y: y + middle },
    { side: "DOWN", x: x + middle, y: y + size },
  ];
}

/** Entrée en (x, y), ou null. */
export const hubEntryAt = (hub: HubSpec, x: number, y: number): HubEntry | null =>
  hubEntries(hub).find((entry) => entry.x === x && entry.y === y) ?? null;
