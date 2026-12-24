import type { Failure, MachineKind, Result, Vec2 } from "../core";
import { onLocaleChange, t, type Messages } from "../i18n";

/** Réglages d'une machine, branchés par main.ts sur la simulation. */
export interface MachineActionHandlers {
  machineAt(x: number, y: number): { readonly kind: MachineKind; readonly dir?: unknown } | null;
  rotate(x: number, y: number): Result<unknown>;
  remove(x: number, y: number): Result<unknown>;
  /** Abandonne le choix de la machine. */
  close(): void;
  onError(failure: Failure): void;
}

interface ActionSpec {
  readonly label: keyof Messages["actions"];
  readonly when: (oriented: boolean) => boolean;
  readonly run: (h: MachineActionHandlers, x: number, y: number) => Result<unknown>;
  /** La barre se ferme ensuite (machine supprimée). */
  readonly closes?: boolean;
}

const ACTIONS: readonly ActionSpec[] = [
  { label: "rotate", when: (oriented) => oriented, run: (h, x, y) => h.rotate(x, y) },
  { label: "remove", when: () => true, run: (h, x, y) => h.remove(x, y), closes: true },
];

/**
 * Barre de réglage au doigt : apparaît au-dessus de la barre d'outils quand l'outil Régler
 * a choisi une machine, et propose de la tourner ou de la supprimer.
 */
export class MachineActions {
  private readonly bar = document.createElement("div");
  private cell: Vec2 | null = null;

  constructor(host: HTMLElement, private readonly handlers: MachineActionHandlers) {
    this.bar.className = "machine-actions";
    this.bar.hidden = true;
    host.prepend(this.bar);
    onLocaleChange(() => this.show(this.cell));
  }

  show(cell: Vec2 | null): void {
    this.cell = cell;
    const machine = cell && this.handlers.machineAt(cell.x, cell.y);
    this.bar.hidden = !cell || !machine;
    if (!cell || !machine) return this.bar.replaceChildren();
    const title = document.createElement("strong");
    title.textContent = t().machines[machine.kind];
    const buttons = ACTIONS.filter((a) => a.when(machine.dir !== undefined)).map((action) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = t().actions[action.label];
      button.addEventListener("click", () => {
        const result = action.run(this.handlers, cell.x, cell.y);
        if (!result.ok) this.handlers.onError(result);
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
