import type { SplitSide } from "./machines";
import type { MusicNoteToken } from "./types";

/** Événements typés émis par `step(tick)` — voir docs/02-mvp-specs.md §3.1. */
export type GameEvent =
  | { readonly type: "BEAT"; readonly tick: number; readonly beat: number; readonly isDownbeat: boolean }
  | { readonly type: "SPAWN"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  | {
      readonly type: "MOVE";
      readonly fromX: number;
      readonly fromY: number;
      readonly toX: number;
      readonly toY: number;
      readonly token: MusicNoteToken;
    }
  | { readonly type: "TRANSPOSE"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  /** Le Diviseur (x, y) aiguille `token` vers `side` ; émis au moment où la particule sort. */
  | {
      readonly type: "SPLIT";
      readonly x: number;
      readonly y: number;
      readonly side: SplitSide;
      readonly token: MusicNoteToken;
    }
  | {
      readonly type: "COLLECT_SUCCESS";
      readonly x: number;
      readonly y: number;
      readonly token: MusicNoteToken;
      readonly progress: number;
      readonly target: number;
      /** Échos parmi les `target` dernières notes valides ; présent si le collecteur en exige (`minEchoes`). */
      readonly echoes?: number;
    }
  /** Deux particules fusionnent en un Accord (`token`) dans le Fusionneur (x, y). */
  | {
      readonly type: "FUSE";
      readonly x: number;
      readonly y: number;
      readonly token: MusicNoteToken;
      readonly inputs: readonly [MusicNoteToken, MusicNoteToken];
    }
  /** Particule détruite après avoir attendu sa partenaire trop longtemps (dissonance). */
  | { readonly type: "FUSE_FAIL"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  /** Aide au réglage : la branche qui entre par `side` arrive `ticks` ticks trop tôt (à rallonger). */
  | {
      readonly type: "FUSE_OFFSET";
      readonly x: number;
      readonly y: number;
      readonly side: SplitSide;
      readonly ticks: number;
    }
  /** Le Boucleur (x, y) laisse partir une copie par sa droite ; `token` = la copie (echo ≥ 1). */
  | { readonly type: "ECHO"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  | { readonly type: "COLLECT_FAIL"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  | { readonly type: "BLOCKED"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  /** Émis une seule fois, au tick de la victoire (jauges pleines et fenêtre de stabilité tenue). */
  | { readonly type: "LEVEL_COMPLETE" };

export type GameEventType = GameEvent["type"];

export type EventOfType<T extends GameEventType> = Extract<GameEvent, { type: T }>;

/** Un accroc interrompt la fenêtre de stabilité (docs/04 §Niveau 4 et §Niveau 5). */
export const isDisturbance = (event: GameEvent): boolean =>
  event.type === "BLOCKED" || event.type === "COLLECT_FAIL" || event.type === "FUSE_FAIL";
