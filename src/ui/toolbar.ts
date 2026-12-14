import { rotateClockwise, type Direction, type PlaceableKind } from "../core";

export type Tool = PlaceableKind | "delete";

export interface ToolState {
  readonly tool: Tool;
  readonly dir: Direction;
}

const ARROWS: Readonly<Record<Direction, string>> = { UP: "↑", RIGHT: "→", DOWN: "↓", LEFT: "←" };

const TOOL_LABELS: Readonly<Record<Tool, string>> = {
  belt: "Tapis",
  transposer: "Transpositeur +1",
  splitter: "Diviseur",
  merger: "Fusionneur",
  looper: "Boucleur",
  delete: "Supprimer",
};

/** Barre d'outils : choix de l'outil (1/2/3) et de l'orientation de pose (R). */
export class Toolbar {
  private state: ToolState = { tool: "belt", dir: "RIGHT" };
  private readonly buttons = new Map<Tool, HTMLButtonElement>();
  private readonly dirButton = document.createElement("button");
  private listener: ((state: ToolState) => void) | null = null;

  constructor(host: HTMLElement, tools: readonly PlaceableKind[]) {
    const bar = document.createElement("div");
    bar.className = "toolbar";
    const all: Tool[] = [...tools, "delete"];
    all.forEach((tool, i) => {
      const button = document.createElement("button");
      button.innerHTML = `<kbd>${i + 1}</kbd> ${TOOL_LABELS[tool]}`;
      button.addEventListener("click", () => {
        button.blur();
        this.setTool(tool);
      });
      this.buttons.set(tool, button);
      bar.append(button);
    });
    this.dirButton.className = "dir";
    this.dirButton.title = "Orientation de pose (R)";
    this.dirButton.addEventListener("click", () => {
      this.dirButton.blur();
      this.rotate();
    });
    bar.append(this.dirButton);

    const help = document.createElement("p");
    help.className = "help";
    help.textContent = "Clic : poser / tourner · Glisser : tracer un tapis · Clic droit : supprimer · R : orientation · Espace : lecture";
    host.append(bar, help);

    window.addEventListener("keydown", (e) => {
      if (e.target instanceof HTMLInputElement) return;
      const index = Number.parseInt(e.key, 10) - 1;
      const tool = all[index];
      if (tool) this.setTool(tool);
      if (e.key === "r" || e.key === "R") this.rotate();
    });
    this.refresh();
  }

  get current(): ToolState {
    return this.state;
  }

  onChange(listener: (state: ToolState) => void): void {
    this.listener = listener;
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
    this.listener?.(state);
  }

  private refresh(): void {
    for (const [tool, button] of this.buttons) button.classList.toggle("active", tool === this.state.tool);
    this.dirButton.innerHTML = `<kbd>R</kbd> ${ARROWS[this.state.dir]}`;
  }
}
