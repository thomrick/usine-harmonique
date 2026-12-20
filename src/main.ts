import { AudioSystem } from "./audio/audio-system";
import { ThemePlayer } from "./audio/theme-player";
import { levelTarget, machineAt, Simulation, THEME, tickDurationSeconds, type LevelDefinition, type Shape } from "./core";
import { noteColor } from "./render/palette";
import { Stage } from "./render/stage";
import { mountHomeMenu } from "./ui/home-menu";
import { Hud, type LevelGoal } from "./ui/hud";
import { mountNewGameButton } from "./ui/new-game";
import { PlacementController } from "./ui/placement";
import { saveStorage } from "./ui/save-storage";
import { mountTempo } from "./ui/tempo";
import { Toolbar } from "./ui/toolbar";

function requireElement(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Élément #${id} introuvable`);
  return el;
}

const toCssColor = (color: number): string => `#${color.toString(16).padStart(6, "0")}`;

const SHAPE_GLYPHS: Readonly<Record<Shape, string>> = { circle: "●", square: "■", triangle: "▲" };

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

  const glyph = (shape: Shape) =>
    `<span class="note" style="--note:${toCssColor(noteColor(0, scale.intervals.length))}">${SHAPE_GLYPHS[shape]}</span>`;
  const demandHtml = (level: LevelDefinition): string => {
    const quotas = level.quotas.map((quota) => `${quota.count} ${quota.shapes.map(glyph).join(" + ")}`).join(" et ");
    if (level.pattern === undefined) return quotas;
    // Temps de la mesure (1 à 4) où joue chaque forme du motif, calé sur la mesure.
    const { pattern } = level;
    const beatsOf = (shape: Shape) => [1, 2, 3, 4].filter((b) => (pattern[(b - 1) % pattern.length] ?? []).includes(shape));
    const shapes = [...new Set(pattern.flat())].map((shape) => {
      const beats = beatsOf(shape);
      return `${glyph(shape)} ${beats.length === 4 ? "sur tous les temps" : `temps ${beats.join(" et ")}`}`;
    });
    return `${quotas} (${shapes.join(", ")})`;
  };
  const goalOf = (level: LevelDefinition, i: number): LevelGoal => ({
    id: level.id,
    label: `Niveau ${i + 1} : ${level.name}`,
    shapeHtml: demandHtml(level),
    target: levelTarget(level),
    ...(level.hint ? { hint: level.hint } : {}),
  });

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
  // Menu d'accueil : on y écoute le thème ; l'usine démarre en le quittant (« Jouer »).
  const theme = new ThemePlayer(THEME);
  mountHomeMenu(document.body, {
    themeTitle: THEME.title,
    listen: () => theme.play(),
    stopListening: () => theme.stop(),
    play: () => audio.start(),
  });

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
