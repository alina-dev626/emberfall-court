// cards.js — the 96-card pool of Emberfall Court: 4 Houses x 24 cards.
// Every card is real data (cost / attack / health / keywords / effect);
// decks, the draft forge and the collection gallery all read this table.

export const HOUSES = {
  ember: { name: "Ember", icon: "▲", color: "#ff7a3c", dark: "#7a2b12", season: "Ashfall",
           motto: "Burn bright, burn first.", style: "Swift attackers and fire spells" },
  tide:  { name: "Tide", icon: "●", color: "#38b6ff", dark: "#0d3d5c", season: "Highwater",
           motto: "The sea always collects.", style: "Card draw, freeze and healing" },
  thorn: { name: "Thorn", icon: "◆", color: "#7ee06a", dark: "#1e4d1a", season: "Bloomrot",
           motto: "Every rose keeps a knife.", style: "Guards, thorns and venom" },
  star:  { name: "Star", icon: "★", color: "#c99aff", dark: "#3d1e63", season: "Long Night",
           motto: "Fate is a shuffled deck.", style: "Relics, energy and fate tricks" },
};
export const HOUSE_KEYS = Object.keys(HOUSES);

// [name, cost, atk, hp, keywords, flavour]
const CREATURES = {
  ember: [
    ["Cinder Imp",1,2,1,["swift"],"It giggles while it burns."],
    ["Ash Hound",1,1,2,[],"It fetches sparks."],
    ["Coal Sprite",2,3,2,[],"Small, warm, furious."],
    ["Ember Duelist",2,2,3,["swift"],"First to the duel, first to bleed."],
    ["Magma Brute",3,4,3,[],"It hugs with both arms."],
    ["Flame Herald",3,3,4,[],"It announces the fire politely."],
    ["Pyre Knight",4,4,5,["guard"],"Sworn to the last bonfire."],
    ["Salamander Sage",4,5,4,[],"It read the flames. They said burn."],
    ["Cinder Wraith",5,6,4,["swift"],"Smoke with a grudge."],
    ["Forge Giant",5,5,7,["guard"],"It forges doors, then breaks them."],
    ["Phoenix Pup",6,6,6,["drain"],"Reborn hungry."],
    ["Ashen Queen",6,7,6,[],"Her crown is still smouldering."],
    ["Worldfire Drake",8,9,8,["swift"],"The sky files a complaint."],
    ["Emberfall Titan",9,10,10,["guard"],"When it kneels, courts fall."],
  ],
  tide: [
    ["Puddle Sprite",1,1,2,[],"Mostly splash, partly spite."],
    ["Reef Snapper",1,2,1,[],"It bites ankles and egos."],
    ["Mist Caller",2,2,3,[],"Fog is just the sea, visiting."],
    ["Tide Runner",2,3,2,["swift"],"It races the shore and wins."],
    ["Coral Guardian",3,2,5,["guard"],"A wall that hums."],
    ["Storm Eel",3,4,3,[],"Lightning, but wetter."],
    ["Deep Oracle",4,3,5,["drain"],"It saw your hand yesterday."],
    ["Wave Breaker",4,5,4,[],"Ships tell stories about it."],
    ["Frost Leviathan",5,5,6,["guard"],"Winter learned to swim."],
    ["Siren of Silt",5,6,5,[],"Her song is a riptide."],
    ["Maelstrom Herald",6,6,7,[],"It spins first, asks later."],
    ["Abyssal Cartographer",6,7,6,["drain"],"Maps places that drown maps."],
    ["Tidal Sovereign",8,8,9,["guard"],"The moon takes notes."],
    ["The Ninth Wave",9,11,9,["swift"],"Eight were only warnings."],
  ],
  thorn: [
    ["Sproutling",1,1,2,["thorns"],"Handle with gloves."],
    ["Briar Pup",1,2,1,[],"It fetches sticks. It is sticks."],
    ["Mossback",2,1,4,["guard"],"Slow is a strategy."],
    ["Venom Vine",2,2,2,["venom"],"One prick is plenty."],
    ["Thorn Archer",3,3,3,[],"Arrows grow on it."],
    ["Bramble Bear",3,3,5,["thorns"],"Hugs are not advised."],
    ["Rotwood Stag",4,4,5,["venom"],"Antlers like old fences."],
    ["Hedge Witch",4,3,6,["drain"],"She brews from the hedge."],
    ["Ironbark Sentinel",5,4,8,["guard"],"It has stood since the treaty."],
    ["Nightshade Dancer",5,6,4,["venom","swift"],"Beautiful, briefly."],
    ["Grove Devourer",6,7,7,["thorns"],"The forest eats back."],
    ["Elder of Roots",6,5,9,["guard","drain"],"It remembers every axe."],
    ["Thorncourt Tyrant",8,9,9,["thorns"],"His throne bites petitioners."],
    ["The First Tree",9,8,12,["guard"],"Older than the court itself."],
  ],
  star: [
    ["Comet Moth",1,2,1,["swift"],"Drawn to brighter fires."],
    ["Void Page",1,1,3,[],"It carries messages to nowhere."],
    ["Moonlit Fencer",2,3,2,["swift"],"Duels at midnight only."],
    ["Star Chartist",2,2,3,[],"Your fate, annotated."],
    ["Gravity Hound",3,3,4,[],"It fetches falling stars."],
    ["Nebula Dancer",3,4,3,["drain"],"She steps between constellations."],
    ["Eclipse Knight",4,4,5,["guard"],"Sworn to the dark minute."],
    ["Fate Broker",4,5,4,[],"Luck, at a fair price."],
    ["Astral Sphinx",5,5,6,[],"Answer, or orbit forever."],
    ["Meteor Herald",5,7,4,["swift"],"It arrives loudly."],
    ["Void Leviathan",6,7,7,[],"It swims between stars."],
    ["Queen of Hours",6,6,8,["drain"],"She taxes every minute."],
    ["Event Horizon",8,9,9,["guard"],"Nothing leaves. Nothing."],
    ["The Last Constellation",9,10,11,[],"When it sets, stories end."],
  ],
};

