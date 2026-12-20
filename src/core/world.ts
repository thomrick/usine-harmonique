import type { LevelDefinition } from "./config/levels";
import type { DepositSpec, HubSpec, MapDefinition, SourceSpec } from "./config/map";
import type { ScaleDefinition } from "./config/scales";
import { DEFAULT_LOOP_CYCLES, SOURCE_INTERVAL } from "./config/timing";
import { cellIndex, inBounds, type GridSize } from "./grid";
import { hubSlotAt, hubSlots, isHubCell, isSlotOpen } from "./hub";
import { clearMerger, type Machine, type SourceMachine } from "./machines";
import type { MusicNoteToken, Octave, Shape } from "./types";

/** Particule posée sur une machine porteuse (tapis ou transpositeur). */
export interface ItemSlot {
  readonly token: MusicNoteToken;
  /** Tick où la particule est arrivée sur la case. */
  readonly enteredAt: number;
  /** Tick de traitement par un transpositeur (null tant que non traitée). */
  readonly transposedAt: number | null;
}

/** Case de gisement : la forme et la note qu'une Source y extrait. */
export interface Deposit {
  readonly shape: Shape;
  readonly degree: number;
  readonly octaveOffset: Octave;
}

/** Particule livrée au bloc central, qui attend son temps musical pour être jouée. */
export interface QueuedNote {
  readonly token: MusicNoteToken;
  /** Collecteur qui l'a livrée. */
  readonly x: number;
  readonly y: number;
}

/** Jugement d'une partition : notes jouées ce tick, et mesure en cours juste jusqu'ici ? */
export interface JudgeState {
  played: MusicNoteToken[];
  barOk: boolean;
}

/**
 * Monde persistant : la carte, les machines posées et la progression des niveaux.
 * Changer de niveau ne recrée pas le monde.
 */
export interface World extends GridSize {
  readonly scale: ScaleDefinition;
  readonly hub: HubSpec | null;
  /** Emplacements de Collecteur ouverts par côté du bloc central. */
  openSlotsPerSide: number;
  /** Gisement de chaque case (null : pas de gisement). */
  readonly deposits: readonly (Deposit | null)[];
  /** Ticks entre l'extraction d'une note et son jeu (null : jouée dès sa livraison). */
  readonly latency: number | null;
  /** Passages d'une particule dans un Boucleur avant sa sortie définitive. */
  readonly loopCycles: number;
  readonly levels: readonly LevelDefinition[];
  /** Niveau en cours ; `levels.length` une fois tous les niveaux terminés (écoute libre). */
  levelIndex: number;
  /** Livraisons comptées pour chaque part (`quotas`) du niveau en cours. */
  counts: number[];
  /** Progression du niveau en cours : total des livraisons comptées, ou mesures justes d'affilée (partition). */
  progress: number;
  /** Notes livrées en attente de leur temps musical. */
  hubQueue: QueuedNote[];
  /** Jugement de la partition du niveau en cours (voir resolve/score.ts). */
  readonly judge: JudgeState;
  readonly machines: (Machine | null)[];
  readonly items: (ItemSlot | null)[];
  nextTokenId: number;
  /** Incrémenté à chaque changement de machine (pose, rotation, suppression). */
  version: number;
}

export function createWorld(map: MapDefinition, levels: readonly LevelDefinition[]): World {
  const size = map.width * map.height;
  const world: World = {
    width: map.width,
    height: map.height,
    scale: map.scale,
    hub: map.hub ?? null,
    openSlotsPerSide: map.hub?.openSlotsPerSide ?? 0,
    deposits: paintDeposits(map, map.deposits),
    latency: map.latency ?? null,
    loopCycles: map.loopCycles ?? DEFAULT_LOOP_CYCLES,
    levels,
    levelIndex: 0,
    counts: levels[0]?.quotas.map(() => 0) ?? [],
    progress: 0,
    hubQueue: [],
    judge: { played: [], barOk: true },
    machines: new Array<Machine | null>(size).fill(null),
    items: new Array<ItemSlot | null>(size).fill(null),
    nextTokenId: 0,
    version: 0,
  };
  for (const s of map.sources ?? []) putMachine(world, createSource(s));
  for (const c of map.collectors ?? []) putMachine(world, { kind: "collector", x: c.x, y: c.y });
  attachCollectors(world);
  return world;
}

