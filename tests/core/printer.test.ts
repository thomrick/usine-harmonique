import { describe, expect, it } from "vitest";
import { isBar, machineAt, PRINTER_STACK_MAX, Simulation, type ItemToken, type SourceSpec } from "../../src/core";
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

  it("empile les Notes d'un même emplacement, une par Mesure, dans l'ordre d'arrivée", () => {
    const sim = printerSim([NOTE(2, "triangle", 4)]);
    run(sim, 16);
    const printer = machineAt(sim.world, 2, 2);
    // 4 Notes reçues (ticks 0, 4, 8, 12), une imprimée au tick 1.
    expect(printer?.kind === "printer" && printer.stocks.map((s) => s.length)).toEqual([3, 0, 0, 0, 0, 0, 0, 0]);
    expect(printer?.kind === "printer" && printer.stocks[0]?.map((n) => n.id)).toEqual(["n2", "n3", "n4"]);
    const [next] = ofType(run(sim, 2).flat(), "PRINT");
    expect(next && isBar(next.token) && next.token.slots[0]?.id).toBe("n2");
  });

  it("refuse une Note de plus quand la pile est pleine, puis reprend après une impression", () => {
    const sim = printerSim([NOTE(2, "triangle", 1)], { interval: 32 });
    const ticks = run(sim, 35);
    const printer = machineAt(sim.world, 2, 2);
    expect(printer?.kind === "printer" && printer.stocks[0]?.length).toBe(PRINTER_STACK_MAX);
    expect(ofType(ticks[20] ?? [], "BLOCKED").map((e) => [e.x, e.y])).toContainEqual([2, 1]);
    expect(ofType(ticks[33] ?? [], "STOCK")).toHaveLength(1);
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

  it("deux Imprimeurs en chaîne se complètent : une case déjà imprimée garde sa Note", () => {
    const sim = new Simulation(
      makeSetup({ width: 20, height: 5, sources: [{ x: 0, y: 2, dir: "RIGHT", shape: "bar" }, NOTE(2), NOTE(10, "circle"), NOTE(11, "circle")] }),
    );
    mustPlace(sim, "belt", 1, 2);
    mustPlace(sim, "printer", 2, 2);
    mustPlace(sim, "printer", 10, 2);
    expect(ofType(run(sim, 5).flat(), "PRINT").map((e) => printed(e.token))).toEqual(["t.......", "tc......"]);
  });

  it("retient ses Mesures quand la sortie est bouchée, sans en perdre", () => {
    const sim = printerSim([], { interval: 1 });
    const spawned = ofType(run(sim, 40).flat(), "SPAWN").length;
    expect(sim.world.items.filter((slot) => slot !== null)).toHaveLength(spawned);
    // 4 tapis de sortie, l'avant et l'arrière de l'Imprimeur, le tapis d'entrée.
    expect(spawned).toBe(7);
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
