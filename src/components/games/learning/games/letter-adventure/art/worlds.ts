import type { WorldId } from '../content';

/**
 * Original illustrated environments (SVG), one set per world: a sky, two parallax layers that
 * tile horizontally (1280 wide, transparent, seamless edges), a ground tile, a platform
 * (nine-slice, 24 px caps) and decorative props. Generated in code: no external assets.
 */

const W = 1280;
const H = 720;
const INK = '#2b2d42';

function svg(width: number, height: number, body: string, defs = ''): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(width)} ${String(height)}"><defs>${defs}</defs>${body}</svg>`;
}

/** Small deterministic generator so the decoration is the same on every visit. */
function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** A wavy ridge across the full width whose two ends meet (seamless tiling). */
function ridge(base: number, amplitude: number, waves: number, fill: string, phase = 0): string {
  const points: string[] = [];
  for (let x = 0; x <= W; x += 20) {
    const y =
      base -
      Math.sin((x / W) * Math.PI * 2 * waves + phase) * amplitude -
      Math.sin((x / W) * Math.PI * 2 * waves * 2 + phase) * amplitude * 0.3;
    points.push(`${String(x)},${y.toFixed(1)}`);
  }
  return `<path d="M0 ${String(H)} L${points.join(' L')} L${String(W)} ${String(H)}Z" fill="${fill}"/>`;
}

function cloud(x: number, y: number, s: number, opacity = 1): string {
  return `<g transform="translate(${String(x)} ${String(y)}) scale(${String(s)})" opacity="${String(opacity)}">
    <ellipse cx="0" cy="10" rx="70" ry="26" fill="#fff"/><circle cx="-26" cy="0" r="30" fill="#fff"/><circle cx="16" cy="-10" r="38" fill="#fff"/><circle cx="48" cy="6" r="24" fill="#fff"/>
    <ellipse cx="0" cy="26" rx="64" ry="10" fill="#dbe9ff" opacity=".7"/></g>`;
}

function roundTree(x: number, base: number, s: number, leaf: string, dark: string): string {
  return `<g transform="translate(${String(x)} ${String(base)}) scale(${String(s)})">
    <rect x="-9" y="-70" width="18" height="70" rx="6" fill="#8d5a3b" stroke="${INK}" stroke-width="3"/>
    <circle cx="0" cy="-104" r="48" fill="${leaf}" stroke="${INK}" stroke-width="3"/>
    <circle cx="-34" cy="-80" r="30" fill="${dark}" stroke="${INK}" stroke-width="3"/><circle cx="34" cy="-80" r="30" fill="${dark}" stroke="${INK}" stroke-width="3"/>
    <circle cx="-14" cy="-122" r="12" fill="#fff" opacity=".25"/></g>`;
}

function house(x: number, base: number, s: number, wall: string, roof: string): string {
  return `<g transform="translate(${String(x)} ${String(base)}) scale(${String(s)})">
    <rect x="-60" y="-100" width="120" height="100" fill="${wall}" stroke="${INK}" stroke-width="3"/>
    <path d="M-74 -96 0 -160 74 -96Z" fill="${roof}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <rect x="-16" y="-56" width="32" height="56" rx="4" fill="#a0522d" stroke="${INK}" stroke-width="3"/>
    <rect x="-48" y="-80" width="24" height="24" fill="#a5d8ff" stroke="${INK}" stroke-width="3"/><rect x="24" y="-80" width="24" height="24" fill="#a5d8ff" stroke="${INK}" stroke-width="3"/></g>`;
}

// ───────────────────────────── skies ─────────────────────────────