// [name, cost, effect, amount, flavour]  effect kinds handled by engine.js
const SPELLS = {
  ember: [
    ["Spark Volley",1,"damage",2,"Three sparks, no refunds."],
    ["Ignite",2,"damage",3,"Point. Burn. Bow."],
    ["War Drums",2,"buffAll",1,"The court marches."],
    ["Firestorm",4,"damageAll",2,"Weather, weaponised."],
    ["Second Wind",3,"draw",2,"Breathe in the smoke."],
    ["Meteor Court",7,"damage",8,"The verdict falls from the sky."],
  ],
  tide: [
    ["Frostbite",1,"freeze",1,"A cold shoulder, literally."],
    ["Healing Rain",2,"heal",5,"The sky apologises."],
    ["Deep Insight",2,"draw",2,"Look under the surface."],
    ["Riptide",3,"damage",4,"The shore lets go of you."],
    ["Flash Flood",4,"damageAll",2,"Suddenly, a river."],
    ["Tsunami Decree",7,"damageAll",4,"Signed by the moon."],
  ],
  thorn: [
    ["Poisoned Cup",1,"damage",2,"A toast, of sorts."],
    ["Regrowth",2,"heal",6,"Roots find a way."],
    ["Thorn Lash",2,"damage",3,"The hedge strikes back."],
    ["Wild Growth",3,"buffAll",1,"Everything grows teeth."],
    ["Spore Cloud",4,"damageAll",2,"Breathe carefully."],
    ["Verdant Wrath",7,"damage",9,"The forest has voted."],
  ],
  star: [
    ["Lucky Star",1,"draw",1,"Wish responsibly."],
    ["Starfall",2,"damage",3,"Make a wish. Duck."],
    ["Time Slip",3,"energy",2,"Borrow from tomorrow."],
    ["Nova Bloom",4,"damageAll",3,"A flower of fire."],
    ["Fate Rewritten",3,"draw",3,"Cross out, write again."],
    ["Supernova",8,"damageAll",5,"The brightest ending."],
  ],
};

