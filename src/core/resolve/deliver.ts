import type { GameEvent } from "../events";
import { cellIndex, neighbor, type Direction, type Vec2 } from "../grid";
import { accepts } from "../machines";
import { isSheet, type ItemToken } from "../types";
import type { World } from "../world";
import { planAssemblerFeed } from "./assembler";
import { feedMerger, mergerEntry } from "./merger";
import { planPrinterFeed } from "./printer";
import { receive, receiverAccepts } from "./receiver";

/** Livraison vérifiée vers une case voisine, à exécuter (avec la particule finale) ou à abandonner. */
export type Delivery = (token: ItemToken) => void;

/** Contexte d'un tick de déplacements : `resolve` fait d'abord avancer l'occupant d'une case. */
export interface MoveContext {
  readonly world: World;
  readonly tick: number;
  readonly events: GameEvent[];
  readonly resolve: (index: number) => void;
}

/**
 * Prépare l'entrée d'une particule dans la case `to`, en allant vers `exit`. Renvoie null si la case ne
 * peut pas la recevoir ce tick ; rien n'est modifié tant que la livraison n'est pas exécutée (sauf
 * l'occupant de la case visée, résolu en premier). `probe` sert aux vérifications (accepte-t-on un
 * Accord, une Mesure ?) ; la particule livrée est de même nature.
 */
export function planFeed(ctx: MoveContext, to: Vec2, exit: Direction, probe: ItemToken): Delivery | null {
  const { world, tick, events } = ctx;
  const index = cellIndex(world, to.x, to.y);
  const target = world.machines[index] ?? null;

  if (target?.kind === "collector") {
    return receiverAccepts(world, probe) ? (token) => receive(world, to, token, events) : null;
  }
  if (target?.kind === "printer") return planPrinterFeed(ctx, target, to, exit, probe);
  if (target?.kind === "assembler") return planAssemblerFeed(ctx, index, target, exit, probe);
  if (target?.kind === "merger") {
    if (isSheet(probe)) return null;
    // Un Accord prêt à sortir libère d'abord le Fusionneur.
    if (world.items[index]) ctx.resolve(index);
    const side = mergerEntry(world, index, target, exit);
    if (!side) return null;
    return (token) => {
      if (!isSheet(token)) feedMerger(world, index, target, side, token, tick, events);
    };
  }
  if (!accepts(target, exit, probe)) return null;
  if (world.items[index]) ctx.resolve(index);
  if (world.items[index]) return null;
  return (token) => {
    world.items[index] = { token, enteredAt: tick, transposedAt: null };
  };
}

/** Prépare le passage d'une particule de `from` vers sa voisine dans la direction `exit` (MOVE, puis son entrée). */
export function planDelivery(ctx: MoveContext, from: Vec2, exit: Direction, probe: ItemToken): Delivery | null {
  const to = neighbor(ctx.world, from.x, from.y, exit);
  const feed = to && planFeed(ctx, to, exit, probe);
  if (!feed) return null;
  return (token) => {
    ctx.events.push({ type: "MOVE", fromX: from.x, fromY: from.y, toX: to.x, toY: to.y, token });
    feed(token);
  };
}
