// Headless playtest via CDP: play/step/back/finish, every tab,
// import error + import ok, mute. Fails on any console/page error.
// Usage: node tests/playtest.mjs <chrome-headless-shell> <url>
import { spawn } from "node:child_process";

const chrome = process.argv[2];
const url = process.argv[3] || "http://127.0.0.1:8734/index.html";
const proc = spawn(chrome, [
  "--no-sandbox", "--disable-dev-shm-usage", "--mute-audio",
  "--remote-debugging-port=9333", "--user-data-dir=/tmp/ba2-cdp",
  "--window-size=1280,800", "about:blank",
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0;
const pending = new Map();
const errors = [];
async function connect() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch("http://127.0.0.1:9333/json/list")).json();
      const target = list.find((t) => t.type === "page");
      if (target) {
        ws = new WebSocket(target.webSocketDebuggerUrl);
        await new Promise((r) => ws.addEventListener("open", r, { once: true }));
        ws.addEventListener("message", (e) => {
          const m = JSON.parse(e.data);
          if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
          if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")
            errors.push("console: " + JSON.stringify(m.params.args).slice(0, 200));
          if (m.method === "Runtime.exceptionThrown")
            errors.push("page: " + (m.params.exceptionDetails?.text || "exception"));
          if (m.method === "Log.entryAdded" && m.params.entry.level === "error")
            errors.push("log: " + m.params.entry.text);
        });
        return;
      }
    } catch { /* not up yet */ }
    await sleep(500);
  }
  throw new Error("chrome CDP never came up");
}
const send = (method, params = {}) => new Promise((res) => {
  const i = ++id; pending.set(i, res);
  ws.send(JSON.stringify({ id: i, method, params }));
});
async function evalJs(expr) {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error("eval failed: " + expr + " :: " + JSON.stringify(r.result.exceptionDetails).slice(0, 300));
  return r.result?.result?.value;
}
const check = (name, ok) => console.log(`${ok ? "PASS" : "FAIL"} ${name}`) || ok;

await connect();
await send("Page.enable"); await send("Runtime.enable"); await send("Log.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url });
await sleep(1500);

let allOk = true;
allOk = check("start overlay with big Play", await evalJs(`!!document.getElementById('bigPlay')`)) && allOk;
await evalJs(`document.getElementById('speedBtn').click(); document.getElementById('speedBtn').click();`); // 4x
await evalJs(`document.getElementById('bigPlay').click()`);
await sleep(3200); // ~5 orders at 4x
const cursorAfterPlay = await evalJs(`window.__botarena.state.cursor`);
allOk = check(`play advances orders (cursor ${cursorAfterPlay})`, cursorAfterPlay >= 3) && allOk;
await evalJs(`document.getElementById('playBtn').click()`); // pause
await sleep(400);
const c1 = await evalJs(`window.__botarena.state.cursor`);
await evalJs(`document.getElementById('stepBtn').click()`);
await sleep(1100);
const c2 = await evalJs(`window.__botarena.state.cursor`);
allOk = check(`step advances one order (${c1} -> ${c2})`, c2 === c1 + 1) && allOk;
await evalJs(`document.getElementById('backBtn').click()`);
await sleep(300);
const c3 = await evalJs(`window.__botarena.state.cursor`);
allOk = check(`back steps back (${c2} -> ${c3})`, c3 === c2 - 1) && allOk;
await evalJs(`document.getElementById('finishBtn').click()`);
await sleep(500);
allOk = check("finish overlay shows winner", await evalJs(`document.getElementById('stage').textContent.includes('WINS')`)) && allOk;
for (const tab of ["replay", "leaderboard", "compare", "developer", "arena"]) {
  await evalJs(`document.querySelector('[data-screen="${tab}"]').click()`);
  await sleep(450);
  const on = await evalJs(`document.getElementById('screen-${tab}').classList.contains('on')`);
  allOk = check(`tab ${tab} opens`, on) && allOk;
}
await evalJs(`document.querySelector('[data-screen="replay"]').click()`);
await sleep(300);
await evalJs(`document.getElementById('replayNext').click(); document.getElementById('replayPrev').click();`);
allOk = check("replay seed/hash at 48px", await evalJs(
  `getComputedStyle(document.querySelector('.big-seed')).fontSize === '48px'`)) && allOk;
await evalJs(`document.querySelector('[data-screen="developer"]').click()`);
await sleep(300);
await evalJs(`document.getElementById('logBox').value = 'not json'; document.getElementById('importBtn').click();`);
await sleep(300);
allOk = check("import error state shows", await evalJs(
  `document.getElementById('devMsg').classList.contains('err')`)) && allOk;
await evalJs(`document.getElementById('exportBtn').click(); document.getElementById('importBtn').click();`);
await sleep(400);
allOk = check("export then import verifies", await evalJs(
  `document.getElementById('devMsg').classList.contains('ok') && document.getElementById('devMsg').textContent.includes('verified')`)) && allOk;
await evalJs(`document.getElementById('muteBtn').click()`);
allOk = check("mute toggles", await evalJs(`document.getElementById('muteBtn').textContent.includes('off')`)) && allOk;
allOk = check(`zero console/page errors (${errors.length})`, errors.length === 0) && allOk;
if (errors.length) console.log(errors.join("\n"));
console.log(allOk ? "\nPLAYTEST ALL PASS" : "\nPLAYTEST FAILURES");
ws.close(); proc.kill("SIGKILL");
process.exit(allOk ? 0 : 1);
