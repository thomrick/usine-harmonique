import type { LevelDefinition } from "./config/levels";
import { DEFAULT_LOOP_CYCLES } from "./config/timing";
import type { ScaleDefinition } from "./config/scales";
import { cellIndex, inBounds, type GridSize } from "./grid";
import { clearMerger, isCollectorFull, type Machine, type PlaceableKind } from "./machines";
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
  /** Passages d'une particule dans un Boucleur avant sa sortie définitive. */
  readonly loopCycles: number;
  /** Ticks consécutifs sans accroc exigés pour la victoire (0 : aucune exigence). */
  readonly stableTicks: number;
  /** Ticks consécutifs écoulés sans accroc (BLOCKED, COLLECT_FAIL, FUSE_FAIL). */
  calmTicks: number;
  /** Verrouillé à true au tick de la victoire. */
  won: boolean;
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
    loopCycles: level.loopCycles ?? DEFAULT_LOOP_CYCLES,
    stableTicks: level.stableTicks ?? 0,
    calmTicks: 0,
    won: false,
    machines: new Array<Machine | null>(size).fill(null),
    items: new Array<ItemSlot | null>(size).fill(null),
    nextTokenId: 0,
    version: 0,
  };
  for (const s of level.sources) {
    putFixed(world, { kind: "source", ...s, octaveOffset: s.octaveOffset ?? 0, held: null });
  }
  for (const c of level.collectors) {
    putFixed(world, { kind: "collector", ...c, progress: 0, recentEchoes: [] });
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
  world.calmTicks = 0;
  world.won = false;
  for (const machine of world.machines) {
    if (machine?.kind === "source") machine.held = null;
    if (machine?.kind === "splitter") machine.nextSide = "LEFT";
    if (machine?.kind === "merger") clearMerger(machine);
    if (machine?.kind === "collector") {
      machine.progress = 0;
      machine.recentEchoes.length = 0;
    }
  }
}

/** Toutes les jauges (notes, et échos exigés) sont pleines en ce moment. */
export function gaugesFull(world: World): boolean {
  const collectors = world.machines.filter((m) => m?.kind === "collector");
  return collectors.length > 0 && collectors.every((m) => m?.kind === "collector" && isCollectorFull(m));
}

/** Niveau gagné (verrouillé au tick de la victoire, voir resolve/victory.ts). */
export const isComplete = (world: World): boolean => world.won;
