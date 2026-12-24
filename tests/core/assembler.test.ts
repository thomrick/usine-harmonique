import { describe, expect, it } from "vitest";
import { BAR_TICKS, isStave, LEVELS, machineAt, matchesQuota, RECEIVER_QUEUE_MAX, sheetBars, Simulation, type BarToken, type ItemToken, type MapDefinition, type Shape, type SheetToken, type StaveToken } from "../../src/core";
import { makeSetup, mustPlace, ofType, run } from "./helpers";

const SLOTS = 8;
let ids = 0;

/** Mesure imprimée avec `shape` dans les cases `at`. */
const bar = (shape: Shape, ...at: number[]): BarToken => {
  const id = `b${ids++}`;
  const slots = Array.from({ length: SLOTS }, (_, i) => (at.includes(i) ? { id: `${id}.${i}`, degree: 0, octaveOffset: 0 as const, shape } : null));
  return { id, printed: true, slots };
};

/** Assembleur vers le bas en (3, 1) ; tapis (0..2, 1) à gauche, (4..6, 1) à droite, (3, 2) vers l'entrée (3, 3) du Récepteur. */
function assemblerSim(map: Partial<MapDefinition> = {}): Simulation {
  const sim = new Simulation(makeSetup({ width: 7, height: 4, collectors: [{ x: 3, y: 3 }], ...map }));
  mustPlace(sim, "assembler", 3, 1, "DOWN");
  mustPlace(sim, "belt", 3, 2, "DOWN");
  for (const x of [0, 1, 2]) mustPlace(sim, "belt", x, 1, "RIGHT");
  for (const x of [4, 5, 6]) mustPlace(sim, "belt", x, 1, "LEFT");
  return sim;
}

const put = (sim: Simulation, x: number, y: number, token: ItemToken): void => {
  sim.world.items[y * sim.world.width + x] = { token, enteredAt: sim.tick, transposedAt: null };
};

describe("Assembleur", () => {
  it("réunit deux Mesures arrivées par ses côtés opposés ; la Portée sort par l'avant", () => {
    const sim = assemblerSim();
    const [left, right] = [bar("triangle", 0), bar("square", 0)];
    put(sim, 4, 1, left); // À droite d'une machine tournée vers le bas : son côté gauche.
    put(sim, 2, 1, right);
    const ticks = run(sim, 4);
    const [made] = ofType(ticks[0] ?? [], "ASSEMBLE");
    expect(made?.token.bars.map((b) => b.id)).toEqual([left.id, right.id]);
    expect(ofType(ticks[2] ?? [], "COLLECT").map((e) => e.token.id)).toEqual([made?.token.id]);
  });

  it("garde la première Mesure sans limite de temps ; la suivante du même côté attend sur le tapis", () => {
    const sim = assemblerSim();
    const [first, second, partner] = [bar("triangle", 0), bar("triangle", 1), bar("square", 0)];
    put(sim, 2, 1, first);
    put(sim, 1, 1, second);
    const waiting = run(sim, 200).flat();
    expect(ofType(waiting, "ASSEMBLE")).toEqual([]);
    expect(ofType(waiting, "BLOCKED").at(-1)).toMatchObject({ x: 2, y: 1, token: { id: second.id } });
    put(sim, 4, 1, partner);
    const [made] = ofType(run(sim, 1).flat(), "ASSEMBLE");
    expect(made?.token.bars.map((b) => b.id)).toEqual([partner.id, first.id]);
  });

  it.each([
    ["Mesure + Portée", 1, 2],
    ["Portée + Mesure", 2, 1],
    ["Portée + Portée", 2, 2],
  ])("%s : une seule Portée, avec toutes les Mesures", (_name, left, right) => {
    const sheet = (n: number): SheetToken => {
      const bars = Array.from({ length: n }, () => bar("triangle", 0));
      return n === 1 && bars[0] ? bars[0] : { id: `s${ids++}`, bars };
    };
    const [a, b] = [sheet(left), sheet(right)];
    const sim = assemblerSim();
    put(sim, 4, 1, a);
    put(sim, 2, 1, b);
    const [made] = ofType(run(sim, 1).flat(), "ASSEMBLE");
    expect(made?.inputs.map((s) => s.id)).toEqual([a.id, b.id]);
    expect(made?.token.bars).toEqual([...sheetBars(a), ...sheetBars(b)]);
  });

  it("refuse les Notes et une entrée par l'arrière", () => {
    const notes = assemblerSim();
    put(notes, 2, 1, { id: "x", degree: 0, octaveOffset: 0, shape: "triangle" });
    expect(ofType(run(notes, 1).flat(), "BLOCKED")).toHaveLength(1);
    const sim = assemblerSim();
    mustPlace(sim, "belt", 3, 0, "DOWN");
    put(sim, 3, 0, bar("triangle", 0));
    expect(ofType(run(sim, 1).flat(), "BLOCKED").map((e) => [e.x, e.y])).toEqual([[3, 0]]);
  });

  it("sortie bouchée : plus rien n'entre tant que la Portée est là", () => {
    const sim = assemblerSim({ collectors: [] });
    for (const x of [0, 1, 2]) put(sim, x, 1, bar("triangle", 0));
    for (const x of [4, 5, 6]) put(sim, x, 1, bar("square", 0));
    const events = run(sim, 30).flat();
    // Une Portée sur le tapis de sortie, une dans la machine, une paire en attente devant elle.
    expect(ofType(events, "ASSEMBLE")).toHaveLength(2);
    expect([2, 4].map((x) => sim.world.items[7 + x] !== null)).toEqual([true, true]);
  });

  it("une Portée n'entre pas dans un Imprimeur, même par le côté", () => {
    for (const [x, y, dir] of [[1, 1, "RIGHT"], [4, 0, "DOWN"]] as const) {
      const sim = new Simulation(makeSetup({ width: 12, height: 3 }));
      mustPlace(sim, "printer", 2, 1);
      mustPlace(sim, "belt", x, y, dir);
      put(sim, x, y, { id: "p", bars: [bar("triangle"), bar("square")] });
      expect(ofType(run(sim, 1).flat(), "BLOCKED")).toHaveLength(1);
    }
  });

  it("supprimé, il rend la Mesure qui attendait", () => {
    const sim = assemblerSim();
    const waiting = bar("triangle", 0);
    put(sim, 2, 1, waiting);
    run(sim, 1);
    const removed = sim.remove(3, 1);
    expect(removed.ok && removed.value.removedTokens.map((t) => t.id)).toEqual([waiting.id]);
    expect(machineAt(sim.world, 3, 1)).toBeNull();
  });
});

