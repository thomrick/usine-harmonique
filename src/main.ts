import { AudioSystem } from "./audio/audio-system";
import { expectedNotes, machineAt, Simulation, tickDurationSeconds, type LevelDefinition, type Shape } from "./core";
import { noteColor } from "./render/palette";
import { Stage } from "./render/stage";
import { Hud, type LevelGoal } from "./ui/hud";
import { noteLabel } from "./ui/note-label";
import { PlacementController } from "./ui/placement";
import { Toolbar } from "./ui/toolbar";
import { mountTempo, startOnFirstGesture } from "./ui/autostart";
import { mountNewGameButton } from "./ui/new-game";
import { saveStorage } from "./ui/save-storage";

function requireElement(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Élément #${id} introuvable`);
  return el;
}

const toCssColor = (color: number): string => `#${color.toString(16).padStart(6, "0")}`;

const SHAPE_GLYPHS: Readonly<Record<Shape, string>> = { circle: "●", square: "■", triangle: "▲" };
const SHAPE_NAMES: Readonly<Record<Shape, string>> = { circle: "cercles", square: "carrés", triangle: "triangles" };

/** Intervalle de la sauvegarde automatique (seulement si la partie a changé). */
const AUTOSAVE_MS = 2000;

/** Recharge la partie sauvegardée, s'il y en a une. */
function restoreSavedGame(simulation: Simulation): void {
  const saved = saveStorage.read();
  if (saved === null) return;
  const result = simulation.load(saved);
  if (!result.ok) console.warn(`${result.reason} : nouvelle partie`);
  else if (result.value.skipped > 0) console.warn(`${result.value.skipped} machine(s) de la sauvegarde n'ont plus leur place`);
}

/**
 * Sauvegarde automatique dans le localStorage : toutes les 2 secondes si la partie a changé
 * (machines, niveau, progression), et quand la page est masquée ou fermée.
 * Renvoie une fonction qui coupe la sauvegarde (avant une nouvelle partie).
 */
function autosave(simulation: Simulation): () => void {
  const world = simulation.world;
  const stateKey = () => `${world.version}:${world.levelIndex}:${world.progress}`;
  let savedKey = stateKey();
  let enabled = true;
  const save = (): void => {
    if (!enabled || stateKey() === savedKey) return;
    saveStorage.write(simulation.save());
    savedKey = stateKey();
  };
  window.setInterval(save, AUTOSAVE_MS);
  window.addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") save();
  });
  return () => {
    enabled = false;
  };
}

/** Une seule partie, sur un monde persistant, sauvegardée : les niveaux se succèdent sans recharger la page. */
async function boot(): Promise<void> {
  const simulation = new Simulation();
  restoreSavedGame(simulation);
  const stopAutosave = autosave(simulation);
  const world = simulation.world;
  const scale = world.scale;

  const stage = new Stage(world, tickDurationSeconds(simulation.timing));
  await stage.init(requireElement("stage"));

  const glyph = (shape: Shape, note: number, label: string) =>
    `<span class="note" style="--note:${toCssColor(noteColor(note, scale.intervals.length))}">${SHAPE_GLYPHS[shape]}${label}</span>`;
  const demandHtml = (level: LevelDefinition): string => {
    if (level.pattern !== undefined) {
      const { pattern } = level;
      // Temps de la mesure (1 à 4) où tombe chaque pas : le motif est calé sur la mesure.
      const beats = (i: number) => [1, 2, 3, 4].filter((b) => (b - 1) % pattern.length === i).join(" et ");
      const steps = pattern.map((step, i) => {
        const shapes = step.map((shape) => glyph(shape, 0, "")).join(" + ");
        return pattern.length === 1 ? `${shapes} à chaque temps` : `${shapes} (temps ${beats(i)})`;
      });
      return `${level.target} temps d'affilée : ${steps.join(", ")}`;
    }
    // Sans note imposée (charleston), seule la forme compte : elle s'affiche dans la couleur du Do émis.
    const expected = expectedNotes(level);
    const notes = expected.length > 0 ? expected.map((n) => glyph(level.shape, n, ` ${noteLabel(n, scale)}`)) : [glyph(level.shape, 0, "")];
    return `${level.target} ${SHAPE_NAMES[level.shape]} ${notes.join(" + ")}`;
  };
  const goalOf = (level: LevelDefinition, i: number): LevelGoal => {
    return {
      id: level.id,
      label: `Niveau ${i + 1} : ${level.name}`,
      shapeHtml: demandHtml(level),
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

  // L'usine tourne en permanence ; l'audio du navigateur attend seulement le premier geste.
  mountTempo(requireElement("hud-left"), simulation.timing.bpm);
  mountNewGameButton(requireElement("hud-left"), () => {
    stopAutosave();
    saveStorage.clear();
    window.location.reload();
  });
  startOnFirstGesture(() => audio.start());

  const placement = new PlacementController(
    toolbar,
    {
      place: (kind, x, y, dir) => simulation.place(kind, x, y, dir),
      rotate: (x, y) => simulation.rotate(x, y),
      setDirection: (x, y, dir) => simulation.setDirection(x, y, dir),
      cycleCadence: (x, y) => simulation.cycleCadence(x, y),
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
  stage.onPointer((input) => placement.pointer(input));
}

boot().catch((error: unknown) => console.error(error));
