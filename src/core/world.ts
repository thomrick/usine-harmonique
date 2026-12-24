import type { LevelDefinition } from "./config/levels";
import type { DepositSpec, Disc, HubSpec, MapDefinition, SourceSpec } from "./config/map";
import type { ScaleDefinition } from "./config/scales";
import { DEFAULT_LOOP_CYCLES, sourceInterval } from "./config/timing";
import { cellIndex, inBounds, type Direction, type GridSize, type Vec2 } from "./grid";
import { hubEntries, hubSlotAt, isHubCell } from "./hub";
import { clearMerger, type Machine, type MachineKind, type SourceMachine } from "./machines";
import { printerCells } from "./printer";
import type { ItemToken, Octave, Resource, SheetToken } from "./types";

/** Particule posée sur une machine porteuse (tapis ou transpositeur). */
export interface ItemSlot {
  readonly token: ItemToken;
  /** Tick où la particule est arrivée sur la case. */
  readonly enteredAt: number;
  /** Tick de traitement par un transpositeur (null tant que non traitée). */
  readonly transposedAt: number | null;
}

/** Case de gisement : la ressource (et sa note) qu'une Source y extrait. */
export interface Deposit {
  readonly shape: Resource;
  readonly degree: number;
  readonly octaveOffset: Octave;
}

/** Mesure ou Portée reçue par l'entrée (x, y). */
export interface QueuedSheet extends Vec2 {
  readonly sheet: SheetToken;
}

/** Récepteur, unique : la Mesure ou la Portée en cours de jeu, commencée au tick `startedAt`, et celles qui attendent. */
export interface ReceiverState {
  playing: (QueuedSheet & { readonly startedAt: number }) | null;
  readonly queue: QueuedSheet[];
}

/**
 * Monde persistant : la carte, les machines posées et la progression des niveaux.
 * Changer de niveau ne recrée pas le monde.
 */
export interface World extends GridSize {
  readonly scale: ScaleDefinition;
  /** Graine de la carte (0 : carte écrite à la main). */
  readonly seed: number;
  readonly hub: HubSpec | null;
  /** Entrées du Récepteur, par ordre de priorité (voir `hubEntries`). */
  readonly entries: readonly Vec2[];
  readonly receiver: ReceiverState;
  /** Gisement de chaque case (null : pas de gisement). */
  readonly deposits: readonly (Deposit | null)[];
  /** Passages d'une particule dans un Boucleur avant sa sortie définitive. */
  readonly loopCycles: number;
  readonly levels: readonly LevelDefinition[];
  /** Niveau en cours ; `levels.length` une fois tous les niveaux terminés (écoute libre). */
  levelIndex: number;
  /** Livraisons comptées pour chaque part (`quotas`) du niveau en cours. */
  counts: number[];
  /** Progression du niveau en cours : total des livraisons comptées. */
  progress: number;
  /** Machine de chaque case ; un Imprimeur est présent dans chacune de ses 8 cases. */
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
    seed: map.seed ?? 0,
    hub: map.hub ?? null,
    entries: [...(map.hub ? hubEntries(map.hub) : []), ...(map.collectors ?? [])],
    receiver: { playing: null, queue: [] },
    deposits: paintDeposits(map, map.deposits),
    loopCycles: map.loopCycles ?? DEFAULT_LOOP_CYCLES,
    levels,
    levelIndex: 0,
    counts: levels[0]?.quotas.map(() => 0) ?? [],
    progress: 0,
    machines: new Array<Machine | null>(size).fill(null),
    items: new Array<ItemSlot | null>(size).fill(null),
    nextTokenId: 0,
    version: 0,
  };
  for (const s of map.sources ?? []) putMachine(world, createSource(s));
  for (const { x, y } of world.entries) putMachine(world, { kind: "collector", x, y });
  return world;
}

/** Cases des gisements ; ils s'arrêtent au bord du bloc central et de ses emplacements. */
function paintDeposits(map: MapDefinition, deposits: readonly DepositSpec[]): (Deposit | null)[] {
  const cells = new Array<Deposit | null>(map.width * map.height).fill(null);
  for (const d of deposits) {
    const note: Deposit = { shape: d.shape, degree: d.degree ?? 0, octaveOffset: d.octaveOffset ?? 0 };
    for (const disc of [d, ...(d.lobes ?? [])]) paintDisc(map, cells, disc, note);
  }
  return cells;
}

function paintDisc(map: MapDefinition, cells: (Deposit | null)[], disc: Disc, note: Deposit): void {
  const r = Math.ceil(disc.radius);
  for (let y = disc.y - r; y <= disc.y + r; y++) {
    for (let x = disc.x - r; x <= disc.x + r; x++) {
      const inDisc = (x - disc.x) ** 2 + (y - disc.y) ** 2 <= disc.radius * (disc.radius + 1);
      const nearHub = map.hub && (isHubCell(map.hub, x, y) || hubSlotAt(map.hub, x, y));
      if (inDisc && !nearHub && inBounds(map, x, y)) cells[cellIndex(map, x, y)] = note;
    }
  }
}

export function createSource(spec: SourceSpec): SourceMachine {
  return {
    kind: "source",
    x: spec.x,
    y: spec.y,
    dir: spec.dir,
    interval: spec.interval ?? sourceInterval(spec.shape),
    degree: spec.degree ?? 0,
    octaveOffset: spec.octaveOffset ?? 0,
    shape: spec.shape,
    held: null,
  };
}

/** Cases occupées par une machine : une seule, sauf l'Imprimeur. */
export const footprint = (kind: MachineKind, x: number, y: number, dir: Direction): readonly Vec2[] =>
  kind === "printer" ? printerCells(x, y, dir) : [{ x, y }];

/** Cases occupées par une machine posée. */
export const machineCells = (machine: Machine): readonly Vec2[] =>
  machine.kind === "printer" ? printerCells(machine.x, machine.y, machine.dir) : [machine];

/** Inscrit une machine dans toutes ses cases (libres : à vérifier avant). */
export function occupy(world: World, machine: Machine): void {
  for (const { x, y } of machineCells(machine)) world.machines[cellIndex(world, x, y)] = machine;
}

/** Retire une machine de toutes ses cases. */
export function vacate(world: World, machine: Machine): void {
  for (const { x, y } of machineCells(machine)) world.machines[cellIndex(world, x, y)] = null;
}

/** Chaque machine du monde, une seule fois (l'Imprimeur occupe plusieurs cases). */
export const eachMachine = (world: World): Machine[] =>
  world.machines.filter((m, index): m is Machine => m !== null && cellIndex(world, m.x, m.y) === index);

/** Installe une machine de la carte, sans les règles de pose du joueur. */
function putMachine(world: World, machine: Machine): void {
  if (!inBounds(world, machine.x, machine.y) || machineAt(world, machine.x, machine.y)) {
    throw new Error(`Carte invalide : ${machine.kind} en (${machine.x}, ${machine.y})`);
  }
  occupy(world, machine);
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
  world.receiver.playing = null;
  world.receiver.queue.length = 0;
  world.nextTokenId = 0;
  for (const machine of eachMachine(world)) {
    if (machine.kind === "source") machine.held = null;
    if (machine.kind === "splitter") machine.nextSide = "LEFT";
    if (machine.kind === "merger") clearMerger(machine);
    if (machine.kind === "printer") machine.notes.fill(null);
    if (machine.kind === "assembler") machine.waiting.LEFT = machine.waiting.RIGHT = null;
  }
}
