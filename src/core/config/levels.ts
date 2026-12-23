import type { PlaceableKind } from "../machines";
import { repeatBars } from "../song";
import type { Shape } from "../types";
import { GOAL_BARS, track, type LevelScore, type ScoreTrack } from "./score";
import { HAT, KICK, SNARE, themeLoop } from "./theme";

/** Note(s) attendue(s), en index absolus (docs/04 §Index absolu d'une note). Aucun champ : n'importe quelle note. */
export type NoteExpectation =
  | { readonly expectedNote?: never; readonly expectedChord?: never; readonly acceptedNotes?: never }
  | { readonly expectedNote: number; readonly expectedChord?: never; readonly acceptedNotes?: never }
  | { readonly expectedChord: readonly number[]; readonly expectedNote?: never; readonly acceptedNotes?: never }
  /** N'importe quelle note simple de l'ensemble, sans ordre imposé. */
  | { readonly acceptedNotes: readonly number[]; readonly expectedNote?: never; readonly expectedChord?: never };

/**
 * Une part d'une demande par livraisons : `count` particules de la forme `shapes[0]` (avec la note
 * attendue, s'il y en a une), comptées à leur arrivée au bloc central.
 */
export type Quota = { readonly shapes: readonly Shape[]; readonly count: number } & NoteExpectation;

/**
 * Un niveau est une demande du bloc central ; le monde est conservé d'un niveau à l'autre.
 * - `score` : une partition à faire jouer juste, mesure après mesure (les niveaux du jeu).
 * - `quotas` : des livraisons à compter (cartes de test).
 */
export interface LevelDefinition {
  readonly id: string;
  /** Livraisons à compter ; le niveau est terminé quand toutes les parts sont remplies (vide avec `score`). */
  readonly quotas: readonly Quota[];
  readonly score?: LevelScore;
  /** Machines posables pendant ce niveau. */
  readonly tools: readonly PlaceableKind[];
}

/** Ce qu'il faut atteindre : mesures justes d'affilée (partition) ou livraisons (somme des parts). */
export const levelTarget = (level: LevelDefinition): number =>
  level.score ? level.score.goalBars : level.quotas.reduce((sum, quota) => sum + quota.count, 0);

/** Niveau joué sur une partition de `bars` mesures. */
const scoreLevel = (
  id: string,
  bars: number,
  tracks: readonly ScoreTrack[],
  tools: readonly PlaceableKind[],
): LevelDefinition => ({ id, quotas: [], score: { bars, tracks, goalBars: GOAL_BARS }, tools });

/** Une voix de batterie, une mesure répétée sur toute la boucle. */
const drum = (shape: Shape, bar: string, bars: number): ScoreTrack => track(shape, repeatBars([bar], bars));

const drums = (bars: number): ScoreTrack[] => [drum("triangle", HAT, bars), drum("diamond", SNARE, bars), drum("hexagon", KICK, bars)];

/** Mélodie du thème réduite à quelques hauteurs. */
const melody = (...pitches: string[]): ScoreTrack => ({ shape: "circle", notes: themeLoop("lead").filter((n) => pitches.includes(n.note)) });

const BASIC: readonly PlaceableKind[] = ["source", "belt"];
const WITH_HARMONY: readonly PlaceableKind[] = [...BASIC, "harmonizer"];
const WITH_GATE: readonly PlaceableKind[] = [...WITH_HARMONY, "gate"];
const THEME_BASS: ScoreTrack = { shape: "square", notes: themeLoop("bass") };

/** Progression : chaque niveau ajoute une voix du thème « Veilleuse », jusqu'à le rejouer en entier. Noms et consignes : `src/i18n/`. */
export const LEVELS: readonly LevelDefinition[] = [
  scoreLevel("charleston", 1, [drum("triangle", "x . . . x . . . x . . . x . . .", 1)], BASIC),
  scoreLevel("croches", 1, [drum("triangle", HAT, 1)], BASIC),
  scoreLevel("caisse-claire", 1, [drum("triangle", HAT, 1), drum("diamond", SNARE, 1)], BASIC),
  scoreLevel("grosse-caisse", 1, drums(1), BASIC),
  scoreLevel("basse", 1, [...drums(1), track("square", ["C2 . C3 . C2 . C3 . C2 . C3 . C2 . C3 ."])], BASIC),
  scoreLevel("grille", 4, [...drums(4), THEME_BASS], WITH_HARMONY),
  scoreLevel("porte", 4, [...drums(4), THEME_BASS, melody("E5")], WITH_GATE),
  scoreLevel("notes-hautes", 4, [...drums(4), THEME_BASS, melody("E5", "G5", "A5")], WITH_GATE),
  scoreLevel("veilleuse", 4, [...drums(4), THEME_BASS, melody("C5", "D5", "E5", "G5", "A5")], WITH_GATE),
];

export const findLevel = (id: string): LevelDefinition | undefined => LEVELS.find((level) => level.id === id);
