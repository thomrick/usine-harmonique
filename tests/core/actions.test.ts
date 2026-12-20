import { describe, expect, it } from "vitest";
import { machineAt, Simulation } from "../../src/core";
import { makeSetup, run } from "./helpers";

/** Le monde du jeu (Niveau 1) : bloc central en (46..53, 46..53), cercles autour de (38, 49). */
const game = () => new Simulation();

describe("Actions joueur", () => {
  it("pose un tapis sur une case libre", () => {
    const sim = game();
    expect(sim.place("belt", 10, 10, "RIGHT").ok).toBe(true);
    expect(machineAt(sim.world, 10, 10)).toEqual({ kind: "belt", x: 10, y: 10, dir: "RIGHT" });
  });

  it("refuse une case occupée, hors grille, le bloc central ou un outil indisponible", () => {
    const sim = game();
    sim.place("belt", 10, 10, "RIGHT");
    expect(sim.place("belt", 10, 10, "UP")).toEqual({ ok: false, reason: "Case (10, 10) déjà occupée" });
    expect(sim.place("belt", 100, 0, "UP").ok).toBe(false);
    expect(sim.place("belt", 50, 50, "UP")).toEqual({ ok: false, reason: "Le bloc central est réservé" });
    expect(sim.place("transposer", 2, 1, "UP")).toEqual({ ok: false, reason: "Transpositeur indisponible dans ce niveau" });
  });

  it("pose une Source uniquement sur un gisement ; elle en extrait la forme", () => {
    const sim = game();
    expect(sim.place("source", 10, 40, "RIGHT")).toEqual({ ok: false, reason: "Une Source se pose sur un gisement de formes" });
    expect(sim.place("source", 40, 49, "RIGHT").ok).toBe(true);
    expect(machineAt(sim.world, 40, 49)).toMatchObject({ kind: "source", shape: "circle", degree: 0, interval: 4 });
    expect(sim.place("source", 50, 38, "DOWN").ok).toBe(true);
    expect(machineAt(sim.world, 50, 38)).toMatchObject({ shape: "square" });
  });

  it("les Collecteurs sont déjà attachés au bloc central : ni posés, ni tournés, ni supprimés", () => {
    const sim = game();
    const fixed = { ok: false, reason: "Les Collecteurs sont attachés au bloc central" };
    expect(machineAt(sim.world, 45, 49)).toEqual({ kind: "collector", x: 45, y: 49 });
    expect(sim.place("belt", 45, 49, "RIGHT")).toEqual(fixed);
    expect(sim.rotate(45, 49)).toEqual(fixed);
    expect(sim.setDirection(45, 49, "UP")).toEqual(fixed);
    expect(sim.remove(45, 49)).toEqual(fixed);
  });

  it("garde libres les emplacements verrouillés du bloc", () => {
    const sim = game();
    expect(machineAt(sim.world, 45, 46)).toBeNull();
    expect(sim.place("belt", 45, 46, "RIGHT")).toEqual({ ok: false, reason: "Emplacement de Collecteur verrouillé" });
  });

  it("tourne, oriente et supprime toutes les machines du joueur, Sources comprises", () => {
    const sim = game();
    sim.place("source", 40, 49, "RIGHT");
    expect(sim.rotate(40, 49)).toEqual({ ok: true, value: "DOWN" });
    expect(sim.setDirection(40, 49, "UP")).toEqual({ ok: true, value: "UP" });
    expect(sim.remove(40, 49).ok).toBe(true);
    expect(sim.remove(5, 5)).toEqual({ ok: false, reason: "Aucune machine en (5, 5)" });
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
