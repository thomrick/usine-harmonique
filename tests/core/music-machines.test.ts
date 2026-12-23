import { describe, expect, it } from "vitest";
import { C_MAJOR_PENTATONIC, chordShift, Simulation, track, type LevelDefinition, type SourceSpec } from "../../src/core";
import { makeSetup, mustPlace, ofType, placeRow, run } from "./helpers";

/** Une ligne sur la rangée 1 : Source en x = 0, tapis jusqu'au Collecteur en x = 7. Latence : une mesure. */
function lineSim(source: Partial<SourceSpec> = {}, levels?: readonly LevelDefinition[]): Simulation {
  const sim = new Simulation(
    makeSetup({
      latency: 16,
      sources: [{ x: 0, y: 1, dir: "RIGHT", shape: "circle", ...source }],
      collectors: [{ x: 7, y: 1 }],
      ...(levels ? { levels } : {}),
    }),
  );
  placeRow(sim, "belt", 1, 6, 1);
  return sim;
}

/** Ticks où le bloc joue une note, sur `ticks` ticks. */
const playTicks = (sim: Simulation, ticks: number): number[] =>
  run(sim, ticks).flatMap((events, tick) => (ofType(events, "PLAY").length > 0 ? [tick] : []));

describe("Temps musical : le bloc joue chaque note une mesure après son extraction", () => {
  it("quelle que soit la longueur du trajet", () => {
    expect(playTicks(lineSim(), 40)).toEqual([16, 20, 24, 28, 32, 36]);
  });

  it("une note arrivée après son temps est jouée à son arrivée, marquée en retard", () => {
    const sim = new Simulation(makeSetup({ width: 30, latency: 4, sources: [{ x: 0, y: 1, dir: "RIGHT", shape: "circle" }], collectors: [{ x: 7, y: 1 }] }));
    placeRow(sim, "belt", 1, 6, 1);
    const plays = run(sim, 8).flatMap((events) => ofType(events, "PLAY"));
    expect(plays[0]).toMatchObject({ late: true, token: { playAt: 4 } });
  });

  it("sans latence (cartes de test), la note est jouée dès sa livraison", () => {
    const sim = new Simulation(makeSetup({ sources: [{ x: 0, y: 1, dir: "RIGHT", shape: "circle" }], collectors: [{ x: 7, y: 1 }] }));
    placeRow(sim, "belt", 1, 6, 1);
    const ticks = run(sim, 8);
    expect(ofType(ticks[6] ?? [], "COLLECT")).toHaveLength(1);
    expect(ofType(ticks[6] ?? [], "PLAY")).toMatchObject([{ late: false }]);
  });
});

describe("Cadence et décalage d'une Source", () => {
  it("émet sur sa cadence, décalée de `offset` ticks", () => {
    expect(playTicks(lineSim({ interval: 8, offset: 4 }), 48)).toEqual([20, 28, 36, 44]);
    expect(playTicks(lineSim({ interval: 16, offset: 10 }), 64)).toEqual([26, 42, 58]);
    expect(playTicks(lineSim({ interval: 2 }), 24)).toEqual([16, 18, 20, 22]);
  });
});

describe("Porte", () => {
  it("ne laisse passer que les notes dont le temps musical tombe sur une case ouverte, et retient la note vue", () => {
    const sim = lineSim({ interval: 2, degree: 2 });
    sim.remove(3, 1);
    mustPlace(sim, "gate", 3, 1);
    for (const step of [0, 6, 20]) expect(sim.setGateStep(3, 1, step, true).ok).toBe(true);
    const events = run(sim, 64 + 24).flat();
    expect(ofType(events, "PLAY").map((e) => e.token.playAt)).toEqual([20, 64, 70, 84]);
    expect(ofType(events, "DROP").length).toBeGreaterThan(30);
    const gate = sim.world.machines.find((m) => m?.kind === "gate");
    expect(gate?.kind === "gate" && gate.lastNote).toEqual({ shape: "circle", index: 2 });
  });

  it("refuse une case hors du séquenceur ou une machine qui n'est pas une Porte", () => {
    const sim = lineSim();
    mustPlace(sim, "gate", 3, 0);
    expect(sim.setGateStep(3, 0, 64, true)).toEqual({ ok: false, reason: "step-out-of-range", params: { step: 64 } });
    expect(sim.setGateStep(2, 1, 0, true)).toEqual({ ok: false, reason: "no-gate", params: { x: 2, y: 1 } });
  });
});

describe("Harmoniseur", () => {
  it("suit la grille Do – La m – Mi m – Sol, une mesure par accord", () => {
    expect([0, 16, 32, 48, 64].map((tick) => chordShift(tick, C_MAJOR_PENTATONIC))).toEqual([0, -1, 2, -2, 0]);
  });

  it("transpose chaque note selon la mesure où elle sera jouée", () => {
    const sim = lineSim({ shape: "square", interval: 16 });
    sim.remove(4, 1);
    mustPlace(sim, "harmonizer", 4, 1);
    const plays = run(sim, 80).flat().filter((e) => e.type === "PLAY");
    expect(plays.map((e) => e.type === "PLAY" && [e.token.degree, e.token.octaveOffset])).toEqual([
      [4, -1], // mesure 2 : La grave
      [2, 0], // mesure 3 : Mi
      [3, -1], // mesure 4 : Sol grave
      [0, 0], // mesure 5 : Do
    ]);
  });
});

describe("Jugement d'une partition", () => {
  const level: LevelDefinition = {
    id: "noires",
    quotas: [],
    score: { bars: 1, tracks: [track("circle", ["C5 . . . C5 . . . C5 . . . C5 . . ."])], goalBars: 2 },
    tools: ["belt", "gate", "harmonizer"],
  };

  it("compte les mesures justes d'affilée et termine le niveau", () => {
    const ticks = run(lineSim({}, [level]), 64);
    const progress = ticks.flatMap((events) => ofType(events, "GOAL_PROGRESS").map((e) => e.progress));
    expect(progress).toEqual([0, 1, 2]);
    expect(ofType(ticks.flat(), "LEVEL_COMPLETE")).toEqual([{ type: "LEVEL_COMPLETE", levelId: "noires" }]);
  });

  it("une note fausse, en trop ou manquante rend la mesure fausse (SCORE_MISS)", () => {
    const wrong = run(lineSim({ degree: 1 }, [level]), 32).flat();
    expect(ofType(wrong, "SCORE_MISS")[4]).toMatchObject({ step: 0, missing: [{ shape: "circle", index: 0 }], extra: [{ shape: "circle", index: 1 }] });
    expect(ofType(wrong, "GOAL_PROGRESS").map((e) => e.progress)).toEqual([0, 0]);
    const extra = run(lineSim({ interval: 2 }, [level]), 32).flat();
    expect(ofType(extra, "SCORE_MISS").filter((e) => e.tick >= 16).map((e) => e.step)).toEqual([2, 6, 10, 14]);
  });

  it("ignore les formes absentes de la partition", () => {
    const ticks = run(lineSim({ shape: "triangle" }, [level]), 32).flat();
    expect(ofType(ticks, "SCORE_MISS").every((e) => e.extra.length === 0)).toBe(true);
  });
});
