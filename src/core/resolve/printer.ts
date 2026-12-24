import { cellAt, cellIndex, type Direction, type Vec2 } from "../grid";
import { printBar, printerAccepts, printerFront, printerSlotAt, type PrinterMachine } from "../printer";
import { isBar, isSheet, type ItemToken } from "../types";
import type { ItemSlot } from "../world";
import { planDelivery, type Delivery, type MoveContext } from "./deliver";

/**
 * Prépare l'entrée de `probe` dans la case `to` de l'Imprimeur, ou null si elle n'y a pas sa place.
 * - Une Note occupe l'emplacement (STOCK), s'il est vide, en attendant la prochaine Mesure.
 * - Une Mesure déjà passée dans un Imprimeur, même sans Notes, est refusée : elle reste bloquée devant la machine.
 * - Une Mesure neuve est imprimée dès sa réception avec les Notes disponibles (PRINT) ; une seule à la fois dans la
 *   machine : si la précédente n'a pas pu sortir, elle attend sur le tapis.
 */
export function planPrinterFeed(ctx: MoveContext, printer: PrinterMachine, to: Vec2, exit: Direction, probe: ItemToken): Delivery | null {
  const { world, tick, events } = ctx;
  const slot = printerSlotAt(printer, to.x, to.y);
  if (!printerAccepts(printer, slot, exit, probe)) return null;
  if (!isSheet(probe)) {
    if (printer.notes[slot]) return null;
    return (token) => {
      if (isSheet(token)) return;
      printer.notes[slot] = token;
      events.push({ type: "STOCK", x: to.x, y: to.y, token });
    };
  }
  const index = cellIndex(world, to.x, to.y);
  const front = printerFront(printer);
  const inside = [cellIndex(world, front.x, front.y), index];
  for (const cell of inside) if (world.items[cell]) ctx.resolve(cell);
  if (inside.some((cell) => world.items[cell])) return null;
  return (token) => {
    if (!isBar(token)) return;
    const printed = printBar(printer, token);
    world.items[index] = { token: printed, enteredAt: tick, transposedAt: null };
    events.push({ type: "PRINT", x: printer.x, y: printer.y, token: printed });
  };
}

/** Une Mesure traverse l'Imprimeur : imprimée à l'arrière, elle passe à l'avant au tick suivant, puis sort. */
export function resolvePrinter(ctx: MoveContext, index: number, printer: PrinterMachine, slot: ItemSlot): void {
  const { world, tick, events } = ctx;
  if (tick <= slot.enteredAt) return;
  const from = cellAt(world, index);
  const { token } = slot;
  const front = printerFront(printer);
  const frontIndex = cellIndex(world, front.x, front.y);
  if (index === frontIndex) {
    const delivery = planDelivery(ctx, from, printer.dir, token);
    if (delivery) {
      world.items[index] = null;
      return delivery(token);
    }
  } else if (!world.items[frontIndex]) {
    world.items[index] = null;
    world.items[frontIndex] = { token, enteredAt: tick, transposedAt: null };
    events.push({ type: "MOVE", fromX: from.x, fromY: from.y, toX: front.x, toY: front.y, token });
    return;
  }
  events.push({ type: "BLOCKED", x: from.x, y: from.y, token });
}
