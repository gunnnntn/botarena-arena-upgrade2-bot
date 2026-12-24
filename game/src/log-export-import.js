// Developer tools: export a full duel log as JSON, import it back and
// verify it by re-running the duel from its seed and comparing hashes.
import { hashLog, runDuel } from "./duel-engine.js";
import { botById } from "./reference-bots.js";

export function exportDuelLogJson(log) {
  return JSON.stringify(log, null, 2);
}

export function importDuelLogJson(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "That is not JSON. Paste a full exported duel log." };
  }
  if (!data || data.game !== "botarena" || !Array.isArray(data.entries)) {
    return { ok: false, error: "JSON parsed, but it is not a BotArena duel log." };
  }
  if (data.entries.length !== 60) {
    return { ok: false, error: `A duel log holds 60 orders (30 x 2 playings); this one holds ${data.entries.length}.` };
  }
  if (hashLog(data) !== data.hash) {
    return { ok: false, error: "Hash mismatch: the log was edited after export." };
  }
  const rerun = runDuel(botById(data.botX), botById(data.botY), data.seed);
  if (rerun.hash !== data.hash) {
    return { ok: false, error: "Re-running the seed does not reproduce this log." };
  }
  return { ok: true, log: data, verifiedHash: rerun.hash };
}

export const BOT_INTERFACE_DOC = `// A BotArena bot is a JavaScript object with one function:
//   bid(view) -> integer bid, or null to pass
// view = {
//   order: { index, size (1-5), ceiling (8-28), cost (3 x size) },
//   orderIndex, ordersLeft,
//   capacityLeft, opponentCapacityLeft,   // start at 24 each playing
//   myScore, opponentScore, seat ("A"|"B"), playing (1|2),
//   random()  // seeded: same seed, same numbers, every replay
// }
// A bid counts only if cost < bid <= ceiling and capacityLeft >= size.
// Lowest valid bid wins the parcel, spends size capacity and earns
// bid - cost. Equal bids: Seat A wins (fixed priority).
const myBot = {
  id: "my-bot", name: "MY BOT",
  bid(view) {
    if (view.capacityLeft < view.order.size) return null;
    return view.order.cost + 2; // cheap, wins volume
  },
};`;
