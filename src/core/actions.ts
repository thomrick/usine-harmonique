import { GATE_STEPS, nextCadence, nextOffset } from "./config/timing";
import { cellIndex, inBounds, rotateClockwise, type Direction } from "./grid";
import { hubSlotAt, isHubCell } from "./hub";
import { createCarrier, type Machine, type PlaceableKind } from "./machines";
import { fail, ok, type Result } from "./result";
import type { MusicNoteToken } from "./types";
import { availableTools, createSource, depositAt, machineAt, type World } from "./world";

/**
 * Case interdite au joueur : le bloc central et ses emplacements de Collecteur
 * (les verrouillés restent libres pour les Collecteurs à venir) ; une Source exige un gisement.
 */
function checkSpot(world: World, kind: PlaceableKind, x: number, y: number): Result<true> {
  if (world.hub && isHubCell(world.hub, x, y)) return fail("hub-reserved");
  if (world.hub && hubSlotAt(world.hub, x, y)) {
    return fail(machineAt(world, x, y) ? "collector-fixed" : "collector-slot-locked");
  }
  if (kind === "source" && !depositAt(world, x, y)) return fail("source-needs-deposit");
  return ok(true);
}

function createMachine(world: World, kind: PlaceableKind, x: number, y: number, dir: Direction): Machine {
  switch (kind) {
    case "source": {
      const deposit = depositAt(world, x, y);
      return createSource({ x, y, dir, shape: deposit?.shape ?? "circle", degree: deposit?.degree ?? 0, octaveOffset: deposit?.octaveOffset ?? 0 });
    }
    default:
      return createCarrier(kind, x, y, dir);
  }
}

export function placeMachine(world: World, kind: PlaceableKind, x: number, y: number, dir: Direction): Result<Machine> {
  if (!inBounds(world, x, y)) return fail("out-of-grid", { x, y });
  if (!availableTools(world).includes(kind)) return fail("machine-unavailable", { kind });
  const spot = checkSpot(world, kind, x, y);
  if (!spot.ok) return spot;
  if (machineAt(world, x, y)) return fail("cell-occupied", { x, y });
  const machine = createMachine(world, kind, x, y, dir);
  world.machines[cellIndex(world, x, y)] = machine;
  world.version += 1;
  return ok(machine);
}

export function setMachineDirection(world: World, x: number, y: number, dir: Direction): Result<Direction> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail("no-machine", { x, y });
  if (machine.kind === "collector") return fail("collector-fixed");
  if (machine.dir !== dir) {
    machine.dir = dir;
    world.version += 1;
  }
  return ok(dir);
}

export function rotateMachine(world: World, x: number, y: number): Result<Direction> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail("no-machine", { x, y });
  if (machine.kind === "collector") return fail("collector-fixed");
  return setMachineDirection(world, x, y, rotateClockwise(machine.dir));
}

/** Passe une Source à la cadence suivante (noire, croche, blanche, ronde) ; un décalage trop grand revient à 0. */
export function cycleSourceCadence(world: World, x: number, y: number): Result<number> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail("no-machine", { x, y });
  if (machine.kind !== "source") return fail("cadence-source-only");
  machine.interval = nextCadence(machine.interval);
  if (machine.offset >= machine.interval) machine.offset = 0;
  world.version += 1;
  return ok(machine.interval);
}

/** Décale les émissions d'une Source d'une croche de plus dans sa cadence (en revenant à 0). */
export function cycleSourceOffset(world: World, x: number, y: number): Result<number> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail("no-machine", { x, y });
  if (machine.kind !== "source") return fail("offset-source-only");
  machine.offset = nextOffset(machine.offset, machine.interval);
  world.version += 1;
  return ok(machine.offset);
}

/** Ouvre ou ferme la case `step` (0 à 63) du séquenceur de la Porte en (x, y). */
export function setGateStep(world: World, x: number, y: number, step: number, open: boolean): Result<boolean> {
  const machine = machineAt(world, x, y);
  if (machine?.kind !== "gate") return fail("no-gate", { x, y });
  if (!Number.isInteger(step) || step < 0 || step >= GATE_STEPS) return fail("step-out-of-range", { step });
  if (machine.steps[step] !== open) {
    machine.steps[step] = open;
    world.version += 1;
  }
  return ok(open);
}

/** Supprime une machine du joueur ; les particules qu'elle portait sont détruites et renvoyées. */
export function removeMachine(
  world: World,
  x: number,
  y: number,
): Result<{ readonly removedTokens: readonly MusicNoteToken[] }> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail("no-machine", { x, y });
  if (machine.kind === "collector") return fail("collector-fixed");
  const index = cellIndex(world, x, y);
  const waiting = machine.kind === "merger" ? [machine.waiting.LEFT?.token, machine.waiting.RIGHT?.token] : [];
  const removedTokens = [world.items[index]?.token, ...waiting].filter(
    (token): token is MusicNoteToken => token !== undefined,
  );
  world.machines[index] = null;
  world.items[index] = null;
  world.version += 1;
  return ok({ removedTokens });
}
