// Automated proof: determinism over 150 duels, kit rules on every entry,
// export/import roundtrip, and a real version-comparison difference.
import { runDuel, roundRobin, compareVersions, isValidBid } from "../game/src/duel-engine.js";
import { BOTS, botById } from "../game/src/reference-bots.js";
import { exportDuelLogJson, importDuelLogJson } from "../game/src/log-export-import.js";

let failures = 0;
const check = (name, ok) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) failures++;
};

// Determinism: 5 seeds x 30 ordered pairs = 150 duels, run twice.
let duels = 0;
let deterministic = true;
let rulesOk = true;
for (const seed of [42137, 7, 1234, 999, 2026]) {
  for (const a of BOTS) {
    for (const b of BOTS) {
      if (a.id === b.id) continue;
      const one = runDuel(a, b, seed);
      const two = runDuel(a, b, seed);
      duels++;
      if (one.hash !== two.hash || JSON.stringify(one.entries) !== JSON.stringify(two.entries)) deterministic = false;
      if (one.entries.length !== 60) rulesOk = false;
      for (const e of one.entries) {
        if (e.size < 1 || e.size > 5 || e.ceiling < 8 || e.ceiling > 28 || e.cost !== e.size * 3) rulesOk = false;
        for (const bid of [e.bidA, e.bidB]) {
          if (bid !== null && !(bid > e.cost && bid <= e.ceiling)) rulesOk = false;
        }
        if (e.winnerSeat) {
          const winBid = e.winnerSeat === "A" ? e.bidA : e.bidB;
          const loseBid = e.winnerSeat === "A" ? e.bidB : e.bidA;
          if (e.profit !== winBid - e.cost) rulesOk = false;
          if (loseBid !== null && winBid > loseBid) rulesOk = false;
          if (loseBid !== null && winBid === loseBid && e.winnerSeat !== "A") rulesOk = false;
        } else if (e.bidA !== null || e.bidB !== null) rulesOk = false;
        if (e.capacityA < 0 || e.capacityB < 0 || e.capacityA > 24 || e.capacityB > 24) rulesOk = false;
      }
      // Seats swapped: playing 2 starts from fresh 24 capacity.
      const p2 = one.entries[30];
      if (p2.capacityA > 24 || p2.capacityB > 24) rulesOk = false;
    }
  }
}
check(`determinism: ${duels} duels, identical hash + log on re-run`, deterministic && duels >= 100);
check("kit rules hold on every entry (size/ceiling/cost/bid/tie/capacity/profit)", rulesOk);
check("isValidBid rejects bid at cost", !isValidBid(9, { size: 3, ceiling: 20, cost: 9 }, 24));
check("isValidBid rejects bid above ceiling", !isValidBid(21, { size: 3, ceiling: 20, cost: 9 }, 24));
check("isValidBid rejects insufficient capacity", !isValidBid(12, { size: 3, ceiling: 20, cost: 9 }, 2));

// Export / import roundtrip + tamper detection.
const log = runDuel(botById("taktik-v2"), botById("taktik-v1"), 42137);
const roundtrip = importDuelLogJson(exportDuelLogJson(log));
check(`export/import roundtrip verifies hash #${log.hash}`, roundtrip.ok && roundtrip.verifiedHash === log.hash);
const tampered = JSON.parse(exportDuelLogJson(log));
tampered.entries[0].profit += 5;
check("tampered log is rejected", !importDuelLogJson(JSON.stringify(tampered)).ok);
check("non-JSON import is rejected with a message", !importDuelLogJson("hello").ok);

// Leaderboard + version comparison produce real differences.
const board = roundRobin(BOTS, [42137, 7, 1234, 999, 2026]);
check(`leaderboard ranks all ${BOTS.length} bots`, board.length === BOTS.length && board[0].points >= board.at(-1).points);
console.log("  board:", board.map((r) => `${r.name} ${r.points}pts`).join(" · "));
const cmp = compareVersions(botById("taktik-v1"), botById("taktik-v2"),
  [botById("sprint"), botById("marge"), botById("zufall-fix")], [42137, 7, 1234]);
check(`compare: v1 ${cmp.totalX} vs v2 ${cmp.totalY} (diff ${cmp.diff}), ${cmp.changed.length} changed orders`,
  cmp.changed.length > 0 && cmp.totalX !== cmp.totalY);
console.log(`  duel seed 42137: TAKTIK v2 ${log.totalX} vs TAKTIK v1 ${log.totalY}, hash #${log.hash}`);

console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL PASS");
process.exit(failures ? 1 : 0);
