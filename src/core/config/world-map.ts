import { createRandom, type Random } from "../random";
import type { Resource } from "../types";
import type { DepositSpec, Disc, HubSpec, MapDefinition } from "./map";
import { C_MAJOR_PENTATONIC } from "./scales";

export const WORLD_SIZE = 200;

/** Bloc central de 8 × 8 au milieu de la carte, 6 entrées par côté. */
export const WORLD_HUB: HubSpec = { x: 96, y: 96, size: 8, entriesPerSide: 6 };

/** Réglages de la répartition des gisements (distances en cases, de centre à centre). */
const LAYOUT = {
  /** Gisements visés, ceux de départ compris. */
  count: 90,
  /** Écart minimal entre deux gisements : de quoi faire passer des tapis. */
  spacing: 13,
  /** Distance au bloc des triangles et des Mesures de départ : visibles dès l'ouverture, avec la place de construire. */
  startMin: 14,
  startMax: 18,
  /** Caisse claire et grosse caisse, qui servent plus tard, sont juste derrière. */
  drumMin: 18,
  drumMax: 22,
  /** Les autres gisements sont plus loin. */
  farMin: 26,
  /** Mélodie et basse ne commencent qu'ici : près du bloc, tout est percussion ou Mesure. */
  pitchedMin: 45,
  /** Marge au bord de la carte. */
  margin: 6,
} as const;

type Weights = readonly (readonly [Resource, number])[];

/** Fréquence relative de chaque ressource, hors gisements de départ : près du bloc, puis au-delà de `pitchedMin`. */
const NEAR_WEIGHTS: Weights = [["triangle", 3], ["bar", 3], ["diamond", 2], ["hexagon", 2]];
const FAR_WEIGHTS: Weights = [...NEAR_WEIGHTS, ["circle", 3], ["square", 3]];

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
 * Répartition aléatoire des gisements, entièrement fixée par `seed`. Garanties : autour du bloc, dans quatre
 * directions différentes, un gisement de triangles, un de Mesures, un de caisse claire et un de grosse
 * caisse ; aucun gisement de mélodie ni de basse avant `pitchedMin`.
 */
export function generateDeposits(seed: number): readonly DepositSpec[] {
  const random = createRandom(seed);
  const center = WORLD_HUB.x + WORLD_HUB.size / 2;
  const deposits: DepositSpec[] = [];
  const around = (shape: Resource, turns: number, min: number, max: number): void => {
    const distance = min + random.next() * (max - min);
    const a = turns * 2 * Math.PI;
    deposits.push(createDeposit(random, Math.round(center + Math.cos(a) * distance), Math.round(center + Math.sin(a) * distance), shape));
  };
  // Directions en tours : les deux percussions se placent au milieu des arcs laissés entre triangles et Mesures.
  const start = random.next();
  const gap = 0.35 + 0.3 * random.next();
  around("triangle", start, LAYOUT.startMin, LAYOUT.startMax);
  around("bar", start + gap, LAYOUT.startMin, LAYOUT.startMax);
  const [first, second] = random.next() < 0.5 ? (["diamond", "hexagon"] as const) : (["hexagon", "diamond"] as const);
  around(first, start + gap / 2, LAYOUT.drumMin, LAYOUT.drumMax);
  around(second, start + (1 + gap) / 2, LAYOUT.drumMin, LAYOUT.drumMax);
  // Nombre d'essais borné : une carte trop pleine a simplement moins de gisements.
  for (let tries = 0; tries < 4000 && deposits.length < LAYOUT.count; tries++) {
    const x = random.int(LAYOUT.margin, WORLD_SIZE - 1 - LAYOUT.margin);
    const y = random.int(LAYOUT.margin, WORLD_SIZE - 1 - LAYOUT.margin);
    const distance = Math.hypot(x - center, y - center);
    if (distance < LAYOUT.farMin) continue;
    if (deposits.some((d) => Math.hypot(d.x - x, d.y - y) < LAYOUT.spacing)) continue;
    deposits.push(createDeposit(random, x, y, random.pick(distance < LAYOUT.pitchedMin ? NEAR_WEIGHTS : FAR_WEIGHTS)));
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