const SKIES: Record<WorldId, () => string> = {
  garden: () =>
    svg(
      W,
      H,
      `<rect width="${String(W)}" height="${String(H)}" fill="url(#g)"/>
      <circle cx="1040" cy="130" r="70" fill="#fff3bf" opacity=".6"/><circle cx="1040" cy="130" r="50" fill="#ffe066"/>
      ${cloud(220, 120, 1)}${cloud(640, 80, 0.7, 0.9)}${cloud(880, 210, 0.55, 0.8)}`,
      `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#74c0fc"/><stop offset=".65" stop-color="#c5f0ff"/><stop offset="1" stop-color="#fff9db"/></linearGradient>`,
    ),
  school: () =>
    svg(
      W,
      H,
      `<rect width="${String(W)}" height="${String(H)}" fill="url(#g)"/>
      <circle cx="210" cy="140" r="56" fill="#fff3bf"/>
      ${cloud(520, 110, 0.9, 0.95)}${cloud(1000, 160, 0.75, 0.9)}${cloud(1200, 70, 0.5, 0.8)}`,
      `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb8a8"/><stop offset=".5" stop-color="#ffd8a8"/><stop offset="1" stop-color="#fff4e6"/></linearGradient>`,
    ),
  space: () => {
    const r = seeded(7);
    const stars = Array.from({ length: 140 }, () => {
      const x = r() * W;
      const y = r() * H;
      const s = 0.6 + r() * 2.2;
      return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(1)}" fill="#fff" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`;
    }).join('');
    return svg(
      W,
      H,
      `<rect width="${String(W)}" height="${String(H)}" fill="url(#g)"/>
      <ellipse cx="380" cy="260" rx="340" ry="140" fill="#9c36b5" opacity=".22"/><ellipse cx="900" cy="180" rx="260" ry="110" fill="#1c7ed6" opacity=".2"/>
      ${stars}`,
      `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1033"/><stop offset=".6" stop-color="#25195e"/><stop offset="1" stop-color="#4c2a85"/></linearGradient>`,
    );
  },
};

// ───────────────────────────── far layers ─────────────────────────────

const FAR: Record<WorldId, () => string> = {
  garden: () =>
    svg(
      W,
      H,
      `${ridge(470, 50, 2, '#b2f2bb')}${ridge(520, 30, 3, '#8ce99a', 1.3)}
      ${house(300, 520, 0.55, '#fff0f6', '#f783ac')}${house(930, 515, 0.5, '#e7f5ff', '#4dabf7')}`,
    ),
  school: () => {
    const city = [
      [40, 150, '#ffc9c9'],
      [140, 210, '#ffd8a8'],
      [250, 130, '#d0bfff'],
      [360, 240, '#a5d8ff'],
      [480, 170, '#ffc9c9'],
      [600, 220, '#b2f2bb'],
      [720, 140, '#ffd8a8'],
      [830, 260, '#d0bfff'],
      [960, 180, '#a5d8ff'],
      [1080, 230, '#ffc9c9'],
      [1190, 160, '#ffd8a8'],
    ] as const;
    const blocks = city
      .map(([x, h, c]) => {
        const windows = Array.from(
          { length: Math.floor(h / 40) },
          (_, i) =>
            `<rect x="${String(x + 18)}" y="${String(560 - h + 20 + i * 40)}" width="18" height="16" fill="#fff" opacity=".7"/><rect x="${String(x + 52)}" y="${String(560 - h + 20 + i * 40)}" width="18" height="16" fill="#fff" opacity=".7"/>`,
        ).join('');
        return `<rect x="${String(x)}" y="${String(560 - h)}" width="88" height="${String(h + 160)}" rx="6" fill="${c}" opacity=".9"/>${windows}`;
      })
      .join('');
    return svg(W, H, `${blocks}${ridge(600, 12, 2, '#ffe8cc')}`);
  },
  space: () =>
    svg(
      W,
      H,
      `<circle cx="1000" cy="200" r="110" fill="url(#p)"/><ellipse cx="1000" cy="210" rx="190" ry="26" fill="none" stroke="#ffd8a8" stroke-width="10" opacity=".8" transform="rotate(-12 1000 210)"/>
      <circle cx="260" cy="150" r="46" fill="#63e6be" opacity=".9"/><circle cx="246" cy="140" r="10" fill="#38d9a9"/><circle cx="276" cy="166" r="7" fill="#38d9a9"/>
      <circle cx="620" cy="90" r="18" fill="#ff8787" opacity=".85"/>
      ${ridge(560, 40, 2, '#3b2a7a')}`,
      `<radialGradient id="p" cx=".35" cy=".35"><stop offset="0" stop-color="#ffa8a8"/><stop offset="1" stop-color="#e64980"/></radialGradient>`,
    ),
};

