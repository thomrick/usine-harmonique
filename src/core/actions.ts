import { cellIndex, inBounds, rotateClockwise, type Direction } from "./grid";
import { createCarrier, isCarrier, type CarrierMachine, type PlaceableKind } from "./machines";
import { fail, ok, type Result } from "./result";
import type { MusicNoteToken } from "./types";
import { machineAt, type World } from "./world";

const KIND_LABEL: Readonly<Record<PlaceableKind, string>> = {
  belt: "Tapis",
  transposer: "Transpositeur",
  splitter: "Diviseur",
  merger: "Fusionneur",
  looper: "Boucleur",
};

export function placeMachine(
  world: World,
  kind: PlaceableKind,
  x: number,
  y: number,
  dir: Direction,
): Result<CarrierMachine> {
  if (!inBounds(world, x, y)) return fail(`Case (${x}, ${y}) hors de la grille`);
  if (!world.tools.includes(kind)) return fail(`${KIND_LABEL[kind]} indisponible dans ce niveau`);
  if (machineAt(world, x, y)) return fail(`Case (${x}, ${y}) déjà occupée`);
  const machine = createCarrier(kind, x, y, dir);
  world.machines[cellIndex(world, x, y)] = machine;
  world.version += 1;
  return ok(machine);
}

function editableAt(world: World, x: number, y: number): Result<CarrierMachine> {
  const machine = machineAt(world, x, y);
  if (!machine) return fail(`Aucune machine en (${x}, ${y})`);
  if (!isCarrier(machine)) return fail("Les sources et collecteurs sont fixes");
  return ok(machine);
}

export function setMachineDirection(world: World, x: number, y: number, dir: Direction): Result<Direction> {
  const found = editableAt(world, x, y);
  if (!found.ok) return found;
  if (found.value.dir !== dir) {
    found.value.dir = dir;
    world.version += 1;
  }
  return ok(dir);
}

export function rotateMachine(world: World, x: number, y: number): Result<Direction> {
  const found = editableAt(world, x, y);
  if (!found.ok) return found;
  return setMachineDirection(world, x, y, rotateClockwise(found.value.dir));
}

/** Supprime une machine du joueur ; les particules qu'elle portait sont détruites et renvoyées. */
export function removeMachine(
  world: World,
  x: number,
  y: number,
): Result<{ readonly removedTokens: readonly MusicNoteToken[] }> {
  const found = editableAt(world, x, y);
  if (!found.ok) return found;
  const index = cellIndex(world, x, y);
  const machine = found.value;
  const waiting = machine.kind === "merger" ? [machine.waiting.LEFT?.token, machine.waiting.RIGHT?.token] : [];
  const removedTokens = [world.items[index]?.token, ...waiting].filter(
    (token): token is MusicNoteToken => token !== undefined,
  );
  world.machines[index] = null;
  world.items[index] = null;
  world.version += 1;
  return ok({ removedTokens });
}
