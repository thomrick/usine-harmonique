import { AudioSystem } from "./audio/audio-system";
import { expectedNotes, machineAt, Simulation, tickDurationSeconds, type LevelDefinition, type Shape } from "./core";
import { noteColor } from "./render/palette";
import { Stage } from "./render/stage";
import { Hud, type LevelGoal } from "./ui/hud";
import { noteLabel } from "./ui/note-label";
import { PlacementController } from "./ui/placement";
import { Toolbar } from "./ui/toolbar";
import { mountTransportControls } from "./ui/transport-controls";

function requireElement(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Élément #${id} introuvable`);
  return el;
}

const toCssColor = (color: number): string => `#${color.toString(16).padStart(6, "0")}`;

const SHAPE_GLYPHS: Readonly<Record<Shape, string>> = { circle: "●", square: "■", triangle: "▲" };
const SHAPE_NAMES: Readonly<Record<Shape, string>> = { circle: "cercles", square: "carrés", triangle: "triangles" };

/** Une seule partie, sur un monde persistant : les niveaux se succèdent sans recharger la page. */
async function boot(): Promise<void> {
  const simulation = new Simulation();
  const world = simulation.world;
  const scale = world.scale;

  const stage = new Stage(world, tickDurationSeconds(simulation.timing));
  await stage.init(requireElement("stage"));

  const goalOf = (level: LevelDefinition, i: number): LevelGoal => {
    const notes = expectedNotes(level).map(
      (n) => `<span class="note" style="--note:${toCssColor(noteColor(n, scale.intervals.length))}">${SHAPE_GLYPHS[level.shape]} ${noteLabel(n, scale)}</span>`,
    );
    return {
      id: level.id,
      label: `Niveau ${i + 1} : ${level.name}`,
      shapeHtml: `${level.target} ${SHAPE_NAMES[level.shape]} ${notes.join(" + ")}`,
      target: level.target,
      ...(level.hint ? { hint: level.hint } : {}),
    };
  };

  const toolbar = new Toolbar(requireElement("toolbar"), simulation.level?.tools ?? []);
  const hud = new Hud(requireElement("hud-right"), world.levels.map(goalOf), (levelId) => {
    const level = world.levels.find((l) => l.id === levelId);
    if (level) toolbar.setTools(level.tools);
  });
  hud.show(simulation.level?.id ?? null, world.progress);

  const audio = new AudioSystem(scale, simulation.timing.bpm, (tick, time) => {
    const events = simulation.step(tick);
    audio.play(events, time);
    audio.atAudibleTime(() => {
      stage.handle(events);
      hud.handle(events);
    }, time);
  });

  mountTransportControls(requireElement("hud-left"), simulation.timing.bpm, {
    onPlay: async (fromStop) => {
      if (fromStop) {
        simulation.reset();
        stage.reset();
        hud.show(simulation.level?.id ?? null, world.progress);
      }
      await audio.start();
    },
    onPause: () => audio.pause(),
    onStop: () => audio.stop(),
  });

  const placement = new PlacementController(
    toolbar,
    {
      place: (kind, x, y, dir) => simulation.place(kind, x, y, dir),
      rotate: (x, y) => simulation.rotate(x, y),
      setDirection: (x, y, dir) => simulation.setDirection(x, y, dir),
      remove: (x, y) => {
        const result = simulation.remove(x, y);
        if (result.ok) for (const token of result.value.removedTokens) stage.removeToken(token.id);
        return result;
      },
      machineAt: (x, y) => {
        const machine = machineAt(world, x, y);
        return machine && { kind: machine.kind, ...(machine.kind === "collector" ? {} : { dir: machine.dir }) };
      },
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