/** Attache un Collecteur à chaque emplacement ouvert du bloc central qui n'en a pas encore. */
export function attachCollectors(world: World): void {
  const { hub } = world;
  if (!hub) return;
  for (const { x, y, slot } of hubSlots(hub)) {
    if (isSlotOpen(hub, world.openSlotsPerSide, slot) && !machineAt(world, x, y)) putMachine(world, { kind: "collector", x, y });
  }
}

/** Disques de gisements ; ils s'arrêtent au bord du bloc central et de ses emplacements. */
function paintDeposits(map: MapDefinition, deposits: readonly DepositSpec[]): (Deposit | null)[] {
  const cells = new Array<Deposit | null>(map.width * map.height).fill(null);
  for (const d of deposits) {
    const note: Deposit = { shape: d.shape, degree: d.degree ?? 0, octaveOffset: d.octaveOffset ?? 0 };
    const r = Math.ceil(d.radius);
    for (let y = d.y - r; y <= d.y + r; y++) {
      for (let x = d.x - r; x <= d.x + r; x++) {
        const inDisc = (x - d.x) ** 2 + (y - d.y) ** 2 <= d.radius * (d.radius + 1);
        const nearHub = map.hub && (isHubCell(map.hub, x, y) || hubSlotAt(map.hub, x, y));
        if (inDisc && !nearHub && inBounds(map, x, y)) cells[cellIndex(map, x, y)] = note;
      }
    }
  }
  return cells;
}

export function createSource(spec: SourceSpec): SourceMachine {
  return {
    kind: "source",
    x: spec.x,
    y: spec.y,
    dir: spec.dir,
    interval: spec.interval ?? SOURCE_INTERVAL,
    offset: spec.offset ?? 0,
    degree: spec.degree ?? 0,
    octaveOffset: spec.octaveOffset ?? 0,
    shape: spec.shape,
    held: null,
  };
}

/** Installe une machine de la carte, sans les règles de pose du joueur. */
function putMachine(world: World, machine: Machine): void {
  if (!inBounds(world, machine.x, machine.y) || machineAt(world, machine.x, machine.y)) {
    throw new Error(`Carte invalide : ${machine.kind} en (${machine.x}, ${machine.y})`);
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

export function depositAt(world: World, x: number, y: number): Deposit | null {
  if (!inBounds(world, x, y)) return null;
  return world.deposits[cellIndex(world, x, y)] ?? null;
}

/** Niveau en cours, ou null une fois tous les niveaux terminés. */
export const currentLevel = (world: World): LevelDefinition | null => world.levels[world.levelIndex] ?? null;

/** Tous les niveaux sont terminés : l'usine tourne en écoute libre. */
export const isComplete = (world: World): boolean => world.levelIndex >= world.levels.length;

/** Machines posables : celles du niveau en cours, ou du dernier niveau en écoute libre. */
export const availableTools = (world: World) =>
  (currentLevel(world) ?? world.levels[world.levels.length - 1])?.tools ?? [];

/**
 * Vide les particules en circulation (Stop), en gardant les machines posées
 * et la progression des niveaux : le monde est persistant.
 */
export function resetRun(world: World): void {
  world.items.fill(null);
  world.hubQueue = [];
  Object.assign(world.judge, { played: [], barOk: true });
  world.nextTokenId = 0;
  for (const machine of world.machines) {
    if (machine?.kind === "source") machine.held = null;
    if (machine?.kind === "splitter") machine.nextSide = "LEFT";
    if (machine?.kind === "merger") clearMerger(machine);
  }
}
