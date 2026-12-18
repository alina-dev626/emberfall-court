// engine.js — pure duel logic for Emberfall Court (no DOM; unit-tested in Node).
// State in, actions mutate state and return ledger events for the renderer.

import { CARD_BY_ID, HOUSE_KEYS } from "./cards.js";
import { LEDGER_LINES as L } from "./story.js";

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

let uid = 1;
function side(name, house, hp, deckIds, rng) {
  return { name, house, hp, maxHp: hp, armor: 0, energy: 0, maxEnergy: 0,
           deck: shuffle(deckIds, rng), hand: [], board: [], discard: [], relics: [] };
}

export function createDuel({ playerName, playerHouse, playerDeck, rival, rivalDeck, seed }) {
  const rng = makeRng(seed ?? (Date.now() % 2147483647));
  const state = {
    rng, round: 1, turn: "player", seasonIdx: HOUSE_KEYS.indexOf(playerHouse),
    player: side(playerName, playerHouse, 30, playerDeck, rng),
    rival: side(rival.name, rival.house, rival.hp, rivalDeck, rng),
    rivalMeta: rival, over: null, log: [],
  };
  drawCards(state, "player", 4); drawCards(state, "rival", 4);
  beginTurn(state, "player");
  return state;
}

export const seasonHouse = state => HOUSE_KEYS[state.seasonIdx % 4];
export function creatureAtk(state, owner, c) {
  let atk = c.atk + c.buff;
  if (c.house === seasonHouse(state)) atk += 1;
  if (state[owner].relics.some(r => r.effect === "atkAura")) atk += 1;
  return Math.max(0, atk);
}
const hasKw = (state, owner, c, kw) =>
  c.keywords.includes(kw) || (kw === "thorns" && state[owner].relics.some(r => r.effect === "thornsAura"));

export function drawCards(state, who, n, events = []) {
  const s = state[who];
  for (let i = 0; i < n; i++) {
    if (!s.deck.length) { s.deck = shuffle(s.discard, state.rng); s.discard = []; }
    if (!s.deck.length) { damageHero(state, who, 1, events); continue; } // fatigue
    if (s.hand.length < 8) s.hand.push(s.deck.pop()); else s.discard.push(s.deck.pop());
  }
  return events;
}

function damageHero(state, who, dmg, events) {
  const s = state[who];
  const absorbed = Math.min(s.armor, dmg);
  s.armor -= absorbed; s.hp -= (dmg - absorbed);
  events.push({ float: { side: who, amount: -dmg }, sfx: "hit" });
  checkOver(state, events);
}
function checkOver(state, events) {
  if (state.over) return;
  if (state.rival.hp <= 0) { state.over = "victory"; events.push({ text: L.victory, sfx: "win" }); }
  else if (state.player.hp <= 0) { state.over = "defeat"; events.push({ text: L.defeat, sfx: "lose" }); }
}

export function beginTurn(state, who, events = []) {
  const s = state[who];
  state.turn = who;
  s.maxEnergy = Math.min(10, s.maxEnergy + 1 + (s.relics.some(r => r.effect === "energyTurn") ? 1 : 0));
  s.energy = s.maxEnergy;
  for (const c of s.board) { c.ready = !c.frozen; c.frozen = false; }
  const heal = s.relics.filter(r => r.effect === "healTurn").reduce((a, r) => a + r.amount, 0);
  if (heal && s.hp > 0) { s.hp = Math.min(s.maxHp, s.hp + heal); events.push({ text: L.heal(s.name, heal) }); }
  const extra = s.relics.filter(r => r.effect === "drawTurn").reduce((a, r) => a + r.amount, 0);
  if (state.round > 1 || who === "rival") drawCards(state, who, 1 + extra);
  events.push({ text: L.turn(s.name, state.round) });
  return events;
}

export function canPlay(state, who, card) {
  const s = state[who];
  if (state.over || state.turn !== who || card.cost > s.energy) return false;
  if (card.type === "creature" && s.board.length >= 5) return false;
  return true;
}

