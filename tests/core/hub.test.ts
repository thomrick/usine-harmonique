import { describe, expect, it } from "vitest";
import { createWorld, depositAt, hubSlotAt, hubSlots, isHubCell, isSlotOpen, LEVELS, WORLD_MAP, type HubSpec } from "../../src/core";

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

  it("fait 100 × 100 cases ; seuls les 16 Collecteurs des emplacements ouverts sont en place", () => {
    expect([world.width, world.height]).toEqual([100, 100]);
    const machines = world.machines.filter((m) => m !== null);
    expect(machines).toHaveLength(16);
    expect(machines.every((m) => m.kind === "collector" && hubSlotAt(HUB, m.x, m.y) !== null)).toBe(true);
    for (const { x, y, slot } of hubSlots(HUB)) {
      expect(world.machines[y * 100 + x]?.kind ?? null).toBe(isSlotOpen(HUB, 4, slot) ? "collector" : null);
    }
  });

  it("joue à 120 BPM", () => {
    expect(WORLD_MAP.bpm).toBe(120);
  });

  it("a des gisements de chaque forme près du bloc central, jamais sur le bloc ni ses emplacements", () => {
    expect(depositAt(world, 38, 49)).toBe("circle");
    expect(depositAt(world, 50, 38)).toBe("square");
    expect(depositAt(world, 62, 50)).toBe("triangle");
    for (const { x, y } of hubSlots(HUB)) expect(depositAt(world, x, y)).toBeNull();
    expect(depositAt(world, 50, 50)).toBeNull();
  });
});
