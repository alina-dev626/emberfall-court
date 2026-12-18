// render.js — DOM rendering for Emberfall Court: cards, table, gallery, banners.
import { HOUSES, CARD_BY_ID, cardText } from "./cards.js";
import { creatureAtk, seasonHouse } from "./engine.js";

const ART = {
  ember: ["🔥","🦎","🐺","⚔️","🌋","🕯️","🛡️","🦂","👻","🏰","🐣","👑","🐉","🗿"],
  tide: ["💧","🦀","🌫️","🏄","🪸","⚡","🔮","🌊","🐋","🧜","🌀","🗺️","👑","🌊"],
  thorn: ["🌱","🐶","🍄","🌿","🏹","🐻","🦌","🧙","🌳","💃","🌲","🦉","👑","🌳"],
  star: ["🦋","📜","🤺","🔭","🐕","💃","🌑","🎲","🦁","☄️","🐋","👸","🕳️","🌌"],
};
export function cardArt(card) {
  if (card.type === "spell") return { ember: "☄️", tide: "❄️", thorn: "🍄", star: "🌠" }[card.house];
  if (card.type === "relic") return { ember: "👑", tide: "🔱", thorn: "🌿", star: "🔭" }[card.house];
  const idx = parseInt(card.id.split("-c")[1] || "0", 10);
  return ART[card.house][idx % ART[card.house].length];
}
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function cardHtml(card, opts = {}) {
  const h = HOUSES[card.house];
  const stats = card.type === "creature"
    ? `<div class="stats"><span class="atk">${opts.atk ?? card.atk}</span><span class="hp ${opts.hurt ? "hurt" : ""}">${opts.hp ?? card.hp}</span></div>` : "";
  return `<div class="card ${opts.cls || ""}" style="--hc:${h.color}" ${opts.attrs || ""} title="${esc(card.name)} — ${esc(cardText(card))}">
    <span class="cost">${card.cost}</span><span class="house-ico">${h.icon}</span>
    <div class="art">${cardArt(card)}</div>
    <div class="cname">${esc(card.name)}</div>
    <div class="ctype">${h.name} ${card.type}</div>
    <div class="ctext">${esc(cardText(card))}</div>
    <div class="flavour">${esc(card.flavour)}</div>${stats}</div>`;
}

export function creatureHtml(state, owner, c, opts = {}) {
  const card = CARD_BY_ID[c.cardId];
  return cardHtml(card, { ...opts, atk: creatureAtk(state, owner, c), hp: c.hp,
    hurt: c.hp < c.maxHp, attrs: `data-uid="${c.uid}" data-owner="${owner}"` });
}

function pips(s) {
  let out = "";
  for (let i = 0; i < Math.max(s.maxEnergy, 1); i++)
    out += `<span class="${i < s.energy ? "" : "off"}">◆</span>`;
  return `<span class="pips" title="Energy">${out}</span> <span style="color:#9ecfff">${s.energy}/${s.maxEnergy}</span>`;
}
function heroBar(state, who, opts = {}) {
  const s = state[who], h = HOUSES[s.house];
  const relics = s.relics.map(r => `<span class="relic-chip">✦ ${esc(r.name)}</span>`).join("");
  return `<div class="hero-bar">
    <div class="portrait ${opts.targetable ? "targetable" : ""}" data-hero="${who}" style="--hc2:${h.dark}">${opts.face}</div>
    <div style="flex:1">
      <div class="hero-name">${esc(s.name)} <span style="color:${h.color}">${h.icon} House ${h.name}</span></div>
      <div class="hero-sub">${esc(opts.sub || "")} · Deck ${s.deck.length} · Hand ${s.hand.length} · Discard ${s.discard.length}</div>
      <div class="relics">${relics}</div>
    </div>
    <div style="text-align:right">
      <div class="life"><span class="heart">♥</span> ${s.hp}<span style="color:var(--muted);font-size:15px">/${s.maxHp}</span>
      ${s.armor ? `<span class="armor-ico">🛡 ${s.armor}</span>` : ""}</div>
      <div>${pips(s)}</div>
    </div></div>`;
}

export function battleHtml(state, ui) {
  const season = seasonHouse(state);
  const wheel = Object.entries(HOUSES).map(([k, h]) =>
    `<span class="seg ${k === season ? "on" : ""}" style="color:${h.color}" title="${h.season} — House ${h.name} +1 attack">${h.icon}</span>`).join("");
  const boardRow = (who) => state[who].board.length
    ? state[who].board.map(c => {
        let cls = c.frozen ? "frozen" : "";
        if (who === "player" && c.ready && state.turn === "player" && !state.over) cls += " ready";
        if (ui.targetUids?.includes(c.uid)) cls += " targetable";
        if (ui.selectedUid === c.uid) cls += " selected";
        return creatureHtml(state, who, c, { cls });
      }).join("")
    : `<div class="board-empty">— no creatures on the table —</div>`;
  const oppHand = state.rival.hand.map(() => `<div class="card back">✦</div>`).join("");
  const hand = state.player.hand.map((id, i) => {
    const card = CARD_BY_ID[id];
    const playable = state.turn === "player" && !state.over && card.cost <= state.player.energy &&
      !(card.type === "creature" && state.player.board.length >= 5);
    return cardHtml(card, { cls: `dealt ${playable ? "playable" : "unaffordable"} ${ui.selectedHand === i ? "selected" : ""}`,
      attrs: `data-hand="${i}" style="--hc:${HOUSES[card.house].color};animation-delay:${i * 45}ms"` });
  }).join("");
  return `<div class="table" id="table">
    ${heroBar(state, "rival", { face: ui.rivalFace, sub: ui.rivalSub, targetable: ui.heroTargetable })}
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">
      <div class="opp-hand">${oppHand}</div>
      <div style="color:var(--muted);font-size:13px">Rival's hand — face down</div>
    </div>
    <div class="board-row">${boardRow("rival")}</div>
    <div class="mid-bar">
      <div class="wheel" title="Season Wheel">${wheel}</div>
      <div><div style="color:var(--gold);letter-spacing:1px">ROUND ${state.round} · ${HOUSES[season].season.toUpperCase()}</div>
      <div class="tell">${esc(ui.tell)}</div></div>
      <button class="big-btn" id="end-turn" ${state.turn !== "player" || state.over ? "disabled style=opacity:.45" : ""}>End Turn ⏎</button>
    </div>
    <div class="board-row">${boardRow("player")}</div>
    ${heroBar(state, "player", { face: "🧑‍🎨", sub: ui.playerSub })}
    <div class="hand-row">${hand || `<div class="board-empty">Your hand is empty — end the turn to draw.</div>`}</div>
  </div>
  <div class="hint">${esc(ui.hint)} &nbsp;·&nbsp; Keys: <kbd>1</kbd>–<kbd>8</kbd> play card · <kbd>Enter</kbd> end turn · <kbd>Esc</kbd> cancel</div>`;
}

export function ledgerHtml(lines) {
  return lines.map(l => l.startsWith("—")
    ? `<div class="round-line">${esc(l)}</div>`
    : l.includes("“") ? `<div class="say">${esc(l)}</div>` : `<div>${esc(l)}</div>`).join("");
}
