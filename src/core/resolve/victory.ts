import { isDisturbance, type GameEvent } from "../events";
import { gaugesFull, type World } from "../world";

/**
 * Dernière étape : met à jour la fenêtre de stabilité, puis verrouille la victoire dès que
 * toutes les jauges sont pleines et que `stableTicks` ticks consécutifs (celui-ci compris)
 * se sont écoulés sans accroc → LEVEL_COMPLETE, une seule fois.
 */
export function victoryStep(world: World, events: GameEvent[]): void {
  world.calmTicks = events.some(isDisturbance) ? 0 : world.calmTicks + 1;
  if (world.won || !gaugesFull(world) || world.calmTicks < world.stableTicks) return;
  world.won = true;
  events.push({ type: "LEVEL_COMPLETE" });
}
