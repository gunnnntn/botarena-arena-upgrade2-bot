// BotArena duel engine: sealed-bid delivery orders, exactly the kit rules.
// 30 orders, size 1-5, ceiling 8-28, capacity 24 per playing, cost 3/unit,
// integer bid above cost and at most the ceiling, lowest valid bid wins,
// equal bids go to Seat A (fixed seat priority, shown in the UI), the
// sequence is played twice with seats swapped. Fully deterministic.

export const ORDERS_PER_DUEL = 30;
export const START_CAPACITY = 24;
export const COST_PER_UNIT = 3;
export const SEAT_PRIORITY = "A"; // fixed tie-break seat, displayed in UI

export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateOrders(seed) {
  const rnd = seededRandom(seed * 2654435761);
  const orders = [];
  for (let i = 0; i < ORDERS_PER_DUEL; i++) {
    const size = 1 + Math.floor(rnd() * 5);
    const ceiling = 8 + Math.floor(rnd() * 21);
    orders.push({ index: i, size, ceiling, cost: size * COST_PER_UNIT });
  }
  return orders;
}

export function isValidBid(bid, order, capacityLeft) {
  return (
    Number.isInteger(bid) &&
    bid > order.cost &&
    bid <= order.ceiling &&
    capacityLeft >= order.size
  );
}

function askBot(bot, view) {
  let bid = null;
  try {
    bid = bot.bid(view);
  } catch {
    bid = null;
  }
  return isValidBid(bid, view.order, view.capacityLeft) ? bid : null;
}

function playSequence(orders, seatA, seatB, seed, playing) {
  const state = {
    A: { bot: seatA, capacity: START_CAPACITY, score: 0 },
    B: { bot: seatB, capacity: START_CAPACITY, score: 0 },
  };
  const entries = [];
  orders.forEach((order, i) => {
    const bids = {};
    for (const seat of ["A", "B"]) {
      const me = state[seat];
      const foe = state[seat === "A" ? "B" : "A"];
      bids[seat] = askBot(me.bot, {
        order,
        orderIndex: i,
        ordersLeft: ORDERS_PER_DUEL - i,
        capacityLeft: me.capacity,
        opponentCapacityLeft: foe.capacity,
        myScore: me.score,
        opponentScore: foe.score,
        seat,
        playing,
        random: seededRandom(seed * 97 + playing * 1009 + i * 31 + (seat === "A" ? 7 : 13)),
      });
    }
    let winner = null;
    let reason;
    if (bids.A === null && bids.B === null) {
      reason = "no valid bid — parcel goes to nobody";
    } else if (bids.B === null || (bids.A !== null && bids.A < bids.B)) {
      winner = "A";
      reason = bids.B === null ? "only Seat A bid validly" : "lower bid wins";
    } else if (bids.A === null || bids.B < bids.A) {
      winner = "B";
      reason = bids.A === null ? "only Seat B bid validly" : "lower bid wins";
    } else {
      winner = SEAT_PRIORITY;
      reason = "equal bids — Seat A priority";
    }
    let profit = 0;
    if (winner) {
      profit = bids[winner] - order.cost;
      state[winner].capacity -= order.size;
      state[winner].score += profit;
    }
    entries.push({
      playing,
      index: i,
      size: order.size,
      ceiling: order.ceiling,
      cost: order.cost,
      bidA: bids.A,
      bidB: bids.B,
      winnerSeat: winner,
      winnerId: winner ? state[winner].bot.id : null,
      profit,
      capacityA: state.A.capacity,
      capacityB: state.B.capacity,
      scoreA: state.A.score,
      scoreB: state.B.score,
      reason,
    });
  });
  return { entries, scoreA: state.A.score, scoreB: state.B.score };
}

export function hashLog(log) {
  const text = JSON.stringify(log.entries);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

// A duel: same 30 orders twice, seats swapped the second time.
export function runDuel(botX, botY, seed) {
  const orders = generateOrders(seed);
  const first = playSequence(orders, botX, botY, seed, 1);
  const second = playSequence(orders, botY, botX, seed, 2);
  const totalX = first.scoreA + second.scoreB;
  const totalY = first.scoreB + second.scoreA;
  const log = {
    game: "botarena",
    version: 2,
    seed,
    botX: botX.id,
    botY: botY.id,
    seatPriority: SEAT_PRIORITY,
    entries: [...first.entries, ...second.entries],
    totalX,
    totalY,
    winnerId: totalX === totalY ? null : totalX > totalY ? botX.id : botY.id,
  };
  log.hash = hashLog(log);
  return log;
}

export function roundRobin(bots, seeds) {
  const table = new Map(
    bots.map((b) => [b.id, { id: b.id, name: b.name, w: 0, d: 0, l: 0, points: 0, scoreSum: 0, duels: 0 }]),
  );
  for (let i = 0; i < bots.length; i++) {
    for (let j = i + 1; j < bots.length; j++) {
      for (const seed of seeds) {
        const log = runDuel(bots[i], bots[j], seed);
        const a = table.get(bots[i].id);
        const b = table.get(bots[j].id);
        a.duels++; b.duels++;
        a.scoreSum += log.totalX; b.scoreSum += log.totalY;
        if (log.winnerId === null) { a.d++; b.d++; a.points++; b.points++; }
        else if (log.winnerId === bots[i].id) { a.w++; b.l++; a.points += 3; }
        else { b.w++; a.l++; b.points += 3; }
      }
    }
  }
  return [...table.values()]
    .map((r) => ({ ...r, avgScore: r.duels ? r.scoreSum / r.duels : 0 }))
    .sort((p, q) => q.points - p.points || q.avgScore - p.avgScore || p.id.localeCompare(q.id));
}

// Version comparison: X and Y face the same opponents on the same seeds.
export function compareVersions(botX, botY, opponents, seeds) {
  const rows = [];
  const changed = [];
  let totalX = 0;
  let totalY = 0;
  for (const foe of opponents) {
    for (const seed of seeds) {
      const lx = runDuel(botX, foe, seed);
      const ly = runDuel(botY, foe, seed);
      totalX += lx.totalX;
      totalY += ly.totalX;
      rows.push({ foe: foe.id, seed, scoreX: lx.totalX, scoreY: ly.totalX, foeVsX: lx.totalY, foeVsY: ly.totalY });
      lx.entries.forEach((e, k) => {
        const f = ly.entries[k];
        const mineX = e.winnerId === botX.id;
        const mineY = f.winnerId === botY.id;
        if (mineX !== mineY || (mineX && e.profit !== f.profit)) {
          changed.push({
            foe: foe.id, seed, playing: e.playing, index: e.index,
            size: e.size, ceiling: e.ceiling,
            outcomeX: mineX ? `won +${e.profit}` : "lost",
            outcomeY: mineY ? `won +${f.profit}` : "lost",
          });
        }
      });
    }
  }
  return { rows, changed, totalX, totalY, diff: totalY - totalX };
}
