// main.js — Emberfall Court: screens, modes (Campaign / Quick Duel / Draft Forge),
// battle wiring, the Court Ledger, and screenshot staging (?shot=...).
import { CARDS, CARD_BY_ID, HOUSES, HOUSE_KEYS, houseDeck, draftOffer } from "./cards.js";
import { RIVALS, LEDGER_LINES as L, chapterOf } from "./story.js";
import { createDuel, playCard, attack, endTurn, aiTakeTurn, rivalTell,
         legalAttackTargets, canPlay, makeRng } from "./engine.js";
import { cardHtml, battleHtml, ledgerHtml } from "./render.js";
import { sfx } from "./audio.js";

const app = document.getElementById("app");
const FACES = ["🦉","🦔","🦜","🦊","🐢","🦉","🦅","🐗","👸","🦌","🐙","👑"];
const appState = {
  screen: "title", house: "ember", mode: "campaign", rivalIdx: 0,
  deck: null, duel: null, ledger: [], selectedHand: null, selectedUid: null,
  targetMode: null, wins: 0, draft: null, galleryHouse: "ember", busy: false,
  campaignHpNote: "",
};

function say(line) { appState.ledger.push(line); }
function applyEvents(events) {
  for (const e of events) {
    if (e.text) say(e.text);
    if (e.sfx && sfx[e.sfx]) sfx[e.sfx]();
    if (e.float) floatNum(e.float);
  }
}
function floatNum({ side, uid, amount }) {
  if (appState.staging) return;
  const el = uid ? document.querySelector(`[data-uid="${uid}"]`)
                 : document.querySelector(`[data-hero="${side}"]`);
  if (!el || !amount) return;
  const r = el.getBoundingClientRect();
  const d = document.createElement("div");
  d.className = "float-num";
  d.textContent = amount > 0 ? `+${amount}` : `${amount}`;
  d.style.color = amount > 0 ? "#8fe06a" : "#ff6a6a";
  d.style.left = `${r.left + r.width / 2 - 18}px`;
  d.style.top = `${r.top - 6}px`;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 1150);
  if (amount < 0) { el.classList.add("shake"); setTimeout(() => el.classList.remove("shake"), 450); }
}