// ───────────────────────────── mid layers ─────────────────────────────

const MID: Record<WorldId, () => string> = {
  garden: () => {
    const fence = Array.from(
      { length: 32 },
      (_, i) =>
        `<rect x="${String(i * 40 + 8)}" y="560" width="22" height="70" rx="8" fill="#fff4e6" stroke="${INK}" stroke-width="2.5"/>`,
    ).join('');
    return svg(
      W,
      H,
      `${ridge(600, 20, 4, '#69db7c', 0.6)}
      <rect x="0" y="582" width="${String(W)}" height="12" fill="#fff4e6" stroke="${INK}" stroke-width="2.5"/>${fence}
      ${roundTree(120, 620, 1, '#51cf66', '#40c057')}${roundTree(560, 620, 0.85, '#94d82d', '#74b816')}${roundTree(1000, 620, 1.1, '#51cf66', '#40c057')}`,
    );
  },
  school: () =>
    svg(
      W,
      H,
      `<g transform="translate(360 640)">
        <rect x="-250" y="-260" width="500" height="260" fill="#ffe066" stroke="${INK}" stroke-width="4"/>
        <path d="M-280 -250 0 -360 280 -250Z" fill="#fa5252" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="0" cy="-292" r="30" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M0 -310 V-292 H14" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>
        ${[-200, -120, 60, 140].map((x) => `<rect x="${String(x)}" y="-220" width="60" height="60" fill="#a5d8ff" stroke="${INK}" stroke-width="4"/><path d="M${String(x + 30)} -220 V-160 M${String(x)} -190 H${String(x + 60)}" stroke="${INK}" stroke-width="3"/>`).join('')}
        ${[-200, -120, 60, 140].map((x) => `<rect x="${String(x)}" y="-120" width="60" height="50" fill="#a5d8ff" stroke="${INK}" stroke-width="4"/>`).join('')}
        <rect x="-36" y="-130" width="72" height="130" rx="8" fill="#a0522d" stroke="${INK}" stroke-width="4"/>
        <path d="M0 -360 V-420" stroke="${INK}" stroke-width="5"/><path d="M0 -420 H56 V-386 H0" fill="#40c057" stroke="${INK}" stroke-width="4"/>
      </g>
      ${roundTree(820, 640, 0.9, '#69db7c', '#51cf66')}${roundTree(1120, 640, 0.75, '#69db7c', '#51cf66')}
      <g transform="translate(960 640)"><rect x="-70" y="-46" width="140" height="12" rx="4" fill="#e8590c" stroke="${INK}" stroke-width="3"/><rect x="-70" y="-26" width="140" height="12" rx="4" fill="#e8590c" stroke="${INK}" stroke-width="3"/><path d="M-56 -14 V0 M56 -14 V0" stroke="${INK}" stroke-width="5"/></g>`,
    ),
  space: () => {
    const r = seeded(21);
    const rocks = Array.from({ length: 9 }, (_, i) => {
      const x = 60 + i * 140 + r() * 40;
      const h = 60 + r() * 90;
      return `<path d="M${(x - 50).toFixed(0)} 640 L${(x - 20).toFixed(0)} ${(640 - h).toFixed(0)} L${(x + 18).toFixed(0)} ${(640 - h * 0.8).toFixed(0)} L${(x + 50).toFixed(0)} 640Z" fill="#5f3dc4" stroke="#1b1446" stroke-width="3"/>`;
    }).join('');
    return svg(
      W,
      H,
      `${rocks}
      <g transform="translate(980 640)"><rect x="-8" y="-150" width="16" height="150" fill="#adb5bd" stroke="${INK}" stroke-width="3"/><path d="M-60 -170 Q0 -110 60 -170" fill="#dee2e6" stroke="${INK}" stroke-width="3"/><circle cx="0" cy="-150" r="8" fill="#ff8787"/></g>
      <g transform="translate(300 640)"><path d="M-70 0 Q-70 -110 0 -110 Q70 -110 70 0Z" fill="#748ffc" opacity=".55" stroke="#bac8ff" stroke-width="4"/><rect x="-80" y="-10" width="160" height="14" rx="6" fill="#4263eb"/></g>`,
    );
  },
};

