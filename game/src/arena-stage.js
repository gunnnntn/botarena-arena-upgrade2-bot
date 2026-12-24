// Stage art: layered 2.5D mechanical bots (panelled body, jointed arms
// and legs, expressive visor, per-bot identity accessory, contact
// shadow), a varied tiered crowd, the parcel and clash particles.
// All original procedural SVG, no external assets.

export const STAGE = {
  width: 1248, height: 512, botW: 196, botH: 280,
  parcelW: 196, parcelH: 168, cardW: 150, cardH: 190,
  scorePx: 62, namePx: 31, seedPx: 27, replaySeedPx: 48,
  phaseMs: { sealed: 750, reveal: 650, award: 700, settle: 450 },
};

function accessory(kind, color, dark) {
  switch (kind) {
    case "crown":
      return `<g class="acc"><path d="M72 34 L84 8 L98 28 L105 4 L112 28 L126 8 L138 34 Z" fill="#ffd23f" stroke="#a97b00" stroke-width="3" stroke-linejoin="round"/><circle cx="84" cy="8" r="5" fill="#ffe98a"/><circle cx="105" cy="4" r="6" fill="#ffe98a"/><circle cx="126" cy="8" r="5" fill="#ffe98a"/><rect x="70" y="32" width="70" height="9" rx="4" fill="#f5b301"/></g>`;
    case "radar":
      return `<g class="acc"><rect x="100" y="8" width="10" height="24" rx="4" fill="${dark}"/><path d="M66 14 Q105 -8 144 14 Q105 4 66 14Z" fill="${color}" stroke="${dark}" stroke-width="3"/><circle cx="105" cy="6" r="6" fill="#fff" class="blink-dot"/></g>`;
    case "fin":
      return `<g class="acc"><path d="M96 36 Q88 2 122 -2 Q112 16 116 36Z" fill="${color}" stroke="${dark}" stroke-width="3"/><path d="M104 30 L116 10 L108 12 L120 2" fill="none" stroke="#fff7cc" stroke-width="4" stroke-linecap="round"/></g>`;
    case "coin":
      return `<g class="acc"><circle cx="105" cy="14" r="17" fill="#ffd23f" stroke="#a97b00" stroke-width="4"/><text x="105" y="22" text-anchor="middle" font-size="20" font-weight="900" fill="#8a6a00">¢</text></g>`;
    case "dice":
      return `<g class="acc"><rect x="100" y="18" width="9" height="18" rx="4" fill="${dark}"/><g transform="rotate(14 105 8)"><rect x="88" y="-9" width="34" height="34" rx="8" fill="#f5f0ff" stroke="${dark}" stroke-width="3"/><circle cx="97" cy="0" r="4" fill="${dark}"/><circle cx="113" cy="0" r="4" fill="${dark}"/><circle cx="105" cy="9" r="4" fill="#e11d63"/><circle cx="97" cy="17" r="4" fill="${dark}"/><circle cx="113" cy="17" r="4" fill="${dark}"/></g></g>`;
    case "leaf":
      return `<g class="acc"><path d="M105 34 Q104 14 96 4" fill="none" stroke="${dark}" stroke-width="5" stroke-linecap="round"/><path d="M96 6 Q70 -6 62 16 Q84 26 96 6Z" fill="#22c55e" stroke="${dark}" stroke-width="3"/><path d="M100 12 Q118 -8 134 4 Q122 24 100 12Z" fill="#4ade80" stroke="${dark}" stroke-width="3"/></g>`;
    default:
      return "";
  }
}

