import { describe, expect, it } from "vitest";
import { isBar, machineAt, Simulation, type ItemToken, type SourceSpec } from "../../src/core";
import { makeSetup, mustPlace, ofType, placeRow, run } from "./helpers";

/** Formes imprimées sur une Mesure, case par case (« . » : silence). */
const printed = (token: ItemToken): string => {
  if (!isBar(token)) throw new Error("Mesure attendue");
  return token.slots.map((note) => note?.shape[0] ?? ".").join("");
};

const NOTE = (x: number, shape: "triangle" | "circle" = "triangle", interval = 16): SourceSpec => ({ x, y: 1, dir: "DOWN", shape, interval });

/** Imprimeur de (2, 2) à (9, 2) vers la droite ; Source de Mesures en (0, 2), tapis en (1, 2), sortie en (10, 2). */
function printerSim(notes: readonly SourceSpec[], bars: Partial<SourceSpec> = {}): Simulation {
  const sim = new Simulation(
    makeSetup({ width: 14, height: 5, sources: [{ x: 0, y: 2, dir: "RIGHT", shape: "bar", ...bars }, ...notes] }),
  );
  mustPlace(sim, "belt", 1, 2);
  mustPlace(sim, "printer", 2, 2);
  placeRow(sim, "belt", 10, 13, 2);
  return sim;
}

describe("Source de Mesures", () => {
  it("extrait une Mesure vierge de 8 cases, une fois par mesure", () => {
    const spawns = run(printerSim([]), 33).flatMap((events, tick) => ofType(events, "SPAWN").map((e) => [tick, printed(e.token)]));
    expect(spawns).toEqual([[0, "........"], [16, "........"], [32, "........"]]);
  });
});

describe("Imprimeur", () => {
  it("imprime à la réception d'une Mesure les Notes disponibles, dans la case en regard", () => {
    const sim = printerSim([NOTE(2), NOTE(4, "circle"), NOTE(9)]);
    const ticks = run(sim, 4);
    expect(ofType(ticks[0] ?? [], "STOCK").map((e) => [e.x, e.token.shape])).toEqual([[2, "triangle"], [4, "circle"], [9, "triangle"]]);
    const [print] = ofType(ticks[1] ?? [], "PRINT");
    expect(print && [print.x, print.y, printed(print.token)]).toEqual([2, 2, "t.c....t"]);
    // Elle traverse la machine, puis sort par l'avant.
    expect(ofType(ticks[2] ?? [], "MOVE").map((e) => [e.fromX, e.toX])).toEqual([[2, 9]]);
    expect(ofType(ticks[3] ?? [], "MOVE").map((e) => [e.fromX, e.toX])).toEqual([[9, 10]]);
  });

  it("n'attend pas les Notes : sans stock, la Mesure sort vierge", () => {
    const prints = ofType(run(printerSim([]), 4).flat(), "PRINT");
    expect(prints.map((e) => printed(e.token))).toEqual(["........"]);
  });

  it("garde une seule Note par emplacement ; les suivantes attendent sur le tapis, dans l'ordre", () => {
    const sim = new Simulation(
      makeSetup({ width: 14, height: 6, sources: [{ x: 0, y: 3, dir: "RIGHT", shape: "bar" }, { x: 2, y: 0, dir: "DOWN", shape: "triangle" }] }),
    );
    mustPlace(sim, "belt", 1, 3);
    mustPlace(sim, "printer", 2, 3);
    placeRow(sim, "belt", 10, 13, 3);
    mustPlace(sim, "belt", 2, 1, "DOWN");
    mustPlace(sim, "belt", 2, 2, "DOWN");
    const ticks = run(sim, 17);
    // La Mesure du tick 1 est passée avant la première Note (tick 2) : une Note est prête, deux attendent.
    const printer = machineAt(sim.world, 2, 3);
    expect(printer?.kind === "printer" && printer.notes.map((n) => n !== null)).toEqual([true, ...Array(7).fill(false)]);
    expect(ofType(ticks.flat(), "STOCK")).toHaveLength(1);
    expect(sim.world.items.filter((slot) => slot && !isBar(slot.token))).toHaveLength(2);
    const [first] = ofType(ticks.flat(), "STOCK");
    const after = run(sim, 2);
    const [print] = ofType(after.flat(), "PRINT");
    expect(print && isBar(print.token) && print.token.slots[0]?.id).toBe(first?.token.id);
    expect(ofType(after.flat(), "STOCK")).toHaveLength(1);
  });

  it("reçoit les Notes par ses deux longs côtés, et refuse une Note par l'arrière ou une Mesure par le côté", () => {
    const below = new Simulation(makeSetup({ width: 12, height: 4, sources: [{ x: 3, y: 2, dir: "UP", shape: "triangle" }] }));
    mustPlace(below, "printer", 2, 1);
    expect(ofType(run(below, 1).flat(), "STOCK").map((e) => [e.x, e.y])).toEqual([[3, 1]]);

    const back = printerSim([], { shape: "triangle" });
    expect(ofType(run(back, 3).flat(), "BLOCKED").map((e) => [e.x, e.y])).toContainEqual([1, 2]);
    const side = printerSim([{ x: 3, y: 1, dir: "DOWN", shape: "bar" }]);
    expect(ofType(run(side, 1).flat(), "BLOCKED").map((e) => [e.x, e.y])).toContainEqual([3, 1]);
  });

  it("refuse une Mesure déjà imprimée, qui reste bloquée devant lui ; une Mesure restée vierge passe", () => {
    /** Deux Imprimeurs bout à bout, le second avec un cercle prêt à l'emplacement 2. */
    const chain = (notes: readonly SourceSpec[]): Simulation => {
      const sim = new Simulation(
        makeSetup({ width: 20, height: 5, sources: [{ x: 0, y: 2, dir: "RIGHT", shape: "bar", interval: 1000 }, NOTE(11, "circle"), ...notes] }),
      );
      mustPlace(sim, "belt", 1, 2);
      mustPlace(sim, "printer", 2, 2);
      mustPlace(sim, "printer", 10, 2);
      return sim;
    };
    const refused = run(chain([NOTE(2)]), 12).flat();
    expect(ofType(refused, "PRINT").map((e) => printed(e.token))).toEqual(["t......."]);
    expect(ofType(refused, "BLOCKED").some((e) => e.x === 9 && e.y === 2)).toBe(true);
    expect(ofType(run(chain([]), 12).flat(), "PRINT").map((e) => printed(e.token))).toEqual(["........", ".c......"]);
  });

  it("retient ses Mesures quand la sortie est bouchée, sans en perdre", () => {
    const sim = printerSim([], { interval: 1 });
    const spawned = ofType(run(sim, 40).flat(), "SPAWN").length;
    expect(sim.world.items.filter((slot) => slot !== null)).toHaveLength(spawned);
    // 4 tapis de sortie, une seule Mesure dans l'Imprimeur, une autre sur le tapis d'entrée.
    expect(spawned).toBe(6);
    expect([1, 2, 9].map((x) => sim.world.items[2 * 14 + x] !== null)).toEqual([true, false, true]);
  });
});

