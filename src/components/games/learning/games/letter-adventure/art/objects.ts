/** Original in-world objects (SVG): letter bubble, doors, sign, hint arrow, particles. */

const INK = '#2b2d42';

function svg(width: number, height: number, body: string, defs = ''): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(width)} ${String(height)}"><defs>${defs}</defs>${body}</svg>`;
}

export interface ObjectArt {
  key: string;
  svg: string;
  width: number;
  height: number;
}

export const OBJECTS: readonly ObjectArt[] = [
  {
    key: 'bubble',
    width: 128,
    height: 128,
    svg: svg(
      128,
      128,
      `<circle cx="64" cy="64" r="58" fill="url(#halo)"/>
      <circle cx="64" cy="64" r="48" fill="url(#b)" stroke="#fff" stroke-width="5"/>
      <circle cx="64" cy="64" r="48" fill="none" stroke="#f59f00" stroke-width="3" opacity=".7"/>
      <ellipse cx="46" cy="40" rx="14" ry="8" fill="#fff" opacity=".85" transform="rotate(-30 46 40)"/>`,
      `<radialGradient id="b" cx=".4" cy=".35"><stop offset="0" stop-color="#fffbe6"/><stop offset=".7" stop-color="#fff3bf"/><stop offset="1" stop-color="#ffe066"/></radialGradient>
       <radialGradient id="halo"><stop offset=".7" stop-color="#fff3bf" stop-opacity=".9"/><stop offset="1" stop-color="#fff3bf" stop-opacity="0"/></radialGradient>`,
    ),
  },
  {
    key: 'door-closed',
    width: 170,
    height: 240,
    svg: svg(
      170,
      240,
      `<path d="M10 236 V86 A75 75 0 0 1 160 86 V236Z" fill="#868e96" stroke="${INK}" stroke-width="4"/>
      ${[30, 60, 90, 120, 150].map((y) => `<path d="M10 ${String(y + 76)} H22 M148 ${String(y + 76)} H160" stroke="#495057" stroke-width="3"/>`).join('')}
      <path d="M28 236 V92 A57 57 0 0 1 142 92 V236Z" fill="#c46a3c" stroke="${INK}" stroke-width="4"/>
      <path d="M85 40 V236" stroke="${INK}" stroke-width="3"/>
      ${[110, 150, 190].map((y) => `<path d="M34 ${String(y)} H136" stroke="#a0522d" stroke-width="4"/>`).join('')}
      <circle cx="104" cy="160" r="6" fill="#ffd43b" stroke="${INK}" stroke-width="3"/><circle cx="66" cy="160" r="6" fill="#ffd43b" stroke="${INK}" stroke-width="3"/>`,
    ),
  },
  {
    key: 'door-open',
    width: 170,
    height: 240,
    svg: svg(
      170,
      240,
      `<path d="M10 236 V86 A75 75 0 0 1 160 86 V236Z" fill="#868e96" stroke="${INK}" stroke-width="4"/>
      <path d="M28 236 V92 A57 57 0 0 1 142 92 V236Z" fill="url(#light)" stroke="${INK}" stroke-width="4"/>
      <path d="M28 236 V96 L48 108 V236Z" fill="#a0522d" stroke="${INK}" stroke-width="3"/><path d="M142 236 V96 L122 108 V236Z" fill="#a0522d" stroke="${INK}" stroke-width="3"/>
      <circle cx="85" cy="120" r="10" fill="#fff" opacity=".9"/>`,
      `<radialGradient id="light" cx=".5" cy=".55" r=".7"><stop offset="0" stop-color="#fffbe6"/><stop offset=".5" stop-color="#ffe066"/><stop offset="1" stop-color="#fab005"/></radialGradient>`,
    ),
  },
  {
    key: 'lock',
    width: 64,
    height: 72,
    svg: svg(
      64,
      72,
      `<path d="M18 32 V22 A14 14 0 0 1 46 22 V32" fill="none" stroke="${INK}" stroke-width="7"/><path d="M18 32 V22 A14 14 0 0 1 46 22 V32" fill="none" stroke="#adb5bd" stroke-width="3"/>
      <rect x="8" y="30" width="48" height="38" rx="9" fill="#fcc419" stroke="${INK}" stroke-width="4"/><circle cx="32" cy="46" r="5" fill="${INK}"/><rect x="30" y="48" width="4" height="10" rx="2" fill="${INK}"/>`,
    ),
  },
  {
    key: 'sign',
    width: 220,
    height: 120,
    svg: svg(
      220,
      120,
      `<path d="M100 70 V118 M120 70 V118" stroke="#8d5a3b" stroke-width="10"/>
      <rect x="6" y="6" width="208" height="70" rx="14" fill="#fff4e6" stroke="${INK}" stroke-width="4"/><rect x="14" y="14" width="192" height="54" rx="9" fill="none" stroke="#ffa94d" stroke-width="3"/>`,
    ),
  },
  {
    key: 'arrow',
    width: 80,
    height: 90,
    svg: svg(
      80,
      90,
      `<path d="M24 4 H56 V46 H76 L40 86 L4 46 H24Z" fill="#ffd43b" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`,
    ),
  },
  {
    key: 'spark',
    width: 32,
    height: 32,
    svg: svg(32, 32, `<path d="M16 0 20 12 32 16 20 20 16 32 12 20 0 16 12 12Z" fill="#fff" />`),
  },
  {
    key: 'dot',
    width: 24,
    height: 24,
    svg: svg(24, 24, `<circle cx="12" cy="12" r="11" fill="#fff"/>`),
  },
  {
    key: 'petal',
    width: 24,
    height: 16,
    svg: svg(24, 16, `<ellipse cx="12" cy="8" rx="11" ry="6" fill="#fff"/>`),
  },
];