// [name, cost, relic kind, amount, flavour]
const RELICS = {
  ember: [
    ["Ember Crown",3,"atkAura",1,"Warm to the touch. Always."],
    ["War Banner",2,"armor",3,"It has never retreated."],
    ["Phoenix Feather",4,"healTurn",2,"It tickles fate."],
    ["Dragon Sigil",5,"atkAura",1,"The old pact, renewed."],
  ],
  tide: [
    ["Pearl of Depths",3,"drawTurn",1,"It whispers tides."],
    ["Coral Aegis",2,"armor",4,"Grown, not made."],
    ["Moonwell Chalice",4,"healTurn",2,"Drink the moonlight."],
    ["Leviathan Heart",5,"armor",6,"It still beats."],
  ],
  thorn: [
    ["Briar Crown",3,"thornsAura",1,"Rule, carefully."],
    ["Ironbark Shield",2,"armor",4,"Splinters included."],
    ["Heartwood Totem",4,"healTurn",2,"It hums in spring."],
    ["Venom Chalice",4,"atkAura",1,"A toast to enemies."],
  ],
  star: [
    ["Astral Astrolabe",3,"energyTurn",1,"It points at tomorrow."],
    ["Void Mirror",3,"armor",5,"It reflects nothing."],
    ["Hourglass of Queens",5,"drawTurn",1,"Sand, but make it stars."],
    ["Crown of Hours",5,"energyTurn",1,"Every hour, taxed."],
  ],
};

function buildPool() {
  const cards = [];
  for (const house of HOUSE_KEYS) {
    CREATURES[house].forEach(([name, cost, atk, hp, keywords, flavour], i) => {
      cards.push({ id: `${house}-c${i}`, house, type: "creature", name, cost, atk, hp, keywords, flavour });
    });
    SPELLS[house].forEach(([name, cost, effect, amount, flavour], i) => {
      cards.push({ id: `${house}-s${i}`, house, type: "spell", name, cost, effect, amount, keywords: [], flavour });
    });
    RELICS[house].forEach(([name, cost, effect, amount, flavour], i) => {
      cards.push({ id: `${house}-r${i}`, house, type: "relic", name, cost, effect, amount, keywords: [], flavour });
    });
  }
  return cards;
}

export const CARDS = buildPool();               // 96 cards
export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));

export function cardText(card) {
  if (card.type === "creature") {
    const kw = card.keywords.map(k => ({guard:"Guard",swift:"Swift",venom:"Venom",drain:"Drain",thorns:"Thorns"}[k])).join(" · ");
    return kw || "—";
  }
  const t = {
    damage: `Deal ${card.amount} damage`, damageAll: `Deal ${card.amount} to all enemy creatures`,
    heal: `Restore ${card.amount} life`, draw: `Draw ${card.amount} card${card.amount>1?"s":""}`,
    buffAll: `Your creatures +${card.amount}/+${card.amount}`, freeze: "Freeze an enemy creature",
    energy: `Gain ${card.amount} energy`, atkAura: `Your creatures +${card.amount} attack`,
    armor: `Gain ${card.amount} armor`, healTurn: `Heal ${card.amount} each turn`,
    drawTurn: `Draw ${card.amount} extra each turn`, energyTurn: `+${card.amount} max energy`,
    thornsAura: "Your creatures gain Thorns",
  };
  return t[card.effect] || card.effect;
}

// A 20-card house deck: 2 copies of the cheap core, 1 of the rest, topped up.
export function houseDeck(house) {
  const pool = CARDS.filter(c => c.house === house);
  const deck = [];
  for (const c of pool) deck.push(c.id);
  for (const c of pool.filter(c => c.cost <= 3).slice(0, 8)) deck.push(c.id);
  return deck.slice(0, 24);
}

// Mixed draft pool offer: 3 distinct cards, weighted to the chosen house.
export function draftOffer(rng, house) {
  const picks = new Set();
  while (picks.size < 3) {
    const fromHouse = rng() < 0.65;
    const pool = fromHouse ? CARDS.filter(c => c.house === house) : CARDS;
    picks.add(pool[Math.floor(rng() * pool.length)].id);
  }
  return [...picks];
}