function eyes(mood) {
  if (mood === "win") {
    return `<path d="M78 76 Q88 62 98 76" fill="none" stroke="#7CFC9A" stroke-width="7" stroke-linecap="round"/>
      <path d="M112 76 Q122 62 132 76" fill="none" stroke="#7CFC9A" stroke-width="7" stroke-linecap="round"/>
      <path d="M92 84 Q105 96 118 84 Q105 90 92 84Z" fill="#7CFC9A"/>`;
  }
  if (mood === "lose") {
    return `<g stroke="#ff6b6b" stroke-width="6" stroke-linecap="round">
      <path d="M80 64 L96 80 M96 64 L80 80"/><path d="M114 64 L130 80 M130 64 L114 80"/></g>
      <path d="M94 92 Q105 84 116 92" fill="none" stroke="#ff6b6b" stroke-width="5" stroke-linecap="round"/>`;
  }
  if (mood === "draw") {
    return `<g stroke="#cbd5e1" stroke-width="6" stroke-linecap="round"><path d="M80 72 H96"/><path d="M114 72 H130"/></g>
      <path d="M96 88 H114" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>`;
  }
  // ready: determined angled brows, glowing oval eyes, small grin
  return `<path d="M76 58 L100 66" stroke="#0b1026" stroke-width="7" stroke-linecap="round"/>
    <path d="M134 58 L110 66" stroke="#0b1026" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="88" cy="76" rx="7" ry="10" fill="#a5f3fc"/>
    <ellipse cx="122" cy="76" rx="7" ry="10" fill="#a5f3fc"/>
    <circle cx="90" cy="72" r="2.6" fill="#fff"/><circle cx="124" cy="72" r="2.6" fill="#fff"/>
    <path d="M95 90 Q106 96 117 88" fill="none" stroke="#a5f3fc" stroke-width="4.5" stroke-linecap="round"/>`;
}

function arm(side, mood, color, dark) {
  const s = side === "L" ? -1 : 1;
  const shX = 105 + s * 56, shY = 132;
  let elX, elY, haX, haY;
  if (mood === "win") { elX = 105 + s * 86; elY = 104; haX = 105 + s * 92; haY = 58; }
  else if (mood === "lose") { elX = 105 + s * 68; elY = 176; haX = 105 + s * 60; haY = 216; }
  else { elX = 105 + s * 84; elY = 162; haX = 105 + s * 66; haY = 196; }
  return `<g class="arm arm-${side}">
    <path d="M${shX} ${shY} L${elX} ${elY}" stroke="${dark}" stroke-width="27" stroke-linecap="round"/>
    <path d="M${shX} ${shY} L${elX} ${elY}" stroke="${color}" stroke-width="19" stroke-linecap="round"/>
    <circle cx="${elX}" cy="${elY}" r="13" fill="#2b3350" stroke="#0b1026" stroke-width="3"/>
    <circle cx="${elX}" cy="${elY}" r="5" fill="#94a3b8"/>
    <path d="M${elX} ${elY} L${haX} ${haY}" stroke="${dark}" stroke-width="23" stroke-linecap="round"/>
    <path d="M${elX} ${elY} L${haX} ${haY}" stroke="${color}" stroke-width="15" stroke-linecap="round"/>
    <g stroke="#e2e8f0" stroke-width="6" stroke-linecap="round">
      <path d="M${haX} ${haY} L${haX + s * 12} ${haY + 12}"/>
      <path d="M${haX} ${haY} L${haX - s * 2} ${haY + 16}"/>
      <path d="M${haX} ${haY} L${haX + s * 16} ${haY - 2}"/>
    </g>
    <circle cx="${haX}" cy="${haY}" r="10" fill="#2b3350" stroke="#0b1026" stroke-width="3"/>
  </g>`;
}

