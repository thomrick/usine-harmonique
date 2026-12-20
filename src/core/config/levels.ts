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
  readonly name: string;
  /** Livraisons à compter ; le niveau est terminé quand toutes les parts sont remplies (vide avec `score`). */
  readonly quotas: readonly Quota[];
  readonly score?: LevelScore;
  /** Machines posables pendant ce niveau. */
  readonly tools: readonly PlaceableKind[];
  /** Consigne courte affichée dans le HUD. */
  readonly hint?: string;
}

/** Ce qu'il faut atteindre : mesures justes d'affilée (partition) ou livraisons (somme des parts). */
export const levelTarget = (level: LevelDefinition): number =>
  level.score ? level.score.goalBars : level.quotas.reduce((sum, quota) => sum + quota.count, 0);

/** Niveau joué sur une partition de `bars` mesures. */
const scoreLevel = (
  id: string,
  name: string,
  bars: number,
  tracks: readonly ScoreTrack[],
  tools: readonly PlaceableKind[],
  hint: string,
): LevelDefinition => ({ id, name, quotas: [], score: { bars, tracks, goalBars: GOAL_BARS }, tools, hint });

/** Une voix de batterie, une mesure répétée sur toute la boucle. */
const drum = (shape: Shape, bar: string, bars: number): ScoreTrack => track(shape, repeatBars([bar], bars));

const drums = (bars: number): ScoreTrack[] => [drum("triangle", HAT, bars), drum("diamond", SNARE, bars), drum("hexagon", KICK, bars)];

/** Mélodie du thème réduite à quelques hauteurs. */
const melody = (...pitches: string[]): ScoreTrack => ({ shape: "circle", notes: themeLoop("lead").filter((n) => pitches.includes(n.note)) });

const BASIC: readonly PlaceableKind[] = ["source", "belt"];
const WITH_HARMONY: readonly PlaceableKind[] = [...BASIC, "harmonizer"];
const WITH_GATE: readonly PlaceableKind[] = [...WITH_HARMONY, "gate"];
const THEME_BASS: ScoreTrack = { shape: "square", notes: themeLoop("bass") };

/** Progression : chaque niveau ajoute une voix du thème « Veilleuse », jusqu'à le rejouer en entier. */
export const LEVELS: readonly LevelDefinition[] = [
  scoreLevel("charleston", "Le Charleston", 1, [drum("triangle", "x . . . x . . . x . . . x . . .", 1)], BASIC,
    "Pose une Source sur les triangles (le charleston) et relie-la par des tapis à un Collecteur. Le bloc joue chaque note au temps où elle a été extraite : la longueur des tapis ne compte pas."),
  scoreLevel("croches", "Croches", 1, [drum("triangle", HAT, 1)], BASIC,
    "C sur une Source change sa cadence : noire, croche, blanche, ronde. Le charleston passe en croches."),
  scoreLevel("caisse-claire", "Caisse Claire", 1, [drum("triangle", HAT, 1), drum("diamond", SNARE, 1)], BASIC,
    "La caisse claire (losanges) frappe les temps 2 et 4 : une blanche, décalée d'un temps. V sur une Source la décale d'une croche."),
  scoreLevel("grosse-caisse", "Grosse Caisse", 1, drums(1), BASIC,
    "La grosse caisse (hexagones) frappe le 1, le 3 et le « et » du 3 : deux Sources, une blanche et une ronde décalée."),
  scoreLevel("basse", "La Basse", 1, [...drums(1), track("square", ["C2 . C3 . C2 . C3 . C2 . C3 . C2 . C3 ."])], BASIC,
    "La basse (carrés) alterne Do et Do aigu en croches : une Source sur chaque gisement, à la noire, l'aiguë décalée d'une croche."),
  scoreLevel("grille", "La Grille", 4, [...drums(4), THEME_BASS], WITH_HARMONY,
    "La basse suit les accords : Do, La m, Mi m, Sol, une mesure chacun. Fais passer ses notes par un Harmoniseur."),
  scoreLevel("porte", "La Porte", 4, [...drums(4), THEME_BASS, melody("E5")], WITH_GATE,
    "La mélodie commence par ses Mi : une Source de Mi à la croche, puis une Porte qui ne laisse passer que les bonnes croches (E sur la Porte pour la programmer)."),
  scoreLevel("notes-hautes", "Notes Hautes", 4, [...drums(4), THEME_BASS, melody("E5", "G5", "A5")], WITH_GATE,
    "Ajoute les Sol et le La de la mélodie, chacun avec sa Porte."),
  scoreLevel("veilleuse", "Veilleuse", 4, [...drums(4), THEME_BASS, melody("C5", "D5", "E5", "G5", "A5")], WITH_GATE,
    "Il manque les Do et les Ré : l'usine rejoue alors « Veilleuse », le thème du jeu."),
];

export const findLevel = (id: string): LevelDefinition | undefined => LEVELS.find((level) => level.id === id);
