import { AudioSystem } from "./audio/audio-system";
import {
  expectationKind,
  expectedNotes,
  findLevel,
  LEVELS,
  machineAt,
  Simulation,
  tickDurationSeconds,
  type LevelDefinition,
} from "./core";
import { noteColor } from "./render/palette";
import { Stage } from "./render/stage";
import { Hud } from "./ui/hud";
import { noteLabel } from "./ui/note-label";
import { mountLevelSelect } from "./ui/level-select";
import { PlacementController } from "./ui/placement";
import { Toolbar } from "./ui/toolbar";
import { mountTransportControls } from "./ui/transport-controls";

function requireElement(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Élément #${id} introuvable`);
  return el;
}

const toCssColor = (color: number): string => `#${color.toString(16).padStart(6, "0")}`;

const levelLabel = (level: LevelDefinition): string => `Niveau ${LEVELS.indexOf(level) + 1} : ${level.name}`;

/** Niveau choisi par `?level=<id>` (Niveau 1 par défaut). */
function currentLevel(): LevelDefinition {
  const id = new URLSearchParams(window.location.search).get("level");
  const fallback = LEVELS[0];
  if (!fallback) throw new Error("Aucun niveau défini");
  return (id ? findLevel(id) : undefined) ?? fallback;
}

/** Changer de niveau recharge la page : Pixi, Tone et les écouteurs repartent de zéro. */
function goToLevel(id: string): void {
  const url = new URL(window.location.href);
  url.searchParams.set("level", id);
  window.location.assign(url);
}

async function boot(): Promise<void> {
  const level = currentLevel();
  const simulation = new Simulation(level);
  const world = simulation.world;
  const next = LEVELS[LEVELS.indexOf(level) + 1];

  const stage = new Stage(world, tickDurationSeconds(simulation.timing));
  await stage.init(requireElement("stage"));

  const scaleLength = level.scale.intervals.length;
  const hud = new Hud(requireElement("hud-right"), {
    levelName: levelLabel(level),
    ...(level.hint ? { hint: level.hint } : {}),
    goals: level.collectors.map((c) => ({
      x: c.x,
      y: c.y,
      kind: expectationKind(c),
      onBeat: c.beatPeriod !== undefined,
      notes: expectedNotes(c).map((index) => ({
        name: noteLabel(index, level),
        color: toCssColor(noteColor(index, scaleLength)),
      })),
      target: c.target,
      ...(c.minEchoes ? { minEchoes: c.minEchoes } : {}),
    })),
    ...(level.stableTicks ? { stableTicks: level.stableTicks } : {}),
    ...(next ? { onNext: () => goToLevel(next.id) } : {}),
  });

  // La grille ne passe pas sous le panneau d'objectifs (Niveau 5 : 16 colonnes).
  const objectives = requireElement("hud-right");
  const reserve = () => stage.setReservedRight(window.innerWidth - objectives.getBoundingClientRect().left);
  new ResizeObserver(reserve).observe(objectives);
  window.addEventListener("resize", reserve);
  reserve();

  const audio = new AudioSystem(level, (tick, time) => {
    const events = simulation.step(tick);
    audio.play(events, time);
    audio.atAudibleTime(() => {
      stage.handle(events);
      hud.handle(events);
    }, time);
  });

  mountLevelSelect(
    requireElement("hud-left"),
    LEVELS.map((l) => ({ id: l.id, label: levelLabel(l) })),
    level.id,
    goToLevel,
  );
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
        if (result.ok) for (const token of result.value.removedTokens) stage.removeToken(token.id);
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
