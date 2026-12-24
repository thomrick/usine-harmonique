import { gameSetup, Simulation, type Direction, type Vec2 } from "../../../src/core";
import { must, mustPlace } from "../helpers";

/**
 * Solutions de référence des niveaux (docs/02-mvp-specs.md §4), sur la carte de la graine `SEED` :
 * chacune part de l'usine laissée par la précédente.
 */

/** Triangles au nord du bloc (93..99, 81..86), Mesures au sud-est (111..117, 104..109). */
export const SEED = 3;

export const newGame = (): Simulation => new Simulation(gameSetup(SEED));

const at = (x: number, y: number): Vec2 => ({ x, y });

/** Pose des tapis de `points[0]` au dernier point, en ligne droite d'un point au suivant ; le dernier tapis va vers `exit`. */
export function layBelts(sim: Simulation, points: readonly Vec2[], exit: Direction): void {
  for (let i = 0; i < points.length; i++) {
    const [from, to] = [points[i], points[i + 1]];
    if (!from) continue;
    if (!to) return mustPlace(sim, "belt", from.x, from.y, exit);
    const [sx, sy] = [Math.sign(to.x - from.x), Math.sign(to.y - from.y)];
    const dir: Direction = sx > 0 ? "RIGHT" : sx < 0 ? "LEFT" : sy > 0 ? "DOWN" : "UP";
    for (let { x, y } = from; x !== to.x || y !== to.y; x += sx, y += sy) mustPlace(sim, "belt", x, y, dir);
  }
}

/** Une Source de triangles et ses tapis, par `points`, jusqu'au bord haut de l'Imprimeur. */
function noteLine(sim: Simulation, source: Vec2, dir: Direction, points: readonly Vec2[]): void {
  mustPlace(sim, "source", source.x, source.y, dir);
  layBelts(sim, points, "DOWN");
}

/** Niveau 1 : une Source de triangles, tout droit vers l'entrée (97, 95). */
export function buildLevel1(sim: Simulation): void {
  mustPlace(sim, "source", 97, 86, "DOWN");
  layBelts(sim, [at(97, 87), at(97, 94)], "DOWN");
}

/**
 * Niveau 2 : la ligne du Niveau 1, qui casserait la série de Mesures, est coupée. Un Imprimeur vers la gauche, de (106, 91) à (99, 91). Les triangles arrivent par le haut :
 * ceux de l'est (121..126, 86..91) sur les emplacements 1 et 3, ceux du nord sur les emplacements 5 et 7.
 * Les Mesures entrent par la droite et sortent vers l'entrée (98, 95).
 */
export function buildLevel2(sim: Simulation): void {
  must(sim.remove(97, 86));
  mustPlace(sim, "printer", 106, 91, "LEFT");
  layBelts(sim, [at(98, 91), at(98, 94)], "DOWN");
  noteLine(sim, at(121, 90), "LEFT", [at(120, 90), at(106, 90)]);
  noteLine(sim, at(122, 88), "LEFT", [at(121, 88), at(104, 88), at(104, 90)]);
  noteLine(sim, at(98, 82), "RIGHT", [at(99, 82), at(102, 82), at(102, 90)]);
  noteLine(sim, at(99, 84), "RIGHT", [at(100, 84), at(100, 90)]);
  mustPlace(sim, "source", 115, 104, "UP");
  layBelts(sim, [at(115, 103), at(115, 91), at(107, 91)], "LEFT");
}

/** Niveau 3 : les emplacements 2, 4, 6 et 8 du même Imprimeur, par des lignes glissées entre les précédentes. */
export function buildLevel3(sim: Simulation): void {
  noteLine(sim, at(121, 89), "LEFT", [at(120, 89), at(105, 89), at(105, 90)]);
  noteLine(sim, at(122, 87), "LEFT", [at(121, 87), at(103, 87), at(103, 90)]);
  noteLine(sim, at(99, 83), "RIGHT", [at(100, 83), at(101, 83), at(101, 90)]);
  noteLine(sim, at(99, 85), "DOWN", [at(99, 86), at(99, 90)]);
}

/** Solutions de référence, dans l'ordre : chacune part de l'usine laissée par les précédentes. */
export const BUILDERS: readonly ((sim: Simulation) => void)[] = [buildLevel1, buildLevel2, buildLevel3];

/** Partie au début du niveau `n` (au-delà du dernier : partie finie), les niveaux précédents résolus par leur solution. */
export function atLevel(n: number): Simulation {
  const sim = newGame();
  for (const build of BUILDERS.slice(0, n - 1)) {
    const level = sim.level;
    build(sim);
    for (let i = 0; i < 400 && sim.level === level; i++) sim.step(sim.tick + 1);
    if (sim.level === level) throw new Error(`Solution de référence du niveau ${level?.id} sans effet`);
  }
  return sim;
}
