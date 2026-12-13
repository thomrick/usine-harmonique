import { describe, expect, it } from "vitest";
import { LEVEL_1, machineAt, Simulation } from "../../src/core";
import { makeLevel, run } from "./helpers";

describe("Actions joueur", () => {
  it("pose un tapis sur une case libre", () => {
    const sim = new Simulation(LEVEL_1);
    const result = sim.place("belt", 4, 2, "RIGHT");
    expect(result.ok).toBe(true);
    expect(machineAt(sim.world, 4, 2)).toEqual({ kind: "belt", x: 4, y: 2, dir: "RIGHT" });
  });

  it("refuse une case occupée, hors grille ou un outil indisponible", () => {
    const sim = new Simulation(makeLevel({ tools: ["belt"] }));
    sim.place("belt", 1, 1, "RIGHT");
    expect(sim.place("belt", 1, 1, "UP")).toEqual({ ok: false, reason: "Case (1, 1) déjà occupée" });
    expect(sim.place("belt", 8, 0, "UP").ok).toBe(false);
    expect(sim.place("transposer", 2, 1, "UP")).toEqual({
      ok: false,
      reason: "Transpositeur indisponible dans ce niveau",
    });
  });

  it("refuse de modifier les sources et collecteurs", () => {
    const sim = new Simulation(LEVEL_1);
    expect(sim.remove(1, 2).ok).toBe(false);
    expect(sim.rotate(8, 2).ok).toBe(false);
    expect(sim.remove(5, 5)).toEqual({ ok: false, reason: "Aucune machine en (5, 5)" });
  });

  it("tourne une machine dans le sens horaire", () => {
    const sim = new Simulation(LEVEL_1);
    sim.place("transposer", 4, 2, "RIGHT");
    expect(sim.rotate(4, 2)).toEqual({ ok: true, value: "DOWN" });
    expect(sim.setDirection(4, 2, "UP")).toEqual({ ok: true, value: "UP" });
  });

  it("détruit et renvoie la particule portée par une machine supprimée", () => {
    const sim = new Simulation(LEVEL_1);
    sim.place("belt", 2, 2, "RIGHT");
    run(sim, 1);
    const result = sim.remove(2, 2);
    expect(result.ok && result.value.removedTokens[0]?.id).toBe("n0");
    expect(sim.world.items.every((slot) => slot === null)).toBe(true);
  });

  it("incrémente la version du monde à chaque changement de machine", () => {
    const sim = new Simulation(LEVEL_1);
    const v0 = sim.world.version;
    sim.place("belt", 2, 2, "RIGHT");
    sim.rotate(2, 2);
    sim.remove(2, 2);
    expect(sim.world.version).toBe(v0 + 3);
  });
});
