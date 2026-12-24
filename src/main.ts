import { AudioSystem } from "./audio/audio-system";
import { ThemePlayer } from "./audio/theme-player";
import { availableTools, gameSetup, machineAt, savedSeed, Simulation, THEME, tickDurationSeconds, type Shape } from "./core";
import { failText } from "./i18n";
import { DEPOSIT_COLORS, toCssColor } from "./render/palette";
import { Stage } from "./render/stage";
import { mountHomeMenu } from "./ui/home-menu";
import { Hud } from "./ui/hud";
import { initLanguage, mountLanguageSelect } from "./ui/language";
import { goalOf } from "./ui/level-views";
import { mountNewGameButton } from "./ui/new-game";
import { PlacementController } from "./ui/placement";
import { enterLandscape, isTouchDevice, registerServiceWorker } from "./ui/pwa";
import { MachineActions } from "./ui/machine-actions";
import { SequencerPanel } from "./ui/sequencer-panel";
import { saveStorage } from "./ui/save-storage";
import { mountTempo } from "./ui/tempo";
import { Toolbar } from "./ui/toolbar";

function requireElement(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Élément #${id} introuvable`);
  return el;
}

/** Intervalle de la sauvegarde automatique (seulement si la partie a changé). */
const AUTOSAVE_MS = 2000;

/** Partie sauvegardée, sur sa carte ; sinon une nouvelle partie, sur une carte tirée au hasard. */
function openGame(): Simulation {
  const saved = saveStorage.read();
  const seed = savedSeed(saved) ?? crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
  const simulation = new Simulation(gameSetup(seed));
  if (saved === null) return simulation;
  const result = simulation.load(saved);
  if (!result.ok) {
    console.warn(`${failText(result)} : nouvelle partie (l'ancienne sauvegarde est gardée de côté)`);
    saveStorage.archive();
  } else if (result.value.skipped > 0) {
    console.warn(`${result.value.skipped} machine(s) de la sauvegarde n'ont plus leur place`);
  }
  return simulation;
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
  const simulation = openGame();
  // La carte d'une nouvelle partie est gardée tout de suite : recharger la page ne la change pas.
  saveStorage.write(simulation.save());
  const stopAutosave = autosave(simulation);
  const world = simulation.world;

  const stage = new Stage(world, tickDurationSeconds(simulation.timing));

  await stage.init(requireElement("stage"));

  const css = (shape: Shape): string => toCssColor(DEPOSIT_COLORS[shape]);
  const toolbar = new Toolbar(requireElement("toolbar"), availableTools(world), isTouchDevice());
  const hud = new Hud(requireElement("hud-right"), () => world.levels.map((level, i) => goalOf(level, i, css)), (levelId) => {
    const level = world.levels.find((l) => l.id === levelId) ?? null;
    if (level) toolbar.setTools(level.tools);
  });
  hud.show(simulation.level?.id ?? null, world.progress);

  const sequencer = new SequencerPanel(document.body, ["triangle"], css);

  const tickSeconds = tickDurationSeconds(simulation.timing);
  const audio = new AudioSystem(world.scale, simulation.timing.bpm, tickSeconds, (tick, time) => {
    const events = simulation.step(tick);
    audio.play(events, time);
    audio.atAudibleTime(() => {
      stage.handle(events);
      hud.handle(events);
      sequencer.handle(events);
    }, time);
  });

  // L'usine tourne en permanence ; l'audio du navigateur attend seulement le premier geste.
  mountTempo(requireElement("hud-left"), simulation.timing.bpm);
  mountNewGameButton(requireElement("hud-left"), () => {
    stopAutosave();
    saveStorage.clear();
    window.location.reload();
  });
  mountLanguageSelect(requireElement("hud-left"), true);
  // Menu d'accueil : on y écoute le thème ; l'usine démarre en le quittant (« Jouer »).
  const theme = new ThemePlayer(THEME);
  mountHomeMenu(document.body, {
    themeTitle: THEME.title,
    listen: () => theme.play(),
    stopListening: () => theme.stop(),
    audible: () => theme.audible,
    play: () => {
      void enterLandscape();
      hud.openBrief();
      return audio.start();
    },
  });

  // Actions sur une machine, partagées par le pointeur et la barre de réglage au doigt.
  const machineHandlers = {
    rotate: (x: number, y: number) => simulation.rotate(x, y),
    remove: (x: number, y: number) => {
      const result = simulation.remove(x, y);
      if (result.ok) for (const token of result.value.removedTokens) stage.removeToken(token.id);
      return result;
    },
  };
  const placement = new PlacementController(
    toolbar,
    {
      ...machineHandlers,
      place: (kind, x, y, dir) => simulation.place(kind, x, y, dir),
      setDirection: (x, y, dir) => simulation.setDirection(x, y, dir),
      machineAt: (x, y) => {
        const machine = machineAt(world, x, y);
        return machine && { kind: machine.kind, ...(machine.kind === "collector" ? {} : { dir: machine.dir }) };
      },
    },
    (failure) => hud.showError(failText(failure)),
    (preview) => stage.setPreview(preview),
  );
  stage.onPointer((input) => placement.pointer(input));

  // Au doigt : l'outil Régler déplace la vue d'un doigt et choisit une machine à régler.
  toolbar.onChange(() => stage.setOneFingerPan(toolbar.current.tool === "select"));
  const machineActions = new MachineActions(requireElement("toolbar"), {
    ...machineHandlers,
    machineAt: (x, y) => machineAt(world, x, y),
    close: () => placement.select(null),
    onError: (failure) => hud.showError(failText(failure)),
  });
  placement.onSelect((cell) => machineActions.show(cell));
}

registerServiceWorker();
initLanguage();
boot().catch((error: unknown) => console.error(error));