/* ---------------- title screen ---------------- */
function titleHtml() {
  const houses = HOUSE_KEYS.map(k => {
    const h = HOUSES[k];
    return `<button class="house-btn ${appState.house === k ? "sel" : ""}" data-house="${k}">
      <b style="color:${h.color}">${h.icon} House ${h.name}</b> — ${h.style}
      <span>“${h.motto}” · 24 cards · Season: ${h.season}</span></button>`;
  }).join("");
  const gallery = CARDS.filter(c => c.house === appState.galleryHouse)
    .map(c => cardHtml(c, { cls: "mini" })).join("");
  const ladder = RIVALS.map((r, i) => `<div class="rival-chip ${i < appState.rivalIdx ? "done" : i === appState.rivalIdx ? "now" : ""}">
    <b>${i + 1}. ${r.name}</b>${HOUSES[r.house].icon} ${HOUSES[r.house].name} · ♥ ${r.hp}<br>
    <span style="color:var(--muted)">${r.title}</span></div>`).join("");
  return `
  <h1 class="title">EMBERFALL COURT</h1>
  <div class="spec">96 CARDS · 4 HOUSES · 3 MODES · 12 RIVALS · 1 SEASON WHEEL</div>
  <div class="tagline">A duel of suits and seasons — read the Rival's Tell, ride the Season Wheel, and take the burning throne.</div>
  <div class="row">
    <div class="panel grow">
      <h2>⚔ Choose your mode</h2>
      <button class="mode-btn" data-mode="campaign"><b>🏰 Campaign — The Twelve Rivals</b>
        <span>Climb the court ladder through 4 chapters. Win a duel, draft a reward card into your deck, face the next rival.</span></button>
      <button class="mode-btn" data-mode="quick"><b>⚡ Quick Duel</b>
        <span>One duel against a random rival with a house deck. Five minutes, full drama.</span></button>
      <button class="mode-btn" data-mode="draft"><b>🔨 Draft Forge</b>
        <span>Forge your own 15-card deck, pick 1 of 3 fifteen times, then duel the ladder with what you built.</span></button>
      <h2 style="margin-top:16px">🛡 Choose your House</h2>${houses}
      <div style="text-align:center;margin-top:6px">
        <button class="big-btn" id="start-btn">Enter the Court →</button>
      </div>
      <div class="hint">How to play: spend ◆ energy to summon creatures and cast spells. Click a glowing creature, then a target.
      Guard must be attacked first. The Season Wheel favours one House each round (+1 attack). Reduce the rival to ♥ 0.</div>
    </div>
    <div class="panel grow">
      <h2>🃏 The 96-card pool — House ${HOUSES[appState.galleryHouse].name}</h2>
      <div style="display:flex;gap:8px;justify-content:center;margin-bottom:6px">
        ${HOUSE_KEYS.map(k => `<button class="ghost-btn" data-gallery="${k}" style="${k === appState.galleryHouse ? "border-color:var(--gold);color:#ffe9b0" : ""}">${HOUSES[k].icon} ${HOUSES[k].name} (24)</button>`).join("")}
      </div>
      <div class="gallery">${gallery}</div>
      <h2 style="margin-top:14px">👑 The ladder of twelve rivals</h2>
      <div class="ladder">${ladder}</div>
    </div>
  </div>`;
}

/* ---------------- battle ---------------- */
function startDuel(rivalIdx, deckIds) {
  const rival = RIVALS[rivalIdx];
  appState.duel = createDuel({
    playerName: "You, the Challenger", playerHouse: appState.house,
    playerDeck: deckIds, rival, rivalDeck: houseDeck(rival.house),
    seed: appState.seed ?? undefined,
  });
  appState.rivalIdx = rivalIdx;
  appState.ledger = [...L.start,
    `${chapterOf(rivalIdx)} — ${rival.name}, ${rival.title} (♥ ${rival.hp}).`,
    `${rival.name}: “${rival.intro}”`];
  appState.selectedHand = null; appState.selectedUid = null; appState.targetMode = null;
  appState.screen = "battle";
  render();
}

function battleScreen() {
  const st = appState.duel, rival = RIVALS[appState.rivalIdx];
  const targetUids = appState.targetMode === "attack"
    ? legalAttackTargets(st, "player").filter(t => t.kind === "creature").map(t => t.uid)
    : appState.targetMode === "spell"
      ? st.rival.board.map(c => c.uid) : [];
  const hint = st.over ? "The duel is decided."
    : appState.targetMode === "attack" ? "Choose a target for your creature (red outline)."
    : appState.targetMode === "spell" ? "Choose an enemy creature — or click the rival's portrait to strike them directly."
    : "Your move: play cards from your hand, attack with glowing creatures, then End Turn.";
  app.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:baseline">
      <div style="font-size:24px;color:#ffe9b0;letter-spacing:2px">EMBERFALL COURT
        <span style="font-size:14px;color:var(--muted)">${chapterOf(appState.rivalIdx)} · Rival ${appState.rivalIdx + 1}/12 · ${appState.mode === "draft" ? "Draft Forge" : appState.mode === "quick" ? "Quick Duel" : "Campaign"}</span></div>
      <button class="ghost-btn" id="quit-btn">← Court Hall</button>
    </div>
    <div class="row" style="align-items:flex-start">
      <div style="flex:3;min-width:640px">${battleHtml(st, {
        tell: rivalTell(st), hint, targetUids,
        selectedHand: appState.selectedHand, selectedUid: appState.selectedUid,
        heroTargetable: appState.targetMode === "attack"
          ? legalAttackTargets(st, "player").some(t => t.kind === "hero")
          : appState.targetMode === "spell",
        rivalFace: FACES[appState.rivalIdx], rivalSub: rival.title,
        playerSub: `${HOUSES[appState.house].motto}`,
      })}</div>
      <div class="panel" style="flex:1;min-width:250px">
        <h2>📜 The Court Ledger</h2>
        <div class="ledger" id="ledger">${ledgerHtml(appState.ledger)}</div>
        <h2 style="margin-top:12px">🎡 Season Wheel</h2>
        <div style="font-size:13.5px;color:var(--muted);line-height:1.6">
          Each round the wheel turns: Ashfall ▲ Ember · Highwater ● Tide · Bloomrot ◆ Thorn · Long Night ★ Star.
          Creatures of the favoured House strike for +1. Time your big turns to your season.</div>
        <h2 style="margin-top:12px">🔑 Keywords</h2>
        <div style="font-size:13.5px;color:var(--muted);line-height:1.6">
          <b style="color:#ffe9b0">Guard</b> must be attacked first · <b style="color:#ffe9b0">Swift</b> attacks at once ·
          <b style="color:#ffe9b0">Venom</b> destroys what it wounds · <b style="color:#ffe9b0">Drain</b> heals its hero ·
          <b style="color:#ffe9b0">Thorns</b> bites attackers · ❄ frozen skips a turn.</div>
        <h2 style="margin-top:12px">👁 The Rival's Tell</h2>
        <div style="font-size:13.5px;color:var(--muted);line-height:1.6">
          Rivals telegraph their next turn above the table. Hold a Guard, freeze their biggest creature,
          or race them — the Tell lets you plan instead of guessing.</div>
      </div>
    </div>`;
  const led = document.getElementById("ledger");
  if (led) led.scrollTop = led.scrollHeight;
  wireBattle();
  if (st.over && !appState.endShown) {
    appState.endShown = true;
    const rival2 = RIVALS[appState.rivalIdx];
    say(st.over === "victory" ? `${rival2.name}: “${rival2.lose}”` : `${rival2.name}: “${rival2.win}”`);
    setTimeout(() => { appState.screen = "end"; render(); }, 1600);
  }
}

