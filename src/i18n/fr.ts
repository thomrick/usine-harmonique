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
  collector: "Entrée du Récepteur",
  transposer: "Transpositeur",
  splitter: "Diviseur",
  merger: "Fusionneur",
  looper: "Boucleur",
  printer: "Imprimeur",
  assembler: "Assembleur",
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
  "notes-charleston": {
    name: "Le Charleston",
    hint: "Pose une Source sur un gisement de triangles et relie-la par des tapis à une entrée du bloc central. Chaque Note est jouée à l'instant où elle arrive.",
  },
  "mesures-charleston": {
    name: "La Mesure",
    hint: "Une Mesure est une bande de 8 cases. Extrais-en d'un gisement de Mesures et fais-les entrer par l'arrière d'un Imprimeur ; amène des triangles sur ses longs côtés, aux emplacements 1, 3, 5 et 7 (R tourne la machine avant de la poser). Chaque Mesure reçue imprime les Notes en regard, puis le bloc central la joue en entier. Les 8 Mesures doivent se suivre : une Note seule ou une Mesure mal imprimée remet le compte à zéro, alors coupe ta ligne du niveau 1.",
  },
  "croches-charleston": {
    name: "Croches",
    hint: "Remplis la Mesure : un triangle prêt dans chacun des 8 emplacements de l'Imprimeur à l'arrivée de la Mesure. Ses deux longs côtés acceptent les Notes. Une Mesure s'imprime en une seule fois : après un passage, même sans Notes, elle n'entre plus dans un Imprimeur.",
  },
  "portee-charleston-caisse": {
    name: "La Portée",
    hint: "Une Portée réunit deux Mesures jouées en même temps. Imprime une Mesure de caisse claire (losanges, aux emplacements 3 et 7) dans un second Imprimeur, puis fais-la entrer avec ta Mesure de charleston par les deux côtés opposés d'un Assembleur : la Portée sort par l'avant. Livrée seule, une Mesure remet le compte à zéro.",
  },
  "portee-batterie": {
    name: "La Batterie",
    hint: "Ajoute la grosse caisse (hexagones, aux emplacements 1, 5 et 6). Un Assembleur accepte aussi les Portées : réunis ta Portée du niveau 4 et ta Mesure de grosse caisse dans un second Assembleur, ou assemble les trois Mesures dans l'ordre de ton choix.",
  },
};

const errors: Readonly<Record<FailReason, (params: FailParams) => string>> = {
  "hub-reserved": () => "Le bloc central est réservé",
  "collector-fixed": () => "Les entrées du Récepteur sont fixes",
  "collector-slot-locked": () => "Emplacement d'entrée verrouillé",
  "source-needs-deposit": () => "Une Source se pose sur un gisement",
  "out-of-grid": (p) => `Case ${at(p)} hors de la grille`,
  "machine-unavailable": ({ kind }) => `${kind ? machines[kind] : "Machine"} indisponible dans ce niveau`,
  "cell-occupied": (p) => `Case ${at(p)} déjà occupée`,
  "no-machine": (p) => `Aucune machine en ${at(p)}`,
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
  /** Nom d'un gisement de Mesures. */
  barDeposit: "Mesures",
  lowNote: (note: string): string => `${note} grave`,
  highNote: (note: string): string => `${note} aigu`,
  language: "Langue",
  description: "Construis une usine qui rejoue la musique du jeu.",
  rotateDevice: "Tourne ton appareil : le jeu se joue en paysage.",
  freePlay: "Écoute libre",
  home: {
    play: "Jouer",
    track: (title: string): string => `Thème : « ${title} »`,
    unlock: "♪ Clique n'importe où pour entendre la musique",
  },
  hud: {
    help: "ⓘ Indications",
    level: (number: number, name: string): string => `Niveau ${number} : ${name}`,
    goal: (demandHtml: string): string => `Livre ${demandHtml}`,
    allDone: "Tous les niveaux sont terminés",
    toBeContinued: "Ton usine tourne. La suite des niveaux arrive bientôt !",
    levelDone: (label: string): string => `${label} réussi !`,
    looseNote: "Note seule reçue : la série repart de zéro",
    wrongSheet: "Motif raté : la série repart de zéro",
    /** Ligne du séquenceur qui marque ce qui casse la série. */
    misses: "Ratés",
    newGame: "Nouvelle partie",
    newGameTitle: "Efface la sauvegarde et repart d'un monde vide",
    newGameConfirm: "Tout effacer ?",
  },
  brief: {
    goal: (demandHtml: string): string => `Livre au bloc central ${demandHtml}`,
    freePlay: "Écoute libre : l'usine continue de jouer.",
    go: "C'est parti !",
    credits: "Crédits",
  },
  credits: {
    lead: "Ton usine tourne et joue ce que tu lui fais fabriquer.",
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
      "Toucher : poser / tourner · Glisser : tracer · Deux doigts : déplacer, pincer pour zoomer · Régler : choisir une machine",
    helpMouse:
      "Clic : poser / tourner · Glisser : tracer · Clic droit : supprimer · R : orientation · " +
      "Molette : zoom · WASD, flèches, Maj + glisser : se déplacer",
  },
  actions: { rotate: "↻ Tourner", remove: "✕ Supprimer" },
};

export type Messages = typeof fr;
