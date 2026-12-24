import { createRandom, type Random } from "../random";
import type { Octave, Resource } from "../types";
import type { DepositSpec, Disc, HubSpec, MapDefinition } from "./map";
import { C_MAJOR_PENTATONIC } from "./scales";

export const WORLD_SIZE = 200;

/** Bloc central de 8 × 8 au milieu de la carte, 6 entrées par côté. */
export const WORLD_HUB: HubSpec = { x: 96, y: 96, size: 8, entriesPerSide: 6 };

type Weights = readonly (readonly [Resource, number])[];

/** Réglages de la répartition des gisements (distances en cases, de centre à centre). */
const LAYOUT = {
  /** Écart minimal entre deux gisements : de quoi faire passer des tapis. */
  spacing: 13,
  /** Marge au bord de la carte. */
  margin: 6,
  /** Triangles et Mesures de départ : visibles dès l'ouverture, avec la place de construire. */
  start: { min: 14, max: 18 },
  /** Caisse claire et grosse caisse de départ, juste derrière. */
  drums: { min: 18, max: 22 },
} as const;

/** Couronne de gisements autour du bloc. */
interface Zone {
  readonly min: number;
  readonly max: number;
  /** Forme présente à toutes ses hauteurs, une fois chacune (null : aucune). */
  readonly pitched: PitchedShape | null;
  /** Gisements ajoutés ensuite au hasard, tant qu'il reste de la place. */
  readonly extra: number;
  readonly weights: Weights;
}

/** Du bloc vers le bord : percussions (début de partie), basse (milieu), mélodie (fin). Des Mesures partout. */
const ZONES: readonly Zone[] = [
  { min: 26, max: 40, pitched: null, extra: 10, weights: [["triangle", 3], ["bar", 3], ["diamond", 2], ["hexagon", 2]] },
  { min: 44, max: 68, pitched: "square", extra: 8, weights: [["bar", 1]] },
  { min: 72, max: 134, pitched: "circle", extra: 25, weights: [["circle", 3], ["bar", 2]] },
];

type PitchedShape = "circle" | "square";

/** Note d'un gisement (sans effet pour une percussion ou une Mesure). */
interface Pitch {
  readonly degree: number;
  readonly octaveOffset: Octave;
}

const OCTAVES: readonly Octave[] = [-1, 0, 1];

/** Toutes les hauteurs du jeu : chaque degré de la gamme, à chaque octave. */
export const ALL_PITCHES: readonly Pitch[] = OCTAVES.flatMap((octaveOffset) =>
  C_MAJOR_PENTATONIC.intervals.map((_, degree) => ({ degree, octaveOffset })),
);

const NO_PITCH: Pitch = { degree: 0, octaveOffset: 0 };

/** Un gisement au contour irrégulier : un disque et deux ou trois lobes, à moins de 4 cases du centre. */
function createDeposit(random: Random, x: number, y: number, shape: Resource, pitch: Pitch = NO_PITCH): DepositSpec {
  const lobes: Disc[] = Array.from({ length: random.int(2, 3) }, () => ({
    x: x + random.int(-2, 2),
    y: y + random.int(-2, 2),
    radius: random.int(1, 2),
  }));
  return { x, y, radius: 2, shape, ...pitch, lobes };
}

/**
 * Répartition aléatoire des gisements, entièrement fixée par `seed`. Garanties : autour du bloc, dans quatre
 * directions différentes, un gisement de triangles, un de Mesures, un de caisse claire et un de grosse
 * caisse ; plus loin, la basse à toutes ses hauteurs ; au plus loin, la mélodie à toutes les siennes.
 */
export function generateDeposits(seed: number): readonly DepositSpec[] {
  const random = createRandom(seed);
  const center = WORLD_HUB.x + WORLD_HUB.size / 2;
  const deposits: DepositSpec[] = [];
  const around = (shape: Resource, turns: number, { min, max }: { readonly min: number; readonly max: number }): void => {
    const distance = min + random.next() * (max - min);
    const a = turns * 2 * Math.PI;
    deposits.push(createDeposit(random, Math.round(center + Math.cos(a) * distance), Math.round(center + Math.sin(a) * distance), shape));
  };
  // Directions en tours : les deux percussions se placent au milieu des arcs laissés entre triangles et Mesures.
  const start = random.next();
  const gap = 0.35 + 0.3 * random.next();
  around("triangle", start, LAYOUT.start);
  around("bar", start + gap, LAYOUT.start);
  const [first, second] = random.next() < 0.5 ? (["diamond", "hexagon"] as const) : (["hexagon", "diamond"] as const);
  around(first, start + gap / 2, LAYOUT.drums);
  around(second, start + (1 + gap) / 2, LAYOUT.drums);

  for (const zone of ZONES) {
    const { pitched } = zone;
    // Les hauteurs garanties d'abord, tant que la couronne est vide.
    if (pitched) for (const pitch of ALL_PITCHES) placeInZone(random, deposits, center, zone, pitched, pitch);
    for (let i = 0; i < zone.extra; i++) {
      const shape = random.pick(zone.weights);
      placeInZone(random, deposits, center, zone, shape, shape === "circle" ? randomPitch(random) : NO_PITCH);
    }
  }
  return deposits;
}

const randomPitch = (random: Random): Pitch => ALL_PITCHES[random.int(0, ALL_PITCHES.length - 1)] ?? NO_PITCH;

/** Essaie de poser un gisement au hasard dans la couronne ; abandonne après trop d'essais (couronne pleine). */
function placeInZone(random: Random, deposits: DepositSpec[], center: number, { min, max }: Zone, shape: Resource, pitch: Pitch): void {
  const inside = (v: number): boolean => v >= LAYOUT.margin && v <= WORLD_SIZE - 1 - LAYOUT.margin;
  for (let tries = 0; tries < 400; tries++) {
    const a = random.next() * 2 * Math.PI;
    // Racine : densité uniforme sur toute la couronne.
    const distance = Math.sqrt(min ** 2 + random.next() * (max ** 2 - min ** 2));
    const [x, y] = [Math.round(center + Math.cos(a) * distance), Math.round(center + Math.sin(a) * distance)];
    if (!inside(x) || !inside(y) || deposits.some((d) => Math.hypot(d.x - x, d.y - y) < LAYOUT.spacing)) continue;
    deposits.push(createDeposit(random, x, y, shape, pitch));
    return;
  }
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
