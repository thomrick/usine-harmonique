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

/**
 * Niveau 4 : à l'ouest, un second Imprimeur, vers la droite, de (82, 99) à (89, 99), pour la basse : carrés
 * (71..76, 90..95) sur les emplacements 1, 3, 5 et 7, Mesures du gisement (68..73, 103..109). L'Assembleur
 * (97, 93), vers le bas, reçoit la basse par la gauche et le charleston, détourné, par la droite ; la Portée
 * prend la fin de la ligne du Niveau 1.
 */
export function buildLevel4(sim: Simulation): void {
  mustPlace(sim, "printer", 82, 99, "RIGHT");
  for (const [x, y, slotX] of [[75, 91, 88], [75, 92, 86], [76, 93, 84], [76, 94, 82]] as const) {
    noteLine(sim, at(x, y), "RIGHT", [at(x + 1, y), at(slotX, y), at(slotX, 98)]);
  }
  mustPlace(sim, "source", 73, 104, "RIGHT");
  layBelts(sim, [at(74, 104), at(74, 99), at(81, 99)], "RIGHT");
  layBelts(sim, [at(90, 99), at(92, 99), at(92, 93), at(96, 93)], "RIGHT");
  must(sim.remove(97, 93));
  mustPlace(sim, "assembler", 97, 93, "DOWN");
  must(sim.setDirection(98, 93, "LEFT"));
}

/** Solutions de référence, dans l'ordre : chacune part de l'usine laissée par les précédentes. */
export const BUILDERS: readonly ((sim: Simulation) => void)[] = [buildLevel1, buildLevel2, buildLevel3, buildLevel4];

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
