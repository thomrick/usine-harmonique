import { cellAt } from "../grid";
import { echoDirection, type LooperMachine } from "../machines";
import { createTokenId, type ItemSlot } from "../world";
import { planDelivery, type MoveContext } from "./deliver";

/**
 * Boucleur, au tick qui suit l'entrée : l'originale sort par l'avant et, tant que
 * `echo + 1 < loopCycles`, une copie (nouvel id, `echo + 1`) sort par la droite → ECHO.
 * Sorties atomiques : si l'une des sorties nécessaires est occupée, rien ne sort (BLOCKED).
 */
export function resolveLooper(ctx: MoveContext, index: number, looper: LooperMachine, slot: ItemSlot): void {
  const { world, events } = ctx;
  const from = cellAt(world, index);
  const echo = slot.token.echo ?? 0;
  const needsCopy = echo + 1 < world.loopCycles;

  const forward = planDelivery(ctx, from, looper.dir, slot.token);
  const side = forward && needsCopy ? planDelivery(ctx, from, echoDirection(looper.dir), slot.token) : null;
  if (!forward || (needsCopy && !side)) {
    events.push({ type: "BLOCKED", x: from.x, y: from.y, token: slot.token });
    return;
  }

  world.items[index] = null;
  forward(slot.token);
  if (side) {
    const copy = { ...slot.token, id: createTokenId(world), echo: echo + 1 };
    events.push({ type: "ECHO", x: from.x, y: from.y, token: copy });
    side(copy);
  }
}