export function botFigure(bot, mood = "ready", uid = "a") {
  const { color, dark } = bot;
  const tilt = mood === "lose" ? "rotate(5 105 80)" : mood === "win" ? "rotate(-3 105 80)" : "";
  return `<svg class="bot-svg mood-${mood}" viewBox="0 0 210 300" role="img" aria-label="${bot.name}">
  <defs>
    <linearGradient id="body-${uid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".55"/>
      <stop offset=".35" stop-color="${color}"/>
      <stop offset="1" stop-color="${dark}"/>
    </linearGradient>
    <radialGradient id="core-${uid}" cx=".4" cy=".35" r=".8">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#ffe98a"/>
      <stop offset="1" stop-color="#f59e0b"/>
    </radialGradient>
    <linearGradient id="visor-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1e2a4a"/><stop offset="1" stop-color="#070b1d"/>
    </linearGradient>
  </defs>
  <ellipse cx="105" cy="290" rx="64" ry="10" fill="#000" opacity=".42"/>
  <rect x="30" y="118" width="26" height="72" rx="11" fill="${dark}"/>
  <rect x="154" y="118" width="26" height="72" rx="11" fill="${dark}"/>
  <g class="legs">
    <path d="M82 204 L74 238" stroke="${dark}" stroke-width="27" stroke-linecap="round"/>
    <path d="M82 204 L74 238" stroke="${color}" stroke-width="18" stroke-linecap="round"/>
    <path d="M128 204 L136 238" stroke="${dark}" stroke-width="27" stroke-linecap="round"/>
    <path d="M128 204 L136 238" stroke="${color}" stroke-width="18" stroke-linecap="round"/>
    <circle cx="74" cy="240" r="12" fill="#2b3350" stroke="#0b1026" stroke-width="3"/>
    <circle cx="136" cy="240" r="12" fill="#2b3350" stroke="#0b1026" stroke-width="3"/>
    <path d="M74 240 L70 268" stroke="${dark}" stroke-width="23" stroke-linecap="round"/>
    <path d="M136 240 L140 268" stroke="${dark}" stroke-width="23" stroke-linecap="round"/>
    <path d="M74 240 L70 268" stroke="#e2e8f0" stroke-width="13" stroke-linecap="round" opacity=".85"/>
    <path d="M136 240 L140 268" stroke="#e2e8f0" stroke-width="13" stroke-linecap="round" opacity=".85"/>
    <path d="M44 284 Q44 268 66 268 L92 268 Q100 268 100 284 Z" fill="#1f2745" stroke="#0b1026" stroke-width="3"/>
    <path d="M110 284 Q110 268 136 268 L162 268 Q168 268 166 284 Z" fill="#1f2745" stroke="#0b1026" stroke-width="3"/>
    <rect x="48" y="278" width="48" height="6" rx="3" fill="${color}"/>
    <rect x="114" y="278" width="48" height="6" rx="3" fill="${color}"/>
  </g>
  ${arm("L", mood, color, dark)}
  ${arm("R", mood, color, dark)}
  <g class="torso">
    <path d="M58 122 Q58 108 76 106 L134 106 Q152 108 152 122 L146 196 Q145 212 128 212 L82 212 Q65 212 64 196 Z"
      fill="url(#body-${uid})" stroke="${dark}" stroke-width="4"/>
    <path d="M66 116 L96 112 L92 204 L72 204 Q64 160 66 116Z" fill="#fff" opacity=".20"/>
    <path d="M126 112 L144 118 L140 204 L124 204Z" fill="#000" opacity=".16"/>
    <path d="M64 146 H146" stroke="${dark}" stroke-width="3" opacity=".55"/>
    <path d="M66 186 H144" stroke="${dark}" stroke-width="3" opacity=".4"/>
    <circle cx="105" cy="164" r="21" fill="#0b1026"/>
    <circle cx="105" cy="164" r="16" fill="url(#core-${uid})" class="core-glow"/>
    <path d="M105 152 L112 164 L105 176 L98 164Z" fill="#fff" opacity=".8"/>
    <g fill="#0b1026" opacity=".6">
      <circle cx="72" cy="122" r="3"/><circle cx="138" cy="122" r="3"/>
      <circle cx="72" cy="198" r="3"/><circle cx="138" cy="198" r="3"/>
    </g>
    <rect x="78" y="212" width="54" height="13" rx="6" fill="#1f2745" stroke="#0b1026" stroke-width="3"/>
    <rect x="96" y="214" width="18" height="9" rx="3" fill="#ffd23f"/>
  </g>
  <circle cx="49" cy="128" r="23" fill="url(#body-${uid})" stroke="${dark}" stroke-width="4"/>
  <circle cx="161" cy="128" r="23" fill="url(#body-${uid})" stroke="${dark}" stroke-width="4"/>
  <circle cx="49" cy="128" r="9" fill="#2b3350"/><circle cx="161" cy="128" r="9" fill="#2b3350"/>
  <g class="head" transform="${tilt}">
    <rect x="92" y="98" width="26" height="16" rx="6" fill="#2b3350"/>
    ${accessory(bot.accessory, color, dark)}
    <rect x="34" y="64" width="18" height="34" rx="9" fill="${dark}"/>
    <rect x="158" y="64" width="18" height="34" rx="9" fill="${dark}"/>
    <circle cx="43" cy="81" r="6" fill="#ffd23f"/><circle cx="167" cy="81" r="6" fill="#ffd23f"/>
    <path d="M56 108 L56 66 Q56 34 88 32 L122 32 Q154 34 154 66 L154 108 Q154 118 142 118 L68 118 Q56 118 56 108Z"
      fill="url(#body-${uid})" stroke="${dark}" stroke-width="4"/>
    <path d="M64 40 Q84 34 104 36 L100 112 L70 112 Q62 76 64 40Z" fill="#fff" opacity=".22"/>
    <path d="M56 52 H154" stroke="${dark}" stroke-width="3" opacity=".45"/>
    <rect x="68" y="50" width="74" height="52" rx="24" fill="url(#visor-${uid})" stroke="#0b1026" stroke-width="3"/>
    <path d="M76 56 Q96 50 116 54 L104 68 Q86 66 76 56Z" fill="#fff" opacity=".16"/>
    ${eyes(mood)}
    <g fill="#0b1026" opacity=".55"><circle cx="64" cy="110" r="2.6"/><circle cx="146" cy="110" r="2.6"/></g>
  </g>
</svg>`;
}

