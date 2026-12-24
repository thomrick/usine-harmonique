import { isSheet, type GameEvent } from "../core";
import { localized, onLocaleChange, t } from "../i18n";
import { Credits } from "./credits";
import { LevelBrief } from "./level-brief";

/** Objectif d'un niveau, tel qu'affiché : les livraisons demandées et leur nombre total. */
export interface LevelGoal {
  readonly id: string;
  readonly label: string;
  readonly demandHtml: string;
  readonly target: number;
  readonly hint: string;
}

/**
 * Panneau d'objectif du niveau en cours, indications (fenêtre au début de chaque niveau, rouvrable
 * par le bouton « Indications »), bannière de fin de niveau et messages d'erreur.
 * Suit les événements au temps audible ; le passage au niveau suivant est décidé par `core`.
 */
export class Hud {
  private readonly title = document.createElement("strong");
  private readonly goal = document.createElement("span");
  private readonly count = document.createElement("span");
  private readonly credits = new Credits(document.body);
  private readonly brief = new LevelBrief(document.body, () => this.credits.open());
  private readonly banner = document.createElement("div");
  private readonly status = document.createElement("div");
  private statusTimer: number | undefined;
  private bannerTimer: number | undefined;
  private level: LevelGoal | null = null;
  private progress = 0;

  constructor(
    host: HTMLElement,
    /** Objectifs des niveaux, dans la langue courante. */
    private readonly levels: () => readonly LevelGoal[],
    private readonly onLevelChange: (levelId: string | null) => void,
  ) {
    const panel = document.createElement("div");
    panel.className = "objective";
    const line = document.createElement("span");
    line.className = "goal";
    this.count.className = "count";
    line.append(this.goal, this.count);
    const head = document.createElement("div");
    head.className = "objective-head";
    const help = document.createElement("button");
    help.type = "button";
    help.className = "brief-open";
    localized(() => (help.textContent = t().hud.help));
    help.addEventListener("click", () => {
      help.blur();
      this.openBrief();
    });
    head.append(this.title, help);
    panel.append(head, line);
    this.banner.className = "banner";
    this.status.className = "status";
    host.append(panel, this.banner, this.status);
    onLocaleChange(() => this.show(this.level?.id ?? null, this.progress));
  }

  /** Affiche le niveau `levelId` (null : tous les niveaux terminés) avec sa progression. */
  show(levelId: string | null, progress: number): void {
    this.level = this.levels().find((l) => l.id === levelId) ?? null;
    const level = this.level;
    this.title.textContent = level ? level.label : t().hud.allDone;
    this.goal.innerHTML = level ? t().hud.goal(level.demandHtml) : t().hud.toBeContinued;
    this.setCount(progress);
  }

  /** Ouvre les indications du niveau en cours. */
  openBrief(): void {
    this.brief.open(this.level);
  }

  /** Événements d'un tick. */
  handle(events: readonly GameEvent[]): void {
    for (const event of events) {
      if (event.type === "GOAL_PROGRESS") this.setCount(event.progress);
      if (event.type === "SERIES_BREAK" && event.lost > 0) this.showError(isSheet(event.token) ? t().hud.wrongSheet : t().hud.looseNote);
      if (event.type !== "LEVEL_COMPLETE") continue;
      const done = this.levels().find((l) => l.id === event.levelId);
      if (done) this.announce(t().hud.levelDone(done.label));
      this.show(event.nextLevelId ?? null, 0);
      this.onLevelChange(event.nextLevelId ?? null);
      this.openBrief();
    }
  }

  showError(message: string): void {
    this.status.textContent = message;
    this.status.classList.add("visible");
    window.clearTimeout(this.statusTimer);
    this.statusTimer = window.setTimeout(() => this.status.classList.remove("visible"), 2200);
  }

  private announce(message: string): void {
    this.banner.textContent = message;
    this.banner.classList.add("visible");
    window.clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => this.banner.classList.remove("visible"), 5000);
  }

  private setCount(progress: number): void {
    this.progress = progress;
    const target = this.level?.target;
    this.count.textContent = target === undefined ? "" : `${Math.min(progress, target)} / ${target}`;
    this.count.classList.toggle("done", target !== undefined && progress >= target);
  }
}
