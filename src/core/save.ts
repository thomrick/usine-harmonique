import { cellIndex, DIRECTIONS, inBounds, type Direction } from "./grid";
import { hubSlotAt, isHubCell } from "./hub";
import { createCarrier, type Machine, type PlaceableKind } from "./machines";
import { fail, ok, type Result } from "./result";
import { attachCollectors, createSource, depositAt, machineAt, type World } from "./world";

/** Version du format : à incrémenter si la structure change. */
export const SAVE_VERSION = 1;

export interface SavedMachine {
  readonly kind: PlaceableKind;
  readonly x: number;
  readonly y: number;
  readonly dir: Direction;
}

/**
 * Sauvegarde d'une partie, au format JSON. On garde ce que le joueur a construit et gagné :
 * machines posées, niveau en cours (par id, pour survivre aux changements de la liste),
 * progression et emplacements ouverts. Les particules en circulation ne sont pas gardées :
 * l'usine les régénère en quelques temps. Les Collecteurs se déduisent des emplacements ouverts.
 */
export interface SaveData {
  readonly version: typeof SAVE_VERSION;
  /** Niveau en cours ; null une fois tous les niveaux terminés. */
  readonly levelId: string | null;
  readonly progress: number;
  readonly openSlotsPerSide: number;
  readonly machines: readonly SavedMachine[];
}

const PLACEABLE: readonly PlaceableKind[] = ["source", "belt", "transposer", "splitter", "merger", "looper"];

export function serializeWorld(world: World): SaveData {
  const machines: SavedMachine[] = [];
  for (const m of world.machines) {
    if (m && m.kind !== "collector") machines.push({ kind: m.kind, x: m.x, y: m.y, dir: m.dir });
  }
  return {
    version: SAVE_VERSION,
    levelId: world.levels[world.levelIndex]?.id ?? null,
    progress: world.progress,
    openSlotsPerSide: world.openSlotsPerSide,
    machines,
  };
}

/** Rapport de chargement : machines de la sauvegarde qui n'ont pas pu être reposées. */
export interface RestoreReport {
  readonly placed: number;
  readonly skipped: number;
}

/**
 * Recharge une sauvegarde (JSON déjà parsé, non vérifié) dans un monde neuf.
 * Une structure invalide est refusée en bloc ; une machine qui n'a plus sa place
 * (hors carte, sur le bloc, Source hors gisement, case occupée) est ignorée et comptée.
 */
export function restoreWorld(world: World, data: unknown): Result<RestoreReport> {
  const save = parseSave(data);
  if (!save.ok) return save;
  const { levelId, progress, openSlotsPerSide, machines } = save.value;

  const levelIndex = levelId === null ? world.levels.length : world.levels.findIndex((l) => l.id === levelId);
  if (levelIndex >= 0) {
    world.levelIndex = levelIndex;
    world.progress = Math.min(progress, world.levels[levelIndex]?.target ?? 0);
  }
  if (world.hub) {
    world.openSlotsPerSide = Math.min(world.hub.size, Math.max(world.openSlotsPerSide, openSlotsPerSide));
    attachCollectors(world);
  }

  let placed = 0;
  for (const saved of machines) {
    const machine = rebuild(world, saved);
    if (!machine) continue;
    world.machines[cellIndex(world, saved.x, saved.y)] = machine;
    placed += 1;
  }
  world.version += 1;
  return ok({ placed, skipped: machines.length - placed });
}

/** Machine reconstruite dans son état initial, ou null si sa case ne l'accepte plus. */
function rebuild(world: World, { kind, x, y, dir }: SavedMachine): Machine | null {
  if (!inBounds(world, x, y) || machineAt(world, x, y)) return null;
  if (world.hub && (isHubCell(world.hub, x, y) || hubSlotAt(world.hub, x, y))) return null;
  if (kind !== "source") return createCarrier(kind, x, y, dir);
  const shape = depositAt(world, x, y);
  return shape ? createSource({ x, y, dir, shape }) : null;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

function parseMachine(value: unknown): SavedMachine | null {
  if (!isRecord(value)) return null;
  const { kind, x, y, dir } = value;
  if (!PLACEABLE.some((k) => k === kind) || !DIRECTIONS.some((d) => d === dir)) return null;
  if (!Number.isInteger(x) || !Number.isInteger(y)) return null;
  return { kind: kind as PlaceableKind, x: x as number, y: y as number, dir: dir as Direction };
}

/** Vérifie la structure d'une sauvegarde lue depuis le stockage. */
export function parseSave(data: unknown): Result<SaveData> {
  if (!isRecord(data)) return fail("Sauvegarde illisible");
  if (data.version !== SAVE_VERSION) return fail(`Version de sauvegarde inconnue : ${String(data.version)}`);
  const { levelId, progress, openSlotsPerSide, machines } = data;
  if (levelId !== null && typeof levelId !== "string") return fail("Sauvegarde invalide : niveau");
  if (!isCount(progress) || !isCount(openSlotsPerSide)) return fail("Sauvegarde invalide : progression");
  if (!Array.isArray(machines)) return fail("Sauvegarde invalide : machines");
  const parsed = machines.map(parseMachine);
  if (parsed.some((m) => m === null)) return fail("Sauvegarde invalide : machine");
  return ok({
    version: SAVE_VERSION,
    levelId,
    progress,
    openSlotsPerSide,
    machines: parsed.filter((m): m is SavedMachine => m !== null),
  });
}
