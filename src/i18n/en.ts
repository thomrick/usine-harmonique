import type { FailParams } from "../core";
import type { Messages } from "./fr";

const at = ({ x, y }: FailParams): string => `(${x}, ${y})`;

const machines: Messages["machines"] = {
  source: "Source",
  belt: "Belt",
  collector: "Collector",
  transposer: "Transposer",
  splitter: "Splitter",
  merger: "Merger",
  looper: "Looper",
  gate: "Gate",
  harmonizer: "Harmonizer",
};

const levels: Messages["levels"] = {
  charleston: {
    name: "The Hi-Hat",
    hint: "Place a Source on the triangles (the hi-hat) and connect it to a Collector with belts. The hub plays each note on the beat it was extracted: belt length doesn't matter.",
  },
  croches: {
    name: "Eighth Notes",
    hint: "Press C on a Source to change its rate: quarter, eighth, half, whole note. The hi-hat moves to eighth notes.",
  },
  "caisse-claire": {
    name: "Snare Drum",
    hint: "The snare (diamonds) hits beats 2 and 4: a half note, shifted by one beat. Press V on a Source to shift it by an eighth note.",
  },
  "grosse-caisse": {
    name: "Kick Drum",
    hint: "The kick (hexagons) hits 1, 3 and the “and” of 3: two Sources, one on half notes and one on shifted whole notes.",
  },
  basse: {
    name: "The Bass",
    hint: "The bass (squares) alternates C and high C in eighth notes: one Source on each deposit, on quarter notes, with the high one shifted by an eighth note.",
  },
  grille: {
    name: "The Chord Chart",
    hint: "The bass follows the chords: C, Am, Em, G, one bar each. Send its notes through a Harmonizer.",
  },
  porte: {
    name: "The Gate",
    hint: "The melody starts with its E notes: an E Source on eighth notes, then a Gate that only lets the right ones through (press E on the Gate to program it).",
  },
  "notes-hautes": { name: "High Notes", hint: "Add the melody's G notes and its A, each with its own Gate." },
  veilleuse: {
    name: "Veilleuse",
    hint: "Only the C and D notes are missing: add them and the factory plays “Veilleuse”, the game's theme.",
  },
};

const errors: Messages["errors"] = {
  "hub-reserved": () => "The central hub is off limits",
  "collector-fixed": () => "Collectors are attached to the central hub",
  "collector-slot-locked": () => "This Collector slot is locked",
  "source-needs-deposit": () => "A Source must be placed on a shape deposit",
  "out-of-grid": (p) => `Cell ${at(p)} is outside the grid`,
  "machine-unavailable": ({ kind }) => `${kind ? machines[kind] : "Machine"} not available in this level`,
  "cell-occupied": (p) => `Cell ${at(p)} is already occupied`,
  "no-machine": (p) => `No machine at ${at(p)}`,
  "cadence-source-only": () => "Only a Source has a rate",
  "offset-source-only": () => "Only a Source can be shifted",
  "no-gate": (p) => `No Gate at ${at(p)}`,
  "gate-hover": () => "E: hover over a Gate to program it",
  "step-out-of-range": ({ step }) => `Step ${step} is outside the sequencer`,
  "save-unreadable": () => "Unreadable save",
  "save-old-map": () => "Save from the old map",
  "save-version": ({ detail }) => `Unknown save version: ${detail}`,
  "save-invalid": ({ detail }) => `Invalid save: ${detail}`,
};

/** Textes anglais. */
export const en: Messages = {
  machines,
  voices: { circle: "Melody", square: "Bass", triangle: "Hi-hat", diamond: "Snare", hexagon: "Kick" },
  pitches: { C: "C", D: "D", E: "E", F: "F", G: "G", A: "A", B: "B" },
  levels,
  errors,
  lowNote: (note) => `low ${note}`,
  highNote: (note) => `high ${note}`,
  language: "Language",
  description: "Build a factory that plays the game's music.",
  rotateDevice: "Rotate your device: the game is played in landscape.",
  freePlay: "Free play",
  bars: (progress, target) => `${progress} / ${target} bars`,
  rhythm: { eighths: "eighths", quarters: "quarters", offbeats: "offbeats" },
  home: {
    play: "Play",
    track: (title) => `Theme: “${title}”`,
    unlock: "♪ Click anywhere to hear the music",
  },
  hud: {
    help: "ⓘ Instructions",
    level: (number, name) => `Level ${number}: ${name}`,
    goal: (voicesHtml) => `Play in time: ${voicesHtml}`,
    allDone: "All levels complete",
    themePlaying: "Your factory is playing “Veilleuse”, the game's theme. Well done!",
    levelDone: (label) => `${label} complete!`,
    guideOn: "♪ Guide: on",
    guideOff: "♪ Guide: off",
    guideTitle: "The central hub softly sings the notes of the score that the factory isn't playing yet",
    newGame: "New game",
    newGameTitle: "Erases your save and starts over with an empty world",
    newGameConfirm: "Erase everything?",
    misses: "misses",
  },
  brief: {
    goal: (voicesHtml, bars) => `Play ${voicesHtml} exactly as written in the score, ${bars} bars in a row.`,
    freePlay: "Free play: the factory keeps on playing.",
    go: "Let's go!",
    credits: "Credits",
  },
  credits: {
    lead: "Your factory is playing “Veilleuse”, the game's theme, from start to finish.",
    by: "A game by",
    design: "Concept and game design",
    theme: "Musical theme",
    themeTitle: "“Veilleuse”",
    rendering: "Rendering",
    sound: "Sound engine",
    performance: "Performed by",
    yourFactory: "your factory",
    thanks: "Thanks for playing!",
    close: "Keep listening to the factory",
  },
  tools: {
    delete: "Delete",
    select: "Adjust",
    direction: "Placement direction (R)",
    helpTouch:
      "Tap: place / rotate · Drag: draw a line · Two fingers: move, pinch to zoom · Adjust: pick a machine (rate, Gate…)",
    helpMouse:
      "Click: place / rotate · Drag: draw a line · Right-click: delete · R: direction · " +
      "On a Source — C: rate, V: shift by an eighth note · E on a Gate: program it · " +
      "Wheel: zoom · WASD, arrows, Shift + drag: move around",
  },
  actions: { rotate: "↻ Rotate", cadence: "♩ Rate", offset: "⇥ Shift", program: "▦ Program", remove: "✕ Delete" },
  gate: {
    title: (note) => `Gate — lets ${note} through on open steps`,
    empty: "Gate — no note has passed through it yet",
    step: (bar, beat, sixteenth) =>
      `Bar ${bar}, beat ${beat}${sixteenth === 0 ? "" : sixteenth === 2 ? " and" : " (sixteenth note)"}`,
    clear: "Close all",
    copy: "Copy the score",
    copyNote: (note) => `Copy the score (${note})`,
    close: "Done",
  },
};