// target: {kind:"hero"} | {kind:"creature", uid} | null (untargeted / auto)
export function playCard(state, who, handIndex, target = null) {
  const events = [];
  const s = state[who], foe = state[who === "player" ? "rival" : "player"];
  const foeKey = who === "player" ? "rival" : "player";
  const cardId = s.hand[handIndex];
  if (!cardId) return events;
  const card = CARD_BY_ID[cardId];
  if (!canPlay(state, who, card)) return events;
  s.hand.splice(handIndex, 1);
  s.energy -= card.cost;

  if (card.type === "creature") {
    const c = { uid: uid++, cardId, house: card.house, name: card.name, atk: card.atk,
                hp: card.hp, maxHp: card.hp, buff: 0, keywords: [...card.keywords],
                ready: card.keywords.includes("swift"), frozen: false };
    s.board.push(c);
    events.push({ text: L.summon(s.name, card.name), sfx: "summon" });
  } else if (card.type === "relic") {
    s.relics.push({ cardId, name: card.name, effect: card.effect, amount: card.amount });
    events.push({ text: L.relic(s.name, card.name), sfx: "relic" });
    if (card.effect === "armor") { s.armor += card.amount; events.push({ text: L.armor(s.name, card.amount) }); }
  } else {
    events.push({ text: L.spell(s.name, card.name), sfx: "spell" });
    s.discard.push(cardId);
    applySpell(state, who, foeKey, card, target, events);
  }
  checkOver(state, events);
  return events;
}

function applySpell(state, who, foeKey, card, target, events) {
  const s = state[who], foe = state[foeKey];
  switch (card.effect) {
    case "damage": {
      const c = target?.kind === "creature" ? foe.board.find(x => x.uid === target.uid) : null;
      if (c) hurtCreature(state, foeKey, c, card.amount, events);
      else { events.push({ text: L.attackFace(foe.name, card.name, card.amount) }); damageHero(state, foeKey, card.amount, events); }
      break;
    }
    case "damageAll":
      for (const c of [...foe.board]) hurtCreature(state, foeKey, c, card.amount, events);
      break;
    case "heal":
      s.hp = Math.min(s.maxHp, s.hp + card.amount);
      events.push({ text: L.heal(s.name, card.amount), float: { side: who, amount: card.amount }, sfx: "heal" });
      break;
    case "draw":
      drawCards(state, who, card.amount);
      events.push({ text: L.draw(s.name, card.amount), sfx: "draw" });
      break;
    case "buffAll":
      for (const c of s.board) { c.buff += card.amount; c.hp += card.amount; c.maxHp += card.amount; }
      events.push({ sfx: "buff" });
      break;
    case "freeze": {
      const c = target?.kind === "creature" ? foe.board.find(x => x.uid === target.uid)
              : [...foe.board].sort((a, b) => creatureAtk(state, foeKey, b) - creatureAtk(state, foeKey, a))[0];
      if (c) { c.frozen = true; c.ready = false; events.push({ text: L.freeze(c.name), sfx: "freeze" }); }
      break;
    }
    case "energy": s.energy += card.amount; events.push({ sfx: "buff" }); break;
  }
}

function hurtCreature(state, owner, c, dmg, events, source = null) {
  c.hp -= dmg;
  events.push({ float: { uid: c.uid, amount: -dmg } });
  if (source && hasKw(state, owner, c, "venom") && source.hp > 0) source.hp = 0;
  if (c.hp <= 0) {
    const s = state[owner];
    s.board = s.board.filter(x => x.uid !== c.uid);
    s.discard.push(c.cardId);
    events.push({ text: L.death(c.name), sfx: "death" });
  }
}

export function legalAttackTargets(state, who) {
  const foe = state[who === "player" ? "rival" : "player"];
  const guards = foe.board.filter(c => c.keywords.includes("guard"));
  return guards.length ? guards.map(c => ({ kind: "creature", uid: c.uid }))
                       : [{ kind: "hero" }, ...foe.board.map(c => ({ kind: "creature", uid: c.uid }))];
}

export function attack(state, who, attackerUid, target) {
  const events = [];
  const s = state[who], foeKey = who === "player" ? "rival" : "player", foe = state[foeKey];
  const atkC = s.board.find(c => c.uid === attackerUid);
  if (!atkC || !atkC.ready || state.over || state.turn !== who) return events;
  const legal = legalAttackTargets(state, who);
  if (!legal.some(t => t.kind === target.kind && t.uid === target.uid)) return events;
  atkC.ready = false;
  const dmg = creatureAtk(state, who, atkC);
  if (target.kind === "hero") {
    events.push({ text: L.attackFace(foe.name, atkC.name, dmg), sfx: "attack" });
    damageHero(state, foeKey, dmg, events);
  } else {
    const def = foe.board.find(c => c.uid === target.uid);
    events.push({ text: L.attackTrade(atkC.name, def.name), sfx: "attack" });
    const back = creatureAtk(state, foeKey, def);
    hurtCreature(state, foeKey, def, dmg, events, atkC);
    if (atkC.hp > 0 && back > 0) hurtCreature(state, who, atkC, back, events, def);
    if (atkC.hp > 0 && hasKw(state, foeKey, def, "thorns")) hurtCreature(state, who, atkC, 1, events);
  }
  if (atkC.keywords.includes("drain") && dmg > 0 && s.hp > 0) {
    s.hp = Math.min(s.maxHp, s.hp + dmg);
    events.push({ text: L.heal(s.name, dmg), float: { side: who, amount: dmg } });
  }
  checkOver(state, events);
  return events;
}

