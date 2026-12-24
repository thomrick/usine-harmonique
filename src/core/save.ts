import { checkSpot, createMachine } from "./actions";
import type { LevelDefinition } from "./config/levels";
import { DIRECTIONS, type Direction } from "./grid";
import type { PlaceableKind } from "./machines";
import { isSeed } from "./random";
import { fail, ok, type Result } from "./result";
import { attachCollectors, eachMachine, occupy, type World } from "./world";

/**
 * Version du format : à incrémenter si la structure change.
 * v4 : carte de 200 × 200 cases tirée d'une graine, Mesures et Imprimeurs ; les sauvegardes v1 à v3,
 * faites sur les anciennes cartes, ne sont plus reprises.
 */
export const SAVE_VERSION = 4;

export interface SavedMachine {
  readonly kind: PlaceableKind;
  readonly x: number;
  readonly y: number;
  readonly dir: Direction;
}

/**
 * Sauvegarde d'une partie, au format JSON. On garde la carte (sa graine) et ce que le joueur a construit
 * et gagné : machines posées, niveaux terminés et niveau en cours (par id, pour survivre aux changements
 * de la liste), progression, emplacements ouverts. Les particules (en circulation, empilées dans les
 * Imprimeurs, en attente dans les Récepteurs) ne sont pas gardées : l'usine les régénère en quelques
 * temps. Les Récepteurs se déduisent des emplacements ouverts.
 */
export interface SaveData {
  readonly version: typeof SAVE_VERSION;
  /** Graine de la carte. */
  readonly seed: number;
  /** Ids des niveaux terminés. */
  readonly completed: readonly string[];
  /** Niveau en cours au moment de la sauvegarde ; null en écoute libre. */
  readonly levelId: string | null;
  /** Livraisons comptées pour chaque part du niveau `levelId`. */
  readonly counts: readonly number[];
  readonly openSlotsPerSide: number;
  readonly machines: readonly SavedMachine[];
}

const PLACEABLE: readonly PlaceableKind[] = ["source", "belt", "printer", "transposer", "splitter", "merger", "looper"];

export function serializeWorld(world: World): SaveData {
  const machines: SavedMachine[] = [];
  for (const m of eachMachine(world)) {
    if (m.kind !== "collector") machines.push({ kind: m.kind, x: m.x, y: m.y, dir: m.dir });
  }
  return {
    version: SAVE_VERSION,
    seed: world.seed,
    completed: world.levels.slice(0, world.levelIndex).map((level) => level.id),
    levelId: world.levels[world.levelIndex]?.id ?? null,
    counts: [...world.counts],
    openSlotsPerSide: world.openSlotsPerSide,
    machines,
  };
}

/** Graine de la carte d'une sauvegarde valide, pour recréer son monde avant de la recharger ; sinon null. */
export function savedSeed(data: unknown): number | null {
  const save = parseSave(data);
  return save.ok ? save.value.seed : null;
}

/** Rapport de chargement : machines de la sauvegarde qui n'ont pas pu être reposées. */
export interface RestoreReport {
  readonly placed: number;
  readonly skipped: number;
}

/**
 * Recharge une sauvegarde (JSON déjà parsé, non vérifié) dans un monde neuf, créé avec sa graine.
 * Une structure invalide, ou une autre carte, est refusée en bloc ; une machine qui n'a plus sa place
 * (hors carte, sur le bloc, Source hors gisement, case occupée) est ignorée et comptée.
 */
export function restoreWorld(world: World, data: unknown): Result<RestoreReport> {
  const save = parseSave(data);
  if (!save.ok) return save;
  const { seed, completed, levelId, counts, openSlotsPerSide, machines } = save.value;
  if (seed !== world.seed) return fail("save-invalid", { detail: "seed" });

  // Premier niveau non terminé, dans l'ordre de la liste actuelle ; sa progression n'est
  // reprise que s'il était déjà le niveau en cours.
  const done = new Set(completed);
  const index = world.levels.findIndex((level) => !done.has(level.id));
  world.levelIndex = index === -1 ? world.levels.length : index;
  const level = world.levels[world.levelIndex] ?? null;
  world.counts = restoredCounts(level, level?.id === levelId ? counts : []);
  world.progress = world.counts.reduce((sum, n) => sum + n, 0);
  if (world.hub) {
    world.openSlotsPerSide = Math.min(world.hub.size, Math.max(world.openSlotsPerSide, openSlotsPerSide));
    attachCollectors(world);
  }

  let placed = 0;
  for (const { kind, x, y, dir } of machines) {
    const machine = checkSpot(world, kind, x, y, dir).ok ? createMachine(world, kind, x, y, dir) : null;
    if (!machine) continue;
    occupy(world, machine);
    placed += 1;
  }
  world.version += 1;
  return ok({ placed, skipped: machines.length - placed });
}

/** Parts reprises d'une sauvegarde, bornées par la demande ; une part absente repart de zéro. */
function restoredCounts(level: LevelDefinition | null, saved: readonly number[]): number[] {
  return level ? level.quotas.map((quota, i) => Math.min(saved[i] ?? 0, quota.count)) : [];
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

function parseMachine(value: unknown): SavedMachine | null {
  if (!isRecord(value)) return null;
  const { x, y } = value;
  const kind = PLACEABLE.find((k) => k === value.kind);
  const dir = DIRECTIONS.find((d) => d === value.dir);
  if (!kind || !dir || typeof x !== "number" || typeof y !== "number" || !Number.isInteger(x) || !Number.isInteger(y)) return null;
  return { kind, x, y, dir };
}

/** Vérifie la structure d'une sauvegarde lue depuis le stockage. */
export function parseSave(data: unknown): Result<SaveData> {
  if (!isRecord(data)) return fail("save-unreadable");
  if (data.version === 1 || data.version === 2 || data.version === 3) return fail("save-old-map");
  if (data.version !== SAVE_VERSION) return fail("save-version", { detail: String(data.version) });
  const { seed, levelId, counts, openSlotsPerSide, machines, completed } = data;
  if (!isSeed(seed)) return fail("save-invalid", { detail: "seed" });
  if (levelId !== null && typeof levelId !== "string") return fail("save-invalid", { detail: "levelId" });
  if (!Array.isArray(completed) || !completed.every((id) => typeof id === "string")) return fail("save-invalid", { detail: "completed" });
  if (!isCount(openSlotsPerSide)) return fail("save-invalid", { detail: "openSlotsPerSide" });
  if (!Array.isArray(counts) || !counts.every(isCount)) return fail("save-invalid", { detail: "counts" });
  if (!Array.isArray(machines)) return fail("save-invalid", { detail: "machines" });
  const parsed = machines.map(parseMachine);
  if (parsed.some((m) => m === null)) return fail("save-invalid", { detail: "machine" });
  return ok({
    version: SAVE_VERSION,
    seed,
    completed,
    levelId,
    counts,
    openSlotsPerSide,
    machines: parsed.filter((m): m is SavedMachine => m !== null),
  });
}