describe("Pose d'un Imprimeur", () => {
  const empty = (): Simulation => new Simulation(makeSetup({ width: 12, height: 10 }));

  it("occupe 8 cases, toutes libres et dans la grille", () => {
    const sim = empty();
    mustPlace(sim, "belt", 5, 1);
    expect(sim.place("printer", 2, 1, "RIGHT")).toEqual({ ok: false, reason: "cell-occupied", params: { x: 5, y: 1 } });
    expect(sim.place("printer", 5, 0, "RIGHT").ok).toBe(false);
    mustPlace(sim, "printer", 2, 0);
    for (let x = 2; x <= 9; x++) expect(machineAt(sim.world, x, 0)).toBe(machineAt(sim.world, 2, 0));
    expect(sim.place("belt", 9, 0, "RIGHT").ok).toBe(false);
  });

  it("tourne autour de sa case arrière si la place est libre, avec ses Notes", () => {
    const sim = printerSim([NOTE(2)]);
    run(sim, 1);
    expect(sim.rotate(4, 2)).toMatchObject({ ok: false, reason: "out-of-grid" });
    const free = empty();
    mustPlace(free, "printer", 1, 1);
    expect(free.rotate(3, 1)).toEqual({ ok: true, value: "DOWN" });
    expect(machineAt(free.world, 3, 1)).toBeNull();
    expect(machineAt(free.world, 1, 8)?.kind).toBe("printer");
  });

  it("se supprime depuis n'importe laquelle de ses cases, avec la Mesure qu'il porte", () => {
    const sim = printerSim([]);
    run(sim, 2);
    const removed = sim.remove(7, 2);
    expect(removed.ok && removed.value.removedTokens.map((t) => t.id)).toEqual(["n0"]);
    for (let x = 2; x <= 9; x++) expect(machineAt(sim.world, x, 2)).toBeNull();
  });
});