export function endTurn(state, who) {
  const events = [];
  if (state.over) return events;
  if (who === "rival") {
    state.round += 1;
    state.seasonIdx += 1;
    const h = seasonHouse(state);
    events.push({ text: L.season(h[0].toUpperCase() + h.slice(1),
      { ember: "Ashfall", tide: "Highwater", thorn: "Bloomrot", star: "Long Night" }[h]), sfx: "season" });
    beginTurn(state, "player", events);
  } else beginTurn(state, "rival", events);
  return events;
}

// The Rival's Tell: a readable summary of what the rival will likely do.
export function rivalTell(state) {
  const r = state.rival;
  const energy = Math.min(10, r.maxEnergy + 1);
  const playable = r.hand.map(id => CARD_BY_ID[id]).filter(c => c.cost <= energy);
  const summons = playable.filter(c => c.type === "creature").length;
  const boardDmg = r.board.filter(c => !c.frozen).reduce((a, c) => a + creatureAtk(state, "rival", c), 0);
  const parts = [];
  if (summons) parts.push(`summon ${summons > 1 ? "creatures" : "a creature"}`);
  if (playable.some(c => c.type === "spell" && (c.effect === "damage" || c.effect === "damageAll"))) parts.push("cast a damaging spell");
  if (playable.some(c => c.type === "relic")) parts.push("raise a relic");
  if (boardDmg) parts.push(`strike for ~${boardDmg}`);
  return parts.length ? `The Tell: ${r.name} will likely ${parts.join(", ")}.` : `The Tell: ${r.name} is biding their time.`;
}

// Rival AI: play greedily, trade when favourable, otherwise go face.
export function aiTakeTurn(state) {
  const events = [];
  const r = state.rival;
  let guard = 0;
  while (!state.over && guard++ < 12) {
    const idx = r.hand.findIndex(id => canPlay(state, "rival", CARD_BY_ID[id]) &&
      CARD_BY_ID[id].type !== "spell");
    const spellIdx = r.hand.findIndex(id => {
      const c = CARD_BY_ID[id];
      return canPlay(state, "rival", c) && c.type === "spell" &&
        !(c.effect === "heal" && r.hp > r.maxHp - 4) &&
        !(c.effect === "buffAll" && !r.board.length) &&
        !(c.effect === "damageAll" && !state.player.board.length) &&
        !(c.effect === "freeze" && !state.player.board.length);
    });
    const pick = idx >= 0 ? idx : spellIdx;
    if (pick < 0) break;
    const card = CARD_BY_ID[r.hand[pick]];
    let target = null;
    if (card.type === "spell" && (card.effect === "damage" || card.effect === "freeze")) {
      const best = [...state.player.board].sort((a, b) =>
        creatureAtk(state, "player", b) - creatureAtk(state, "player", a))[0];
      target = best && (card.effect === "freeze" || best.hp <= card.amount)
        ? { kind: "creature", uid: best.uid } : { kind: "hero" };
    }
    events.push(...playCard(state, "rival", pick, target));
  }
  for (const c of [...r.board]) {
    if (state.over || !c.ready) continue;
    const legal = legalAttackTargets(state, "rival");
    const dmg = creatureAtk(state, "rival", c);
    const kill = legal.filter(t => t.kind === "creature")
      .map(t => state.player.board.find(x => x.uid === t.uid))
      .filter(x => x && x.hp <= dmg)
      .sort((a, b) => creatureAtk(state, "player", b) - creatureAtk(state, "player", a))[0];
    const target = kill ? { kind: "creature", uid: kill.uid }
                 : legal.find(t => t.kind === "hero") || legal[0];
    if (target) events.push(...attack(state, "rival", c.uid, target));
  }
  if (!state.over) events.push(...endTurn(state, "rival"));
  return events;
}