function afterPlayerAction() {
  appState.selectedHand = null; appState.selectedUid = null; appState.targetMode = null;
  render();
}

function wireBattle() {
  const st = appState.duel;
  document.getElementById("quit-btn").onclick = () => { sfx.click(); appState.screen = "title"; render(); };
  const endBtn = document.getElementById("end-turn");
  if (endBtn) endBtn.onclick = () => {
    if (st.turn !== "player" || st.over || appState.busy) return;
    appState.busy = true; sfx.click();
    applyEvents(endTurn(st, "player"));
    afterPlayerAction();
    setTimeout(() => {
      const rival = RIVALS[appState.rivalIdx];
      if (st.round % 2 === 0) say(`${rival.name}: “${rival.taunt}”`);
      applyEvents(aiTakeTurn(st));
      appState.busy = false;
      render();
    }, 750);
  };
  app.querySelectorAll("[data-hand]").forEach(el => {
    el.onclick = () => {
      if (st.turn !== "player" || st.over || appState.busy) return;
      const i = Number(el.dataset.hand);
      const card = CARD_BY_ID[st.player.hand[i]];
      if (!canPlay(st, "player", card)) { sfx.click(); return; }
      if (card.type === "spell" && (card.effect === "damage" || card.effect === "freeze") && st.rival.board.length) {
        appState.selectedHand = i; appState.targetMode = "spell"; appState.selectedUid = null;
        sfx.click(); render(); return;
      }
      applyEvents(playCard(st, "player", i, { kind: "hero" }));
      afterPlayerAction();
    };
  });
  app.querySelectorAll("[data-owner]").forEach(el => {
    el.onclick = () => {
      if (st.turn !== "player" || st.over || appState.busy) return;
      const uid = Number(el.dataset.uid), owner = el.dataset.owner;
      if (appState.targetMode === "spell" && owner === "rival") {
        applyEvents(playCard(st, "player", appState.selectedHand, { kind: "creature", uid }));
        afterPlayerAction(); return;
      }
      if (appState.targetMode === "attack" && owner === "rival") {
        applyEvents(attack(st, "player", appState.selectedUid, { kind: "creature", uid }));
        afterPlayerAction(); return;
      }
      if (owner === "player") {
        const c = st.player.board.find(x => x.uid === uid);
        if (c?.ready) { appState.selectedUid = uid; appState.targetMode = "attack"; appState.selectedHand = null; sfx.click(); render(); }
      }
    };
  });
  app.querySelectorAll("[data-hero]").forEach(el => {
    el.onclick = () => {
      if (el.dataset.hero !== "rival" || st.over || appState.busy) return;
      if (appState.targetMode === "attack") {
        applyEvents(attack(st, "player", appState.selectedUid, { kind: "hero" }));
        afterPlayerAction();
      } else if (appState.targetMode === "spell") {
        applyEvents(playCard(st, "player", appState.selectedHand, { kind: "hero" }));
        afterPlayerAction();
      }
    };
  });
}

document.addEventListener("keydown", e => {
  if (appState.screen !== "battle") return;
  const st = appState.duel;
  if (e.key === "Escape") { appState.selectedHand = null; appState.selectedUid = null; appState.targetMode = null; render(); }
  if (e.key === "Enter") document.getElementById("end-turn")?.click();
  const n = Number(e.key);
  if (n >= 1 && n <= 8 && st?.player.hand[n - 1])
    app.querySelector(`[data-hand="${n - 1}"]`)?.click();
});

