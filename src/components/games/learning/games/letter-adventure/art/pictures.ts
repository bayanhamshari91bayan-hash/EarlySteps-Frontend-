import type { PictureKey } from '../content';

/**
 * Original illustrations of the target words (120 × 120 SVG), drawn for this game. Used in the
 * HUD (as images) and inside the Phaser world (as textures). No external assets.
 */

const O = 'stroke="#2b2d42" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

const BODY: Record<PictureKey, string> = {
  door: `<rect x="30" y="14" width="60" height="96" rx="8" fill="#a0522d" ${O}/>
    <rect x="38" y="24" width="44" height="34" rx="4" fill="#c46a3c"/><rect x="38" y="64" width="44" height="36" rx="4" fill="#c46a3c"/>
    <circle cx="78" cy="64" r="5" fill="#ffd43b" ${O}/><rect x="22" y="106" width="76" height="8" rx="4" fill="#868e96"/>`,
  house: `<path d="M16 56 60 18 104 56" fill="#ff6b6b" ${O}/><rect x="26" y="52" width="68" height="56" fill="#ffe8cc" ${O}/>
    <rect x="52" y="74" width="18" height="34" rx="3" fill="#a0522d" ${O}/><rect x="34" y="62" width="14" height="14" fill="#74c0fc" ${O}/>
    <rect x="74" y="62" width="14" height="14" fill="#74c0fc" ${O}/><rect x="78" y="24" width="10" height="20" fill="#c92a2a" ${O}/>`,
  sun: `<g ${O}>${Array.from({ length: 8 }, (_, i) => `<line x1="60" y1="10" x2="60" y2="24" transform="rotate(${String(i * 45)} 60 60)" stroke="#fab005" stroke-width="6"/>`).join('')}</g>
    <circle cx="60" cy="60" r="30" fill="#ffd43b" ${O}/><circle cx="50" cy="56" r="3.5" fill="#2b2d42"/><circle cx="70" cy="56" r="3.5" fill="#2b2d42"/>
    <path d="M48 68 Q60 78 72 68" fill="none" ${O}/>`,
  tree: `<rect x="52" y="66" width="16" height="44" rx="4" fill="#8d5a3b" ${O}/>
    <circle cx="60" cy="44" r="30" fill="#51cf66" ${O}/><circle cx="38" cy="58" r="18" fill="#40c057" ${O}/><circle cx="82" cy="58" r="18" fill="#40c057" ${O}/>
    <circle cx="48" cy="36" r="5" fill="#ff8787"/><circle cx="72" cy="46" r="5" fill="#ff8787"/><circle cx="60" cy="60" r="5" fill="#ff8787"/>`,
  flower: `<path d="M60 70 Q58 92 60 112" fill="none" stroke="#2f9e44" stroke-width="6"/><path d="M60 96 Q74 84 86 90 Q74 102 60 98Z" fill="#51cf66" ${O}/>
    <g ${O}>${Array.from({ length: 6 }, (_, i) => `<ellipse cx="60" cy="30" rx="12" ry="18" fill="#f783ac" transform="rotate(${String(i * 60)} 60 48)"/>`).join('')}</g>
    <circle cx="60" cy="48" r="11" fill="#ffd43b" ${O}/>`,
  apple: `<path d="M60 34 C30 20 14 50 24 78 C32 100 48 108 60 100 C72 108 88 100 96 78 C106 50 90 20 60 34Z" fill="#fa5252" ${O}/>
    <path d="M60 34 Q58 22 64 12" fill="none" ${O}/><path d="M64 22 Q80 8 92 18 Q78 30 64 22Z" fill="#51cf66" ${O}/>
    <ellipse cx="40" cy="54" rx="6" ry="10" fill="#fff" opacity=".55"/>`,
  garden: `<rect x="8" y="82" width="104" height="28" rx="6" fill="#8ce99a" ${O}/>
    <rect x="22" y="50" width="10" height="36" fill="#8d5a3b" ${O}/><circle cx="27" cy="44" r="18" fill="#51cf66" ${O}/>
    <path d="M86 84 V60" stroke="#2f9e44" stroke-width="5"/><circle cx="86" cy="54" r="10" fill="#ffa94d" ${O}/>
    <path d="M60 84 V66" stroke="#2f9e44" stroke-width="5"/><circle cx="60" cy="60" r="9" fill="#f783ac" ${O}/>
    <path d="M40 110 Q60 92 80 110" fill="#e9c46a" ${O}/>`,
  orange: `<circle cx="60" cy="64" r="40" fill="#ff922b" ${O}/><path d="M60 26 Q60 16 66 10" fill="none" ${O}/>
    <path d="M62 22 Q82 10 92 22 Q78 34 62 22Z" fill="#51cf66" ${O}/>
    <g fill="#e8590c" opacity=".5"><circle cx="46" cy="56" r="2"/><circle cx="72" cy="70" r="2"/><circle cx="58" cy="82" r="2"/><circle cx="78" cy="50" r="2"/></g>
    <ellipse cx="44" cy="48" rx="7" ry="11" fill="#fff" opacity=".45"/>`,
  umbrella: `<path d="M12 60 Q60 0 108 60 Q96 52 84 60 Q72 52 60 60 Q48 52 36 60 Q24 52 12 60Z" fill="#4dabf7" ${O}/>
    <path d="M60 18 Q66 40 60 60 M36 60 Q40 34 60 18 M84 60 Q80 34 60 18" fill="none" stroke="#1c7ed6" stroke-width="3"/>
    <path d="M60 60 V100 Q60 112 48 110 Q40 108 42 100" fill="none" stroke="#2b2d42" stroke-width="6" stroke-linecap="round"/>
    <g fill="#74c0fc"><path d="M24 80 l4 10 a4 4 0 1 1 -8 0Z"/><path d="M96 84 l4 10 a4 4 0 1 1 -8 0Z"/></g>`,
  pen: `<g transform="rotate(-38 60 60)"><rect x="50" y="10" width="20" height="78" rx="4" fill="#ffd43b" ${O}/>
    <rect x="50" y="10" width="20" height="12" rx="4" fill="#ff8787" ${O}/><path d="M50 88 60 112 70 88Z" fill="#f4d4a8" ${O}/>
    <path d="M56 102 60 112 64 102Z" fill="#2b2d42"/><line x1="60" y1="24" x2="60" y2="86" stroke="#fab005" stroke-width="3"/></g>`,
  board: `<rect x="10" y="20" width="100" height="66" rx="6" fill="#2b8a3e" stroke="#8d5a3b" stroke-width="7"/>
    <path d="M24 44 Q36 32 48 44 T72 44" fill="none" stroke="#fff" stroke-width="3"/><path d="M26 64 H58 M66 64 H92" stroke="#fff" stroke-width="3" opacity=".8"/>
    <path d="M36 86 28 112 M84 86 92 112" stroke="#8d5a3b" stroke-width="6" stroke-linecap="round"/><rect x="80" y="80" width="18" height="6" rx="2" fill="#fff"/>`,
  flag: `<rect x="22" y="10" width="7" height="102" rx="3" fill="#868e96" ${O}/><circle cx="25" cy="10" r="6" fill="#ffd43b" ${O}/>
    <path d="M29 18 Q60 8 76 20 T104 22 V66 Q88 56 72 64 T29 62Z" fill="#40c057" ${O}/>
    <path d="M29 33 Q60 23 76 35 T104 37 V51 Q88 41 72 49 T29 47Z" fill="#fff"/>`,
  book: `<path d="M60 30 Q40 18 12 24 V96 Q40 90 60 102Z" fill="#4dabf7" ${O}/><path d="M60 30 Q80 18 108 24 V96 Q80 90 60 102Z" fill="#339af0" ${O}/>
    <path d="M60 30 V102" stroke="#2b2d42" stroke-width="3"/><path d="M22 42 Q38 38 50 44 M22 56 Q38 52 50 58 M70 44 Q82 38 98 42 M70 58 Q82 52 98 56" stroke="#fff" stroke-width="3" fill="none"/>`,
  notebook: `<rect x="26" y="12" width="70" height="96" rx="6" fill="#ffa94d" ${O}/><rect x="36" y="12" width="60" height="96" rx="4" fill="#fff3bf" ${O}/>
    ${[26, 42, 58, 74, 90].map((y) => `<circle cx="26" cy="${String(y)}" r="4" fill="#fff" ${O}/>`).join('')}
    <path d="M46 36 H86 M46 52 H86 M46 68 H86 M46 84 H74" stroke="#74c0fc" stroke-width="3"/>`,
  ruler: `<g transform="rotate(-30 60 60)"><rect x="6" y="46" width="108" height="28" rx="4" fill="#ffd43b" ${O}/>
    ${Array.from({ length: 10 }, (_, i) => `<line x1="${String(16 + i * 10)}" y1="46" x2="${String(16 + i * 10)}" y2="${String(i % 2 === 0 ? 62 : 56)}" stroke="#2b2d42" stroke-width="2.5"/>`).join('')}</g>`,
  school: `<rect x="14" y="46" width="92" height="62" fill="#ffe066" ${O}/><path d="M8 50 60 20 112 50Z" fill="#fa5252" ${O}/>
    <circle cx="60" cy="38" r="9" fill="#fff" ${O}/><path d="M60 33 V38 H64" stroke="#2b2d42" stroke-width="2.5" fill="none"/>
    <rect x="50" y="80" width="20" height="28" rx="3" fill="#a0522d" ${O}/>
    ${[22, 40, 72, 90].map((x) => `<rect x="${String(x)}" y="58" width="12" height="14" fill="#74c0fc" ${O}/>`).join('')}
    <path d="M60 20 V6" stroke="#2b2d42" stroke-width="3"/><path d="M60 6 H76 V14 H60" fill="#40c057" ${O}/>`,
  library: `<rect x="12" y="14" width="96" height="94" rx="4" fill="#a0522d" ${O}/>
    <rect x="18" y="20" width="84" height="38" fill="#ffe8cc"/><rect x="18" y="64" width="84" height="38" fill="#ffe8cc"/>
    ${[
      ['#fa5252', 20, 22],
      ['#4dabf7', 30, 26],
      ['#51cf66', 40, 20],
      ['#ffd43b', 50, 28],
      ['#cc5de8', 62, 22],
      ['#ff922b', 72, 24],
      ['#20c997', 84, 26],
    ]
      .map(
        ([c, x, h]) =>
          `<rect x="${String(x)}" y="${String(58 - Number(h))}" width="9" height="${String(h)}" fill="${String(c)}" stroke="#2b2d42" stroke-width="2"/>`,
      )
      .join('')}
    ${[
      ['#339af0', 22, 30],
      ['#ff6b6b', 33, 24],
      ['#fcc419', 44, 32],
      ['#51cf66', 56, 26],
      ['#845ef7', 68, 30],
      ['#ff922b', 80, 22],
    ]
      .map(
        ([c, x, h]) =>
          `<rect x="${String(x)}" y="${String(102 - Number(h))}" width="10" height="${String(h)}" fill="${String(c)}" stroke="#2b2d42" stroke-width="2"/>`,
      )
      .join('')}`,
  bag: `<path d="M38 34 Q38 14 60 14 Q82 14 82 34" fill="none" stroke="#2b2d42" stroke-width="6"/>
    <rect x="22" y="30" width="76" height="80" rx="16" fill="#20c997" ${O}/><rect x="34" y="64" width="52" height="34" rx="8" fill="#12b886" ${O}/>
    <rect x="22" y="44" width="76" height="12" fill="#0ca678"/><circle cx="60" cy="50" r="5" fill="#ffd43b" ${O}/>`,
  star: `<path d="M60 10 74 42 108 45 82 68 90 102 60 84 30 102 38 68 12 45 46 42Z" fill="#ffd43b" ${O}/>
    <circle cx="50" cy="58" r="3.5" fill="#2b2d42"/><circle cx="70" cy="58" r="3.5" fill="#2b2d42"/><path d="M52 70 Q60 76 68 70" fill="none" ${O}/>`,
  moon: `<path d="M74 12 A48 48 0 1 0 108 82 A40 40 0 1 1 74 12Z" fill="#ffe066" ${O}/>
    <circle cx="40" cy="58" r="6" fill="#fcc419"/><circle cx="56" cy="88" r="8" fill="#fcc419"/><circle cx="36" cy="84" r="4" fill="#fcc419"/>`,
  planet: `<circle cx="60" cy="60" r="32" fill="#9775fa" ${O}/><path d="M32 46 Q60 40 88 50 M30 66 Q58 60 90 70" stroke="#7048e8" stroke-width="5" fill="none"/>
    <ellipse cx="60" cy="64" rx="56" ry="14" fill="none" stroke="#ffd43b" stroke-width="7" transform="rotate(-14 60 64)"/>
    <path d="M28 48 A32 32 0 0 1 92 52" fill="none" stroke="#9775fa" stroke-width="7"/>`,
  rocket: `<path d="M60 8 C84 26 88 62 80 90 H40 C32 62 36 26 60 8Z" fill="#f1f3f5" ${O}/>
    <path d="M60 8 C70 16 76 26 78 34 H42 C44 26 50 16 60 8Z" fill="#fa5252" ${O}/>
    <circle cx="60" cy="52" r="11" fill="#74c0fc" ${O}/><path d="M40 70 22 92 40 90Z M80 70 98 92 80 90Z" fill="#fa5252" ${O}/>
    <path d="M48 90 Q60 120 72 90Z" fill="#ffa94d" ${O}/><path d="M54 90 Q60 108 66 90Z" fill="#ffd43b"/>`,
  spaceship: `<ellipse cx="60" cy="70" rx="52" ry="18" fill="#adb5bd" ${O}/><path d="M30 64 Q34 30 60 28 Q86 30 90 64Z" fill="#74c0fc" ${O}/>
    <ellipse cx="60" cy="74" rx="38" ry="8" fill="#868e96"/>${[26, 46, 66, 86].map((x) => `<circle cx="${String(x + 4)}" cy="74" r="4" fill="#ffd43b" ${O}/>`).join('')}
    <path d="M44 88 36 108 M76 88 84 108" stroke="#2b2d42" stroke-width="5" stroke-linecap="round"/><ellipse cx="52" cy="42" rx="6" ry="8" fill="#fff" opacity=".6"/>`,
  engineer: `<rect x="34" y="70" width="52" height="40" rx="12" fill="#4dabf7" ${O}/><rect x="52" y="72" width="16" height="38" fill="#ffd43b" opacity=".8"/>
    <circle cx="60" cy="52" r="22" fill="#f5c99b" ${O}/><path d="M34 44 Q36 18 60 18 Q84 18 86 44Z" fill="#ffd43b" ${O}/><rect x="28" y="40" width="64" height="8" rx="4" fill="#fab005" ${O}/>
    <circle cx="52" cy="56" r="3" fill="#2b2d42"/><circle cx="68" cy="56" r="3" fill="#2b2d42"/><path d="M52 64 Q60 70 68 64" fill="none" ${O}/>
    <path d="M90 76 l16 -16 m-6 -4 10 10" stroke="#868e96" stroke-width="6" stroke-linecap="round"/>`,
  telescope: `<g transform="rotate(-28 60 56)"><rect x="18" y="44" width="70" height="22" rx="6" fill="#845ef7" ${O}/>
    <rect x="84" y="40" width="20" height="30" rx="5" fill="#5f3dc4" ${O}/><rect x="6" y="48" width="14" height="14" rx="3" fill="#adb5bd" ${O}/></g>
    <path d="M60 66 40 110 M60 66 80 110 M60 66 V110" stroke="#2b2d42" stroke-width="5" stroke-linecap="round"/>
    <path d="M96 14 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3Z" fill="#ffd43b"/>`,
};

export function pictureSvg(key: PictureKey): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 120 120">${BODY[key]}</svg>`;
}

export function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function pictureUri(key: PictureKey): string {
  return svgDataUri(pictureSvg(key));
}