// ───────────────────────────── ground & platforms ─────────────────────────────

const GROUND: Record<WorldId, () => string> = {
  garden: () =>
    svg(
      256,
      96,
      `<rect width="256" height="96" fill="#a9744f"/><rect y="0" width="256" height="22" fill="#69db7c"/>
      <path d="M0 22 Q16 32 32 22 T64 22 T96 22 T128 22 T160 22 T192 22 T224 22 T256 22 V30 H0Z" fill="#40c057"/>
      <circle cx="40" cy="60" r="6" fill="#8d5a3b"/><circle cx="150" cy="74" r="8" fill="#8d5a3b"/><circle cx="210" cy="52" r="4" fill="#c08457"/><circle cx="96" cy="84" r="4" fill="#c08457"/>`,
    ),
  school: () =>
    svg(
      256,
      96,
      `<rect width="256" height="96" fill="#ced4da"/><rect width="256" height="16" fill="#ff922b"/><rect y="16" width="256" height="6" fill="#e8590c"/>
      <path d="M0 58 H256 M64 22 V58 M192 22 V58 M0 96 M128 58 V96" stroke="#adb5bd" stroke-width="3"/>`,
    ),
  space: () =>
    svg(
      256,
      96,
      `<rect width="256" height="96" fill="#7048e8"/><rect width="256" height="14" fill="#b197fc"/>
      <ellipse cx="60" cy="50" rx="26" ry="9" fill="#5f3dc4"/><ellipse cx="190" cy="70" rx="18" ry="7" fill="#5f3dc4"/><ellipse cx="130" cy="34" rx="10" ry="4" fill="#5f3dc4"/>`,
    ),
};

