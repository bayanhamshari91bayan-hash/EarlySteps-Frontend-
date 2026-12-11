import type { ReactElement } from 'react';

/**
 * Custom flat SVG illustrations for the learning games (64×64 viewBox). Everyday objects — school
 * supplies, household items, food, vehicles, places — so games do not rely on emoji or on animals.
 * Every picture is drawn here; nothing is downloaded. Colours are illustration constants.
 */
const C = {
  ink: '#334155',
  wood: '#b7793f',
  woodDark: '#8a5a2b',
  red: '#ef4444',
  redDark: '#b91c1c',
  orange: '#fb923c',
  yellow: '#facc15',
  yellowDark: '#ca8a04',
  green: '#22c55e',
  greenDark: '#15803d',
  leaf: '#4ade80',
  blue: '#3b82f6',
  blueDark: '#1d4ed8',
  sky: '#7dd3fc',
  indigo: '#6366f1',
  violet: '#8b5cf6',
  pink: '#f472b6',
  teal: '#14b8a6',
  grey: '#94a3b8',
  light: '#e2e8f0',
  white: '#ffffff',
  cream: '#fef3c7',
  brown: '#92400e',
  purple: '#7e22ce',
} as const;

const S = {
  stroke: C.ink,
  strokeWidth: 2,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

const ART = {
  door: () => (
    <>
      <rect x="16" y="6" width="32" height="54" rx="3" fill={C.wood} {...S} />
      <rect x="21" y="12" width="22" height="18" rx="2" fill={C.woodDark} />
      <rect x="21" y="35" width="22" height="18" rx="2" fill={C.woodDark} />
      <circle cx="42" cy="34" r="2.5" fill={C.yellow} {...S} strokeWidth={1} />
    </>
  ),
  pen: () => (
    <>
      <path d="M14 50 44 14l6 6-30 36-8 2Z" fill={C.blue} {...S} />
      <path d="M44 14l4-4 6 6-4 4Z" fill={C.blueDark} {...S} />
      <path d="M14 50l-2 8 8-2Z" fill={C.ink} />
    </>
  ),
  pencil: () => (
    <>
      <path d="M12 52 42 14l8 8-30 38-10 2Z" fill={C.yellow} {...S} />
      <path d="M42 14l4-5 8 8-4 5Z" fill={C.pink} {...S} />
      <path d="M12 52l-2 10 10-2Z" fill={C.cream} {...S} />
      <path d="M10 62l3-4 1 3Z" fill={C.ink} />
    </>
  ),
  key: () => (
    <>
      <circle cx="18" cy="32" r="11" fill={C.yellow} {...S} />
      <circle cx="18" cy="32" r="4" fill={C.white} {...S} />
      <path d="M29 30h26v5h-4v6h-5v-6h-4v5h-5v-5h-8Z" fill={C.yellow} {...S} />
    </>
  ),
  clock: () => (
    <>
      <circle cx="32" cy="32" r="24" fill={C.white} {...S} strokeWidth={3} />
      <path d="M32 14v4M32 46v4M14 32h4M46 32h4" {...S} />
      <path d="M32 32V20M32 32l9 6" {...S} strokeWidth={3} />
      <circle cx="32" cy="32" r="2.5" fill={C.red} />
    </>
  ),
  book: () => (
    <>
      <path d="M10 14h20a4 4 0 0 1 4 4v36a4 4 0 0 0-4-4H10Z" fill={C.indigo} {...S} />
      <path d="M54 14H36a4 4 0 0 0-4 4v36a4 4 0 0 1 4-4h18Z" fill={C.violet} {...S} />
      <path d="M15 22h12M15 28h12M38 22h12M38 28h12" stroke={C.white} strokeWidth={2} />
    </>
  ),
  notebook: () => (
    <>
      <rect x="14" y="8" width="38" height="48" rx="4" fill={C.teal} {...S} />
      <rect x="22" y="16" width="24" height="10" rx="2" fill={C.white} />
      {[14, 22, 30, 38, 46].map((y) => (
        <circle key={y} cx="14" cy={y} r="2.5" fill={C.white} {...S} strokeWidth={1} />
      ))}
    </>
  ),
  house: () => (
    <>
      <path d="M8 30 32 10l24 20" fill="none" {...S} strokeWidth={3} />
      <path d="M14 28v28h36V28L32 13Z" fill={C.cream} {...S} />
      <path d="M8 30 32 10l24 20-4 3L32 16 12 33Z" fill={C.red} {...S} />
      <rect x="27" y="38" width="10" height="18" rx="1" fill={C.wood} {...S} />
      <rect x="17" y="34" width="7" height="7" fill={C.sky} {...S} strokeWidth={1.5} />
      <rect x="40" y="34" width="7" height="7" fill={C.sky} {...S} strokeWidth={1.5} />
    </>
  ),
  sun: () => (
    <>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
        <path
          key={angle}
          d="M32 4v8"
          transform={`rotate(${String(angle)} 32 32)`}
          stroke={C.orange}
          strokeWidth={4}
          strokeLinecap="round"
        />
      ))}
      <circle cx="32" cy="32" r="14" fill={C.yellow} {...S} />
    </>
  ),
  moon: () => <path d="M40 8a24 24 0 1 0 16 36A20 20 0 0 1 40 8Z" fill={C.yellow} {...S} />,
  star: () => (
    <path d="M32 6l7 16 17 1-13 11 4 17-15-9-15 9 4-17L8 23l17-1Z" fill={C.yellow} {...S} />
  ),
  car: () => (
    <>
      <path d="M6 42v-8l8-2 8-10h20l10 10 6 2v8Z" fill={C.red} {...S} />
      <path d="M24 24h8v8H17ZM36 24h5l7 8H36Z" fill={C.sky} {...S} strokeWidth={1.5} />
      <circle cx="18" cy="44" r="6" fill={C.ink} />
      <circle cx="46" cy="44" r="6" fill={C.ink} />
      <circle cx="18" cy="44" r="2" fill={C.light} />
      <circle cx="46" cy="44" r="2" fill={C.light} />
    </>
  ),
  bus: () => (
    <>
      <rect x="6" y="14" width="52" height="32" rx="5" fill={C.yellow} {...S} />
      {[11, 23, 35].map((x) => (
        <rect
          key={x}
          x={x}
          y="19"
          width="9"
          height="10"
          rx="1"
          fill={C.sky}
          {...S}
          strokeWidth={1.5}
        />
      ))}
      <rect x="47" y="19" width="7" height="20" rx="1" fill={C.sky} {...S} strokeWidth={1.5} />
      <circle cx="18" cy="47" r="5" fill={C.ink} />
      <circle cx="44" cy="47" r="5" fill={C.ink} />
    </>
  ),
  bicycle: () => (
    <>
      <circle cx="16" cy="42" r="10" fill="none" {...S} strokeWidth={3} />
      <circle cx="48" cy="42" r="10" fill="none" {...S} strokeWidth={3} />
      <path
        d="M16 42l10-16h16l6 16M26 26l8 16h-18M42 26l-2-6h-6M24 22h6"
        fill="none"
        stroke={C.blue}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  plane: () => (
    <>
      <path d="M6 34 52 22a6 6 0 0 1 4 8L14 42Z" fill={C.light} {...S} />
      <path d="M26 30l-6-16h6l14 12ZM28 38l-2 14h6l8-16Z" fill={C.blue} {...S} />
      <path d="M10 35 6 26h5l6 7Z" fill={C.blue} {...S} />
    </>
  ),
  boat: () => (
    <>
      <path d="M8 40h48l-8 12H16Z" fill={C.wood} {...S} />
      <path d="M32 8v32" {...S} />
      <path d="M34 10l16 26H34Z" fill={C.white} {...S} />
      <path d="M30 14 16 36h14Z" fill={C.orange} {...S} />
      <path d="M4 56q7-4 14 0t14 0 14 0 14 0" fill="none" stroke={C.blue} strokeWidth={2} />
    </>
  ),
  train: () => (
    <>
      <rect x="10" y="14" width="34" height="30" rx="4" fill={C.green} {...S} />
      <rect x="15" y="19" width="10" height="9" rx="1" fill={C.sky} {...S} strokeWidth={1.5} />
      <path d="M44 24h10v20H44Z" fill={C.greenDark} {...S} />
      <path d="M48 24V14h5v10" fill={C.ink} />
      <circle cx="20" cy="47" r="5" fill={C.ink} />
      <circle cx="38" cy="47" r="5" fill={C.ink} />
      <path d="M6 54h52" {...S} />
    </>
  ),
  rocket: () => (
    <>
      <path d="M32 4c10 8 12 22 10 36H22C20 26 22 12 32 4Z" fill={C.white} {...S} />
      <circle cx="32" cy="22" r="5" fill={C.sky} {...S} />
      <path d="M22 32 12 44l10-2ZM42 32l10 12-10-2Z" fill={C.red} {...S} />
      <path d="M26 42h12l-2 8h-8Z" fill={C.ink} />
      <path d="M28 50q4 10 8 0" fill={C.orange} />
    </>
  ),
  apple: () => (
    <>
      <path
        d="M32 18c-10-6-24 0-22 16 2 14 12 24 22 20 10 4 20-6 22-20 2-16-12-22-22-16Z"
        fill={C.red}
        {...S}
      />
      <path d="M32 18c0-6 2-10 6-12" fill="none" {...S} />
      <path d="M34 12c6-6 12-4 14-2-4 4-10 5-14 2Z" fill={C.green} {...S} strokeWidth={1.5} />
    </>
  ),
  banana: () => (
    <path
      d="M10 18c4 22 22 36 44 30 2-1 2-4 0-4-18 2-32-10-36-28-1-3-8-2-8 2Z"
      fill={C.yellow}
      {...S}
    />
  ),
  orange: () => (
    <>
      <circle cx="32" cy="36" r="20" fill={C.orange} {...S} />
      <path d="M32 16c2-4 6-6 10-4-2 4-6 5-10 4Z" fill={C.green} {...S} strokeWidth={1.5} />
      <circle cx="26" cy="30" r="2" fill={C.cream} />
    </>
  ),
  lemon: () => (
    <path
      d="M8 34c2-12 14-20 26-18 10 1 18 8 22 18-4 10-12 16-24 16S10 44 8 34Z"
      fill={C.yellow}
      {...S}
    />
  ),
  grapes: () => (
    <>
      {[
        [26, 22],
        [38, 22],
        [20, 32],
        [32, 32],
        [44, 32],
        [26, 42],
        [38, 42],
        [32, 52],
      ].map(([x, y]) => (
        <circle
          key={`${String(x)}-${String(y)}`}
          cx={x}
          cy={y}
          r="6.5"
          fill={C.purple}
          {...S}
          strokeWidth={1.5}
        />
      ))}
      <path d="M32 16V6M32 10c6-4 12-2 14 2" fill="none" {...S} />
    </>
  ),
  carrot: () => (
    <>
      <path d="M22 18 48 30 14 58c-4 2-6 0-4-4Z" fill={C.orange} {...S} />
      <path
        d="M44 24c2-8 8-14 14-14-2 6-6 12-14 14ZM44 26c8-2 14 0 16 4-6 2-12 0-16-4Z"
        fill={C.green}
        {...S}
        strokeWidth={1.5}
      />
      <path d="M22 34l6 3M18 42l5 2" {...S} strokeWidth={1.5} />
    </>
  ),
  corn: () => (
    <>
      <path d="M32 6c8 6 10 20 8 36H24C22 26 24 12 32 6Z" fill={C.yellow} {...S} />
      <path d="M28 14v26M36 14v26M25 22h14M24 30h16" stroke={C.yellowDark} strokeWidth={1.5} />
      <path
        d="M24 42c-8-6-10-14-8-22 6 6 10 14 12 22ZM40 42c8-6 10-14 8-22-6 6-10 14-12 22Z"
        fill={C.green}
        {...S}
      />
      <path d="M24 42h16l-4 16h-8Z" fill={C.green} {...S} />
    </>
  ),
  tomato: () => (
    <>
      <circle cx="32" cy="36" r="20" fill={C.red} {...S} />
      <path d="M22 18l10 6 10-6-4 8 8 2-14 2-14-2 8-2Z" fill={C.green} {...S} strokeWidth={1.5} />
    </>
  ),
  bread: () => (
    <>
      <path d="M8 34c0-14 48-14 48 0v16H8Z" fill={C.wood} {...S} />
      <path
        d="M20 28l4 6M30 26l4 6M40 28l4 6"
        stroke={C.cream}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </>
  ),
  milk: () => (
    <>
      <path d="M20 18h24v40H20Z" fill={C.white} {...S} />
      <path d="M20 18l6-10h12l6 10Z" fill={C.blue} {...S} />
      <rect x="24" y="30" width="16" height="14" rx="2" fill={C.sky} />
    </>
  ),
  egg: () => <ellipse cx="32" cy="36" rx="16" ry="21" fill={C.cream} {...S} />,
  cake: () => (
    <>
      <rect x="12" y="30" width="40" height="24" rx="3" fill={C.pink} {...S} />
      <path d="M12 38q5 5 10 0t10 0 10 0 10 0" fill="none" stroke={C.white} strokeWidth={3} />
      <path d="M32 30V18" {...S} />
      <path d="M32 18c-3-3-1-7 0-9 1 2 3 6 0 9Z" fill={C.orange} />
    </>
  ),
  cup: () => (
    <>
      <path d="M14 18h30v28a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8Z" fill={C.teal} {...S} />
      <path d="M44 24h4a7 7 0 0 1 0 14h-4" fill="none" {...S} strokeWidth={3} />
      <path
        d="M22 10q2-3 0-6M30 10q2-3 0-6"
        fill="none"
        stroke={C.grey}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </>
  ),
  plate: () => (
    <>
      <ellipse cx="32" cy="38" rx="26" ry="12" fill={C.white} {...S} />
      <ellipse cx="32" cy="37" rx="15" ry="6" fill={C.light} />
    </>
  ),
  spoon: () => (
    <>
      <ellipse cx="22" cy="20" rx="9" ry="12" transform="rotate(-40 22 20)" fill={C.grey} {...S} />
      <path d="M28 27 52 54" {...S} strokeWidth={5} />
    </>
  ),
  chair: () => (
    <>
      <path d="M18 6h8v26h-8Z" fill={C.wood} {...S} />
      <path d="M18 32h28v6H18Z" fill={C.woodDark} {...S} />
      <path d="M20 38v20M44 38v20" {...S} strokeWidth={4} />
    </>
  ),
  table: () => (
    <>
      <rect x="6" y="22" width="52" height="7" rx="2" fill={C.wood} {...S} />
      <path d="M12 29v26M52 29v26" {...S} strokeWidth={4} />
      <path d="M20 22v-8h10v8" fill={C.sky} {...S} strokeWidth={1.5} />
    </>
  ),
  bed: () => (
    <>
      <path d="M6 22v32M58 34v20" {...S} strokeWidth={4} />
      <rect x="6" y="34" width="52" height="12" rx="2" fill={C.indigo} {...S} />
      <rect x="10" y="26" width="14" height="8" rx="3" fill={C.white} {...S} />
    </>
  ),
  lamp: () => (
    <>
      <path d="M20 10h24l8 20H12Z" fill={C.yellow} {...S} />
      <path d="M32 30v20" {...S} strokeWidth={3} />
      <path d="M20 54h24" {...S} strokeWidth={4} />
    </>
  ),
  window: () => (
    <>
      <rect x="10" y="8" width="44" height="48" rx="3" fill={C.sky} {...S} strokeWidth={3} />
      <path d="M32 8v48M10 32h44" {...S} strokeWidth={3} />
      <path
        d="M14 12c6 6 8 14 6 40M50 12c-6 6-8 14-6 40"
        fill="none"
        stroke={C.pink}
        strokeWidth={3}
      />
    </>
  ),
  bag: () => (
    <>
      <path d="M22 18v-6a10 10 0 0 1 20 0v6" fill="none" {...S} strokeWidth={3} />
      <rect x="12" y="18" width="40" height="38" rx="6" fill={C.red} {...S} />
      <rect x="20" y="34" width="24" height="14" rx="3" fill={C.redDark} />
      <path d="M12 30h40" {...S} />
    </>
  ),
  ball: () => (
    <>
      <circle cx="32" cy="32" r="22" fill={C.white} {...S} />
      <path d="M32 22l8 6-3 10H27l-3-10Z" fill={C.ink} />
      <path d="M32 10v12M40 28l13-4M37 38l7 12M27 38l-7 12M24 28 11 24" {...S} strokeWidth={1.5} />
    </>
  ),
  flower: () => (
    <>
      <path d="M32 34v24M32 48c-6-6-12-6-14-2 4 4 10 4 14 2Z" fill={C.green} {...S} />
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse
          key={angle}
          cx="32"
          cy="16"
          rx="7"
          ry="10"
          transform={`rotate(${String(angle)} 32 26)`}
          fill={C.pink}
          {...S}
          strokeWidth={1.5}
        />
      ))}
      <circle cx="32" cy="26" r="6" fill={C.yellow} {...S} />
    </>
  ),
  rose: () => (
    <>
      <path d="M32 34v24M32 46c6-4 12-4 14 0-4 4-10 4-14 0Z" fill={C.green} {...S} />
      <path d="M18 20c0-10 28-10 28 0 0 10-6 16-14 16s-14-6-14-16Z" fill={C.red} {...S} />
      <path d="M26 18c4-4 10-2 10 4" fill="none" stroke={C.redDark} strokeWidth={2} />
    </>
  ),
  tree: () => (
    <>
      <rect x="27" y="36" width="10" height="22" fill={C.wood} {...S} />
      <circle cx="32" cy="24" r="18" fill={C.green} {...S} />
      <circle cx="24" cy="20" r="3" fill={C.red} />
      <circle cx="40" cy="28" r="3" fill={C.red} />
    </>
  ),
  cloud: () => (
    <path d="M14 44a10 10 0 0 1 2-20 14 14 0 0 1 26-4 11 11 0 0 1 10 24Z" fill={C.white} {...S} />
  ),
  umbrella: () => (
    <>
      <path
        d="M6 32a26 22 0 0 1 52 0q-4-4-9 0-4-4-8 0-4-4-9 0-4-4-8 0-4-4-9 0-5-4-9 0Z"
        fill={C.violet}
        {...S}
      />
      <path d="M32 32v18a5 5 0 0 1-10 0" fill="none" {...S} strokeWidth={3} />
    </>
  ),
  phone: () => (
    <>
      <rect x="18" y="6" width="28" height="52" rx="5" fill={C.ink} />
      <rect x="21" y="12" width="22" height="38" rx="2" fill={C.sky} />
      <circle cx="32" cy="54" r="2" fill={C.white} />
    </>
  ),
  gift: () => (
    <>
      <rect x="10" y="26" width="44" height="30" rx="2" fill={C.pink} {...S} />
      <rect x="8" y="18" width="48" height="10" rx="2" fill={C.violet} {...S} />
      <path d="M32 18v38" stroke={C.yellow} strokeWidth={5} />
      <path
        d="M32 18c-6-10-16-6-12 0ZM32 18c6-10 16-6 12 0Z"
        fill={C.yellow}
        {...S}
        strokeWidth={1.5}
      />
    </>
  ),
  hand: () => (
    <path
      d="M20 58c-6-6-10-14-10-20l2-4c2-2 5-1 6 2l2 6V12a3 3 0 0 1 6 0v18V8a3 3 0 0 1 6 0v22V10a3 3 0 0 1 6 0v22V16a3 3 0 0 1 6 0v26c0 8-4 16-10 16Z"
      fill={C.cream}
      {...S}
    />
  ),
  envelope: () => (
    <>
      <rect x="6" y="14" width="52" height="36" rx="3" fill={C.white} {...S} />
      <path d="M6 16l26 20 26-20" fill="none" {...S} />
    </>
  ),
  letter: () => (
    <>
      <rect x="8" y="16" width="48" height="34" rx="3" fill={C.cream} {...S} />
      <path d="M8 18l24 18 24-18" fill="none" {...S} />
      <rect x="44" y="20" width="8" height="8" fill={C.red} />
    </>
  ),
  box: () => (
    <>
      <path d="M8 22 32 12l24 10v26L32 58 8 48Z" fill={C.wood} {...S} />
      <path d="M8 22l24 10 24-10M32 32v26" fill="none" {...S} />
    </>
  ),
  tent: () => (
    <>
      <path d="M4 54 30 10h4l26 44Z" fill={C.orange} {...S} />
      <path d="M32 18 22 54h20Z" fill={C.brown} {...S} />
    </>
  ),
  bucket: () => (
    <>
      <path d="M14 22h36l-4 34H18Z" fill={C.blue} {...S} />
      <path d="M14 22c0-14 36-14 36 0" fill="none" {...S} strokeWidth={2.5} />
    </>
  ),
  brush: () => (
    <>
      <path d="M40 8l16 16-20 18-14-14Z" fill={C.wood} {...S} />
      <path d="M22 28 36 42c-4 8-12 14-24 16 2-12 6-20 10-30Z" fill={C.violet} {...S} />
    </>
  ),
  ruler: () => (
    <>
      <rect x="4" y="22" width="56" height="20" rx="2" fill={C.yellow} {...S} />
      {[10, 18, 26, 34, 42, 50].map((x, i) => (
        <path key={x} d={`M${String(x)} 22v${i % 2 === 0 ? '10' : '6'}`} {...S} strokeWidth={1.5} />
      ))}
    </>
  ),
  eraser: () => (
    <>
      <path d="M8 40 30 16h24L32 40Z" fill={C.pink} {...S} />
      <path d="M8 40h24v10H8ZM32 40l22-24v10L32 50Z" fill={C.light} {...S} />
    </>
  ),
  scissors: () => (
    <>
      <circle cx="16" cy="46" r="8" fill="none" stroke={C.red} strokeWidth={4} />
      <circle cx="40" cy="50" r="8" fill="none" stroke={C.red} strokeWidth={4} />
      <path d="M21 40 52 8M34 44 26 8" {...S} strokeWidth={3} />
    </>
  ),
  shirt: () => (
    <path
      d="M20 8 8 18l6 10 6-4v32h24V24l6 4 6-10L44 8c-2 6-8 8-12 8S22 14 20 8Z"
      fill={C.sky}
      {...S}
    />
  ),
  shoe: () => <path d="M6 44V28h14c4 6 14 10 26 10 8 0 12 4 12 8v4H6Z" fill={C.brown} {...S} />,
  hat: () => (
    <>
      <ellipse cx="32" cy="46" rx="28" ry="8" fill={C.blue} {...S} />
      <path d="M16 46c0-20 32-20 32 0Z" fill={C.blue} {...S} />
      <path d="M17 40h30" stroke={C.yellow} strokeWidth={4} />
    </>
  ),
  pillow: () => <path d="M8 18q24-8 48 0-4 14 0 28-24 8-48 0 4-14 0-28Z" fill={C.cream} {...S} />,
  tv: () => (
    <>
      <rect x="6" y="14" width="52" height="34" rx="4" fill={C.ink} />
      <rect x="11" y="19" width="42" height="24" rx="2" fill={C.sky} />
      <path d="M24 56h16M32 48v8" {...S} strokeWidth={3} />
    </>
  ),
  fridge: () => (
    <>
      <rect x="16" y="4" width="32" height="56" rx="4" fill={C.light} {...S} />
      <path d="M16 24h32M22 12v6M22 30v10" {...S} strokeWidth={2.5} />
    </>
  ),
  kettle: () => (
    <>
      <path d="M14 26c0-8 32-8 32 0l4 26H10Z" fill={C.grey} {...S} />
      <path d="M46 34l12-10-4 14" fill="none" {...S} strokeWidth={3} />
      <path d="M20 22c0-14 20-14 20 0" fill="none" {...S} strokeWidth={3} />
    </>
  ),
  drum: () => (
    <>
      <ellipse cx="32" cy="22" rx="20" ry="7" fill={C.cream} {...S} />
      <path d="M12 22v24c0 4 9 8 20 8s20-4 20-8V22" fill={C.red} {...S} />
      <path d="M14 26l8 24M26 29l6 25M40 29l-6 25M50 26l-8 24" stroke={C.yellow} strokeWidth={2} />
    </>
  ),
  fish: () => (
    <>
      <path d="M8 32c10-14 32-14 40 0-8 14-30 14-40 0Z" fill={C.orange} {...S} />
      <path d="M48 32l10-10v20Z" fill={C.orange} {...S} />
      <circle cx="20" cy="29" r="2.5" fill={C.ink} />
    </>
  ),
  frog: () => (
    <>
      <ellipse cx="32" cy="40" rx="22" ry="16" fill={C.green} {...S} />
      <circle cx="20" cy="22" r="8" fill={C.green} {...S} />
      <circle cx="44" cy="22" r="8" fill={C.green} {...S} />
      <circle cx="20" cy="22" r="3" fill={C.ink} />
      <circle cx="44" cy="22" r="3" fill={C.ink} />
      <path d="M22 44q10 6 20 0" fill="none" {...S} />
    </>
  ),
  leaf: () => (
    <>
      <path d="M10 54C10 26 30 8 56 8c0 28-18 46-46 46Z" fill={C.leaf} {...S} />
      <path d="M10 54 44 20" {...S} />
    </>
  ),
  mountain: () => (
    <>
      <path d="M2 56 24 16l14 22 8-10 16 28Z" fill={C.grey} {...S} />
      <path d="M18 27l6-11 6 10-3 3-3-3Z" fill={C.white} />
    </>
  ),
  block: () => (
    <>
      <rect x="12" y="12" width="40" height="40" rx="4" fill={C.orange} {...S} />
      <rect x="20" y="20" width="24" height="24" rx="2" fill={C.yellow} />
    </>
  ),
  coin: () => (
    <>
      <circle cx="32" cy="32" r="22" fill={C.yellow} {...S} />
      <circle cx="32" cy="32" r="15" fill="none" stroke={C.yellowDark} strokeWidth={2} />
    </>
  ),
  cart: () => (
    <>
      <path d="M4 10h10l8 30h30l6-22H18" fill="none" {...S} strokeWidth={3} />
      <path d="M18 18h40l-6 22H22Z" fill={C.sky} {...S} />
      <circle cx="26" cy="50" r="5" fill={C.ink} />
      <circle cx="48" cy="50" r="5" fill={C.ink} />
    </>
  ),
  robot: () => (
    <>
      <rect x="14" y="20" width="36" height="28" rx="6" fill={C.light} {...S} />
      <circle cx="25" cy="32" r="4" fill={C.blue} />
      <circle cx="39" cy="32" r="4" fill={C.blue} />
      <path d="M26 41h12" {...S} />
      <path d="M32 20v-8" {...S} />
      <circle cx="32" cy="10" r="3" fill={C.red} />
      <path d="M20 48v8M44 48v8" {...S} strokeWidth={4} />
    </>
  ),
  traffic: () => (
    <>
      <rect x="22" y="4" width="20" height="46" rx="5" fill={C.ink} />
      <circle cx="32" cy="14" r="5" fill={C.red} />
      <circle cx="32" cy="27" r="5" fill={C.yellow} />
      <circle cx="32" cy="40" r="5" fill={C.green} />
      <path d="M32 50v12" {...S} strokeWidth={4} />
    </>
  ),
  pizza: () => (
    <>
      <circle cx="32" cy="32" r="26" fill={C.yellow} {...S} />
      <circle cx="32" cy="32" r="21" fill={C.orange} />
      {[
        [24, 24],
        [40, 26],
        [30, 40],
        [42, 40],
        [20, 36],
      ].map(([x, y]) => (
        <circle key={`${String(x)}-${String(y)}`} cx={x} cy={y} r="3.5" fill={C.red} />
      ))}
    </>
  ),
  soap: () => (
    <>
      <rect x="10" y="26" width="44" height="26" rx="10" fill={C.pink} {...S} />
      <circle cx="22" cy="18" r="5" fill={C.white} {...S} strokeWidth={1.5} />
      <circle cx="36" cy="14" r="4" fill={C.white} {...S} strokeWidth={1.5} />
    </>
  ),
  water: () => (
    <>
      <path d="M20 8h24v8H20Z" fill={C.grey} {...S} />
      <path d="M32 16v8" {...S} strokeWidth={4} />
      <path d="M32 30c6 8 8 12 8 16a8 8 0 0 1-16 0c0-4 2-8 8-16Z" fill={C.sky} {...S} />
    </>
  ),
  towel: () => (
    <>
      <path d="M10 10h44" {...S} strokeWidth={4} />
      <rect x="16" y="10" width="32" height="44" rx="2" fill={C.teal} {...S} />
      <path d="M16 44h32" stroke={C.white} strokeWidth={3} />
    </>
  ),
  seed: () => (
    <>
      <path d="M8 46h48v12H8Z" fill={C.brown} {...S} />
      <ellipse cx="32" cy="40" rx="6" ry="4" fill={C.wood} {...S} />
    </>
  ),
  sprout: () => (
    <>
      <path d="M8 46h48v12H8Z" fill={C.brown} {...S} />
      <path d="M32 46V28" {...S} strokeWidth={3} />
      <path
        d="M32 32c-10 0-14-6-14-12 8 0 14 4 14 12ZM32 28c0-8 6-12 14-12 0 8-6 12-14 12Z"
        fill={C.green}
        {...S}
      />
    </>
  ),
  bed_alarm: () => (
    <>
      <circle cx="32" cy="36" r="20" fill={C.red} {...S} />
      <circle cx="32" cy="36" r="15" fill={C.white} />
      <path d="M32 36V26M32 36l7 4" {...S} />
      <circle cx="16" cy="16" r="6" fill={C.yellow} {...S} />
      <circle cx="48" cy="16" r="6" fill={C.yellow} {...S} />
    </>
  ),
  toothbrush: () => (
    <>
      <path d="M8 50 46 18" {...S} strokeWidth={6} stroke={C.blue} />
      <path d="M42 12h12v10H42Z" fill={C.white} {...S} />
      <path d="M44 12V6M48 12V6M52 12V6" {...S} />
    </>
  ),
  backpack: () => (
    <>
      <rect x="14" y="14" width="36" height="44" rx="10" fill={C.green} {...S} />
      <path d="M24 14V8h16v6" fill="none" {...S} strokeWidth={3} />
      <rect x="20" y="36" width="24" height="14" rx="3" fill={C.greenDark} />
    </>
  ),
  school: () => (
    <>
      <path d="M6 58V26h52v32Z" fill={C.cream} {...S} />
      <path d="M2 28 32 8l30 20Z" fill={C.red} {...S} />
      <rect x="26" y="40" width="12" height="18" fill={C.wood} {...S} />
      <rect x="11" y="34" width="9" height="9" fill={C.sky} {...S} strokeWidth={1.5} />
      <rect x="44" y="34" width="9" height="9" fill={C.sky} {...S} strokeWidth={1.5} />
      <circle cx="32" cy="22" r="4" fill={C.white} {...S} strokeWidth={1.5} />
    </>
  ),
  pan: () => (
    <>
      <ellipse cx="26" cy="34" rx="20" ry="10" fill={C.ink} />
      <ellipse cx="26" cy="32" rx="16" ry="6" fill={C.grey} />
      <path d="M46 34h16" {...S} strokeWidth={5} stroke={C.wood} />
    </>
  ),
  salad: () => (
    <>
      <path d="M6 30h52c0 14-12 24-26 24S6 44 6 30Z" fill={C.white} {...S} />
      <circle cx="20" cy="28" r="6" fill={C.leaf} />
      <circle cx="32" cy="26" r="6" fill={C.red} />
      <circle cx="44" cy="28" r="6" fill={C.green} />
    </>
  ),
} as const satisfies Record<string, () => ReactElement>;

export type ArtId = keyof typeof ART;

export interface ArtProps {
  id: ArtId;
  /** Accessible name; omit (decorative) when the visible text already names the object. */
  label?: string | undefined;
  size?: number | string;
  className?: string | undefined;
}

/** One illustration. Decorative unless a label is given. */
export function Art({ id, label, size = '100%', className }: ArtProps) {
  const Draw = ART[id];
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <Draw />
    </svg>
  );
}
