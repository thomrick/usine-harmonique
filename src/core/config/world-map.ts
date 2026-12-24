import { createRandom, type Random } from "../random";
import type { Resource } from "../types";
import type { DepositSpec, Disc, HubSpec, MapDefinition } from "./map";
import { C_MAJOR_PENTATONIC } from "./scales";

export const WORLD_SIZE = 200;

/** Bloc central de 8 × 8 au milieu de la carte, 6 Récepteurs par côté. */
export const WORLD_HUB: HubSpec = { x: 96, y: 96, size: 8, openSlotsPerSide: 6 };

/** Réglages de la répartition des gisements (distances en cases, de centre à centre). */
const LAYOUT = {
  /** Gisements visés, ceux de départ compris. */
  count: 90,
  /** Écart minimal entre deux gisements : de quoi faire passer des tapis. */
  spacing: 13,
  /** Distance au bloc des deux gisements de départ : visibles dès l'ouverture, avec la place de construire. */
  startMin: 14,
  startMax: 18,
  /** Les autres gisements sont plus loin. */
  farMin: 26,
  /** Marge au bord de la carte. */
  margin: 6,
} as const;

/** Fréquence relative de chaque ressource, hors gisements de départ. */
const WEIGHTS: readonly (readonly [Resource, number])[] = [["triangle", 3], ["bar", 3], ["circle", 3], ["square", 2]];

/** Un gisement au contour irrégulier : un disque et deux ou trois lobes, à moins de 4 cases du centre. */
function createDeposit(random: Random, x: number, y: number, shape: Resource): DepositSpec {
  const lobes: Disc[] = Array.from({ length: random.int(2, 3) }, () => ({
    x: x + random.int(-2, 2),
    y: y + random.int(-2, 2),
    radius: random.int(1, 2),
  }));
  const degree = shape === "circle" || shape === "square" ? random.int(0, C_MAJOR_PENTATONIC.intervals.length - 1) : 0;
  return { x, y, radius: 2, shape, degree, lobes };
}

/**
 * Répartition aléatoire des gisements, entièrement fixée par `seed`. Seule garantie : un gisement de
 * triangles et un gisement de Mesures près du bloc, dans deux directions différentes.
 */
export function generateDeposits(seed: number): readonly DepositSpec[] {
  const random = createRandom(seed);
  const center = WORLD_HUB.x + WORLD_HUB.size / 2;
  const deposits: DepositSpec[] = [];
  const angle = random.next() * 2 * Math.PI;
  const turn = (0.35 + 0.3 * random.next()) * 2 * Math.PI;
  for (const [shape, a] of [["triangle", angle], ["bar", angle + turn]] as const) {
    const distance = LAYOUT.startMin + random.next() * (LAYOUT.startMax - LAYOUT.startMin);
    deposits.push(createDeposit(random, Math.round(center + Math.cos(a) * distance), Math.round(center + Math.sin(a) * distance), shape));
  }
  // Nombre d'essais borné : une carte trop pleine a simplement moins de gisements.
  for (let tries = 0; tries < 4000 && deposits.length < LAYOUT.count; tries++) {
    const x = random.int(LAYOUT.margin, WORLD_SIZE - 1 - LAYOUT.margin);
    const y = random.int(LAYOUT.margin, WORLD_SIZE - 1 - LAYOUT.margin);
    if (Math.hypot(x - center, y - center) < LAYOUT.farMin) continue;
    if (deposits.some((d) => Math.hypot(d.x - x, d.y - y) < LAYOUT.spacing)) continue;
    deposits.push(createDeposit(random, x, y, random.pick(WEIGHTS)));
  }
  return deposits;
}

/** Le monde de jeu : 200 × 200 cases, gisements répartis au hasard selon `seed`. */
export const createWorldMap = (seed: number): MapDefinition => ({
  width: WORLD_SIZE,
  height: WORLD_SIZE,
  bpm: 100,
  scale: C_MAJOR_PENTATONIC,
  seed,
  hub: WORLD_HUB,
  deposits: generateDeposits(seed),
});
