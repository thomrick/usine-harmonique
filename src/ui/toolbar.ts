import { rotateClockwise, type Direction, type PlaceableKind } from "../core";

/** « select » (Régler, au doigt) : choisir une machine pour la régler, sans rien poser. */
export type Tool = PlaceableKind | "delete" | "select";

export interface ToolState {
  readonly tool: Tool;
  readonly dir: Direction;
}

const ARROWS: Readonly<Record<Direction, string>> = { UP: "↑", RIGHT: "→", DOWN: "↓", LEFT: "←" };

const TOOL_LABELS: Readonly<Record<Tool, string>> = {
  source: "Source",
  belt: "Tapis",
  transposer: "Transpositeur +1",
  splitter: "Diviseur",
  merger: "Fusionneur",
  looper: "Boucleur",
  gate: "Porte",
  harmonizer: "Harmoniseur",
  delete: "Supprimer",
  select: "Régler",
};

/** Barre d'outils : choix de l'outil (1, 2, 3…) et de l'orientation de pose (R). */
export class Toolbar {
  private state: ToolState = { tool: "belt", dir: "RIGHT" };
  private readonly buttons = new Map<Tool, HTMLButtonElement>();
  private readonly bar = document.createElement("div");
  private readonly dirButton = document.createElement("button");
  private all: Tool[] = [];
  private readonly listeners: ((state: ToolState) => void)[] = [];

  /** `touch` : appareil tactile — outil Régler en plus, aide adaptée au doigt. */
  constructor(host: HTMLElement, tools: readonly PlaceableKind[], private readonly touch = false) {
    const bar = this.bar;
    bar.className = "toolbar";
    this.dirButton.className = "dir";
    this.dirButton.title = "Orientation de pose (R)";
    this.dirButton.addEventListener("click", () => {
      this.dirButton.blur();
      this.rotate();
    });

    const help = document.createElement("p");
    help.className = "help";
    help.textContent = touch
      ? "Toucher : poser / tourner · Glisser : tracer · Deux doigts : déplacer, pincer pour zoomer · Régler : choisir une machine (cadence, Porte…)"
      : "Clic : poser / tourner · Glisser : tracer · Clic droit : supprimer · R : orientation · " +
      "Sur une Source — C : cadence, V : décalage d'une croche · E sur une Porte : la programmer · " +
      "Molette : zoom · WASD, flèches, Maj + glisser : se déplacer";
    host.append(bar, help);

    window.addEventListener("keydown", (e) => {
      if (e.target instanceof HTMLInputElement) return;
      const index = Number.parseInt(e.key, 10) - 1;
      const tool = this.all[index];
      if (tool) this.setTool(tool);
      if (e.key === "r" || e.key === "R") this.rotate();
    });
    this.setTools(tools);
  }

  /** Remplace les outils proposés (changement de niveau). */
  setTools(tools: readonly PlaceableKind[]): void {
    this.all = [...tools, "delete", ...(this.touch ? (["select"] as const) : [])];
    this.buttons.clear();
    this.bar.replaceChildren();
    this.all.forEach((tool, i) => {
      const button = document.createElement("button");
      button.innerHTML = `<kbd>${i + 1}</kbd> ${TOOL_LABELS[tool]}`;
      button.addEventListener("click", () => {
        button.blur();
        this.setTool(tool);
      });
      this.buttons.set(tool, button);
      this.bar.append(button);
    });
    this.bar.append(this.dirButton);
    if (!this.all.includes(this.state.tool)) this.state = { ...this.state, tool: this.all[0] ?? "delete" };
    this.refresh();
  }

  get current(): ToolState {
    return this.state;
  }

  onChange(listener: (state: ToolState) => void): void {
    this.listeners.push(listener);
  }

  setTool(tool: Tool): void {
    this.update({ ...this.state, tool });
  }

  setDirection(dir: Direction): void {
    if (dir !== this.state.dir) this.update({ ...this.state, dir });
  }

  private rotate(): void {
    this.update({ ...this.state, dir: rotateClockwise(this.state.dir) });
  }

  private update(state: ToolState): void {
    this.state = state;
    this.refresh();
    for (const listener of this.listeners) listener(state);
  }

  private refresh(): void {
    for (const [tool, button] of this.buttons) button.classList.toggle("active", tool === this.state.tool);
    this.dirButton.innerHTML = `<kbd>R</kbd> ${ARROWS[this.state.dir]}`;
  }
}
