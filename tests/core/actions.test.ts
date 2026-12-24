import { describe, expect, it } from "vitest";
import { machineAt, Simulation } from "../../src/core";
import { makeSetup, run } from "./helpers";
import { newGame as game } from "./levels/solutions";

/** Le monde du jeu (graine de référence) : bloc central en (96..103, 96..103), triangles autour de (96, 83), Mesures autour de (114, 107). */
describe("Actions joueur", () => {
  it("pose un tapis sur une case libre", () => {
    const sim = game();
    expect(sim.place("belt", 10, 10, "RIGHT").ok).toBe(true);
    expect(machineAt(sim.world, 10, 10)).toEqual({ kind: "belt", x: 10, y: 10, dir: "RIGHT" });
  });

  it("refuse une case occupée, hors grille, le bloc central ou un outil indisponible", () => {
    const sim = game();
    sim.place("belt", 10, 10, "RIGHT");
    expect(sim.place("belt", 10, 10, "UP")).toEqual({ ok: false, reason: "cell-occupied", params: { x: 10, y: 10 } });
    expect(sim.place("belt", 200, 0, "UP").ok).toBe(false);
    expect(sim.place("belt", 99, 99, "UP")).toEqual({ ok: false, reason: "hub-reserved" });
    expect(sim.place("transposer", 2, 1, "UP")).toEqual({ ok: false, reason: "machine-unavailable", params: { kind: "transposer" } });
  });

  it("pose une Source uniquement sur un gisement ; elle en extrait la ressource, à un rythme fixe", () => {
    const sim = game();
    expect(sim.place("source", 90, 100, "RIGHT")).toEqual({ ok: false, reason: "source-needs-deposit" });
    expect(sim.place("source", 97, 84, "RIGHT").ok).toBe(true);
    expect(machineAt(sim.world, 97, 84)).toMatchObject({ kind: "source", shape: "triangle", interval: 4 });
    expect(sim.place("source", 114, 107, "UP").ok).toBe(true);
    expect(machineAt(sim.world, 114, 107)).toMatchObject({ shape: "bar", interval: 16 });
  });

  it("les entrées du Récepteur sont fixes : ni posés, ni tournés, ni supprimés", () => {
    const sim = game();
    const fixed = { ok: false, reason: "collector-fixed" };
    expect(machineAt(sim.world, 95, 98)).toEqual({ kind: "collector", x: 95, y: 98 });
    expect(sim.place("belt", 95, 98, "RIGHT")).toEqual(fixed);
    expect(sim.rotate(95, 98)).toEqual(fixed);
    expect(sim.setDirection(95, 98, "UP")).toEqual(fixed);
    expect(sim.remove(95, 98)).toEqual(fixed);
  });

  it("garde libres les emplacements d'entrée verrouillés, aux coins du bloc", () => {
    const locked = { ok: false, reason: "collector-slot-locked" };
    expect(game().place("belt", 95, 96, "RIGHT")).toEqual(locked);
    expect(game().place("belt", 103, 104, "UP")).toEqual(locked);
    expect(game().place("belt", 95, 95, "RIGHT").ok).toBe(true);
  });

  it("tourne, oriente et supprime toutes les machines du joueur, Sources comprises", () => {
    const sim = game();
    sim.place("source", 97, 84, "RIGHT");
    expect(sim.rotate(97, 84)).toEqual({ ok: true, value: "DOWN" });
    expect(sim.setDirection(97, 84, "UP")).toEqual({ ok: true, value: "UP" });
    expect(sim.remove(97, 84).ok).toBe(true);
    expect(sim.remove(5, 5)).toEqual({ ok: false, reason: "no-machine", params: { x: 5, y: 5 } });
  });

  it("détruit et renvoie la particule portée par une machine supprimée", () => {
    const sim = new Simulation(makeSetup({ sources: [{ x: 1, y: 2, dir: "RIGHT", shape: "circle" }] }));
    sim.place("belt", 2, 2, "RIGHT");
    run(sim, 1);
    const result = sim.remove(2, 2);
    expect(result.ok && result.value.removedTokens[0]?.id).toBe("n0");
    expect(sim.world.items.every((slot) => slot === null)).toBe(true);
  });

  it("incrémente la version du monde à chaque changement de machine", () => {
    const sim = game();
    const v0 = sim.world.version;
    sim.place("belt", 2, 2, "RIGHT");
    sim.rotate(2, 2);
    sim.remove(2, 2);
    expect(sim.world.version).toBe(v0 + 3);
  });
});
