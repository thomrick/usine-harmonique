import type { FailParams } from "../core";
import type { Messages } from "./fr";

const at = ({ x, y }: FailParams): string => `(${x}, ${y})`;

const machines: Messages["machines"] = {
  source: "Source",
  belt: "Belt",
  collector: "Receiver input",
  transposer: "Transposer",
  splitter: "Splitter",
  merger: "Merger",
  looper: "Looper",
  printer: "Printer",
  assembler: "Assembler",
};

const levels: Messages["levels"] = {
  "notes-charleston": {
    name: "The Hi-Hat",
    hint: "Place a Source on a triangle deposit and connect it with belts to an input of the central hub. Each Note plays the instant it arrives.",
  },
  "mesures-charleston": {
    name: "The Bar",
    hint: "A Bar is a strip of 8 steps. Extract some from a Bar deposit and feed them into the back of a Printer; bring triangles to its long sides, at slots 1, 3, 5 and 7 (R turns the machine before you place it). Each Bar received prints the Notes facing it, then the central hub plays it in full. The 8 Bars must follow one another: a single Note or a misprinted Bar resets the count, so cut your level 1 line.",
  },
  "croches-charleston": {
    name: "Eighth Notes",
    hint: "Fill the Bar: one triangle ready in each of the Printer's 8 slots when the Bar arrives. Both long sides accept Notes. A Bar is printed only once: after one pass, even without Notes, no Printer will take it.",
  },
  "portee-charleston-caisse": {
    name: "The Stave",
    hint: "A Stave holds two Bars played at the same time. Print a snare Bar (diamonds, in slots 3 and 7) in a second Printer, then feed it and your hi-hat Bar into opposite sides of an Assembler: the Stave comes out of the front. A Bar delivered on its own resets the count.",
  },
  "portee-batterie": {
    name: "The Drum Kit",
    hint: "Add the kick (hexagons, in slots 1, 5 and 6). An Assembler also accepts Staves: join your level 4 Stave and your kick Bar in a second Assembler, or assemble the three Bars in any order you like.",
  },
};

const errors: Messages["errors"] = {
  "hub-reserved": () => "The central hub is off limits",
  "collector-fixed": () => "The Receiver's inputs are fixed",
  "collector-slot-locked": () => "This input slot is locked",
  "source-needs-deposit": () => "A Source must be placed on a deposit",
  "out-of-grid": (p) => `Cell ${at(p)} is outside the grid`,
  "machine-unavailable": ({ kind }) => `${kind ? machines[kind] : "Machine"} not available in this level`,
  "cell-occupied": (p) => `Cell ${at(p)} is already occupied`,
  "no-machine": (p) => `No machine at ${at(p)}`,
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
  barDeposit: "Bars",
  lowNote: (note) => `low ${note}`,
  highNote: (note) => `high ${note}`,
  language: "Language",
  description: "Build a factory that plays the game's music.",
  rotateDevice: "Rotate your device: the game is played in landscape.",
  freePlay: "Free play",
  home: {
    play: "Play",
    track: (title) => `Theme: “${title}”`,
    unlock: "♪ Click anywhere to hear the music",
  },
  hud: {
    help: "ⓘ Instructions",
    level: (number, name) => `Level ${number}: ${name}`,
    goal: (demandHtml) => `Deliver ${demandHtml}`,
    allDone: "All levels complete",
    toBeContinued: "Your factory is running. More levels are coming soon!",
    levelDone: (label) => `${label} complete!`,
    looseNote: "Single Note received: the series starts over",
    wrongSheet: "Wrong pattern: the series starts over",
    misses: "Misses",
    newGame: "New game",
    newGameTitle: "Erases your save and starts over with an empty world",
    newGameConfirm: "Erase everything?",
  },
  brief: {
    goal: (demandHtml) => `Deliver to the central hub ${demandHtml}`,
    freePlay: "Free play: the factory keeps on playing.",
    go: "Let's go!",
    credits: "Credits",
  },
  credits: {
    lead: "Your factory is running, and plays whatever you make it build.",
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
      "Tap: place / rotate · Drag: draw a line · Two fingers: move, pinch to zoom · Adjust: pick a machine",
    helpMouse:
      "Click: place / rotate · Drag: draw a line · Right-click: delete · R: direction · " +
      "Wheel: zoom · WASD, arrows, Shift + drag: move around",
  },
  actions: { rotate: "↻ Rotate", remove: "✕ Delete" },
};
