import { describe, expect, it } from "vitest";
import { gameSetup, LEVELS, machineAt, SAVE_VERSION, savedSeed, Simulation } from "../../src/core";
import { makeSetup, mustPlace, ofType, run, testLevel } from "./helpers";
import { atLevel, buildLevel1, buildLevel2, newGame, SEED } from "./levels/solutions";

/** Aller-retour JSON, comme dans le localStorage. */
const throughJson = (sim: Simulation): unknown => JSON.parse(JSON.stringify(sim.save()));

const ids = (n: number): string[] => LEVELS.slice(0, n).map((l) => l.id);

const BASE = { version: SAVE_VERSION, seed: SEED, completed: [], levelId: null, counts: [], openSlotsPerSide: 6, machines: [] };

describe("Sauvegarde de la partie", () => {
  it("garde la carte, les machines du joueur et le niveau, sans les Récepteurs ni les particules", () => {
    const sim = newGame();
    buildLevel1(sim);
    run(sim, 30);
    const save = sim.save();
    expect(save).toMatchObject({ version: SAVE_VERSION, seed: SEED, completed: [], levelId: "notes-charleston", openSlotsPerSide: 6 });
    expect(save.machines).toHaveLength(9);
    expect(save.machines).toContainEqual({ kind: "source", x: 97, y: 86, dir: "DOWN" });
  });

  it("recharge une partie, sur sa carte, qui reprend là où elle s'était arrêtée", () => {
    const first = newGame();
    buildLevel1(first);
    run(first, 32);
    const { progress } = first.world;
    expect(progress).toBeGreaterThan(0);
    const data = throughJson(first);
    const second = new Simulation(gameSetup(savedSeed(data) ?? 0));
    expect(second.load(data)).toEqual({ ok: true, value: { placed: 9, skipped: 0 } });
    expect(second.world.progress).toBe(progress);
    expect(machineAt(second.world, 97, 86)).toEqual(machineAt(newWith(buildLevel1).world, 97, 86));
    expect(ofType(run(second, 80).flat(), "LEVEL_COMPLETE")).toHaveLength(1);
    expect(second.level?.id).toBe("mesures-charleston");
  });

  it("garde un Imprimeur une seule fois, et le repose sur ses 8 cases", () => {
    const sim = atLevel(2);
    buildLevel2(sim);
    const save = sim.save();
    expect(save.machines.filter((m) => m.kind === "printer")).toEqual([{ kind: "printer", x: 106, y: 91, dir: "LEFT" }]);
    const loaded = newGame();
    expect(loaded.load(throughJson(sim))).toEqual({ ok: true, value: { placed: save.machines.length, skipped: 0 } });
    for (let x = 99; x <= 106; x++) expect(machineAt(loaded.world, x, 91)?.kind).toBe("printer");
    expect(ofType(run(loaded, 200).flat(), "LEVEL_COMPLETE")).toHaveLength(1);
  });

  it("garde les niveaux terminés et l'écoute libre", () => {
    expect(atLevel(2).save()).toMatchObject({ completed: ids(1), levelId: "mesures-charleston" });
    const finished = atLevel(LEVELS.length + 1);
    expect(finished.save()).toMatchObject({ completed: ids(LEVELS.length), levelId: null });
    const loaded = newGame();
    loaded.load(throughJson(finished));
    expect(loaded.completed).toBe(true);
  });

  it("propose un niveau ajouté après la fin d'une partie sauvegardée", () => {
    const sim = newGame();
    expect(sim.load({ ...BASE, completed: ids(1) }).ok).toBe(true);
    expect(sim.level?.id).toBe("mesures-charleston");
  });

  it("ignore les machines qui n'ont plus leur place, sans refuser le reste", () => {
    const sim = newGame();
    const machines = [
      { kind: "source", x: 90, y: 100, dir: "UP" }, // hors gisement
      { kind: "belt", x: 99, y: 99, dir: "UP" }, // sur le bloc central
      { kind: "belt", x: 95, y: 98, dir: "UP" }, // sur un Récepteur
      { kind: "belt", x: 220, y: 0, dir: "UP" }, // hors carte
      { kind: "belt", x: 10, y: 10, dir: "DOWN" },
      { kind: "printer", x: 10, y: 5, dir: "DOWN" }, // chevauche le tapis précédent
    ];
    expect(sim.load({ ...BASE, machines })).toEqual({ ok: true, value: { placed: 1, skipped: 5 } });
    expect(machineAt(sim.world, 10, 10)).toEqual({ kind: "belt", x: 10, y: 10, dir: "DOWN" });
  });

  it("refuse une sauvegarde corrompue, d'une autre version ou d'une autre carte, sans toucher au monde", () => {
    for (const data of [
      null,
      "texte",
      { version: 99 },
      { version: 1, levelId: null, progress: 0, openSlotsPerSide: 4, machines: [] },
      { ...BASE, version: 3 },
      { ...BASE, seed: SEED + 1 },
      { ...BASE, seed: -1 },
      { ...BASE, levelId: 3 },
      { ...BASE, counts: ["a"] },
      { ...BASE, completed: [3] },
      { ...BASE, machines: [{ kind: "collector", x: 0, y: 0, dir: "UP" }] },
      { ...BASE, machines: [{ kind: "belt", x: 0.5, y: 0, dir: "UP" }] },
    ]) {
      const sim = newGame();
      const before = sim.world.version;
      expect(sim.load(data).ok).toBe(false);
      expect(sim.world.version).toBe(before);
    }
    expect(savedSeed({ ...BASE, version: 3 })).toBeNull();
  });

  it("un niveau inconnu (liste modifiée) laisse le niveau en cours inchangé", () => {
    const sim = new Simulation(makeSetup({ levels: [testLevel({ id: "a" })] }));
    mustPlace(sim, "belt", 1, 1);
    const loaded = new Simulation(makeSetup({ levels: [testLevel({ id: "a" })] }));
    expect(loaded.load({ ...sim.save(), levelId: "disparu", counts: [5] }).ok).toBe(true);
    expect(loaded.level?.id).toBe("a");
    expect(loaded.world.progress).toBe(0);
  });
});

function newWith(build: (sim: Simulation) => void): Simulation {
  const sim = newGame();
  build(sim);
  return sim;
}
