import { cellIndex, inBounds, rotateClockwise, type Direction } from "./grid";
import { hubSlotAt, isHubCell, isSlotOpen } from "./hub";
import { createCarrier, type Machine, type PlaceableKind } from "./machines";
import { fail, ok, type Result } from "./result";
import type { MusicNoteToken } from "./types";
import { availableTools, createSource, depositAt, machineAt, type World } from "./world";

export const KIND_LABEL: Readonly<Record<PlaceableKind, string>> = {
  source: "Source",
  collector: "Collecteur",
  belt: "Tapis",
  transposer: "Transpositeur",
  splitter: "Diviseur",
  merger: "Fusionneur",
  looper: "Boucleur",
};

/** Règle propre à une machine : la Source sur un gisement, le Collecteur sur un emplacement ouvert. */
function checkSpot(world: World, kind: PlaceableKind, x: number, y: number): Result<true> {
  if (kind === "source" && !depositAt(world, x, y)) return fail("Une Source se pose sur un gisement de formes");
  if (kind !== "collector") return ok(true);
  const slot = world.hub ? hubSlotAt(world.hub, x, y) : null;
  if (!world.hub || !slot) return fail("Un Collecteur s'accroche au bloc central");
  if (!isSlotOpen(world.hub, world.openSlotsPerSide, slot)) return fail("Emplacement de Collecteur verrouillé");
  return ok(true);
}

function createMachine(world: World, kind: PlaceableKind, x: number, y: number, dir: Direction): Machine {
  switch (kind) {
    case "source":
      return createSource({ x, y, dir, shape: depositAt(world, x, y) ?? "circle" });
    case "collector":
      return { kind, x, y };
    default:
      return createCarrier(kind, x, y, dir);
  }
}

export function placeMachine(world: World, kind: PlaceableKind, x: number, y: number, dir: Direction): Result<Machine> {
  if (!inBounds(world, x, y)) return fail(`Case (${x}, ${y}) hors de la grille`);
  if (!availableTools(world).includes(kind)) return fail(`${KIND_LABEL[kind]} indisponible dans ce niveau`);
  if (world.hub && isHubCell(world.hub, x, y)) return fail("Le bloc central est réservé");
  if (machineAt(world, x, y)) return fail(`Case (${x}, ${y}) déjà occupée`);
  const spot = checkSpot(world, kind, x, y);
  if (!spot.ok) return spot;
  const machine = createMachine(world, kind, x, y, dir);
  world.machines[cellIndex(world, x, y)] = machine;
  world.version += 1;
  return ok(machine);
}

export function setMachineDirection(world: World, x: number, y: number, dir: Direction): Result<Direction> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail(`Aucune machine en (${x}, ${y})`);
  if (machine.kind === "collector") return fail("Le Collecteur n'a pas d'orientation");
  if (machine.dir !== dir) {
    machine.dir = dir;
    world.version += 1;
  }
  return ok(dir);
}

export function rotateMachine(world: World, x: number, y: number): Result<Direction> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail(`Aucune machine en (${x}, ${y})`);
  if (machine.kind === "collector") return fail("Le Collecteur n'a pas d'orientation");
  return setMachineDirection(world, x, y, rotateClockwise(machine.dir));
}

/** Supprime une machine ; les particules qu'elle portait sont détruites et renvoyées. */
export function removeMachine(
  world: World,
  x: number,
  y: number,
): Result<{ readonly removedTokens: readonly MusicNoteToken[] }> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail(`Aucune machine en (${x}, ${y})`);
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
