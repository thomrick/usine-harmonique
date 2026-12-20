import type { Result, Vec2 } from "../core";

/** Réglages d'une machine, branchés par main.ts sur la simulation (mêmes actions que les touches R, C, V, E). */
export interface MachineActionHandlers {
  machineAt(x: number, y: number): { readonly kind: string; readonly dir?: unknown } | null;
  rotate(x: number, y: number): Result<unknown>;
  cycleCadence(x: number, y: number): Result<unknown>;
  cycleOffset(x: number, y: number): Result<unknown>;
  editGate(x: number, y: number): Result<unknown>;
  remove(x: number, y: number): Result<unknown>;
  /** Abandonne le choix de la machine. */
  close(): void;
  onError(reason: string): void;
}

const NAMES: Readonly<Record<string, string>> = {
  source: "Source", belt: "Tapis", collector: "Collecteur", transposer: "Transpositeur", splitter: "Diviseur",
  merger: "Fusionneur", looper: "Boucleur", gate: "Porte", harmonizer: "Harmoniseur",
};

interface ActionSpec {
  readonly label: string;
  readonly when: (kind: string, oriented: boolean) => boolean;
  readonly run: (h: MachineActionHandlers, x: number, y: number) => Result<unknown>;
  /** La barre se ferme ensuite (machine supprimée, ou éditeur de la Porte ouvert par-dessus). */
  readonly closes?: boolean;
}

const ACTIONS: readonly ActionSpec[] = [
  { label: "↻ Tourner", when: (_, oriented) => oriented, run: (h, x, y) => h.rotate(x, y) },
  { label: "♩ Cadence", when: (kind) => kind === "source", run: (h, x, y) => h.cycleCadence(x, y) },
  { label: "⇥ Décalage", when: (kind) => kind === "source", run: (h, x, y) => h.cycleOffset(x, y) },
  { label: "▦ Programmer", when: (kind) => kind === "gate", run: (h, x, y) => h.editGate(x, y), closes: true },
  { label: "✕ Supprimer", when: () => true, run: (h, x, y) => h.remove(x, y), closes: true },
];

/**
 * Barre de réglage au doigt : apparaît au-dessus de la barre d'outils quand l'outil Régler
 * a choisi une machine, et propose ce que le clavier fait au survol (tourner, cadence, décalage, Porte).
 */
export class MachineActions {
  private readonly bar = document.createElement("div");

  constructor(host: HTMLElement, private readonly handlers: MachineActionHandlers) {
    this.bar.className = "machine-actions";
    this.bar.hidden = true;
    host.prepend(this.bar);
  }

  show(cell: Vec2 | null): void {
    const machine = cell && this.handlers.machineAt(cell.x, cell.y);
    this.bar.hidden = !cell || !machine;
    if (!cell || !machine) return this.bar.replaceChildren();
    const title = document.createElement("strong");
    title.textContent = NAMES[machine.kind] ?? machine.kind;
    const buttons = ACTIONS.filter((a) => a.when(machine.kind, machine.dir !== undefined)).map((action) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = action.label;
      button.addEventListener("click", () => {
        const result = action.run(this.handlers, cell.x, cell.y);
        if (!result.ok) this.handlers.onError(result.reason);
        else if (action.closes) this.handlers.close();
      });
      return button;
    });
    const close = document.createElement("button");
    close.type = "button";
    close.className = "close";
    close.textContent = "OK";
    close.addEventListener("click", () => this.handlers.close());
    this.bar.replaceChildren(title, ...buttons, close);
  }
}
