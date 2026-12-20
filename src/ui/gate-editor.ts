import type { Result } from "../core";

/** Ce que l'éditeur montre d'une Porte. */
export interface GateView {
  readonly steps: readonly boolean[];
  /** Note vue passer (« Mi »), ou null tant qu'aucune n'est passée. */
  readonly note: string | null;
  /** Cases où la partition du niveau attend cette note (aide : « Recopier la partition »). */
  readonly hint: readonly number[];
}

export interface GateEditorActions {
  read(x: number, y: number): GateView | null;
  setStep(x: number, y: number, step: number, open: boolean): Result<unknown>;
}

const STEPS = 16;
const BARS = 4;

/**
 * Éditeur d'une Porte (E sur une Porte) : son séquenceur de 4 mesures × 16 doubles-croches.
 * Clic : ouvrir / fermer une case. Les cases où la partition attend la note qui passe sont cerclées ;
 * « Recopier la partition » les ouvre toutes, et seulement elles.
 */
export class GateEditor {
  private readonly panel = document.createElement("section");
  private readonly title = document.createElement("strong");
  private readonly grid = document.createElement("div");
  private readonly copy = document.createElement("button");
  private readonly cells: HTMLButtonElement[] = [];
  private at: { x: number; y: number } | null = null;

  constructor(
    host: HTMLElement,
    private readonly actions: GateEditorActions,
  ) {
    this.panel.className = "gate-editor";
    this.grid.className = "gate-grid";
    for (let bar = 0; bar < BARS; bar++) {
      const label = document.createElement("span");
      label.className = "gate-bar";
      label.textContent = `${bar + 1}`;
      this.grid.append(label);
      for (let i = 0; i < STEPS; i++) {
        const step = bar * STEPS + i;
        const cell = document.createElement("button");
        cell.className = `gate-cell${i % 4 === 0 ? " beat" : ""}`;
        cell.title = `Mesure ${bar + 1}, temps ${Math.floor(i / 4) + 1}${i % 4 === 2 ? " et" : i % 4 === 0 ? "" : " (double-croche)"}`;
        cell.addEventListener("click", () => this.toggle(step));
        this.cells.push(cell);
        this.grid.append(cell);
      }
    }
    const clear = this.button("Tout fermer", () => this.fill(() => false));
    this.copy.textContent = "Recopier la partition";
    this.copy.addEventListener("click", () => {
      const hint = new Set(this.view()?.hint ?? []);
      this.fill((step) => hint.has(step));
    });
    const close = this.button("Fermer", () => this.close());
    const actionsRow = document.createElement("div");
    actionsRow.className = "gate-actions";
    actionsRow.append(this.copy, clear, close);
    this.panel.append(this.title, this.grid, actionsRow);
    host.append(this.panel);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.close();
    });
  }

  open(x: number, y: number): void {
    this.at = { x, y };
    this.panel.classList.add("visible");
    this.refresh();
  }

  close(): void {
    this.at = null;
    this.panel.classList.remove("visible");
  }

  /** Relit la Porte (sa note vue peut changer) ; ferme l'éditeur si elle a disparu. */
  refresh(): void {
    const view = this.view();
    if (!view) return this.close();
    this.title.textContent = view.note ? `Porte — laisse passer les ${view.note} sur les cases ouvertes` : "Porte — aucune note ne l'a encore traversée";
    const hint = new Set(view.hint);
    this.cells.forEach((cell, step) => {
      cell.classList.toggle("on", view.steps[step] ?? false);
      cell.classList.toggle("hint", hint.has(step));
    });
    this.copy.disabled = view.hint.length === 0;
    this.copy.textContent = view.note && view.hint.length > 0 ? `Recopier la partition (${view.note})` : "Recopier la partition";
  }

  private view(): GateView | null {
    return this.at ? this.actions.read(this.at.x, this.at.y) : null;
  }

  private toggle(step: number): void {
    const view = this.view();
    if (!view || !this.at) return;
    this.actions.setStep(this.at.x, this.at.y, step, !(view.steps[step] ?? false));
    this.refresh();
  }

  private fill(open: (step: number) => boolean): void {
    if (!this.at) return;
    for (let step = 0; step < BARS * STEPS; step++) this.actions.setStep(this.at.x, this.at.y, step, open(step));
    this.refresh();
  }

  private button(label: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement("button");
    button.textContent = label;
    button.addEventListener("click", onClick);
    return button;
  }
}