// Varied crowd: three tiers, deterministic pseudo-variation from index so
// every render is identical. Sizes, colours, arm poses and wave delays differ.
export function crowdHTML() {
  const skins = ["#f2c79b", "#d99e6a", "#a96b3f", "#7c4a26", "#f7d7b5"];
  const shirts = ["#2c3a66", "#63304e", "#24564c", "#6e5526", "#49306e", "#29435c", "#63342e", "#264c30", "#54457a", "#31556e"];
  let html = "";
  const rows = [
    { n: 52, y: 0, s: 0.55, op: 0.5 },
    { n: 46, y: 24, s: 0.75, op: 0.75 },
    { n: 42, y: 50, s: 0.98, op: 1 },
  ];
  rows.forEach((row, r) => {
    for (let i = 0; i < row.n; i++) {
      const k = r * 61 + i * 37;
      const x = (i + 0.5) * (100 / row.n) + ((k * 13) % 7) - 3;
      const skin = skins[k % skins.length];
      const shirt = shirts[(k * 3) % shirts.length];
      const delay = ((k * 17) % 1400) / 1000;
      const arms = k % 4 === 0;
      const h = Math.round(44 * row.s * (0.88 + ((k * 7) % 25) / 100));
      html += `<span class="fan" style="left:${x.toFixed(2)}%;top:${row.y + ((k * 11) % 9)}px;height:${h}px;opacity:${row.op};animation-delay:${delay}s">
        ${arms ? `<i class="fan-arms" style="border-color:${shirt}"></i>` : ""}
        <i class="fan-head" style="background:${skin}"></i>
        <i class="fan-body" style="background:${shirt}"></i></span>`;
    }
  });
  return html;
}

