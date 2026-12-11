/**
 * The player character: an original young explorer with a cap and a backpack, drawn as a
 * 10-frame sprite sheet (128 × 160 per frame, facing right):
 * 0–1 idle (breathing / blink), 2–7 walk cycle, 8 jump, 9 fall.
 */

export const HERO_FRAME = { width: 128, height: 160 } as const;
export const HERO_FRAMES = {
  idle: [0, 1],
  walk: [2, 3, 4, 5, 6, 7],
  jump: 8,
  fall: 9,
} as const;
export const HERO_FRAME_COUNT = 10;

interface Pose {
  /** Leg angles (degrees, around the hip): front, back. */
  front: number;
  back: number;
  /** Arm angles around the shoulder: front, back. */
  armFront: number;
  armBack: number;
  /** Vertical body offset. */
  bob: number;
  blink: boolean;
  /** Knee bend for jump/fall (shortens the legs a little). */
  tuck: number;
  mouth: 'smile' | 'open';
}

const SKIN = '#f5c99b';
const HAIR = '#4a2f23';
const HOODIE = '#ff8c42';
const HOODIE_DARK = '#e8692a';
const PANTS = '#3b5bdb';
const PANTS_DARK = '#2f4ac0';
const SHOE = '#ff5d73';
const CAP = '#ffd43b';
const PACK = '#1fb5a3';
const INK = '#2b2d42';

function leg(angle: number, color: string, tuck: number): string {
  const length = 30 - tuck;
  return `<g transform="rotate(${String(angle)} 64 112)">
    <rect x="57" y="108" width="15" height="${String(length + 6)}" rx="7" fill="${color}" stroke="${INK}" stroke-width="2.5"/>
    <path d="M54 ${String(112 + length)} h22 a7 7 0 0 1 0 12 h-22 a4 4 0 0 1 -4 -4 v-4 a4 4 0 0 1 4 -4Z" fill="${SHOE}" stroke="${INK}" stroke-width="2.5"/>
    <rect x="52" y="${String(120 + length)}" width="26" height="4" rx="2" fill="#fff"/>
  </g>`;
}

function arm(angle: number, color: string): string {
  return `<g transform="rotate(${String(angle)} 64 80)">
    <rect x="58" y="76" width="13" height="30" rx="6.5" fill="${color}" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="64.5" cy="108" r="7" fill="${SKIN}" stroke="${INK}" stroke-width="2.5"/>
  </g>`;
}

function head(blink: boolean, mouth: Pose['mouth']): string {
  const eye = blink
    ? `<path d="M73 47 h9" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`
    : `<ellipse cx="77" cy="46" rx="4.2" ry="5.4" fill="${INK}"/><circle cx="78.5" cy="44" r="1.6" fill="#fff"/>`;
  const smile =
    mouth === 'open'
      ? `<path d="M72 58 q6 8 12 0 z" fill="#c2255c" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`
      : `<path d="M72 58 q6 6 12 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
  return `<g>
    <circle cx="64" cy="48" r="27" fill="${SKIN}" stroke="${INK}" stroke-width="3"/>
    <path d="M38 46 Q38 22 64 20 Q84 20 90 36 Q78 30 70 36 Q60 28 52 38 Q44 36 42 50Z" fill="${HAIR}"/>
    <circle cx="50" cy="52" r="7" fill="${SKIN}" stroke="${INK}" stroke-width="2.5"/>
    <path d="M36 38 Q40 14 66 14 Q90 16 92 36Z" fill="${CAP}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M86 32 Q104 32 108 38 Q98 42 84 40Z" fill="#fab005" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="62" cy="22" r="4" fill="#ff5d73" stroke="${INK}" stroke-width="2"/>
    ${eye}
    <circle cx="83" cy="55" r="4.5" fill="#ff8fa3" opacity=".7"/>
    ${smile}
  </g>`;
}

function body(): string {
  return `<g>
    <rect x="30" y="70" width="22" height="38" rx="8" fill="${PACK}" stroke="${INK}" stroke-width="2.5"/>
    <rect x="33" y="88" width="16" height="12" rx="4" fill="#139485" stroke="${INK}" stroke-width="2"/>
    <rect x="44" y="70" width="40" height="44" rx="14" fill="${HOODIE}" stroke="${INK}" stroke-width="3"/>
    <path d="M52 98 h24 v8 a4 4 0 0 1 -4 4 h-16 a4 4 0 0 1 -4 -4z" fill="${HOODIE_DARK}"/>
    <path d="M50 72 Q50 82 58 84" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
    <rect x="44" y="104" width="40" height="10" rx="5" fill="${PANTS}" stroke="${INK}" stroke-width="2.5"/>
  </g>`;
}

function frame(pose: Pose, index: number): string {
  return `<g transform="translate(${String(index * HERO_FRAME.width)} ${String(pose.bob)})">
    ${arm(pose.armBack, HOODIE_DARK)}
    ${leg(pose.back, PANTS_DARK, pose.tuck)}
    ${body()}
    ${leg(pose.front, PANTS, pose.tuck)}
    ${head(pose.blink, pose.mouth)}
    ${arm(pose.armFront, HOODIE)}
  </g>`;
}

function poses(): Pose[] {
  const idle: Pose = {
    front: 4,
    back: -4,
    armFront: 8,
    armBack: -8,
    bob: 0,
    blink: false,
    tuck: 0,
    mouth: 'smile',
  };
  const walk = Array.from({ length: 6 }, (_, i): Pose => {
    const t = (i / 6) * Math.PI * 2;
    const swing = Math.sin(t) * 28;
    return {
      front: swing,
      back: -swing,
      armFront: -swing * 0.9,
      armBack: swing * 0.9,
      bob: -Math.abs(Math.cos(t)) * 3,
      blink: false,
      tuck: 0,
      mouth: 'smile',
    };
  });
  return [
    idle,
    { ...idle, bob: 1.5, blink: true },
    ...walk,
    {
      front: 34,
      back: -22,
      armFront: -150,
      armBack: -120,
      bob: -2,
      blink: false,
      tuck: 6,
      mouth: 'open',
    },
    {
      front: 14,
      back: -14,
      armFront: -100,
      armBack: -80,
      bob: 0,
      blink: false,
      tuck: 2,
      mouth: 'open',
    },
  ];
}

export function heroSheetSvg(): string {
  const width = HERO_FRAME.width * HERO_FRAME_COUNT;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(HERO_FRAME.height)}" viewBox="0 0 ${String(width)} ${String(HERO_FRAME.height)}">${poses()
    .map((pose, i) => frame(pose, i))
    .join('')}</svg>`;
}
