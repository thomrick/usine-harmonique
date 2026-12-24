import { describe, expect, it } from "vitest";
import { createWorld, createWorldMap, generateDeposits, hubEntries, hubSlots, LEVELS, WORLD_HUB, type Resource } from "../../src/core";

const SEEDS = Array.from({ length: 100 }, (_, i) => i * 7919);
const world = (seed: number) => createWorld(createWorldMap(seed), LEVELS);
const distance = ({ x, y }: { x: number; y: number }): number => Math.hypot(x - 100, y - 100);

describe("Carte du jeu", () => {
  it("fait 200 × 200 cases, avec le bloc et ses 24 entrées au milieu", () => {
    const w = world(1);
    expect([w.width, w.height, w.seed]).toEqual([200, 200, 1]);
    expect(w.machines.filter((m) => m !== null)).toHaveLength(24);
    for (const { x, y } of hubEntries(WORLD_HUB)) expect(w.machines[y * 200 + x]?.kind).toBe("collector");
  });

  it("une graine donne toujours la même carte, deux graines des cartes différentes", () => {
    expect(generateDeposits(42)).toEqual(generateDeposits(42));
    expect(generateDeposits(42)).not.toEqual(generateDeposits(43));
  });

  it("chaque carte a ses quatre gisements de percussions près du bloc, avec la place de poser des Sources", () => {
    for (const seed of SEEDS) {
      const near = generateDeposits(seed).filter((d) => distance(d) < 24);
      expect(near.map((d) => d.shape).sort(), `graine ${seed}`).toEqual(["bar", "diamond", "hexagon", "triangle"]);
      expect(near.filter((d) => distance(d) < 20).map((d) => d.shape)).toEqual(expect.arrayContaining(["triangle", "bar"]));
      const w = world(seed);
      for (const { x, y, shape } of near) {
        const cells = w.deposits.filter((d, i) => d === w.deposits[y * 200 + x] && Math.abs((i % 200) - x) < 6);
        expect(cells.length, `graine ${seed}, ${shape}`).toBeGreaterThanOrEqual(21);
      }
    }
  });

  it("répartit partout des gisements espacés, à l'écart du bloc", () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const deposits = generateDeposits(seed);
      expect(deposits.length).toBeGreaterThan(70);
      deposits.forEach((a, i) => {
        for (const b of deposits.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(12);
      });
      const quarters = new Set(deposits.map((d) => `${d.x < 100}:${d.y < 100}`));
      expect(quarters.size).toBe(4);
      const w = world(seed);
      for (const { x, y } of hubSlots(WORLD_HUB)) expect(w.deposits[y * 200 + x]).toBeNull();
    }
  });

  it("propose toutes les ressources, mais mélodie et basse seulement loin du bloc", () => {
    const deposits = SEEDS.flatMap((seed) => generateDeposits(seed));
    expect(new Set(deposits.map((d) => d.shape))).toEqual(new Set<Resource>(["triangle", "bar", "diamond", "hexagon", "circle", "square"]));
    for (const d of deposits) if (d.shape === "circle" || d.shape === "square") expect(distance(d)).toBeGreaterThanOrEqual(45);
  });
});
