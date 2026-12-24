import { cellIndex, inBounds, rotateClockwise, type Direction } from "./grid";
import { hubSlotAt, isHubCell } from "./hub";
import { createCarrier, type Machine, type PlaceableKind } from "./machines";
import { createPrinter, printerFront, type PrinterMachine } from "./printer";
import { fail, ok, type Result } from "./result";
import type { ItemToken } from "./types";
import { availableTools, createSource, depositAt, footprint, machineAt, machineCells, occupy, vacate, type World } from "./world";

/**
 * Une case peut-elle recevoir une machine `kind` ? Interdits : hors grille, le bloc central et ses
 * emplacements (entrées ou verrouillés), une case occupée (sauf par `self`, la machine qu'on tourne) ; une Source exige un gisement.
 */
function checkCell(world: World, kind: PlaceableKind, x: number, y: number, self: Machine | null = null): Result<true> {
  if (!inBounds(world, x, y)) return fail("out-of-grid", { x, y });
  if (world.hub && isHubCell(world.hub, x, y)) return fail("hub-reserved");
  const slot = world.hub && hubSlotAt(world.hub, x, y);
  if (slot) return fail(slot.open ? "collector-fixed" : "collector-slot-locked");
  if (kind === "source" && !depositAt(world, x, y)) return fail("source-needs-deposit");
  const machine = machineAt(world, x, y);
  if (machine && machine !== self) return fail("cell-occupied", { x, y });
  return ok(true);
}

/** Toutes les cases de la machine `kind` posée en (x, y) vers `dir` sont-elles utilisables ? */
export function checkSpot(world: World, kind: PlaceableKind, x: number, y: number, dir: Direction, self: Machine | null = null): Result<true> {
  for (const cell of footprint(kind, x, y, dir)) {
    const checked = checkCell(world, kind, cell.x, cell.y, self);
    if (!checked.ok) return checked;
  }
  return ok(true);
}

/** Crée une machine posable dans son état initial (null : Source hors gisement). */
export function createMachine(world: World, kind: PlaceableKind, x: number, y: number, dir: Direction): Machine | null {
  if (kind === "printer") return createPrinter(x, y, dir);
  if (kind !== "source") return createCarrier(kind, x, y, dir);
  const deposit = depositAt(world, x, y);
  return deposit && createSource({ x, y, dir, ...deposit });
}

export function placeMachine(world: World, kind: PlaceableKind, x: number, y: number, dir: Direction): Result<Machine> {
  if (!inBounds(world, x, y)) return fail("out-of-grid", { x, y });
  if (!availableTools(world).includes(kind)) return fail("machine-unavailable", { kind });
  const spot = checkSpot(world, kind, x, y, dir);
  if (!spot.ok) return spot;
  const machine = createMachine(world, kind, x, y, dir);
  if (!machine) return fail("source-needs-deposit");
  occupy(world, machine);
  world.version += 1;
  return ok(machine);
}

/** Oriente une machine ; un Imprimeur pivote autour de sa case arrière, si ses nouvelles cases sont libres. */
export function setMachineDirection(world: World, x: number, y: number, dir: Direction): Result<Direction> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail("no-machine", { x, y });
  if (machine.kind === "collector") return fail("collector-fixed");
  if (machine.dir === dir) return ok(dir);
  if (machine.kind === "printer") {
    const spot = checkSpot(world, "printer", machine.x, machine.y, dir, machine);
    if (!spot.ok) return spot;
    turnPrinter(world, machine, dir);
  } else {
    machine.dir = dir;
  }
  world.version += 1;
  return ok(dir);
}

/** Pivote un Imprimeur, avec la Mesure prête à sortir par l'avant. */
function turnPrinter(world: World, printer: PrinterMachine, dir: Direction): void {
  const before = printerFront(printer);
  const from = cellIndex(world, before.x, before.y);
  const leaving = world.items[from] ?? null;
  vacate(world, printer);
  world.items[from] = null;
  printer.dir = dir;
  occupy(world, printer);
  const after = printerFront(printer);
  world.items[cellIndex(world, after.x, after.y)] = leaving;
}

export function rotateMachine(world: World, x: number, y: number): Result<Direction> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail("no-machine", { x, y });
  if (machine.kind === "collector") return fail("collector-fixed");
  return setMachineDirection(world, x, y, rotateClockwise(machine.dir));
}

/** Supprime une machine du joueur ; les particules qu'elle portait sont détruites et renvoyées. */
export function removeMachine(
  world: World,
  x: number,
  y: number,
): Result<{ readonly removedTokens: readonly ItemToken[] }> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail("no-machine", { x, y });
  if (machine.kind === "collector") return fail("collector-fixed");
  const removedTokens: ItemToken[] = [];
  for (const cell of machineCells(machine)) {
    const index = cellIndex(world, cell.x, cell.y);
    const item = world.items[index];
    if (item) removedTokens.push(item.token);
    world.items[index] = null;
  }
  if (machine.kind === "merger") {
    for (const waiting of [machine.waiting.LEFT, machine.waiting.RIGHT]) if (waiting) removedTokens.push(waiting.token);
  }
  if (machine.kind === "assembler") {
    for (const waiting of [machine.waiting.LEFT, machine.waiting.RIGHT]) if (waiting) removedTokens.push(waiting);
  }
  vacate(world, machine);
  world.version += 1;
  return ok({ removedTokens });
}
