import type { ScoreNote } from "./config/score";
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
  /** Le Collecteur (x, y) absorbe `token` et le livre au bloc central, qui le jouera à son temps musical. */
  | { readonly type: "COLLECT"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  /** Le bloc central joue `token`, livré par le Collecteur (x, y) ; `late` : après son temps musical. */
  | {
      readonly type: "PLAY";
      readonly x: number;
      readonly y: number;
      readonly token: MusicNoteToken;
      readonly late: boolean;
    }
  /**
   * Le tick `tick` (case `step` de la boucle) ne joue pas la partition : notes `missing` absentes,
   * notes `extra` en trop. La mesure en cours est fausse.
   */
  | {
      readonly type: "SCORE_MISS";
      readonly tick: number;
      readonly step: number;
      readonly missing: readonly ScoreNote[];
      readonly extra: readonly ScoreNote[];
    }
  /** La Porte (x, y) est fermée au temps musical de `token` : la particule est jetée. */
  | { readonly type: "DROP"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  /** L'Harmoniseur (x, y) a rangé la note dans l'accord de sa mesure ; `token` = la note harmonisée. */
  | { readonly type: "HARMONIZE"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  /**
   * La demande du niveau avance : `progress` livraisons comptées sur `target`, détaillées par part dans
   * `counts` (même ordre que `quotas`) ; pour une partition, en fin de mesure, `progress` mesures justes
   * d'affilée (0 : série cassée).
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