const PLATFORM: Record<WorldId, () => string> = {
  garden: () =>
    svg(
      192,
      48,
      `<rect x="2" y="8" width="188" height="36" rx="16" fill="#a9744f" stroke="${INK}" stroke-width="3"/>
      <rect x="2" y="4" width="188" height="18" rx="9" fill="#69db7c" stroke="${INK}" stroke-width="3"/>
      <circle cx="40" cy="32" r="4" fill="#8d5a3b"/><circle cx="120" cy="34" r="5" fill="#8d5a3b"/><circle cx="160" cy="30" r="3" fill="#8d5a3b"/>`,
    ),
  school: () =>
    svg(
      192,
      48,
      `<rect x="2" y="6" width="188" height="34" rx="8" fill="#fff4e6" stroke="${INK}" stroke-width="3"/>
      ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${String(28 + i * 24)}" y="10" width="14" height="26" rx="2" fill="${['#ff6b6b', '#4dabf7', '#ffd43b', '#51cf66', '#cc5de8', '#ff922b'][i] ?? '#fff'}" stroke="${INK}" stroke-width="2"/>`).join('')}
      <rect x="2" y="36" width="188" height="10" rx="5" fill="#a0522d" stroke="${INK}" stroke-width="3"/>`,
    ),
  space: () =>
    svg(
      192,
      48,
      `<rect x="2" y="8" width="188" height="30" rx="14" fill="#adb5bd" stroke="#1b1446" stroke-width="3"/>
      <rect x="2" y="6" width="188" height="10" rx="5" fill="#e9ecef" stroke="#1b1446" stroke-width="3"/>
      ${[0, 1, 2, 3].map((i) => `<circle cx="${String(46 + i * 34)}" cy="28" r="5" fill="#63e6be"/>`).join('')}
      <path d="M70 38 L80 46 H112 L122 38" fill="#495057"/>`,
    ),
};

// ───────────────────────────── props ─────────────────────────────

export interface PropArt {
  key: string;
  svg: string;
  width: number;
  height: number;
}

function prop(key: string, width: number, height: number, body: string): PropArt {
  return { key, width, height, svg: svg(width, height, body) };
}

const PROPS: Record<WorldId, () => PropArt[]> = {
  garden: () => [
    prop(
      'tree',
      220,
      260,
      `<g transform="translate(110 258)">${roundTree(0, 0, 1.5, '#51cf66', '#40c057').replace(/translate\(0 0\) /, '')}</g>`,
    ),
    prop(
      'bush',
      160,
      90,
      `<circle cx="50" cy="56" r="34" fill="#40c057" stroke="${INK}" stroke-width="3"/><circle cx="104" cy="54" r="38" fill="#51cf66" stroke="${INK}" stroke-width="3"/>
      <circle cx="56" cy="40" r="6" fill="#ff8787"/><circle cx="110" cy="34" r="6" fill="#ffd43b"/><circle cx="90" cy="64" r="6" fill="#f783ac"/><rect x="10" y="84" width="140" height="6" fill="#40c057"/>`,
    ),
    prop(
      'bench',
      170,
      90,
      `<rect x="10" y="22" width="150" height="14" rx="5" fill="#e8590c" stroke="${INK}" stroke-width="3"/><rect x="10" y="46" width="150" height="14" rx="5" fill="#e8590c" stroke="${INK}" stroke-width="3"/>
      <path d="M26 60 V88 M144 60 V88" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`,
    ),
    prop(
      'lamp',
      60,
      220,
      `<rect x="26" y="40" width="8" height="178" fill="#495057" stroke="${INK}" stroke-width="2"/><path d="M10 40 H50 L42 8 H18Z" fill="#ffe066" stroke="${INK}" stroke-width="3"/><rect x="16" y="212" width="28" height="8" rx="3" fill="#495057"/>`,
    ),
    prop(
      'flowers',
      140,
      70,
      Array.from(
        { length: 5 },
        (_, i) =>
          `<path d="M${String(16 + i * 27)} 70 V${String(36 + (i % 2) * 10)}" stroke="#2f9e44" stroke-width="4"/><circle cx="${String(16 + i * 27)}" cy="${String(30 + (i % 2) * 10)}" r="11" fill="${['#f783ac', '#ffd43b', '#ff8787', '#b197fc', '#ffa94d'][i] ?? '#fff'}" stroke="${INK}" stroke-width="2.5"/><circle cx="${String(16 + i * 27)}" cy="${String(30 + (i % 2) * 10)}" r="4" fill="#fff3bf"/>`,
      ).join(''),
    ),
    prop(
      'mailbox',
      70,
      130,
      `<rect x="31" y="50" width="8" height="80" fill="#8d5a3b"/><rect x="6" y="12" width="58" height="44" rx="20" fill="#4dabf7" stroke="${INK}" stroke-width="3"/><rect x="50" y="2" width="5" height="26" fill="#fa5252"/><rect x="50" y="2" width="16" height="10" fill="#fa5252"/>`,
    ),
  ],
  school: () => [
    prop(
      'shelf',
      170,
      200,
      `<rect x="6" y="6" width="158" height="190" rx="6" fill="#a0522d" stroke="${INK}" stroke-width="3"/>
      ${[0, 1, 2].map((row) => `<rect x="16" y="${String(16 + row * 60)}" width="138" height="50" fill="#ffe8cc"/>${Array.from({ length: 7 }, (_, i) => `<rect x="${String(20 + i * 19)}" y="${String(16 + row * 60 + ((i + row) % 3) * 6)}" width="15" height="${String(50 - ((i + row) % 3) * 6)}" fill="${['#ff6b6b', '#4dabf7', '#ffd43b', '#51cf66', '#cc5de8', '#ff922b', '#20c997'][(i + row) % 7] ?? '#fff'}" stroke="${INK}" stroke-width="2"/>`).join('')}`).join('')}`,
    ),
    prop(
      'globe',
      110,
      160,
      `<circle cx="55" cy="60" r="44" fill="#4dabf7" stroke="${INK}" stroke-width="3"/><path d="M30 40 Q44 30 52 44 Q60 60 44 70 Q30 64 30 40Z M64 70 Q82 60 88 76 Q76 92 66 84Z" fill="#69db7c"/>
      <path d="M8 60 A47 47 0 0 0 102 60" fill="none" stroke="#fab005" stroke-width="5"/><path d="M55 108 V140 M30 156 H80" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`,
    ),
    prop(
      'board',
      220,
      170,
      `<rect x="10" y="10" width="200" height="120" rx="6" fill="#2b8a3e" stroke="#8d5a3b" stroke-width="10"/>
      <text x="110" y="86" font-family="Cairo Variable, Cairo, sans-serif" font-size="46" font-weight="800" fill="#fff" text-anchor="middle" direction="rtl">أ ب ت</text>
      <path d="M50 130 36 168 M170 130 184 168" stroke="#8d5a3b" stroke-width="8" stroke-linecap="round"/>`,
    ),
    prop(
      'desk',
      170,
      110,
      `<rect x="6" y="20" width="158" height="16" rx="5" fill="#ffa94d" stroke="${INK}" stroke-width="3"/><path d="M22 36 V108 M148 36 V108" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
      <rect x="40" y="2" width="40" height="18" rx="3" fill="#4dabf7" stroke="${INK}" stroke-width="2.5"/><rect x="100" y="8" width="8" height="12" fill="#ffd43b" stroke="${INK}" stroke-width="2"/>`,
    ),
    prop(
      'lockers',
      190,
      210,
      [0, 1, 2]
        .map(
          (i) =>
            `<rect x="${String(6 + i * 60)}" y="6" width="58" height="200" rx="4" fill="${['#74c0fc', '#ffa8a8', '#b2f2bb'][i] ?? '#fff'}" stroke="${INK}" stroke-width="3"/><path d="M${String(18 + i * 60)} 26 h34 M${String(18 + i * 60)} 36 h34 M${String(18 + i * 60)} 46 h34" stroke="${INK}" stroke-width="2.5"/><circle cx="${String(52 + i * 60)}" cy="110" r="5" fill="${INK}"/>`,
        )
        .join(''),
    ),
    prop(
      'pencils',
      90,
      120,
      `<rect x="16" y="60" width="58" height="58" rx="8" fill="#e64980" stroke="${INK}" stroke-width="3"/>${[0, 1, 2].map((i) => `<rect x="${String(24 + i * 16)}" y="${String(8 + i * 8)}" width="11" height="56" fill="${['#ffd43b', '#4dabf7', '#51cf66'][i] ?? '#fff'}" stroke="${INK}" stroke-width="2"/><path d="M${String(24 + i * 16)} ${String(8 + i * 8)} l5.5 -10 l5.5 10Z" fill="#f4d4a8" stroke="${INK}" stroke-width="2"/>`).join('')}`,
    ),
  ],
  space: () => [
    prop(
      'rocketpad',
      180,
      280,
      `<path d="M90 10 C130 50 136 140 122 210 H58 C44 140 50 50 90 10Z" fill="#f1f3f5" stroke="${INK}" stroke-width="4"/>
      <path d="M90 10 C108 26 118 48 122 64 H58 C62 48 72 26 90 10Z" fill="#fa5252" stroke="${INK}" stroke-width="4"/>
      <circle cx="90" cy="110" r="22" fill="#74c0fc" stroke="${INK}" stroke-width="4"/><path d="M58 160 24 220 58 214Z M122 160 156 220 122 214Z" fill="#fa5252" stroke="${INK}" stroke-width="4"/>
      <rect x="20" y="246" width="140" height="30" rx="8" fill="#495057" stroke="${INK}" stroke-width="3"/><path d="M70 210 H110 L104 246 H76Z" fill="#868e96" stroke="${INK}" stroke-width="3"/>`,
    ),
    prop(
      'dish',
      150,
      170,
      `<path d="M20 40 Q75 140 130 40Z" fill="#dee2e6" stroke="${INK}" stroke-width="3"/><path d="M75 90 L100 20" stroke="${INK}" stroke-width="4"/><circle cx="100" cy="18" r="8" fill="#ff8787" stroke="${INK}" stroke-width="3"/>
      <rect x="66" y="96" width="18" height="60" fill="#868e96" stroke="${INK}" stroke-width="3"/><rect x="40" y="152" width="70" height="14" rx="5" fill="#495057"/>`,
    ),
    prop(
      'crystals',
      140,
      110,
      `<path d="M20 108 34 40 52 108Z" fill="#63e6be" stroke="#087f5b" stroke-width="3"/><path d="M46 108 70 14 94 108Z" fill="#91a7ff" stroke="#3b5bdb" stroke-width="3"/><path d="M88 108 106 52 124 108Z" fill="#faa2c1" stroke="#c2255c" stroke-width="3"/>
      <path d="M64 40 70 22 74 44Z" fill="#fff" opacity=".6"/>`,
    ),
    prop(
      'flag',
      90,
      170,
      `<rect x="18" y="10" width="7" height="158" fill="#dee2e6" stroke="${INK}" stroke-width="2"/><path d="M25 14 H84 V54 H25Z" fill="#ffd43b" stroke="${INK}" stroke-width="3"/><path d="M44 34 l6 -12 6 12 -12 -8 h12Z" fill="#fa5252"/>`,
    ),
    prop(
      'robot',
      110,
      150,
      `<rect x="20" y="50" width="70" height="66" rx="14" fill="#adb5bd" stroke="${INK}" stroke-width="3"/><rect x="30" y="10" width="50" height="40" rx="12" fill="#dee2e6" stroke="${INK}" stroke-width="3"/>
      <circle cx="46" cy="30" r="6" fill="#63e6be"/><circle cx="64" cy="30" r="6" fill="#63e6be"/><path d="M55 10 V0" stroke="${INK}" stroke-width="3"/><circle cx="55" cy="0" r="4" fill="#ff8787"/>
      <rect x="34" y="116" width="14" height="30" rx="5" fill="#868e96" stroke="${INK}" stroke-width="3"/><rect x="62" y="116" width="14" height="30" rx="5" fill="#868e96" stroke="${INK}" stroke-width="3"/><rect x="40" y="66" width="30" height="20" rx="4" fill="#4c6ef5"/>`,
    ),
  ],
};

export interface WorldArt {
  sky: string;
  far: string;
  mid: string;
  ground: string;
  platform: string;
  props: PropArt[];
}

export function worldArt(world: WorldId): WorldArt {
  return {
    sky: SKIES[world](),
    far: FAR[world](),
    mid: MID[world](),
    ground: GROUND[world](),
    platform: PLATFORM[world](),
    props: PROPS[world](),
  };
}

/** Decorative prop placement in the world (x positions; props stand on the ground). */
export const PROP_LAYOUT: Record<WorldId, readonly { key: string; x: number; behind: boolean }[]> =
  {
    garden: [
      { key: 'tree', x: 3200, behind: true },
      { key: 'flowers', x: 2960, behind: false },
      { key: 'bench', x: 2620, behind: true },
      { key: 'lamp', x: 2300, behind: true },
      { key: 'bush', x: 1960, behind: true },
      { key: 'mailbox', x: 1580, behind: true },
      { key: 'tree', x: 1240, behind: true },
      { key: 'flowers', x: 1060, behind: false },
      { key: 'bush', x: 760, behind: true },
      { key: 'flowers', x: 60, behind: false },
    ],
    school: [
      { key: 'lockers', x: 3180, behind: true },
      { key: 'desk', x: 2880, behind: true },
      { key: 'globe', x: 2560, behind: true },
      { key: 'shelf', x: 2240, behind: true },
      { key: 'board', x: 1900, behind: true },
      { key: 'pencils', x: 1620, behind: false },
      { key: 'shelf', x: 1300, behind: true },
      { key: 'desk', x: 1000, behind: true },
      { key: 'globe', x: 780, behind: true },
    ],
    space: [
      { key: 'rocketpad', x: 3170, behind: true },
      { key: 'crystals', x: 2860, behind: false },
      { key: 'dish', x: 2520, behind: true },
      { key: 'robot', x: 2200, behind: true },
      { key: 'flag', x: 1880, behind: true },
      { key: 'crystals', x: 1580, behind: false },
      { key: 'dish', x: 1240, behind: true },
      { key: 'robot', x: 900, behind: true },
      { key: 'crystals', x: 80, behind: false },
    ],
  };
