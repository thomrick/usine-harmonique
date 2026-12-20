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
  /** Le Collecteur (x, y) absorbe `token` et le livre au bloc central ; il joue sa note. */
  | { readonly type: "COLLECT"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  /**
   * La demande du niveau avance (ou repart de zéro, motif cassé) : `progress` livraisons comptées sur
   * `target`, détaillées par part dans `counts` (même ordre que `quotas`).
   */
  | {
      readonly type: "GOAL_PROGRESS";
      readonly levelId: string;
      readonly progress: number;
      readonly target: number;
      readonly counts: readonly number[];
    }
  /** Deux particules fusionnent en un Accord (`token`) dans le Fusionneur (x, y). */
  | {
      readonly type: "FUSE";
      readonly x: number;
      readonly y: number;
      readonly token: MusicNoteToken;
      readonly inputs: readonly [MusicNoteToken, MusicNoteToken];
    }
  /** Particule détruite après avoir attendu sa partenaire trop longtemps. */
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
  | { readonly type: "BLOCKED"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  /**
   * Demande du niveau `levelId` remplie, une seule fois : le niveau suivant (`nextLevelId`)
   * commence aussitôt dans le même monde ; absent, l'usine passe en écoute libre.
   */
  | { readonly type: "LEVEL_COMPLETE"; readonly levelId: string; readonly nextLevelId?: string };

export type GameEventType = GameEvent["type"];

export type EventOfType<T extends GameEventType> = Extract<GameEvent, { type: T }>;
