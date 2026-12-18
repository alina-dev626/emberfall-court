// story.js — the 12 rivals of the Emberfall Court ladder and their dialogue.
// The Court Ledger narrates every step; rivals talk when they act.

export const RIVALS = [
  { name: "Pip the Page", house: "star", hp: 18, title: "Keeper of Small Omens",
    intro: "I foretold this duel. I just forgot who wins.",
    taunt: "The stars say… ow.", win: "Foretold! Mostly.", lose: "The omens were upside down." },
  { name: "Bramblewick", house: "thorn", hp: 20, title: "Hedge Knight of the Low Gate",
    intro: "Mind the thorns, mind the gate, mind me.",
    taunt: "The hedge provides.", win: "The gate stays shut.", lose: "Pruned… fairly." },
  { name: "Captain Sella", house: "tide", hp: 22, title: "Admiral of the Puddle Fleet",
    intro: "All hands! Both of them!",
    taunt: "Tide's turning, landlubber.", win: "Sunk without a trace.", lose: "Abandon ship… with dignity." },
  { name: "Cinderella Vex", house: "ember", hp: 24, title: "Duelist of the Ashen Ball",
    intro: "Dance with me. Mind the sparks.",
    taunt: "You call that a step?", win: "The ball is mine.", lose: "Midnight came early." },
  { name: "Brother Moss", house: "thorn", hp: 26, title: "Monk of the Slow Garden",
    intro: "Sit. Breathe. Lose slowly.",
    taunt: "Patience is a weapon.", win: "The garden endures.", lose: "Even moss must yield." },
  { name: "The Moon Accountant", house: "star", hp: 28, title: "Auditor of Fates",
    intro: "Your luck is overdrawn. I collect.",
    taunt: "That will cost you interest.", win: "Balanced. As all fates should be.", lose: "A rounding error… impossible." },
  { name: "Stormwife Ora", house: "tide", hp: 30, title: "Bride of the Ninth Wave",
    intro: "I married the sea. It lets me borrow storms.",
    taunt: "Hear that? That's the weather, agreeing with me.", win: "The sea keeps its own.", lose: "Even storms get tired." },
  { name: "General Pyrrhus", house: "ember", hp: 32, title: "Victor of Ashes",
    intro: "I have won every battle and lost every army.",
    taunt: "Another glorious victory, whatever it costs.", win: "Victory! Count the ashes.", lose: "One defeat too many." },
  { name: "Queen of Hours", house: "star", hp: 34, title: "She Who Taxes Minutes",
    intro: "Every second you spend here is mine.",
    taunt: "Tick. Tock. Tax.", win: "Your time is spent.", lose: "My hours… refunded?" },
  { name: "The First Tree's Warden", house: "thorn", hp: 36, title: "Root and Ruin",
    intro: "The court was built around my tree. Remember that.",
    taunt: "Roots remember axes.", win: "The tree stands.", lose: "A new ring, then. Yours." },
  { name: "Admiral of the Abyss", house: "tide", hp: 38, title: "Drowned Twice, Promoted Once",
    intro: "Depth is just height, inverted. Like your chances.",
    taunt: "Pressure makes diamonds. And corpses.", win: "Down you go.", lose: "The abyss… blinks first." },
  { name: "The Emberfall Sovereign", house: "ember", hp: 42, title: "Last Ruler of the Burning Court",
    intro: "I burned my own throne so no one else could sit. Come.",
    taunt: "The court falls. I merely schedule it.", win: "Emberfall is mine, forever.", lose: "Then… the court is yours. Rule it gently." },
];

export const LEDGER_LINES = {
  start: [
    "The Court Ledger opens. Ink, ash and seawater on the page.",
    "Four Houses watch from the gallery. The Season Wheel creaks.",
    "A hush. Somewhere, a deck is being shuffled by fate itself.",
  ],
  season: (house, season) => `The Season Wheel turns: ${season} — House ${house} strikes harder (+1 attack).`,
  summon: (who, card) => `${who} summons ${card}.`,
  spell: (who, card) => `${who} casts ${card}.`,
  relic: (who, card) => `${who} raises the relic ${card}.`,
  attackFace: (who, card, dmg) => `${card} strikes ${who} for ${dmg}.`,
  attackTrade: (a, b) => `${a} clashes with ${b}.`,
  death: (card) => `${card} falls, and the gallery murmurs.`,
  freeze: (card) => `${card} is frozen solid.`,
  heal: (who, n) => `${who} recovers ${n} life.`,
  draw: (who, n) => `${who} draws ${n} card${n > 1 ? "s" : ""}.`,
  armor: (who, n) => `${who} gains ${n} armor.`,
  turn: (who, round) => `— Round ${round}: ${who} to move. —`,
  victory: "The Ledger closes with a flourish. Victory is recorded in gold ink.",
  defeat: "The Ledger closes quietly. Defeat, recorded in ash.",
};

export const CHAPTERS = [
  "Chapter I — The Low Gate", "Chapter II — Ashes and Tides",
  "Chapter III — The Tax of Hours", "Chapter IV — Emberfall",
];
export const chapterOf = rivalIndex => CHAPTERS[Math.min(3, Math.floor(rivalIndex / 3))];