/* ---------------- draft & reward ---------------- */
function draftScreen(reward = false) {
  const d = appState.draft;
  app.innerHTML = `
    <h1 class="title" style="font-size:44px">${reward ? "SPOILS OF VICTORY" : "THE DRAFT FORGE"}</h1>
    <div class="spec">${reward ? "ADD ONE CARD TO YOUR DECK" : `PICK ${d.picks.length + 1} OF 15 · HOUSE ${HOUSES[appState.house].name.toUpperCase()} FORGE`}</div>
    <div class="tagline">${reward ? "The court offers you a prize. Choose wisely — the next rival is watching."
      : "Fifteen picks forge your deck. Curve, Guards and one big finisher win courts."}</div>
    <div class="panel">
      <div class="draft-row">${d.offer.map(id => cardHtml(CARD_BY_ID[id], { attrs: `data-pick="${id}"` })).join("")}</div>
      <div class="hint">Your deck so far (${d.picks.length} cards): ${d.picks.map(id => CARD_BY_ID[id].name).join(" · ") || "—"}</div>
    </div>`;
  app.querySelectorAll("[data-pick]").forEach(el => {
    el.onclick = () => {
      sfx.relic();
      d.picks.push(el.dataset.pick);
      if (reward) { appState.deck = d.picks; startDuel(appState.rivalIdx + 1, appState.deck); return; }
      if (d.picks.length >= 15) { appState.deck = d.picks; startDuel(0, appState.deck); return; }
      d.offer = draftOffer(d.rng, appState.house);
      render();
    };
  });
}

/* ---------------- end screen ---------------- */
function endScreen() {
  const st = appState.duel, won = st.over === "victory";
  const rival = RIVALS[appState.rivalIdx];
  const isFinal = appState.rivalIdx >= RIVALS.length - 1;
  app.innerHTML = `
    <div class="panel end-banner">
      <div style="font-size:64px">${won ? "👑" : "🌑"}</div>
      <div class="verdict ${won ? "win" : "lose"}">${won ? "VICTORY" : "DEFEAT"}</div>
      <div class="tagline" style="font-size:17px">${won
        ? (isFinal ? "The Emberfall Sovereign kneels. The burning court is yours — rule it gently."
                   : `${rival.name} yields the floor. “${rival.lose}”`)
        : `${rival.name} keeps the floor. “${rival.win}” The Ledger records it in ash — shuffle up and return.`}</div>
      <div class="stats-grid">
        <div class="stat"><b>${st.round}</b><span>ROUNDS</span></div>
        <div class="stat"><b>${Math.max(0, st.player.hp)} ♥</b><span>YOUR LIFE LEFT</span></div>
        <div class="stat"><b>${Math.max(0, st.rival.hp)} ♥</b><span>RIVAL LIFE LEFT</span></div>
        <div class="stat"><b>${appState.rivalIdx + 1}/12</b><span>RIVALS FACED</span></div>
        <div class="stat"><b>${appState.deck?.length ?? 24}</b><span>DECK SIZE</span></div>
      </div>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        ${won && !isFinal && appState.mode !== "quick"
          ? `<button class="big-btn" id="next-btn">Claim Spoils & Face Rival ${appState.rivalIdx + 2} →</button>` : ""}
        ${won && isFinal ? `<button class="big-btn" id="again-btn">🏆 New Campaign</button>` : ""}
        ${!won ? `<button class="big-btn" id="retry-btn">↻ Rematch ${rival.name}</button>` : ""}
        ${appState.mode === "quick" ? `<button class="big-btn" id="again-btn">⚡ Another Quick Duel</button>` : ""}
        <button class="ghost-btn" id="hall-btn">← Court Hall</button>
      </div>
      <div class="hint">96 cards · 4 Houses · 3 modes · 12 rivals — every duel reshuffles fate.</div>
    </div>`;
  const next = document.getElementById("next-btn");
  if (next) next.onclick = () => {
    const rng = makeRng(Date.now() % 2147483647);
    appState.draft = { picks: [...appState.deck], offer: draftOffer(rng, appState.house), rng };
    appState.screen = "reward"; render();
  };
  const retry = document.getElementById("retry-btn");
  if (retry) retry.onclick = () => { appState.endShown = false; startDuel(appState.rivalIdx, appState.deck); };
  const again = document.getElementById("again-btn");
  if (again) again.onclick = () => { appState.endShown = false; startGame(); };
  document.getElementById("hall-btn").onclick = () => { appState.endShown = false; appState.screen = "title"; render(); };
}