describe("Récepteur : Portées", () => {
  const staveOf = (...bars: BarToken[]): StaveToken => ({ id: `s${ids++}`, bars });

  it("joue en même temps les Notes de toutes ses Mesures, puis la suite de la file", () => {
    const sim = assemblerSim();
    put(sim, 3, 2, staveOf(bar("triangle", 0, 1), bar("square", 0, 2)));
    run(sim, 1);
    sim.world.receiver.queue.push({ sheet: bar("circle", 0), x: 3, y: 3 });
    const plays = run(sim, BAR_TICKS + 1).map((events) => ofType(events, "PLAY").map((e) => e.token.shape));
    // La case 1 a été jouée au tick d'arrivée.
    expect(plays.flatMap((shapes, i) => (shapes.length > 0 ? [[i + 1, ...shapes]] : []))).toEqual([[2, "triangle"], [4, "square"], [16, "circle"]]);
  });

  it("joue les deux Notes de la même case au même tick", () => {
    const sim = assemblerSim();
    put(sim, 3, 2, staveOf(bar("triangle", 0), bar("square", 0)));
    expect(ofType(run(sim, 1).flat(), "PLAY").map((e) => e.token.shape)).toEqual(["triangle", "square"]);
  });

  it("partage la file des Mesures, avec la même limite", () => {
    const sim = assemblerSim();
    for (let i = 0; i < RECEIVER_QUEUE_MAX + 1; i++) sim.world.receiver.queue.push({ sheet: bar("circle", 0), x: 3, y: 3 });
    run(sim, 1);
    put(sim, 3, 2, staveOf(bar("triangle", 0), bar("square", 0)));
    expect(ofType(run(sim, 1).flat(), "BLOCKED").some((e) => isStave(e.token))).toBe(true);
  });
});

describe("Demande de Portées", () => {
  const quota = LEVELS[3]?.quotas[0];
  const all = [0, 1, 2, 3, 4, 5, 6, 7];
  const accepts = (...bars: BarToken[]): boolean => quota !== undefined && matchesQuota(quota, { id: "s", bars }, 5);

  it("accepte ses deux Mesures dans n'importe quel ordre, et rien d'autre", () => {
    expect(accepts(bar("triangle", ...all), bar("diamond", 2, 6))).toBe(true);
    expect(accepts(bar("diamond", 2, 6), bar("triangle", ...all))).toBe(true);
    expect(accepts(bar("triangle", ...all), bar("triangle", ...all))).toBe(false);
    expect(accepts(bar("triangle", ...all), bar("diamond", 2))).toBe(false);
    expect(quota && matchesQuota(quota, bar("triangle", ...all), 5)).toBe(false);
  });
});
