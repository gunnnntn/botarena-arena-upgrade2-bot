// BotArena app: arena live duel with sealed-bid drama, replay from seed,
// round-robin leaderboard, version comparison and developer export/import.
// Every screen is driven by the real duel engine; nothing is hard-coded.
import { runDuel, roundRobin, compareVersions } from "./duel-engine.js";
import { BOTS, botById } from "./reference-bots.js";
import { botFigure, crowdHTML, parcelSVG, burstHTML, confettiHTML, STAGE } from "./arena-stage.js";
import { exportDuelLogJson, importDuelLogJson, BOT_INTERFACE_DOC } from "./log-export-import.js";
import { ensureAudio, setMuted, isMuted, sfx } from "./arena-sound.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const state = {
  botX: botById(params.get("a") || "taktik-v2"),
  botY: botById(params.get("b") || "taktik-v1"),
  seed: Number(params.get("seed") || 42137),
  log: null,
  cursor: 0,          // entries fully settled
  phase: "start",     // start | sealed | reveal | award | settle | idle | finish
  playing: false,
  speed: 1,
  timers: [],
  replayCursor: 0,
};

function clearTimers() {
  state.timers.forEach(clearTimeout);
  state.timers = [];
}
function after(ms, fn) {
  state.timers.push(setTimeout(fn, ms / state.speed));
}

// Cumulative display state after `upto` settled entries. Left is always
// botX, right always botY, whichever seat they hold this playing.
function displayState(upto) {
  const out = {
    scoreX: 0, scoreY: 0, capX: 24, capY: 24, playing: 1,
    winsX: 0, winsY: 0,
  };
  let baseX = 0, baseY = 0;
  for (let i = 0; i < upto; i++) {
    const e = state.log.entries[i];
    if (e.playing === 2 && out.playing === 1) {
      baseX = out.scoreX; baseY = out.scoreY; out.playing = 2;
    }
    if (e.playing === 1) {
      out.scoreX = e.scoreA; out.scoreY = e.scoreB;
      out.capX = e.capacityA; out.capY = e.capacityB;
    } else {
      out.scoreX = baseX + e.scoreB; out.scoreY = baseY + e.scoreA;
      out.capX = e.capacityB; out.capY = e.capacityA;
    }
    if (e.winnerId === state.botX.id) out.winsX++;
    if (e.winnerId === state.botY.id) out.winsY++;
  }
  if (upto >= 30) out.playing = 2;
  return out;
}

function entrySides(e) {
  // Map an entry's seats to left (botX) / right (botY).
  if (e.playing === 1) return { bidL: e.bidA, bidR: e.bidB };
  return { bidL: e.bidB, bidR: e.bidA };
}

