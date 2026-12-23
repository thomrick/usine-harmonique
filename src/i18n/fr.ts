import type { FailParams, FailReason, MachineKind, Shape } from "../core";

export interface LevelText {
  readonly name: string;
  /** Consigne courte affichée dans les indications du niveau. */
  readonly hint: string;
}

const at = ({ x, y }: FailParams): string => `(${x}, ${y})`;

const machines: Readonly<Record<MachineKind, string>> = {
  source: "Source",
  belt: "Tapis",
  collector: "Collecteur",
  transposer: "Transpositeur",
  splitter: "Diviseur",
  merger: "Fusionneur",
  looper: "Boucleur",
  gate: "Porte",
  harmonizer: "Harmoniseur",
};

const voices: Readonly<Record<Shape, string>> = {
  circle: "Mélodie",
  square: "Basse",
  triangle: "Charleston",
  diamond: "Caisse claire",
  hexagon: "Grosse caisse",
};

/** Nom des notes, depuis leur lettre. */
const pitches: Readonly<Record<string, string>> = { C: "Do", D: "Ré", E: "Mi", F: "Fa", G: "Sol", A: "La", B: "Si" };

const levels: Readonly<Record<string, LevelText>> = {
  charleston: {
    name: "Le Charleston",
    hint: "Pose une Source sur les triangles (le charleston) et relie-la par des tapis à un Collecteur. Le bloc joue chaque note au temps où elle a été extraite : la longueur des tapis ne compte pas.",
  },
  croches: {
    name: "Croches",
    hint: "C sur une Source change sa cadence : noire, croche, blanche, ronde. Le charleston passe en croches.",
  },
  "caisse-claire": {
    name: "Caisse Claire",
    hint: "La caisse claire (losanges) frappe les temps 2 et 4 : une blanche, décalée d'un temps. V sur une Source la décale d'une croche.",
  },
  "grosse-caisse": {
    name: "Grosse Caisse",
    hint: "La grosse caisse (hexagones) frappe le 1, le 3 et le « et » du 3 : deux Sources, une blanche et une ronde décalée.",
  },
  basse: {
    name: "La Basse",
    hint: "La basse (carrés) alterne Do et Do aigu en croches : une Source sur chaque gisement, à la noire, l'aiguë décalée d'une croche.",
  },
  grille: {
    name: "La Grille",
    hint: "La basse suit les accords : Do, La m, Mi m, Sol, une mesure chacun. Fais passer ses notes par un Harmoniseur.",
  },
  porte: {
    name: "La Porte",
    hint: "La mélodie commence par ses Mi : une Source de Mi à la croche, puis une Porte qui ne laisse passer que les bonnes croches (E sur la Porte pour la programmer).",
  },
  "notes-hautes": { name: "Notes Hautes", hint: "Ajoute les Sol et le La de la mélodie, chacun avec sa Porte." },
  veilleuse: {
    name: "Veilleuse",
    hint: "Il manque les Do et les Ré : l'usine rejoue alors « Veilleuse », le thème du jeu.",
  },
};

const errors: Readonly<Record<FailReason, (params: FailParams) => string>> = {
  "hub-reserved": () => "Le bloc central est réservé",
  "collector-fixed": () => "Les Collecteurs sont attachés au bloc central",
  "collector-slot-locked": () => "Emplacement de Collecteur verrouillé",
  "source-needs-deposit": () => "Une Source se pose sur un gisement de formes",
  "out-of-grid": (p) => `Case ${at(p)} hors de la grille`,
  "machine-unavailable": ({ kind }) => `${kind ? machines[kind] : "Machine"} indisponible dans ce niveau`,
  "cell-occupied": (p) => `Case ${at(p)} déjà occupée`,
  "no-machine": (p) => `Aucune machine en ${at(p)}`,
  "cadence-source-only": () => "Seule une Source a une cadence",
  "offset-source-only": () => "Seule une Source se décale",
  "no-gate": (p) => `Aucune Porte en ${at(p)}`,
  "gate-hover": () => "E : survole une Porte pour la programmer",
  "step-out-of-range": ({ step }) => `Case ${step} hors du séquenceur`,
  "save-unreadable": () => "Sauvegarde illisible",
  "save-old-map": () => "Sauvegarde de l'ancienne carte",
  "save-version": ({ detail }) => `Version de sauvegarde inconnue : ${detail}`,
  "save-invalid": ({ detail }) => `Sauvegarde invalide : ${detail}`,
};

