import { nextCadence } from "./config/timing";
import { cellIndex, inBounds, rotateClockwise, type Direction } from "./grid";
import { hubSlotAt, isHubCell } from "./hub";
import { createCarrier, type Machine, type PlaceableKind } from "./machines";
import { fail, ok, type Result } from "./result";
import type { MusicNoteToken } from "./types";
import { availableTools, createSource, depositAt, machineAt, type World } from "./world";

const COLLECTOR_FIXED = "Les Collecteurs sont attachés au bloc central";

export const KIND_LABEL: Readonly<Record<PlaceableKind, string>> = {
  source: "Source",
  belt: "Tapis",
  transposer: "Transpositeur",
  splitter: "Diviseur",
  merger: "Fusionneur",
  looper: "Boucleur",
};

/**
 * Case interdite au joueur : le bloc central et ses emplacements de Collecteur
 * (les verrouillés restent libres pour les Collecteurs à venir) ; une Source exige un gisement.
 */
function checkSpot(world: World, kind: PlaceableKind, x: number, y: number): Result<true> {
  if (world.hub && isHubCell(world.hub, x, y)) return fail("Le bloc central est réservé");
  if (world.hub && hubSlotAt(world.hub, x, y)) {
    return fail(machineAt(world, x, y) ? COLLECTOR_FIXED : "Emplacement de Collecteur verrouillé");
  }
  if (kind === "source" && !depositAt(world, x, y)) return fail("Une Source se pose sur un gisement de formes");
  return ok(true);
}

function createMachine(world: World, kind: PlaceableKind, x: number, y: number, dir: Direction): Machine {
  switch (kind) {
    case "source":
      return createSource({ x, y, dir, shape: depositAt(world, x, y) ?? "circle" });
    default:
      return createCarrier(kind, x, y, dir);
  }
}

export function placeMachine(world: World, kind: PlaceableKind, x: number, y: number, dir: Direction): Result<Machine> {
  if (!inBounds(world, x, y)) return fail(`Case (${x}, ${y}) hors de la grille`);
  if (!availableTools(world).includes(kind)) return fail(`${KIND_LABEL[kind]} indisponible dans ce niveau`);
  const spot = checkSpot(world, kind, x, y);
  if (!spot.ok) return spot;
  if (machineAt(world, x, y)) return fail(`Case (${x}, ${y}) déjà occupée`);
  const machine = createMachine(world, kind, x, y, dir);
  world.machines[cellIndex(world, x, y)] = machine;
  world.version += 1;
  return ok(machine);
}

export function setMachineDirection(world: World, x: number, y: number, dir: Direction): Result<Direction> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail(`Aucune machine en (${x}, ${y})`);
  if (machine.kind === "collector") return fail(COLLECTOR_FIXED);
  if (machine.dir !== dir) {
    machine.dir = dir;
    world.version += 1;
  }
  return ok(dir);
}

export function rotateMachine(world: World, x: number, y: number): Result<Direction> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail(`Aucune machine en (${x}, ${y})`);
  if (machine.kind === "collector") return fail(COLLECTOR_FIXED);
  return setMachineDirection(world, x, y, rotateClockwise(machine.dir));
}

/** Passe une Source à la cadence suivante (une particule à chaque temps ↔ un temps sur deux). */
export function cycleSourceCadence(world: World, x: number, y: number): Result<number> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail(`Aucune machine en (${x}, ${y})`);
  if (machine.kind !== "source") return fail("Seule une Source a une cadence");
  machine.interval = nextCadence(machine.interval);
  world.version += 1;
  return ok(machine.interval);
}

/** Supprime une machine du joueur ; les particules qu'elle portait sont détruites et renvoyées. */
export function removeMachine(
  world: World,
  x: number,
  y: number,
): Result<{ readonly removedTokens: readonly MusicNoteToken[] }> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail(`Aucune machine en (${x}, ${y})`);
  if (machine.kind === "collector") return fail(COLLECTOR_FIXED);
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