function crownSVG() {
  return `<svg class="crown-lead" viewBox="0 0 34 26"><path d="M3 24 L6 8 L13 17 L17 4 L21 17 L28 8 L31 24Z" fill="#ffd23f" stroke="#a97b00" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
}
function trophySVG() {
  return `<svg class="trophy" viewBox="0 0 92 92"><path d="M26 10 H66 V34 Q66 54 46 54 Q26 54 26 34Z" fill="#ffd23f" stroke="#a97b00" stroke-width="4"/>
    <path d="M26 16 Q6 16 10 32 Q14 46 30 44" fill="none" stroke="#f5b301" stroke-width="7"/>
    <path d="M66 16 Q86 16 82 32 Q78 46 62 44" fill="none" stroke="#f5b301" stroke-width="7"/>
    <rect x="41" y="54" width="10" height="14" fill="#b97e00"/><rect x="28" y="68" width="36" height="10" rx="4" fill="#8a6a00"/>
    <path d="M46 20 L50 30 L60 30 L52 36 L55 46 L46 40 L37 46 L40 36 L32 30 L42 30Z" fill="#fff3b0"/></svg>`;
}

function sideHTML(bot, side, score, cap, mood, leading, holderClass) {
  return `<div class="side ${side}">
    <div class="who">
      <div class="name" style="color:${bot.color}">${bot.name}</div>
      <div class="tag">${bot.tagline} · Seat ${seatOf(side)}</div>
      <div class="score">${leading ? crownSVG().replace("crown-lead", "crown-lead show") : crownSVG()}<span data-score="${side}">${score}</span><small> pts</small></div>
    </div>
    <div class="bot-holder ${side === "right" ? "flip" : ""} ${holderClass}">${botFigure(bot, mood, side)}</div>
    <div class="capbar ${cap <= 6 ? "low" : ""}"><i style="width:${(cap / 24) * 100}%"></i></div>
    <div class="captext">capacity ${cap} / 24</div>
  </div>`;
}
function seatOf(side) {
  const idx = (state.phase === "settle" || state.phase === "idle") && state.cursor > 0
    ? state.cursor - 1 : state.cursor;
  const playing = idx >= 30 ? 2 : 1;
  if (side === "left") return playing === 1 ? "A" : "B";
  return playing === 1 ? "B" : "A";
}

function bidCardHTML(bot, side, bid, entry, flipped, resultClass) {
  const winner = entry.winnerId === bot.id;
  const note = bid === null ? "passes" : winner ? "wins the parcel" : "too high";
  return `<div class="bid-card ${side} ${flipped ? "flipped" : ""} ${resultClass}" data-card="${side}">
    <div class="bid-inner">
      <div class="bid-face bid-back"><div class="seal">?</div><div class="sealed-lab">SEALED BID</div>
        <div style="font-weight:800;font-size:14px">${bot.name}</div></div>
      <div class="bid-face bid-front" style="background:linear-gradient(160deg, ${bot.color}, ${bot.dark})">
        <div class="who-lab">${bot.name} BIDS</div>
        <div class="amount">${bid === null ? "—" : bid}</div>
        <div class="note">${note}</div>
      </div>
    </div></div>`;
}

function stageShell(inner) {
  const stars = Array.from({ length: 46 }, (_, i) =>
    `<i style="left:${(i * 53) % 100}%;top:${(i * 29) % 46}%;animation-delay:${(i % 9) * 0.3}s"></i>`).join("");
  const flags = ["#f471b5", "#22d3ee", "#ffd23f", "#4ade80", "#a78bfa", "#ff8a3d"];
  const bunting = Array.from({ length: 22 }, (_, i) =>
    `<i style="background:${flags[i % flags.length]};animation-delay:${(i % 7) * 0.22}s"></i>`).join("");
  const spokes = Array.from({ length: 12 }, (_, i) =>
    `<span class="spoke" style="transform:rotate(${i * 30}deg) scaleX(.94)"></span>`).join("");
  return `<div class="stars">${stars}</div>
    <div class="crowd">${crowdHTML()}</div><div class="crowd-rail"></div>
    <div class="bunting">${bunting}</div>
    <div class="spot l"></div><div class="spot r"></div>
    <div class="lamp l"></div><div class="lamp r"></div>
    <div class="floor"><span class="ring r1"></span>${spokes}<span class="ring r2"></span><span class="ring r3"></span><span class="ring r4"></span></div>
    ${inner}`;
}

function bannerText(entry, disp) {
  if (!entry) return "READY WHEN YOU ARE";
  const lead = disp.scoreX === disp.scoreY ? "TIED"
    : `${(disp.scoreX > disp.scoreY ? state.botX : state.botY).name} LEADS`;
  return `ORDER ${entry.index + 1} / 30 · PLAYING ${entry.playing} OF 2 · ${lead}`;
}

function renderArena() {
  const stage = $("stage");
  const disp = displayState(state.cursor);
  const settledView = (state.phase === "settle" || state.phase === "idle") && state.cursor > 0;
  const entry = state.log.entries[settledView ? state.cursor - 1 : Math.min(state.cursor, 59)];
  const phase = state.phase;
  let moodL = "ready", moodR = "ready", holdL = "idle", holdR = "idle";
  let cards = "", center = "", verdict = "", parcelClass = "bob", parcelOpen = false;
  let scoreL = disp.scoreX, scoreR = disp.scoreY, capL = disp.capX, capR = disp.capY;
  let overlay = "", extra = "";

  if (phase === "start") {
    verdict = "Two bots. Thirty parcels. One winner.";
    overlay = `<div class="overlay"><div class="card">
      <h1><span class="b">BOT</span><span class="a">ARENA</span></h1>
      <p class="how">Both bots bid in secret on every parcel — the lowest bid wins it,
        and profit is bid minus cost. Same seed, same duel, every time.</p>
      <button class="big-play" id="bigPlay">▶ PLAY DUEL</button>
      <div class="sub">${state.botX.name} vs ${state.botY.name} · seed ${state.seed} · pick bots below, then play</div>
    </div></div>`;
  } else if (phase === "finish") {
    const w = state.log.winnerId ? botById(state.log.winnerId) : null;
    if (w) {
      const leftWon = w.id === state.botX.id;
      moodL = leftWon ? "win" : "lose"; moodR = leftWon ? "lose" : "win";
      holdL = leftWon ? "celebrate" : "slump"; holdR = leftWon ? "slump" : "celebrate";
    } else { moodL = moodR = "draw"; }
    scoreL = state.log.totalX; scoreR = state.log.totalY;
    const fin = displayState(60); capL = fin.capX; capR = fin.capY;
    verdict = w ? `${w.name} wins the duel ${Math.max(scoreL, scoreR)}–${Math.min(scoreL, scoreR)}` : "Dead heat — a draw";
    extra = confettiHTML(!!shot);
    overlay = `<div class="overlay"><div class="card">
      ${trophySVG()}
      <div class="finish-score" style="color:${w ? w.color : "#fff"}">${w ? w.name + " WINS" : "DRAW"}</div>
      <p class="how">${state.botX.name} ${scoreL} pts · ${state.botY.name} ${scoreR} pts ·
        parcels ${fin.winsX}–${fin.winsY} · seed ${state.seed} · hash #${state.log.hash}</p>
      <button class="big-play" id="againBtn">↻ PLAY AGAIN</button>
      <div class="sub">or open Replay to step through every order</div>
    </div></div>`;
  } else if (entry) {
    const { bidL, bidR } = entrySides(entry);
    const winnerSide = entry.winnerId === null ? null : entry.winnerId === state.botX.id ? "left" : "right";
    if (phase === "sealed") {
      cards = bidCardHTML(state.botX, "left", bidL, entry, false, "slide-l")
            + bidCardHTML(state.botY, "right", bidR, entry, false, "slide-r");
      center = `<div class="count-ring" id="countRing">3</div>`;
      verdict = "Bids sealed… who dares to go lower?";
      parcelClass = "bob";
    } else if (phase === "reveal" || phase === "award" || phase === "settle" || phase === "idle") {
      const settled = phase === "settle" || phase === "idle";
      cards = bidCardHTML(state.botX, "left", bidL, entry, true,
                winnerSide === "left" ? "winner" : winnerSide ? "loser" : "")
            + bidCardHTML(state.botY, "right", bidR, entry, true,
                winnerSide === "right" ? "winner" : winnerSide ? "loser" : "");
      if (phase === "reveal") {
        center = `<div class="vs-burst ${shot ? "frozen" : ""}"><span class="vs">VS</span>${burstHTML(state.botX.color, state.botY.color, !!shot)}</div>`;
        verdict = entry.winnerId
          ? `${bidL ?? "pass"} vs ${bidR ?? "pass"} — ${botById(entry.winnerId).name} takes it!`
          : "No valid bid — the parcel goes to nobody";
      }
      if (phase === "award" || settled) {
        parcelOpen = !!winnerSide;
        parcelClass = winnerSide ? `to-${winnerSide}` : "";
        const after = displayState(settled ? state.cursor : state.cursor + 1);
        scoreL = after.scoreX; scoreR = after.scoreY; capL = after.capX; capR = after.capY;
        if (winnerSide) {
          extra = `<div class="profit-float" style="${winnerSide === "left" ? "left:300px" : "right:300px"};top:300px">+${entry.profit}</div>`;
        }
        verdict = entry.winnerId
          ? `${botById(entry.winnerId).name} takes it — lower bid wins · profit +${entry.profit}`
          : "No valid bid — nobody spends capacity";
      }
      if (settled && winnerSide) {
        moodL = winnerSide === "left" ? "win" : "lose";
        moodR = winnerSide === "right" ? "win" : "lose";
        holdL = winnerSide === "left" ? "celebrate" : "slump";
        holdR = winnerSide === "right" ? "celebrate" : "slump";
      }
    }
  }

  const parcelOrder = entry ?? { size: 3, ceiling: 22, cost: 9 };
  stage.innerHTML = stageShell(`
    ${phase === "start" || phase === "finish" ? "" : `<div class="order-banner">${bannerText(entry, disp)}</div>`}
    ${sideHTML(state.botX, "left", scoreL, capL, moodL, scoreL > scoreR, holdL)}
    ${sideHTML(state.botY, "right", scoreR, capR, moodR, scoreR > scoreL, holdR)}
    ${phase === "start" ? "" : `<div class="parcel-zone ${parcelClass}">${parcelSVG(parcelOrder, parcelOpen)}</div>`}
    ${cards}${center}${extra}
    ${phase === "finish" ? "" : `<div class="verdict" aria-live="polite">${verdict}</div>`}
    ${overlay}`);
  $("seedVal").textContent = state.seed;
  $("hashVal").textContent = "#" + state.log.hash;
  renderHistory();
  const big = $("bigPlay");
  if (big) big.addEventListener("click", () => { ensureAudio(); startPlay(); });
  const again = $("againBtn");
  if (again) again.addEventListener("click", () => { ensureAudio(); resetDuel(); startPlay(); });
  updateControls();
}

function renderHistory() {
  const h = $("history");
  h.innerHTML = state.log.entries.map((e, i) => {
    const color = e.winnerId === state.botX.id ? state.botX.color
      : e.winnerId === state.botY.id ? state.botY.color : "#4b4370";
    const gap = i === 30 ? `<span class="gap"></span>` : "";
    return `${gap}<button data-jump="${i}" class="${i === state.cursor - 1 ? "now" : ""}"
      style="background:${i < state.cursor ? color : "#2b2160"}"
      title="Playing ${e.playing} order ${e.index + 1}: ${e.winnerId ? botById(e.winnerId).name + " +" + e.profit : "no winner"}"
      aria-label="Jump to order ${i + 1}"></button>`;
  }).join("");
  h.querySelectorAll("[data-jump]").forEach((b) =>
    b.addEventListener("click", () => {
      ensureAudio(); stopPlay();
      state.cursor = Number(b.dataset.jump) + 1;
      state.phase = state.cursor >= 60 ? "finish" : "idle";
      renderArena();
    }));
}

function updateControls() {
  $("playBtn").textContent = state.playing ? "⏸ Pause" : "▶ Play";
  $("backBtn").disabled = state.cursor === 0 && state.phase === "start";
  $("stepBtn").disabled = state.phase === "finish";
}

function newLog() {
  state.log = runDuel(state.botX, state.botY, state.seed);
}
function resetDuel() {
  clearTimers();
  state.playing = false;
  state.cursor = 0;
  state.phase = "start";
  newLog();
  renderArena();
}

// One order: sealed -> reveal clash -> award -> settle.
function playOneOrder(done) {
  if (state.cursor >= 60) { finishDuel(); done && done(); return; }
  const entry = state.log.entries[state.cursor];
  state.phase = "sealed";
  renderArena();
  sfx.lock();
  let tick = 3;
  const tickFn = () => {
    tick--;
    const ring = $("countRing");
    if (ring && tick > 0) { ring.textContent = tick; sfx.tick(); after(STAGE.phaseMs.sealed / 3, tickFn); }
  };
  after(STAGE.phaseMs.sealed / 3, tickFn);
  after(STAGE.phaseMs.sealed, () => {
    state.phase = "reveal";
    renderArena();
    sfx.reveal();
    after(STAGE.phaseMs.reveal, () => {
      state.phase = "award";
      renderArena();
      if (entry.winnerId) sfx.win(); else sfx.pass();
      countUpScores(entry);
      after(STAGE.phaseMs.award, () => {
        state.phase = "settle";
        state.cursor += 1;
        renderArena();
        after(STAGE.phaseMs.settle, () => {
          if (state.cursor >= 60) { finishDuel(); done && done(); }
          else { state.phase = "idle"; done && done(); }
        });
      });
    });
  });
}

function countUpScores(entry) {
  const before = displayState(state.cursor);
  const afterS = displayState(state.cursor + 1);
  const targets = [
    [document.querySelector('[data-score="left"]'), before.scoreX, afterS.scoreX],
    [document.querySelector('[data-score="right"]'), before.scoreY, afterS.scoreY],
  ];
  const t0 = performance.now();
  const dur = STAGE.phaseMs.award / state.speed;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    for (const [el, from, to] of targets) {
      if (el) el.textContent = Math.round(from + (to - from) * k);
    }
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function startPlay() {
  if (state.phase === "finish") resetDuel();
  state.playing = true;
  updateControls();
  const loop = () => {
    if (!state.playing) return;
    if (state.cursor >= 60) { state.playing = false; updateControls(); return; }
    playOneOrder(loop);
  };
  loop();
}
function stopPlay() {
  state.playing = false;
  clearTimers();
  updateControls();
}
function finishDuel() {
  clearTimers();
  state.playing = false;
  state.cursor = 60;
  state.phase = "finish";
  renderArena();
  sfx.fanfare();
}

/* ---------- replay ---------- */
function renderReplay() {
  const log = runDuel(state.botX, state.botY, state.seed);
  const i = Math.max(0, Math.min(59, state.replayCursor));
  const e = log.entries[i];
  const leftBot = e.playing === 1 ? state.botX : state.botY;
  const rightBot = e.playing === 1 ? state.botY : state.botX;
  const moodFor = (bot) => e.winnerId === null ? "draw" : e.winnerId === bot.id ? "win" : "lose";
  const holdFor = (bot) => e.winnerId === null ? "idle" : e.winnerId === bot.id ? "celebrate" : "slump";
  const miniBid = (bot, bid) => `<div class="mini-bid" style="background:linear-gradient(160deg, ${bot.color}, ${bot.dark});${e.winnerId === bot.id ? "box-shadow:0 0 0 4px rgba(255,210,63,.7),0 0 30px rgba(255,210,63,.7)" : "filter:saturate(.45) brightness(.8)"}">
    <div class="who-lab">${bot.name} · SEAT ${bot === leftBot ? "A" : "B"}</div><div class="amount">${bid ?? "—"}</div></div>`;
  $("replayPanel").innerHTML = `
    <h2>Replay</h2>
    <div class="big-seed"><span class="lab">SEED</span> ${log.seed} <span class="lab">· LOG HASH</span> <span class="hash">#${log.hash}</span></div>
    <p class="lede">${state.botX.name} vs ${state.botY.name} · final ${log.totalX}–${log.totalY} ·
      playing ${e.playing} of 2 · order ${e.index + 1} / 30 · same seed always replays this exact log</p>
    <div class="replay-stage">
      <div class="replay-bot"><div class="bot-holder ${holdFor(leftBot)}">${botFigure(leftBot, moodFor(leftBot), "rl")}</div>
        <div style="font-size:24px;font-weight:900;color:${leftBot.color}">${leftBot.name}</div>
        <div style="font-weight:800;color:var(--muted)">score ${e.scoreA} · capacity ${e.capacityA}</div></div>
      <div class="replay-mid">
        <div style="width:170px;margin:0 auto">${parcelSVG(e, !!e.winnerId)}</div>
        <div class="replay-bids">${miniBid(leftBot, e.bidA)}${miniBid(rightBot, e.bidB)}</div>
        <div class="reason">${e.winnerId ? botById(e.winnerId).name + " +" + e.profit + " · " : ""}${e.reason}</div>
      </div>
      <div class="replay-bot"><div class="bot-holder flip ${holdFor(rightBot)}">${botFigure(rightBot, moodFor(rightBot), "rr")}</div>
        <div style="font-size:24px;font-weight:900;color:${rightBot.color}">${rightBot.name}</div>
        <div style="font-weight:800;color:var(--muted)">score ${e.scoreB} · capacity ${e.capacityB}</div></div>
    </div>`;
  $("replayPos").textContent = `Order ${i + 1} / 60`;
}

/* ---------- leaderboard ---------- */
function renderLeaderboard() {
  const seeds = [42137, 7, 1234, 999, 2026];
  const rows = roundRobin(BOTS, seeds);
  const pod = (row, cls, medal) => {
    const bot = botById(row.id);
    return `<div class="pod ${cls}">
      <div class="bot-holder ${cls === "first" ? "celebrate" : "idle"}">${botFigure(bot, cls === "first" ? "win" : "ready", "pod" + row.id)}</div>
      <div class="pname" style="color:${bot.color}">${bot.name}</div>
      <div class="ppts">${row.points} league pts · avg ${row.avgScore.toFixed(1)}</div>
      <div class="block">${medal}</div></div>`;
  };
  $("boardPanel").innerHTML = `
    <h2>Leaderboard</h2>
    <p class="lede">Round-robin: every pair duels on ${seeds.length} seeds, both seat orders inside each duel.
      League points 3 per win, 1 per draw.</p>
    <div class="podium">${pod(rows[1], "second", "2")}${pod(rows[0], "first", "1")}${pod(rows[2], "third", "3")}</div>
    <table><tr><th>Bot</th><th>W</th><th>D</th><th>L</th><th>League pts</th><th>Avg score</th></tr>
    ${rows.map((r) => `<tr><td><span class="dot" style="background:${botById(r.id).color}"></span>${r.name}</td>
      <td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td><b>${r.points}</b></td><td>${r.avgScore.toFixed(1)}</td></tr>`).join("")}
    </table>`;
}

/* ---------- version comparison ---------- */
function renderCompare() {
  const v1 = botById("taktik-v1");
  const v2 = botById("taktik-v2");
  const foes = [botById("sprint"), botById("marge"), botById("zufall-fix")];
  const seeds = [42137, 7, 1234];
  const cmp = compareVersions(v1, v2, foes, seeds);
  const side = (bot, total, flip) => `<div class="compare-bot">
    <div class="bot-holder ${flip ? "flip" : ""} idle">${botFigure(bot, "ready", "cmp" + bot.id)}</div>
    <div style="font-size:26px;font-weight:900;color:${bot.color}">${bot.name}</div>
    <div class="tag" style="color:var(--muted);font-weight:700">${bot.tagline}</div>
    <div class="total">${total}</div><div style="font-weight:800;color:var(--muted)">total pts</div></div>`;
  $("comparePanel").innerHTML = `
    <h2>Version Comparison</h2>
    <p class="lede">TAKTIK v1 vs TAKTIK v2 against the same three opponents (SPRINT, MARGE, ZUFALL-FIX)
      on the same seeds (${seeds.join(", ")}). Only the bot version changes.</p>
    <div class="compare-head">${side(v1, cmp.totalX, false)}
      <div class="diff-badge">${cmp.diff >= 0 ? "v2 +" + cmp.diff : "v1 +" + -cmp.diff} pts</div>
      ${side(v2, cmp.totalY, true)}</div>
    <table><tr><th>Opponent</th><th>Seed</th><th>v1 score</th><th>v2 score</th><th>Foe vs v1</th><th>Foe vs v2</th></tr>
    ${cmp.rows.map((r) => `<tr><td><span class="dot" style="background:${botById(r.foe).color}"></span>${botById(r.foe).name}</td>
      <td>${r.seed}</td><td>${r.scoreX}</td><td><b>${r.scoreY}</b></td><td>${r.foeVsX}</td><td>${r.foeVsY}</td></tr>`).join("")}
    </table>
    <h3 style="margin-top:14px">Orders where the result changed (${cmp.changed.length})</h3>
    <div class="changed-list">${cmp.changed.length
      ? cmp.changed.map((c) => `<div>vs ${botById(c.foe).name} · seed ${c.seed} · playing ${c.playing} order ${c.index + 1}
          (size ${c.size}, ceiling ${c.ceiling}): v1 ${c.outcomeX} → v2 ${c.outcomeY}</div>`).join("")
      : `<div class="empty-note">No order changed — the versions played identically.</div>`}</div>`;
}

/* ---------- wiring ---------- */
function fillBotSelects() {
  for (const id of ["botA", "botB"]) {
    $(id).innerHTML = BOTS.map((b) => `<option value="${b.id}">${b.name}</option>`).join("");
  }
  $("botA").value = state.botX.id;
  $("botB").value = state.botY.id;
  $("seedInput").value = state.seed;
  $("replaySeed").value = state.seed;
}

function showScreen(name) {
  document.querySelectorAll(".tab[data-screen]").forEach((t) =>
    t.classList.toggle("on", t.dataset.screen === name));
  document.querySelectorAll(".screen").forEach((s) =>
    s.classList.toggle("on", s.id === "screen-" + name));
  if (name === "replay") renderReplay();
  if (name === "leaderboard") renderLeaderboard();
  if (name === "compare") renderCompare();
}

function init() {
  fillBotSelects();
  newLog();
  $("ifaceCode").textContent = BOT_INTERFACE_DOC;

  document.querySelectorAll(".tab[data-screen]").forEach((t) =>
    t.addEventListener("click", () => { ensureAudio(); sfx.click(); showScreen(t.dataset.screen); }));
  $("muteBtn").addEventListener("click", () => {
    ensureAudio();
    const m = setMuted(!isMuted());
    $("muteBtn").textContent = m ? "Sound: off" : "Sound: on";
    if (!m) sfx.click();
  });
  const applySetup = () => {
    state.botX = botById($("botA").value);
    state.botY = botById($("botB").value);
    state.seed = Number($("seedInput").value || 0);
    $("replaySeed").value = state.seed;
    resetDuel();
  };
  $("newDuel").addEventListener("click", () => { ensureAudio(); sfx.click(); applySetup(); });
  $("botA").addEventListener("change", applySetup);
  $("botB").addEventListener("change", applySetup);
  $("playBtn").addEventListener("click", () => {
    ensureAudio();
    if (state.playing) { stopPlay(); state.phase = state.cursor >= 60 ? "finish" : "idle"; renderArena(); }
    else startPlay();
  });
  $("stepBtn").addEventListener("click", () => {
    ensureAudio(); stopPlay();
    if (state.phase === "start") state.phase = "idle";
    playOneOrder(() => { if (state.phase !== "finish") { state.phase = "idle"; renderArena(); } });
  });
  $("backBtn").addEventListener("click", () => {
    ensureAudio(); stopPlay(); sfx.click();
    state.cursor = Math.max(0, state.cursor - 1);
    state.phase = state.cursor === 0 ? "start" : "idle";
    renderArena();
  });
  $("finishBtn").addEventListener("click", () => { ensureAudio(); finishDuel(); });
  $("speedBtn").addEventListener("click", () => {
    state.speed = state.speed >= 4 ? 1 : state.speed * 2;
    $("speedBtn").textContent = `Speed ${state.speed}×`;
    sfx.click();
  });
  $("replayLoad").addEventListener("click", () => {
    state.seed = Number($("replaySeed").value || 0);
    $("seedInput").value = state.seed;
    state.replayCursor = 0;
    newLog(); renderArena(); renderReplay();
  });
  $("replayPrev").addEventListener("click", () => { state.replayCursor = Math.max(0, state.replayCursor - 1); renderReplay(); });
  $("replayNext").addEventListener("click", () => { state.replayCursor = Math.min(59, state.replayCursor + 1); renderReplay(); });
  $("exportBtn").addEventListener("click", () => {
    $("logBox").value = exportDuelLogJson(state.log);
    showDevMsg(true, `Exported seed ${state.seed} · hash #${state.log.hash} · 60 orders.`);
  });
  $("importBtn").addEventListener("click", () => {
    const res = importDuelLogJson($("logBox").value);
    if (res.ok) {
      showDevMsg(true, `Import verified: seed ${res.log.seed} replays to hash #${res.verifiedHash} — identical log.`);
      state.botX = botById(res.log.botX); state.botY = botById(res.log.botY);
      state.seed = res.log.seed; fillBotSelects(); resetDuel();
    } else {
      showDevMsg(false, res.error);
    }
  });
  $("downloadBtn").addEventListener("click", () => {
    const blob = new Blob([exportDuelLogJson(state.log)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `botarena-duel-seed-${state.seed}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  // Screenshot poses: real renders of the running app at a chosen moment.
  const idx = Number(params.get("idx") || 38);
  if (shot === "arena") {
    state.cursor = Math.max(0, Math.min(59, idx));
    state.phase = "reveal";
    renderArena();
  } else if (shot === "sealed") {
    state.cursor = Math.max(0, Math.min(59, idx));
    state.phase = "sealed";
    renderArena();
  } else if (shot === "finish") {
    state.cursor = 60; state.phase = "finish"; renderArena();
  } else if (shot === "replay") {
    state.replayCursor = Math.max(0, Math.min(59, idx));
    renderArena(); showScreen("replay");
  } else if (shot === "leaderboard") {
    renderArena(); showScreen("leaderboard");
  } else if (shot === "compare") {
    renderArena(); showScreen("compare");
  } else if (shot === "developer") {
    renderArena(); showScreen("developer");
  } else {
    renderArena();
  }
  window.__botarena = { state, runDuel, BOTS };
}

function showDevMsg(ok, text) {
  const el = $("devMsg");
  el.className = "msg " + (ok ? "ok" : "err");
  el.textContent = text;
}

init();
