import { describe, expect, it } from "vitest";
import { createWorld, depositAt, hubSlotAt, hubSlots, isHubCell, isSlotOpen, LEVELS, SHAPES, WORLD_MAP, type HubSpec } from "../../src/core";

const HUB: HubSpec = { x: 46, y: 46, size: 8, openSlotsPerSide: 4 };

describe("Bloc central", () => {
  it("occupe un carré de 8 × 8 cases", () => {
    expect(isHubCell(HUB, 46, 46)).toBe(true);
    expect(isHubCell(HUB, 53, 53)).toBe(true);
    expect(isHubCell(HUB, 54, 50)).toBe(false);
  });

  it("offre 8 emplacements par côté, collés au bloc", () => {
    expect(hubSlots(HUB)).toHaveLength(32);
    expect(hubSlotAt(HUB, 46, 45)).toEqual({ side: "UP", index: 0 });
    expect(hubSlotAt(HUB, 53, 54)).toEqual({ side: "DOWN", index: 7 });
    expect(hubSlotAt(HUB, 45, 50)).toEqual({ side: "LEFT", index: 4 });
    expect(hubSlotAt(HUB, 54, 46)).toEqual({ side: "RIGHT", index: 0 });
    expect(hubSlotAt(HUB, 45, 45)).toBeNull();
    expect(hubSlotAt(HUB, 50, 50)).toBeNull();
  });

  it("n'ouvre au départ que les 4 emplacements centraux de chaque côté", () => {
    const open = [0, 1, 2, 3, 4, 5, 6, 7].filter((index) => isSlotOpen(HUB, 4, { side: "UP", index }));
    expect(open).toEqual([2, 3, 4, 5]);
    expect([0, 1, 2, 3, 4, 5, 6, 7].every((index) => isSlotOpen(HUB, 8, { side: "LEFT", index }))).toBe(true);
  });
});

describe("Carte du jeu", () => {
  const world = createWorld(WORLD_MAP, LEVELS);

  const GAME_HUB: HubSpec = { x: 20, y: 20, size: 8, openSlotsPerSide: 6 };

  it("fait 48 × 48 cases ; seuls les 24 Collecteurs des emplacements ouverts sont en place", () => {
    expect([world.width, world.height]).toEqual([48, 48]);
    const machines = world.machines.filter((m) => m !== null);
    expect(machines).toHaveLength(24);
    for (const { x, y, slot } of hubSlots(GAME_HUB)) {
      expect(world.machines[y * 48 + x]?.kind ?? null).toBe(isSlotOpen(GAME_HUB, 6, slot) ? "collector" : null);
    }
  });

  it("joue au tempo du thème, 100 BPM, avec une mesure de latence", () => {
    expect(WORLD_MAP.bpm).toBe(100);
    expect(world.latency).toBe(16);
  });

  it("a des gisements de notes de chaque forme autour du bloc, jamais sur le bloc ni ses emplacements", () => {
    expect(depositAt(world, 36, 21)).toEqual({ shape: "triangle", degree: 0, octaveOffset: 0 });
    expect(depositAt(world, 36, 25)?.shape).toBe("diamond");
    expect(depositAt(world, 36, 29)?.shape).toBe("hexagon");
    expect(depositAt(world, 22, 36)).toEqual({ shape: "square", degree: 0, octaveOffset: 0 });
    expect(depositAt(world, 26, 36)).toEqual({ shape: "square", degree: 0, octaveOffset: 1 });
    expect([21, 25, 29].map((y) => depositAt(world, 11, y)?.degree)).toEqual([0, 1, 2]);
    expect([22, 26].map((x) => depositAt(world, x, 11)?.degree)).toEqual([3, 4]);
    expect(new Set(world.deposits.map((d) => d?.shape).filter(Boolean))).toEqual(new Set(SHAPES));
    for (const { x, y } of hubSlots(GAME_HUB)) expect(depositAt(world, x, y)).toBeNull();
  });
});
