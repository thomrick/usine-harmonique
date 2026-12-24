import { PRINTER_STACK_MAX } from "../config/timing";
import { cellAt, cellIndex, type Direction, type Vec2 } from "../grid";
import { printBar, printerAccepts, printerFront, printerSlotAt, type PrinterMachine } from "../printer";
import { isBar, type ItemToken } from "../types";
import type { ItemSlot } from "../world";
import { planDelivery, type Delivery, type MoveContext } from "./deliver";

/**
 * Prépare l'entrée de `probe` dans la case `to` de l'Imprimeur, ou null si elle n'y a pas sa place.
 * - Une Note rejoint la pile de l'emplacement (STOCK), en attendant la prochaine Mesure.
 * - Une Mesure est imprimée dès sa réception avec les Notes disponibles (PRINT).
 */
export function planPrinterFeed(ctx: MoveContext, printer: PrinterMachine, to: Vec2, exit: Direction, probe: ItemToken): Delivery | null {
  const { world, tick, events } = ctx;
  const slot = printerSlotAt(printer, to.x, to.y);
  if (!printerAccepts(printer, slot, exit, probe)) return null;
  const stock = printer.stocks[slot];
  if (!isBar(probe)) {
    if (!stock || stock.length >= PRINTER_STACK_MAX) return null;
    return (token) => {
      if (isBar(token)) return;
      stock.push(token);
      events.push({ type: "STOCK", x: to.x, y: to.y, token });
    };
  }
  const index = cellIndex(world, to.x, to.y);
  if (world.items[index]) ctx.resolve(index);
  if (world.items[index]) return null;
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
  } else {
    if (world.items[frontIndex]) ctx.resolve(frontIndex);
    if (!world.items[frontIndex]) {
      world.items[index] = null;
      world.items[frontIndex] = { token, enteredAt: tick, transposedAt: null };
      events.push({ type: "MOVE", fromX: from.x, fromY: from.y, toX: front.x, toY: front.y, token });
      return;
    }
  }
  events.push({ type: "BLOCKED", x: from.x, y: from.y, token });
}