/** Textes français : la référence, dont le type impose les mêmes entrées aux autres langues. */
export const fr = {
  machines,
  voices,
  pitches,
  levels,
  errors,
  lowNote: (note: string): string => `${note} grave`,
  highNote: (note: string): string => `${note} aigu`,
  language: "Langue",
  description: "Construis une usine qui rejoue la musique du jeu.",
  rotateDevice: "Tourne ton appareil : le jeu se joue en paysage.",
  freePlay: "Écoute libre",
  bars: (progress: number, target: number): string => `${progress} / ${target} mesures`,
  rhythm: { eighths: "croches", quarters: "noires", offbeats: "contretemps" },
  home: {
    play: "Jouer",
    track: (title: string): string => `Thème : « ${title} »`,
    unlock: "♪ Clique n'importe où pour entendre la musique",
  },
  hud: {
    help: "ⓘ Indications",
    level: (number: number, name: string): string => `Niveau ${number} : ${name}`,
    goal: (voicesHtml: string): string => `Joue juste : ${voicesHtml}`,
    allDone: "Tous les niveaux sont terminés",
    themePlaying: "Ton usine joue « Veilleuse », le thème du jeu. Bravo !",
    levelDone: (label: string): string => `${label} réussi !`,
    guideOn: "♪ Guide : activé",
    guideOff: "♪ Guide : coupé",
    guideTitle: "Le bloc central chante doucement les notes de la partition que l'usine ne joue pas encore",
    newGame: "Nouvelle partie",
    newGameTitle: "Efface la sauvegarde et repart d'un monde vide",
    newGameConfirm: "Tout effacer ?",
    misses: "fausses",
  },
  brief: {
    goal: (voicesHtml: string, bars: number): string =>
      `Fais jouer ${voicesHtml} exactement comme la partition, ${bars} mesures de suite.`,
    freePlay: "Écoute libre : l'usine continue de jouer.",
    go: "C'est parti !",
    credits: "Crédits",
  },
  credits: {
    lead: "Ton usine joue « Veilleuse », le thème du jeu, de bout en bout.",
    by: "Un jeu de",
    design: "Conception et game design",
    theme: "Thème musical",
    themeTitle: "« Veilleuse »",
    rendering: "Rendu",
    sound: "Moteur sonore",
    performance: "Interprétation",
    yourFactory: "ton usine",
    thanks: "Merci d'avoir joué !",
    close: "Continuer d'écouter l'usine",
  },
  tools: {
    delete: "Supprimer",
    select: "Régler",
    direction: "Orientation de pose (R)",
    helpTouch:
      "Toucher : poser / tourner · Glisser : tracer · Deux doigts : déplacer, pincer pour zoomer · Régler : choisir une machine (cadence, Porte…)",
    helpMouse:
      "Clic : poser / tourner · Glisser : tracer · Clic droit : supprimer · R : orientation · " +
      "Sur une Source — C : cadence, V : décalage d'une croche · E sur une Porte : la programmer · " +
      "Molette : zoom · WASD, flèches, Maj + glisser : se déplacer",
  },
  actions: {
    rotate: "↻ Tourner",
    cadence: "♩ Cadence",
    offset: "⇥ Décalage",
    program: "▦ Programmer",
    remove: "✕ Supprimer",
  },
  gate: {
    title: (note: string): string => `Porte — laisse passer les ${note} sur les cases ouvertes`,
    empty: "Porte — aucune note ne l'a encore traversée",
    /** Case `sixteenth` (0 à 3) du temps `beat` de la mesure `bar`. */
    step: (bar: number, beat: number, sixteenth: number): string =>
      `Mesure ${bar}, temps ${beat}${sixteenth === 0 ? "" : sixteenth === 2 ? " et" : " (double-croche)"}`,
    clear: "Tout fermer",
    copy: "Recopier la partition",
    copyNote: (note: string): string => `Recopier la partition (${note})`,
    close: "Fermer",
  },
};

export type Messages = typeof fr;
