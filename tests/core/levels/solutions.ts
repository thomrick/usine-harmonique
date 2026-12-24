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

/** Niveau 1 : une Source de triangles, vers l'entrée de gauche (96, 100). */
export function buildLevel1(sim: Simulation): void {
  mustPlace(sim, "source", 95, 85, "DOWN");
  layBelts(sim, [at(95, 86), at(95, 100)], "RIGHT");
}

/**
 * Niveau 2 : un Imprimeur vers la gauche, de (108, 91) à (101, 91). Quatre Sources de triangles arrivent
 * par le haut sur les emplacements 1, 3, 5 et 7 ; les Mesures entrent par la droite et sortent vers
 * l'entrée du haut (100, 96).
 */
export function buildLevel2(sim: Simulation): void {
  mustPlace(sim, "printer", 108, 91, "LEFT");
  layBelts(sim, [at(100, 91), at(100, 95)], "DOWN");
  for (const [x, y, slotX] of [[98, 82, 108], [99, 83, 106], [99, 84, 104], [99, 85, 102]] as const) {
    mustPlace(sim, "source", x, y, "RIGHT");
    layBelts(sim, [at(x + 1, y), at(slotX, y), at(slotX, 90)], "DOWN");
  }
  mustPlace(sim, "source", 115, 104, "UP");
  layBelts(sim, [at(115, 103), at(115, 91), at(109, 91)], "LEFT");
}

/**
 * Niveau 3 : un second Imprimeur sur le trajet des Mesures, vers le haut, de (115, 102) à (115, 95). Il
 * imprime les cases 2, 4, 6 et 8 avec les triangles du gisement de l'est (121..126, 86..91).
 */
export function buildLevel3(sim: Simulation): void {
  for (let y = 95; y <= 102; y++) must(sim.remove(115, y));
  mustPlace(sim, "printer", 115, 102, "UP");
  for (const [x, slotY] of [[121, 95], [122, 97], [123, 99], [124, 101]] as const) {
    mustPlace(sim, "source", x, 91, "DOWN");
    layBelts(sim, [at(x, 92), at(x, slotY), at(116, slotY)], "LEFT");
  }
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