/* ---------------- flow ---------------- */
function startGame() {
  appState.endShown = false;
  if (appState.mode === "draft") {
    const rng = makeRng(Date.now() % 2147483647);
    appState.draft = { picks: [], offer: draftOffer(rng, appState.house), rng };
    appState.screen = "draft"; render(); return;
  }
  appState.deck = houseDeck(appState.house);
  const idx = appState.mode === "quick" ? Math.floor(Math.random() * RIVALS.length) : 0;
  startDuel(idx, appState.deck);
}

function render() {
  if (appState.screen === "title") {
    app.innerHTML = titleHtml();
    app.querySelectorAll("[data-house]").forEach(el => el.onclick = () => {
      appState.house = el.dataset.house; appState.galleryHouse = el.dataset.house; sfx.click(); render();
    });
    app.querySelectorAll("[data-gallery]").forEach(el => el.onclick = () => {
      appState.galleryHouse = el.dataset.gallery; sfx.click(); render();
    });
    app.querySelectorAll("[data-mode]").forEach(el => el.onclick = () => {
      appState.mode = el.dataset.mode; sfx.click(); startGame();
    });
    document.getElementById("start-btn").onclick = () => { sfx.relic(); startGame(); };
  } else if (appState.screen === "battle") battleScreen();
  else if (appState.screen === "draft") draftScreen(false);
  else if (appState.screen === "reward") draftScreen(true);
  else if (appState.screen === "end") endScreen();
}

/* Screenshot staging: ?shot=title|battle|draft|win|lose builds a real game
   state through the engine so screenshots are honest renders of the game. */
function stageShot(kind) {
  appState.house = "ember"; appState.mode = "campaign"; appState.seed = 20261218; appState.staging = true;
  if (kind === "title") { render(); return; }
  if (kind === "draft") {
    const rng = makeRng(42);
    appState.draft = { picks: houseDeck("ember").slice(0, 6), offer: draftOffer(rng, "ember"), rng };
    appState.screen = "draft"; render(); return;
  }
  appState.deck = houseDeck("ember");
  startDuel(3, appState.deck);
  const st = appState.duel;
  // Play several real turns with a simple policy to reach a rich mid-game table.
  for (let turn = 0; turn < 4 && !st.over; turn++) {
    let i;
    while ((i = st.player.hand.findIndex(id => canPlay(st, "player", CARD_BY_ID[id]))) >= 0) {
      const card = CARD_BY_ID[st.player.hand[i]];
      const target = card.type === "spell" && st.rival.board.length
        ? { kind: "creature", uid: st.rival.board[0].uid } : { kind: "hero" };
      applyEvents(playCard(st, "player", i, target));
      if (st.over) break;
    }
    for (const c of [...st.player.board]) {
      if (!c.ready || st.over) continue;
      const legal = legalAttackTargets(st, "player");
      applyEvents(attack(st, "player", c.uid, legal.find(t => t.kind === "creature") || legal[0]));
    }
    if (st.over) break;
    applyEvents(endTurn(st, "player"));
    applyEvents(aiTakeTurn(st));
  }
  // Top both boards up through the real playCard path for a full table.
  for (const who of ["player", "rival"]) {
    const side = st[who];
    st.turn = who; side.energy = 20;
    let guard = 0;
    while (side.board.length < 4 && guard++ < 10) {
      let i = side.hand.findIndex(id => CARD_BY_ID[id].type === "creature");
      if (i < 0) { const d = side.deck.findIndex(id => CARD_BY_ID[id].type === "creature");
        if (d < 0) break; side.hand.push(side.deck.splice(d, 1)[0]); i = side.hand.length - 1; }
      applyEvents(playCard(st, who, i, { kind: "hero" }));
    }
  }
  st.turn = "player"; st.player.energy = st.player.maxEnergy;
  for (const c of st.player.board) c.ready = true;
  if (kind === "win" || kind === "lose") {
    if (kind === "win") { st.rival.hp = 0; st.over = "victory"; }
    else { st.player.hp = 0; st.over = "defeat"; }
    appState.screen = "end";
  }
  render();
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot); else render();
window.__emberfall = { appState, startGame, startDuel };
