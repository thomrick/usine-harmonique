import { directionVector, opposite, type Direction, type Vec2 } from "./grid";
import { BAR_SLOTS, isBar, type BarToken, type ItemToken, type MusicNoteToken } from "./types";

/**
 * Imprimeur : une machine de 8 × 1 cases, allongée dans le sens `dir` depuis (x, y), sa case arrière.
 * La Mesure entre par l'arrière et sort par l'avant ; chaque case est l'emplacement de Notes en regard
 * de la case de même rang de la Mesure, et reçoit ses Notes par l'un ou l'autre de ses longs côtés.
 */
export interface PrinterMachine {
  readonly kind: "printer";
  readonly x: number;
  readonly y: number;
  dir: Direction;
  /** Note prête dans chaque emplacement (null : vide) ; les suivantes attendent sur leur tapis. */
  readonly notes: (MusicNoteToken | null)[];
}

/** Longueur d'un Imprimeur : un emplacement par case de Mesure. */
export const PRINTER_LENGTH = BAR_SLOTS;

export const createPrinter = (x: number, y: number, dir: Direction): PrinterMachine => ({
  kind: "printer",
  x,
  y,
  dir,
  notes: Array.from({ length: PRINTER_LENGTH }, () => null),
});

/** Cases d'un Imprimeur posé en (x, y), de l'emplacement 1 (l'arrière) à l'emplacement 8 (l'avant). */
export function printerCells(x: number, y: number, dir: Direction): Vec2[] {
  const v = directionVector(dir);
  return Array.from({ length: PRINTER_LENGTH }, (_, i) => ({ x: x + v.x * i, y: y + v.y * i }));
}

/** Rang (0 à 7) de la case (x, y) d'un Imprimeur. */
export const printerSlotAt = (printer: PrinterMachine, x: number, y: number): number =>
  Math.abs(x - printer.x) + Math.abs(y - printer.y);

/** Case avant d'un Imprimeur, par où sortent les Mesures. */
export function printerFront(printer: PrinterMachine): Vec2 {
  const v = directionVector(printer.dir);
  return { x: printer.x + v.x * (PRINTER_LENGTH - 1), y: printer.y + v.y * (PRINTER_LENGTH - 1) };
}

/** La case de rang `slot` accepte-t-elle `token`, qui arrive en allant vers `moveDir` ? (Place disponible non vérifiée.) */
export function printerAccepts(printer: PrinterMachine, slot: number, moveDir: Direction, token: ItemToken): boolean {
  if (isBar(token)) return slot === 0 && moveDir === printer.dir;
  return moveDir !== printer.dir && moveDir !== opposite(printer.dir);
}

/**
 * Imprime sur la Mesure la Note prête de chaque emplacement ; un emplacement vide laisse la case telle
 * quelle. Une case déjà imprimée (second passage) garde sa Note, et l'emplacement la sienne.
 */
export function printBar(printer: PrinterMachine, bar: BarToken): BarToken {
  const slots = bar.slots.map((printed, i) => {
    const note = printer.notes[i] ?? null;
    if (printed || !note) return printed;
    printer.notes[i] = null;
    return note;
  });
  return { ...bar, slots };
}
