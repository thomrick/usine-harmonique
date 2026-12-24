/** Tirages pseudo-aléatoires reproductibles : la même graine donne toujours la même suite. */
export interface Random {
  /** Réel dans [0, 1[. */
  next(): number;
  /** Entier dans [min, max], bornes comprises. */
  int(min: number, max: number): number;
  /** Tirage pondéré. */
  pick<T>(weighted: readonly (readonly [T, number])[]): T;
}

/** Graines acceptées : entiers non signés sur 32 bits. */
export const isSeed = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 0xffffffff;

/** Générateur mulberry32. */
export function createRandom(seed: number): Random {
  let state = seed >>> 0;
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  return {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    pick: (weighted) => {
      let left = next() * weighted.reduce((sum, [, weight]) => sum + weight, 0);
      for (const [value, weight] of weighted) {
        left -= weight;
        if (left < 0) return value;
      }
      const last = weighted[weighted.length - 1];
      if (!last) throw new Error("Tirage dans une liste vide");
      return last[0];
    },
  };
}
