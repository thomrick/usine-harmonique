import type { LevelDefinition } from "./config/levels";
import type { ScaleDefinition } from "./config/scales";
import { cellIndex, inBounds, type GridSize } from "./grid";
import { clearMerger, type Machine, type PlaceableKind } from "./machines";
import type { MusicNoteToken } from "./types";

/** Particule posée sur une machine porteuse (tapis ou transpositeur). */
export interface ItemSlot {
  readonly token: MusicNoteToken;
  /** Tick où la particule est arrivée sur la case. */
  readonly enteredAt: number;
  /** Tick de traitement par un transpositeur (null tant que non traitée). */
  readonly transposedAt: number | null;
}

export interface World extends GridSize {
  readonly scale: ScaleDefinition;
  readonly tools: readonly PlaceableKind[];
  readonly machines: (Machine | null)[];
  readonly items: (ItemSlot | null)[];
  nextTokenId: number;
  /** Incrémenté à chaque changement de machine (pose, rotation, suppression). */
  version: number;
}

export function createWorld(level: LevelDefinition): World {
  const size = level.width * level.height;
  const world: World = {
    width: level.width,
    height: level.height,
    scale: level.scale,
    tools: level.tools,
    machines: new Array<Machine | null>(size).fill(null),
    items: new Array<ItemSlot | null>(size).fill(null),
    nextTokenId: 0,
    version: 0,
  };
  for (const s of level.sources) {
    putFixed(world, { kind: "source", ...s, held: null });
  }
  for (const c of level.collectors) {
    putFixed(world, { kind: "collector", ...c, progress: 0, completed: false });
  }
  return world;
}

function putFixed(world: World, machine: Machine): void {
  if (!inBounds(world, machine.x, machine.y) || machineAt(world, machine.x, machine.y)) {
    throw new Error(`Niveau invalide : ${machine.kind} en (${machine.x}, ${machine.y})`);
  }
  world.machines[cellIndex(world, machine.x, machine.y)] = machine;
}

/** Nouvel identifiant de particule, unique dans la partie. */
export function createTokenId(world: World): string {
  const id = `n${world.nextTokenId}`;
  world.nextTokenId += 1;
  return id;
}

export function machineAt(world: World, x: number, y: number): Machine | null {
  if (!inBounds(world, x, y)) return null;
  return world.machines[cellIndex(world, x, y)] ?? null;
}

export function itemAt(world: World, x: number, y: number): ItemSlot | null {
  if (!inBounds(world, x, y)) return null;
  return world.items[cellIndex(world, x, y)] ?? null;
}

/** Remet la partie à zéro (particules, sources, jauges) en gardant les machines posées. */
export function resetRun(world: World): void {
  world.items.fill(null);
  world.nextTokenId = 0;
  for (const machine of world.machines) {
    if (machine?.kind === "source") machine.held = null;
    if (machine?.kind === "splitter") machine.nextSide = "LEFT";
    if (machine?.kind === "merger") clearMerger(machine);
    if (machine?.kind === "collector") {
      machine.progress = 0;
      machine.completed = false;
    }
  }
}

/** Niveau gagné : tous les collecteurs ont atteint leur cible au moins une fois. */
export function isComplete(world: World): boolean {
  const collectors = world.machines.filter((m) => m?.kind === "collector");
  return collectors.length > 0 && collectors.every((m) => m?.kind === "collector" && m.completed);
}
