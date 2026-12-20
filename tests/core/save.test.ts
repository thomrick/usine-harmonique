import { describe, expect, it } from "vitest";
import { machineAt, SAVE_VERSION, Simulation } from "../../src/core";
import { atLevel, buildLevel1, buildLevel2, makeSetup, mustPlace, ofType, run, testLevel } from "./helpers";

/** Aller-retour JSON, comme dans le localStorage. */
const throughJson = (sim: Simulation): unknown => JSON.parse(JSON.stringify(sim.save()));

describe("Sauvegarde de la partie", () => {
  it("garde les machines du joueur, le niveau et les parts, sans les Collecteurs ni les particules", () => {
    const sim = new Simulation();
    buildLevel1(sim);
    run(sim, 30);
    const save = sim.save();
    expect(save).toMatchObject({ version: SAVE_VERSION, completed: [], levelId: "rythme", progress: 7, counts: [7], openSlotsPerSide: 4 });
    expect(save.machines).toEqual([
      { kind: "belt", x: 55, y: 50, dir: "LEFT" },
      { kind: "belt", x: 56, y: 50, dir: "LEFT" },
      { kind: "belt", x: 57, y: 50, dir: "LEFT" },
      { kind: "belt", x: 58, y: 50, dir: "LEFT" },
      { kind: "belt", x: 59, y: 50, dir: "LEFT" },
      { kind: "source", x: 60, y: 50, dir: "LEFT" },
    ]);
  });

  it("recharge une partie qui reprend là où elle s'était arrêtée", () => {
    const first = new Simulation();
    buildLevel1(first);
    run(first, 30);
    const data = throughJson(first);

    const second = new Simulation();
    expect(second.load(data)).toEqual({ ok: true, value: { placed: 6, skipped: 0 } });
    expect(second.world.progress).toBe(7);
    expect(machineAt(second.world, 60, 50)).toMatchObject({ kind: "source", shape: "triangle", dir: "LEFT" });
    expect(machineAt(second.world, 54, 50)?.kind).toBe("collector");
    const ticks = run(second, 60);
    expect(ofType(ticks.flat(), "LEVEL_COMPLETE")).toHaveLength(1);
    expect(second.level?.id).toBe("melodie");
  });

  it("garde le détail des parts d'un niveau à plusieurs parts", () => {
    const sim = atLevel(2);
    buildLevel2(sim);
    run(sim, 10);
    const loaded = new Simulation();
    loaded.load(throughJson(sim));
    expect(loaded.world.counts).toEqual(sim.world.counts);
    expect(loaded.world.progress).toBe(sim.world.progress);
  });

  it("garde les niveaux terminés et la fin de partie (écoute libre)", () => {
    expect(atLevel(2).save()).toMatchObject({ completed: ["rythme"], levelId: "melodie" });
    expect(atLevel(4).save()).toMatchObject({ completed: ["rythme", "melodie", "contretemps"], levelId: "groove" });
    const finished = atLevel(5);
    expect(finished.save()).toMatchObject({ completed: ["rythme", "melodie", "contretemps", "groove"], levelId: null });
    const loaded = new Simulation();
    loaded.load(throughJson(finished));
    expect(loaded.completed).toBe(true);
  });

  it("propose un niveau ajouté après la fin d'une partie sauvegardée", () => {
    const sim = new Simulation();
    const data = { version: SAVE_VERSION, completed: ["rythme"], levelId: null, progress: 0, openSlotsPerSide: 4, machines: [] };
    expect(sim.load(data).ok).toBe(true);
    expect(sim.level?.id).toBe("melodie");
  });

  it("une sauvegarde de l'ancienne progression (ids disparus) repart du Niveau 1 en gardant l'usine", () => {
    const old = {
      version: SAVE_VERSION,
      completed: ["level-1", "level-2", "level-3"],
      levelId: null,
      progress: 0,
      openSlotsPerSide: 4,
      machines: [{ kind: "source", x: 60, y: 50, dir: "LEFT" }],
    };
    const sim = new Simulation();
    expect(sim.load(old)).toEqual({ ok: true, value: { placed: 1, skipped: 0 } });
    expect([sim.level?.id, sim.world.counts]).toEqual(["rythme", [0]]);
    const v1 = new Simulation();
    expect(v1.load({ version: 1, levelId: null, progress: 0, openSlotsPerSide: 4, machines: [] }).ok).toBe(true);
    expect(v1.level?.id).toBe("rythme");
  });

  it("ignore les machines qui n'ont plus leur place, sans refuser le reste", () => {
    const sim = new Simulation();
    const data = {
      version: SAVE_VERSION,
      completed: [],
      levelId: "rythme",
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
      version: SAVE_VERSION, completed: [], levelId: null, progress: 0, openSlotsPerSide: 4, machines: [{ kind: "collector", x: 0, y: 0, dir: "UP" }],
    }, {
      version: SAVE_VERSION, completed: [3], levelId: null, progress: 0, openSlotsPerSide: 4, machines: [],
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

  it("garde la cadence des Sources (champ absent : cadence par défaut)", () => {
    const sim = new Simulation();
    mustPlace(sim, "source", 40, 49, "RIGHT");
    mustPlace(sim, "source", 39, 48, "RIGHT");
    expect(sim.cycleCadence(40, 49).ok).toBe(true);
    const save = sim.save();
    expect(save.machines.filter((m) => m.kind === "source")).toEqual([
      { kind: "source", x: 39, y: 48, dir: "RIGHT" },
      { kind: "source", x: 40, y: 49, dir: "RIGHT", interval: 8 },
    ]);
    const loaded = new Simulation();
    expect(loaded.load(throughJson(sim)).ok).toBe(true);
    const intervals = [machineAt(loaded.world, 40, 49), machineAt(loaded.world, 39, 48)].map((m) => (m?.kind === "source" ? m.interval : null));
    expect(intervals).toEqual([8, 4]);
  });

  it("refuse une cadence inconnue, ou une cadence sur une machine qui n'est pas une Source", () => {
    const base = { version: SAVE_VERSION, completed: [], levelId: null, progress: 0, openSlotsPerSide: 4 };
    for (const machine of [
      { kind: "source", x: 40, y: 49, dir: "RIGHT", interval: 5 },
      { kind: "belt", x: 41, y: 49, dir: "RIGHT", interval: 8 },
    ]) {
      expect(new Simulation().load({ ...base, machines: [machine] })).toEqual({ ok: false, reason: "Sauvegarde invalide : machine" });
    }
  });
});
