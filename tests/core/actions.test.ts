import { describe, expect, it } from "vitest";
import { machineAt, Simulation } from "../../src/core";
import { makeSetup, run } from "./helpers";

/** Le monde du jeu (Niveau 1) : bloc central en (20..27, 20..27), Mi autour de (11, 29), Do aigu de la basse autour de (26, 36). */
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
    expect(sim.place("belt", 48, 0, "UP").ok).toBe(false);
    expect(sim.place("belt", 24, 24, "UP")).toEqual({ ok: false, reason: "Le bloc central est réservé" });
    expect(sim.place("transposer", 2, 1, "UP")).toEqual({ ok: false, reason: "Transpositeur indisponible dans ce niveau" });
  });

  it("pose une Source uniquement sur un gisement ; elle en extrait la forme et la note", () => {
    const sim = game();
    expect(sim.place("source", 10, 40, "RIGHT")).toEqual({ ok: false, reason: "Une Source se pose sur un gisement de formes" });
    expect(sim.place("source", 12, 29, "RIGHT").ok).toBe(true);
    expect(machineAt(sim.world, 12, 29)).toMatchObject({ kind: "source", shape: "circle", degree: 2, octaveOffset: 0, interval: 4, offset: 0 });
    expect(sim.place("source", 26, 35, "UP").ok).toBe(true);
    expect(machineAt(sim.world, 26, 35)).toMatchObject({ shape: "square", degree: 0, octaveOffset: 1 });
  });

  it("règle la cadence (noire, croche, blanche, ronde) et le décalage d'une Source, par croches", () => {
    const sim = game();
    sim.place("source", 12, 29, "RIGHT");
    expect([1, 2, 3, 4].map(() => sim.cycleCadence(12, 29))).toEqual([2, 8, 16, 4].map((value) => ({ ok: true, value })));
    expect([1, 2].map(() => sim.cycleOffset(12, 29))).toEqual([{ ok: true, value: 2 }, { ok: true, value: 0 }]);
    sim.cycleCadence(12, 29);
    sim.cycleCadence(12, 29);
    sim.cycleOffset(12, 29);
    sim.cycleOffset(12, 29);
    expect(sim.cycleOffset(12, 29)).toEqual({ ok: true, value: 6 });
    // Retour à la noire : un décalage de 6 ticks n'y a plus de sens, il revient à 0.
    sim.cycleCadence(12, 29);
    sim.cycleCadence(12, 29);
    expect(machineAt(sim.world, 12, 29)).toMatchObject({ interval: 4, offset: 0 });
    expect(sim.cycleOffset(30, 30)).toEqual({ ok: false, reason: "Aucune machine en (30, 30)" });
  });

  it("les Collecteurs sont déjà attachés au bloc central : ni posés, ni tournés, ni supprimés", () => {
    const sim = game();
    const fixed = { ok: false, reason: "Les Collecteurs sont attachés au bloc central" };
    expect(machineAt(sim.world, 19, 22)).toEqual({ kind: "collector", x: 19, y: 22 });
    expect(sim.place("belt", 19, 22, "RIGHT")).toEqual(fixed);
    expect(sim.rotate(19, 22)).toEqual(fixed);
    expect(sim.setDirection(19, 22, "UP")).toEqual(fixed);
    expect(sim.remove(19, 22)).toEqual(fixed);
  });

  it("garde libres les emplacements verrouillés du bloc", () => {
    const sim = game();
    expect(machineAt(sim.world, 19, 20)).toBeNull();
    expect(sim.place("belt", 19, 20, "RIGHT")).toEqual({ ok: false, reason: "Emplacement de Collecteur verrouillé" });
  });

  it("tourne, oriente et supprime toutes les machines du joueur, Sources comprises", () => {
    const sim = game();
    sim.place("source", 12, 29, "RIGHT");
    expect(sim.rotate(12, 29)).toEqual({ ok: true, value: "DOWN" });
    expect(sim.setDirection(12, 29, "UP")).toEqual({ ok: true, value: "UP" });
    expect(sim.remove(12, 29).ok).toBe(true);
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
