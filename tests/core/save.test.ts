import { describe, expect, it } from "vitest";
import { machineAt, SAVE_VERSION, Simulation } from "../../src/core";
import { buildLevel1, mustPlace, ofType, run, testLevel, makeSetup } from "./helpers";

/** Aller-retour JSON, comme dans le localStorage. */
const throughJson = (sim: Simulation): unknown => JSON.parse(JSON.stringify(sim.save()));

describe("Sauvegarde de la partie", () => {
  it("garde les machines du joueur, le niveau et la progression, sans les Collecteurs ni les particules", () => {
    const sim = new Simulation();
    buildLevel1(sim);
    run(sim, 30);
    const save = sim.save();
    expect(save).toMatchObject({ version: SAVE_VERSION, levelId: "level-1", progress: 7, openSlotsPerSide: 4 });
    expect(save.machines).toEqual([
      { kind: "source", x: 40, y: 49, dir: "RIGHT" },
      { kind: "belt", x: 41, y: 49, dir: "RIGHT" },
      { kind: "belt", x: 42, y: 49, dir: "RIGHT" },
      { kind: "belt", x: 43, y: 49, dir: "RIGHT" },
      { kind: "belt", x: 44, y: 49, dir: "RIGHT" },
    ]);
  });

  it("recharge une partie qui reprend là où elle s'était arrêtée", () => {
    const first = new Simulation();
    buildLevel1(first);
    run(first, 30);
    const data = throughJson(first);

    const second = new Simulation();
    expect(second.load(data)).toEqual({ ok: true, value: { placed: 5, skipped: 0 } });
    expect(second.world.progress).toBe(7);
    expect(machineAt(second.world, 40, 49)).toMatchObject({ kind: "source", shape: "circle", dir: "RIGHT" });
    expect(machineAt(second.world, 45, 49)?.kind).toBe("collector");
    const ticks = run(second, 60);
    expect(ofType(ticks.flat(), "LEVEL_COMPLETE")).toHaveLength(1);
    expect(second.completed).toBe(true);
  });

  it("garde la fin de partie (écoute libre)", () => {
    const sim = new Simulation();
    buildLevel1(sim);
    run(sim, 81);
    const loaded = new Simulation();
    loaded.load(throughJson(sim));
    expect(sim.save().levelId).toBeNull();
    expect(loaded.completed).toBe(true);
  });

  it("ignore les machines qui n'ont plus leur place, sans refuser le reste", () => {
    const sim = new Simulation();
    const data = {
      version: SAVE_VERSION,
      levelId: "level-1",
      progress: 3,
      openSlotsPerSide: 4,
      machines: [
        { kind: "source", x: 10, y: 40, dir: "UP" }, // hors gisement
        { kind: "belt", x: 50, y: 50, dir: "UP" }, // sur le bloc central
        { kind: "belt", x: 45, y: 49, dir: "UP" }, // sur un Collecteur
        { kind: "belt", x: 120, y: 0, dir: "UP" }, // hors carte
        { kind: "belt", x: 10, y: 10, dir: "DOWN" },
      ],
    };
    expect(sim.load(data)).toEqual({ ok: true, value: { placed: 1, skipped: 4 } });
    expect(machineAt(sim.world, 10, 10)).toEqual({ kind: "belt", x: 10, y: 10, dir: "DOWN" });
    expect(sim.world.progress).toBe(3);
  });

  it("refuse une sauvegarde corrompue ou d'une autre version, sans toucher au monde", () => {
    for (const data of [null, "texte", { version: 99 }, { version: SAVE_VERSION, levelId: 3 }, {
      version: SAVE_VERSION, levelId: null, progress: 0, openSlotsPerSide: 4, machines: [{ kind: "collector", x: 0, y: 0, dir: "UP" }],
    }]) {
      const sim = new Simulation();
      const before = sim.world.version;
      expect(sim.load(data).ok).toBe(false);
      expect(sim.world.version).toBe(before);
    }
  });

  it("un niveau inconnu (liste modifiée) laisse le niveau en cours inchangé", () => {
    const sim = new Simulation(makeSetup({ levels: [testLevel({ id: "a" })] }));
    mustPlace(sim, "belt", 1, 1);
    const data = { ...sim.save(), levelId: "disparu", progress: 5 };
    const loaded = new Simulation(makeSetup({ levels: [testLevel({ id: "a" })] }));
    expect(loaded.load(data).ok).toBe(true);
    expect(loaded.level?.id).toBe("a");
    expect(loaded.world.progress).toBe(0);
  });
});