export function parcelSVG(order, open) {
  const pips = Array.from({ length: 5 }, (_, i) =>
    `<rect x="${58 + i * 17}" y="112" width="13" height="13" rx="4" fill="${i < order.size ? "#3b2a00" : "rgba(59,42,0,.25)"}"/>`).join("");
  return `<svg class="parcel-svg ${open ? "open" : ""}" viewBox="0 0 196 168" role="img" aria-label="delivery parcel">
    <ellipse cx="98" cy="158" rx="72" ry="9" fill="#000" opacity=".4"/>
    ${open ? `<circle cx="98" cy="52" r="44" fill="#ffe98a" opacity=".5" class="parcel-glow"/>
      <path d="M98 6 L106 34 L98 26 L90 34Z" fill="#fff3b0"/>
      <g fill="#ffe98a"><circle cx="52" cy="30" r="4"/><circle cx="146" cy="24" r="5"/><circle cx="128" cy="48" r="3.5"/><circle cx="66" cy="50" r="3.5"/></g>` : ""}
    <path class="flap flap-l" d="M22 52 L98 34 L98 58 L22 70Z" fill="#c97e1e" stroke="#7a4a00" stroke-width="3"/>
    <path class="flap flap-r" d="M174 52 L98 34 L98 58 L174 70Z" fill="#e09a2e" stroke="#7a4a00" stroke-width="3"/>
    <path d="M22 58 L98 44 L174 58 L174 142 Q174 154 160 154 L36 154 Q22 154 22 142Z"
      fill="#f2a93b" stroke="#7a4a00" stroke-width="4"/>
    <path d="M22 58 L98 44 L98 154 L36 154 Q22 154 22 142Z" fill="#fff" opacity=".14"/>
    <path d="M174 58 L140 50 L140 154 L160 154 Q174 154 174 142Z" fill="#000" opacity=".14"/>
    <rect x="88" y="46" width="20" height="108" fill="#b96a12" opacity=".85"/>
    <rect x="30" y="82" width="136" height="22" rx="6" fill="#fff7e0"/>
    <text x="98" y="99" text-anchor="middle" font-size="16" font-weight="900" fill="#7a4a00">MAX ${order.ceiling} pts</text>
    ${pips}
    <text x="98" y="146" text-anchor="middle" font-size="13.5" font-weight="800" fill="#5e3a00">needs ${order.size} cap · cost ${order.cost}</text>
  </svg>`;
}

export function burstHTML(colorA, colorB, frozen = false) {
  let bits = "";
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2;
    const dist = 70 + ((i * 53) % 90);
    const x = Math.cos(angle) * dist;
    const y = Math.sin(angle) * dist * 0.72;
    const color = i % 3 === 0 ? "#ffe98a" : i % 2 ? colorA : colorB;
    const size = 5 + ((i * 29) % 8);
    bits += `<i class="spark" style="--x:${x.toFixed(0)}px;--y:${y.toFixed(0)}px;width:${size}px;height:${size}px;background:${color};animation-delay:${frozen ? -320 - (i % 6) * 40 : (i % 6) * 18}ms"></i>`;
  }
  const fr = frozen ? ' style="animation-delay:-380ms"' : "";
  return `<span class="shockwave"${fr}></span><span class="shockwave s2"${fr}></span>${bits}`;
}

export function confettiHTML(frozen = false) {
  const colors = ["#ffd23f", "#f471b5", "#22d3ee", "#4ade80", "#a78bfa", "#ff8a3d"];
  let bits = "";
  for (let i = 0; i < 44; i++) {
    const left = (i * 37) % 100;
    const delay = ((i * 23) % 900) / 1000;
    const dur = 1.6 + ((i * 31) % 10) / 8;
    bits += `<i class="confetti" style="left:${left}%;background:${colors[i % colors.length]};animation-delay:${frozen ? -delay - 0.5 : delay}s;animation-duration:${dur}s;${frozen ? "animation-play-state:paused;" : ""}transform:rotate(${(i * 47) % 360}deg)"></i>`;
  }
  return bits;
}
