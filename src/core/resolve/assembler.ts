import type { Direction } from "../grid";
import { mergerInputSide, otherSide, type AssemblerMachine, type SplitSide } from "../machines";
import { isBar, type BarToken, type ItemToken, type StaveToken } from "../types";
import { createTokenId } from "../world";
import type { Delivery, MoveContext } from "./deliver";

/**
 * Prépare l'entrée de `probe` dans l'Assembleur de la case `index`, ou null. Seules des Mesures entrent,
 * par les côtés gauche et droit, une à la fois par côté. La première attend sa partenaire sans limite de
 * temps ; à l'arrivée de la seconde, une Portée occupe la case (ASSEMBLE) et sort au tick suivant. Tant
 * que la Portée n'a pas pu sortir, plus rien n'entre.
 */
export function planAssemblerFeed(ctx: MoveContext, index: number, assembler: AssemblerMachine, exit: Direction, probe: ItemToken): Delivery | null {
  const { world, tick, events } = ctx;
  if (!isBar(probe)) return null;
  if (world.items[index]) ctx.resolve(index);
  const side = mergerInputSide(assembler.dir, exit);
  if (!side || assembler.waiting[side] || world.items[index]) return null;
  return (token) => {
    if (!isBar(token)) return;
    const partner = assembler.waiting[otherSide(side)];
    if (!partner) {
      assembler.waiting[side] = token;
      return;
    }
    assembler.waiting[otherSide(side)] = null;
    const bars = stack(side, token, partner);
    const stave: StaveToken = { id: createTokenId(world), bars };
    world.items[index] = { token: stave, enteredAt: tick, transposedAt: null };
    events.push({ type: "ASSEMBLE", x: assembler.x, y: assembler.y, token: stave });
  };
}

/** Mesures de la Portée, de haut en bas : celle du côté gauche, puis celle du côté droit. */
const stack = (side: SplitSide, token: BarToken, partner: BarToken): readonly BarToken[] =>
  side === "LEFT" ? [token, partner] : [partner, token];
