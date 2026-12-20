import type { LevelDefinition } from "./config/levels";
import { SOURCE_CADENCES, SOURCE_INTERVAL } from "./config/timing";
import { cellIndex, DIRECTIONS, inBounds, type Direction } from "./grid";
import { hubSlotAt, isHubCell } from "./hub";
import { createCarrier, type Machine, type PlaceableKind } from "./machines";
import { fail, ok, type Result } from "./result";
import { attachCollectors, createSource, depositAt, machineAt, type World } from "./world";

/**
 * Version du format : à incrémenter si la structure change.
 * v1 → v2 : liste des niveaux terminés, pour qu'un niveau ajouté plus tard soit proposé
 * à une partie qui avait fini tous les niveaux de l'époque.
 */
export const SAVE_VERSION = 2;

export interface SavedMachine {
  readonly kind: PlaceableKind;
  readonly x: number;
  readonly y: number;
  readonly dir: Direction;
  /** Cadence d'une Source, en ticks (absente : cadence par défaut). */
  readonly interval?: number;
}

/**
 * Sauvegarde d'une partie, au format JSON. On garde ce que le joueur a construit et gagné :
 * machines posées, niveaux terminés et niveau en cours (par id, pour survivre aux changements
 * de la liste), progression, emplacements ouverts et cadence des Sources (champ optionnel,
 * ajouté sans changer de version : une sauvegarde qui ne l'a pas garde la cadence par défaut). Les particules en circulation ne sont pas gardées :
 * l'usine les régénère en quelques temps. Les Collecteurs se déduisent des emplacements ouverts.
 */
export interface SaveData {
  readonly version: typeof SAVE_VERSION;
  /** Ids des niveaux terminés. */
  readonly completed: readonly string[];
  /** Niveau en cours au moment de la sauvegarde ; null en écoute libre. */
  readonly levelId: string | null;
  /** Progression du niveau `levelId` (total des parts). */
  readonly progress: number;
  /** Détail par part du niveau `levelId` (absent dans les sauvegardes d'avant les parts). */
  readonly counts?: readonly number[];
  readonly openSlotsPerSide: number;
  readonly machines: readonly SavedMachine[];
}

const PLACEABLE: readonly PlaceableKind[] = ["source", "belt", "transposer", "splitter", "merger", "looper"];

export function serializeWorld(world: World): SaveData {
  const machines: SavedMachine[] = [];
  for (const m of world.machines) {
    if (!m || m.kind === "collector") continue;
    const base = { kind: m.kind, x: m.x, y: m.y, dir: m.dir };
    machines.push(m.kind === "source" && m.interval !== SOURCE_INTERVAL ? { ...base, interval: m.interval } : base);
  }
  return {
    version: SAVE_VERSION,
    completed: world.levels.slice(0, world.levelIndex).map((level) => level.id),
    levelId: world.levels[world.levelIndex]?.id ?? null,
    progress: world.progress,
    counts: [...world.counts],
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
  const { completed, levelId, progress, counts, openSlotsPerSide, machines } = save.value;

  // Premier niveau non terminé, dans l'ordre de la liste actuelle ; sa progression n'est
  // reprise que s'il était déjà le niveau en cours.
  const done = new Set(completed);
  const index = world.levels.findIndex((level) => !done.has(level.id));
  world.levelIndex = index === -1 ? world.levels.length : index;
  const level = world.levels[world.levelIndex] ?? null;
  world.counts = restoredCounts(level, level?.id === levelId ? (counts ?? [progress]) : []);
  world.progress = world.counts.reduce((sum, n) => sum + n, 0);
  world.rhythm.lastBeat = null;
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

/** Parts reprises d'une sauvegarde, bornées par la demande ; une part absente repart de zéro. */
function restoredCounts(level: LevelDefinition | null, saved: readonly number[]): number[] {
  return level ? level.quotas.map((quota, i) => Math.min(saved[i] ?? 0, quota.count)) : [];
}

/** Machine reconstruite dans son état initial, ou null si sa case ne l'accepte plus. */
function rebuild(world: World, { kind, x, y, dir, interval }: SavedMachine): Machine | null {
  if (!inBounds(world, x, y) || machineAt(world, x, y)) return null;
  if (world.hub && (isHubCell(world.hub, x, y) || hubSlotAt(world.hub, x, y))) return null;
  if (kind !== "source") return createCarrier(kind, x, y, dir);
  const shape = depositAt(world, x, y);
  return shape ? createSource({ x, y, dir, shape, ...(interval !== undefined ? { interval } : {}) }) : null;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

function parseMachine(value: unknown): SavedMachine | null {
  if (!isRecord(value)) return null;
  const { kind, x, y, dir, interval } = value;
  if (!PLACEABLE.some((k) => k === kind) || !DIRECTIONS.some((d) => d === dir)) return null;
  if (!Number.isInteger(x) || !Number.isInteger(y)) return null;
  if (interval !== undefined && (kind !== "source" || !SOURCE_CADENCES.some((c) => c === interval))) return null;
  const machine = { kind: kind as PlaceableKind, x: x as number, y: y as number, dir: dir as Direction };
  return interval === undefined ? machine : { ...machine, interval: interval as number };
}

/** Niveaux de la version 1, où la fin de partie (`levelId: null`) voulait dire « Niveau 1 terminé ». */
const V1_LEVELS = ["level-1"];

/** Niveaux terminés d'une sauvegarde v1, déduits du niveau en cours. */
function migrateV1(levelId: unknown): unknown {
  if (levelId === null) return V1_LEVELS;
  const index = V1_LEVELS.indexOf(String(levelId));
  return index === -1 ? [] : V1_LEVELS.slice(0, index);
}

/** Vérifie la structure d'une sauvegarde lue depuis le stockage (v1 migrée en v2). */
export function parseSave(data: unknown): Result<SaveData> {
  if (!isRecord(data)) return fail("Sauvegarde illisible");
  if (data.version !== SAVE_VERSION && data.version !== 1) return fail(`Version de sauvegarde inconnue : ${String(data.version)}`);
  const { levelId, progress, counts, openSlotsPerSide, machines } = data;
  const completed = data.version === 1 ? migrateV1(levelId) : data.completed;
  if (levelId !== null && typeof levelId !== "string") return fail("Sauvegarde invalide : niveau");
  if (!Array.isArray(completed) || !completed.every((id) => typeof id === "string")) return fail("Sauvegarde invalide : niveaux terminés");
  if (!isCount(progress) || !isCount(openSlotsPerSide)) return fail("Sauvegarde invalide : progression");
  if (counts !== undefined && (!Array.isArray(counts) || !counts.every(isCount))) return fail("Sauvegarde invalide : parts");
  if (!Array.isArray(machines)) return fail("Sauvegarde invalide : machines");
  const parsed = machines.map(parseMachine);
  if (parsed.some((m) => m === null)) return fail("Sauvegarde invalide : machine");
  return ok({
    version: SAVE_VERSION,
    completed: completed as string[],
    levelId,
    progress,
    ...(counts !== undefined ? { counts: counts as number[] } : {}),
    openSlotsPerSide,
    machines: parsed.filter((m): m is SavedMachine => m !== null),
  });
}
