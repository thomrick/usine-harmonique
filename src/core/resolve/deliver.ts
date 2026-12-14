import type { GameEvent } from "../events";
import { cellIndex, neighbor, type Direction, type Vec2 } from "../grid";
import { accepts } from "../machines";
import type { MusicNoteToken } from "../types";
import type { World } from "../world";
import { scoreCollect } from "./carriers";
import { feedMerger, mergerEntry } from "./merger";

/** Livraison vérifiée vers une case voisine, à exécuter (avec la particule finale) ou à abandonner. */
export type Delivery = (token: MusicNoteToken) => void;

/** Contexte d'un tick de déplacements : `resolve` fait d'abord avancer l'occupant d'une case. */
export interface MoveContext {
  readonly world: World;
  readonly tick: number;
  readonly events: GameEvent[];
  readonly resolve: (index: number) => void;
}

/**
 * Prépare le passage d'une particule de `from` vers sa voisine dans la direction `exit`.
 * Renvoie null si la case voisine ne peut pas la recevoir ce tick ; rien n'est modifié tant
 * que la livraison n'est pas exécutée (sauf l'occupant de la case visée, résolu en premier).
 * `probe` sert aux vérifications (accepte-t-on un Accord ?) ; la particule livrée a les mêmes notes.
 */
export function planDelivery(ctx: MoveContext, from: Vec2, exit: Direction, probe: MusicNoteToken): Delivery | null {
  const { world, tick, events } = ctx;
  const to = neighbor(world, from.x, from.y, exit);
  if (!to) return null;
  const index = cellIndex(world, to.x, to.y);
  const target = world.machines[index] ?? null;
  const move = (token: MusicNoteToken): void => {
    events.push({ type: "MOVE", fromX: from.x, fromY: from.y, toX: to.x, toY: to.y, token });
  };

  if (target?.kind === "collector") {
    return (token) => {
      move(token);
      scoreCollect(world, target, token, tick, events);
    };
  }
  if (target?.kind === "merger") {
    // Un Accord prêt à sortir libère d'abord le Fusionneur.
    if (world.items[index]) ctx.resolve(index);
    const side = mergerEntry(world, index, target, exit);
    if (!side) return null;
    return (token) => {
      move(token);
      feedMerger(world, index, target, side, token, tick, events);
    };
  }
  if (!accepts(target, exit, probe)) return null;
  if (world.items[index]) ctx.resolve(index);
  if (world.items[index]) return null;
  return (token) => {
    world.items[index] = { token, enteredAt: tick, transposedAt: null };
    move(token);
  };
}
