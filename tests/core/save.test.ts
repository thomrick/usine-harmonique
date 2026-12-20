import { describe, expect, it } from "vitest";
import { LEVELS, machineAt, SAVE_VERSION, Simulation } from "../../src/core";
import { makeSetup, mustPlace, ofType, run, testLevel } from "./helpers";
import { atLevel, buildLevel1, buildLevel7 } from "./levels/solutions";

/** Aller-retour JSON, comme dans le localStorage. */
const throughJson = (sim: Simulation): unknown => JSON.parse(JSON.stringify(sim.save()));

const ids = (n: number): string[] => LEVELS.slice(0, n).map((l) => l.id);

describe("Sauvegarde de la partie", () => {
  it("garde les machines du joueur et le niveau, sans les Collecteurs ni les particules", () => {
    const sim = new Simulation();
    buildLevel1(sim);
    run(sim, 30);
    const save = sim.save();
    expect(save).toMatchObject({ version: SAVE_VERSION, completed: [], levelId: "charleston", openSlotsPerSide: 6 });
    expect(save.machines).toHaveLength(7);
    expect(save.machines).toContainEqual({ kind: "source", x: 35, y: 21, dir: "LEFT" });
    expect(save.machines).toContainEqual({ kind: "belt", x: 29, y: 21, dir: "LEFT" });
  });

  it("recharge une partie qui reprend là où elle s'était arrêtée ; la série de mesures repart de zéro", () => {
    const first = new Simulation();
    buildLevel1(first);
    run(first, 48);
    expect(first.world.progress).toBe(2);
    const second = new Simulation();
    expect(second.load(throughJson(first))).toEqual({ ok: true, value: { placed: 7, skipped: 0 } });
    expect(second.world.progress).toBe(0);
    expect(machineAt(second.world, 35, 21)).toMatchObject({ kind: "source", shape: "triangle", dir: "LEFT" });
    expect(machineAt(second.world, 28, 21)?.kind).toBe("collector");
    expect(ofType(run(second, 96).flat(), "LEVEL_COMPLETE")).toHaveLength(1);
    expect(second.level?.id).toBe("croches");
  });

  it("garde les niveaux terminés et la fin de partie (écoute libre)", () => {
    expect(atLevel(2).save()).toMatchObject({ completed: ids(1), levelId: "croches" });
    const finished = atLevel(LEVELS.length + 1);
    expect(finished.save()).toMatchObject({ completed: ids(LEVELS.length), levelId: null });
    const loaded = new Simulation();
    loaded.load(throughJson(finished));
    expect(loaded.completed).toBe(true);
  });

  it("garde les réglages des Sources et les programmes des Portes", () => {
    const sim = atLevel(7);
    buildLevel7(sim);
    const loaded = new Simulation();
    expect(loaded.load(throughJson(sim)).ok).toBe(true);
    for (const [x, y] of [[35, 25], [35, 28], [25, 35], [12, 29], [14, 29], [22, 30]] as const) {
      expect(machineAt(loaded.world, x, y)).toEqual(machineAt(sim.world, x, y));
    }
    expect(machineAt(loaded.world, 35, 28)).toMatchObject({ interval: 16, offset: 10 });
    const gate = machineAt(loaded.world, 14, 29);
    expect(gate?.kind === "gate" && gate.steps.filter(Boolean).length).toBe(6);
  });

  it("propose un niveau ajouté après la fin d'une partie sauvegardée", () => {
    const sim = new Simulation();
    const data = { version: SAVE_VERSION, completed: ids(1), levelId: null, progress: 0, openSlotsPerSide: 6, machines: [] };
    expect(sim.load(data).ok).toBe(true);
    expect(sim.level?.id).toBe("croches");
  });

  it("ignore les machines qui n'ont plus leur place, sans refuser le reste", () => {
    const sim = new Simulation();
    const data = {
      version: SAVE_VERSION,
      completed: [],
      levelId: "charleston",
      progress: 0,
      openSlotsPerSide: 6,
      machines: [
        { kind: "source", x: 10, y: 40, dir: "UP" }, // hors gisement
        { kind: "belt", x: 24, y: 24, dir: "UP" }, // sur le bloc central
        { kind: "belt", x: 19, y: 22, dir: "UP" }, // sur un Collecteur
        { kind: "belt", x: 120, y: 0, dir: "UP" }, // hors carte
        { kind: "belt", x: 10, y: 10, dir: "DOWN" },
      ],
    };
    expect(sim.load(data)).toEqual({ ok: true, value: { placed: 1, skipped: 4 } });
    expect(machineAt(sim.world, 10, 10)).toEqual({ kind: "belt", x: 10, y: 10, dir: "DOWN" });
  });

  it("refuse une sauvegarde corrompue, d'une autre version ou de l'ancienne carte, sans toucher au monde", () => {
    const base = { version: SAVE_VERSION, completed: [], levelId: null, progress: 0, openSlotsPerSide: 6 };
    for (const data of [
      null,
      "texte",
      { version: 99 },
      { version: 1, levelId: null, progress: 0, openSlotsPerSide: 4, machines: [] },
      { ...base, version: 2, machines: [] },
      { ...base, levelId: 3 },
      { ...base, machines: [{ kind: "collector", x: 0, y: 0, dir: "UP" }] },
      { ...base, completed: [3], machines: [] },
      { ...base, machines: [{ kind: "source", x: 35, y: 21, dir: "LEFT", interval: 5 }] },
      { ...base, machines: [{ kind: "belt", x: 30, y: 21, dir: "LEFT", interval: 8 }] },
      { ...base, machines: [{ kind: "belt", x: 30, y: 21, dir: "LEFT", offset: 2 }] },
      { ...base, machines: [{ kind: "gate", x: 30, y: 21, dir: "LEFT", open: [64] }] },
    ]) {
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
