import { AudioSystem } from "./audio/audio-system";
import { LEVEL_1, machineAt, Simulation, tickDurationSeconds } from "./core";
import { degreeColor } from "./render/palette";
import { Stage } from "./render/stage";
import { Hud } from "./ui/hud";
import { PlacementController } from "./ui/placement";
import { Toolbar } from "./ui/toolbar";
import { mountTransportControls } from "./ui/transport-controls";

function requireElement(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Élément #${id} introuvable`);
  return el;
}

const toCssColor = (color: number): string => `#${color.toString(16).padStart(6, "0")}`;

async function boot(): Promise<void> {
  const level = LEVEL_1;
  const simulation = new Simulation(level);
  const world = simulation.world;
  const collector = level.collectors[0];
  if (!collector) throw new Error("Le niveau doit définir un collecteur");

  const stage = new Stage(world, tickDurationSeconds(simulation.timing));
  await stage.init(requireElement("stage"));

  const hud = new Hud(requireElement("hud-right"), {
    levelName: `Niveau 1 : ${level.name}`,
    noteName: level.scale.noteNames[collector.expectedDegree] ?? "?",
    color: toCssColor(degreeColor(collector.expectedDegree)),
    target: collector.target,
  });

  const audio = new AudioSystem(level, (tick, time) => {
    const events = simulation.step(tick);
    audio.play(events, time);
    audio.atAudibleTime(() => {
      stage.handle(events);
      hud.handle(events);
    }, time);
  });

  mountTransportControls(requireElement("hud-left"), level.bpm, {
    onPlay: async (fromStop) => {
      if (fromStop) {
        simulation.reset();
        stage.reset();
        hud.reset();
      }
      await audio.start();
    },
    onPause: () => audio.pause(),
    onStop: () => audio.stop(),
  });

  const toolbar = new Toolbar(requireElement("toolbar"), level.tools);
  const placement = new PlacementController(
    toolbar,
    {
      place: (kind, x, y, dir) => simulation.place(kind, x, y, dir),
      rotate: (x, y) => simulation.rotate(x, y),
      setDirection: (x, y, dir) => simulation.setDirection(x, y, dir),
      remove: (x, y) => {
        const result = simulation.remove(x, y);
        if (result.ok && result.value.removedToken) stage.removeToken(result.value.removedToken.id);
        return result;
      },
      machineAt: (x, y) => machineAt(world, x, y),
    },
    (reason) => hud.showError(reason),
    (preview) => stage.setPreview(preview),
  );
  stage.onPointer((input) => {
    // Initialisation audio paresseuse dès la première interaction avec la grille.
    if (input.phase === "down") audio.initAudio().catch((error: unknown) => console.error(error));
    placement.pointer(input);
  });
}

boot().catch((error: unknown) => console.error(error));
