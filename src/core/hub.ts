import type { HubSpec } from "./config/map";
import type { Direction, Vec2 } from "./grid";

/** Emplacement d'entrée du Récepteur : une case collée à un côté du bloc central. */
export interface HubSlot extends Vec2 {
  readonly side: Direction;
  /** Une entrée du Récepteur y est attachée ; sinon l'emplacement est verrouillé. */
  readonly open: boolean;
}

/** La case (x, y) fait-elle partie du bloc central ? */
export const isHubCell = (hub: HubSpec, x: number, y: number): boolean =>
  x >= hub.x && x < hub.x + hub.size && y >= hub.y && y < hub.y + hub.size;

/**
 * Tous les emplacements du bloc, par ordre de priorité : le tour du bloc dans le sens des aiguilles d'une
 * montre, depuis le bas du côté gauche. Gauche de bas en haut, haut de gauche à droite, droite de haut en
 * bas, bas de droite à gauche. Les emplacements ouverts sont centrés sur leur côté.
 */
export function hubSlots({ x, y, size, entriesPerSide }: HubSpec): readonly HubSlot[] {
  const start = Math.floor((size - entriesPerSide) / 2);
  const side = (name: Direction, cell: (i: number) => Vec2): HubSlot[] =>
    Array.from({ length: size }, (_, i) => ({ side: name, ...cell(i), open: i >= start && i < start + entriesPerSide }));
  const last = size - 1;
  return [
    ...side("LEFT", (i) => ({ x: x - 1, y: y + last - i })),
    ...side("UP", (i) => ({ x: x + i, y: y - 1 })),
    ...side("RIGHT", (i) => ({ x: x + size, y: y + i })),
    ...side("DOWN", (i) => ({ x: x + last - i, y: y + size })),
  ];
}

/** Entrées du Récepteur, dans l'ordre où des Mesures arrivées au même tick rejoignent la file. */
export const hubEntries = (hub: HubSpec): readonly HubSlot[] => hubSlots(hub).filter((slot) => slot.open);

/** Emplacement (ouvert ou verrouillé) en (x, y), ou null. */
export const hubSlotAt = (hub: HubSpec, x: number, y: number): HubSlot | null =>
  hubSlots(hub).find((slot) => slot.x === x && slot.y === y) ?? null;
