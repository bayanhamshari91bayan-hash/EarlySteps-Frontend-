import { GameAudio } from './gameAudio';
import { useState, type ReactNode } from 'react';
import { playSoundEffect } from '@/components/players/soundEffects';
import './World.css';

const islands: Record<string, [string, string, string]> = {
  'memory-pairs': ['night', 'مرصد التوائم', '☾'],
  'sort-and-match': ['orchard', 'بستان السلال', '🍐'],
  'target-catch': ['sky', 'مهرجان المناطيد', '🎈'],
  'sequence-train': ['canyon', 'محطّة الوادي', '🚂'],
  'learning-maze': ['reef', 'جزيرة السلحفاة', '🐢'],
  'letter-hunt': ['orchard', 'حديقة الحروف', '🦋'],
  'number-match': ['reef', 'كنز الأعماق', '🐚'],
  'memory-sequence': ['night', 'درب النجوم', '☄️'],
  'focus-challenge': ['sky', 'بعثة الغيوم', '🔭'],
  'spot-it': ['orchard', 'مخبأ اليراعات', '🔎'],
  'memory-match': ['reef', 'لآلئ متشابهة', '🦪'],
  'word-reading': ['orchard', 'مكتبة الشجرة', '📚'],
  'missing-numbers': ['canyon', 'جسر الأرقام', '🌉'],
  'sentence-builder': ['sky', 'بريد السحاب', '✉️'],
  'pattern-logic': ['night', 'مدارات الكواكب', '🪐'],
  'color-memory': ['night', 'أضواء الشفق', '🌈'],
  'listen-choose': ['reef', 'خليج الأصوات', '🐳'],
  'balloon-pop': ['sky', 'رحلة الرياح', '🎈'],
  'word-scramble': ['canyon', 'حفريات الحروف', '🦴'],
  'story-sequence': ['orchard', 'مسرح الحكايات', '🎭'],
};

function Landscape({ land }: { land: string }) {
  return (
    <svg
      className="es-land"
      aria-hidden="true"
      viewBox="0 0 1200 400"
      preserveAspectRatio="xMidYMax slice"
    >
      <circle cx="946" cy="98" r="63" fill="#fff1ac" />
      <circle cx="946" cy="98" r="79" fill="#fff4ac" opacity=".2" />
      {land === 'night'
        ? Array.from({ length: 36 }, (_, i) => (
            <path
              key={i}
              transform={
                'translate(' + String((i * 173) % 1190) + ' ' + String((i * 67) % 240) + ')'
              }
              d="M0 -6 2 -1 6 0 2 2 0 7 -2 2 -6 0 -2 -1Z"
              fill="#fff6b4"
            />
          ))
        : [90, 390, 770, 1100].map((x, i) => (
            <path
              key={x}
              transform={'translate(' + String(x) + ' ' + String(48 + (i % 3) * 49) + ')'}
              d="M0 31Q-6 10 22 10C28 -27 80 -22 86 9Q124 5 126 31Z"
              fill="white"
              opacity=".68"
            />
          ))}
      <path
        d="M0 250 150 114 290 272 460 160 699 310 884 168 978 245 1130 124 1200 185V400H0"
        fill="var(--far)"
      />
      <path d="M0 242Q170 188 410 312T805 290T1200 220V400H0" fill="var(--hill)" />
      <path d="M0 290Q160 250 390 350Q600 410 800 344T1200 277V400H0" fill="var(--near)" />
      {[56, 154, 275, 1020, 1134].map((x, i) => (
        <g
          key={x}
          transform={
            'translate(' +
            String(x) +
            ' ' +
            String(320 + (i % 3) * 26) +
            ') scale(' +
            String(1 - (i % 3) * 0.16) +
            ')'
          }
        >
          {land === 'reef' ? (
            <>
              <path
                d="M0 0V-83M0 -30Q-38 -35 -36 -74M0 -47Q33 -50 30 -104"
                stroke="#ff8678"
                strokeWidth="16"
                strokeLinecap="round"
                fill="none"
              />
              <circle cy="-139" r="11" stroke="white" fill="none" strokeWidth="3" />
            </>
          ) : land === 'sky' ? (
            <>
              <path
                d="M-15 -62Q-69 -127 0 -143Q69 -127 15 -62Z"
                fill={i % 2 ? '#ff7762' : '#9262cb'}
              />
              <path d="M0 -143Q-21 -115 -5 -62H5Q21 -115 0 -143" fill="#ffdc7c" />
              <path d="M-14 -60 -9 -37H9L14 -60" stroke="#795082" fill="none" strokeWidth="3" />
              <rect x="-12" y="-41" width="24" height="17" rx="4" fill="#bb7146" />
            </>
          ) : land === 'canyon' ? (
            <path
              d="M0 0V-113M0 -43Q-41 -39 -35 -80M0 -61Q37 -66 32 -99"
              stroke="#398b74"
              strokeWidth="21"
              strokeLinecap="round"
              fill="none"
            />
          ) : (
            <>
              <path d="M0 0V-74" stroke="#824c4c" strokeWidth="21" />
              <path
                d="M-48 -52Q-81 -86 -40 -112Q-32 -182 27 -151Q53 -144 49 -109Q90 -59 38 -42Z"
                fill={land === 'night' ? '#493d87' : '#258b70'}
              />
              <ellipse cx="-15" cy="-119" rx="24" ry="16" fill="#fff" opacity=".17" />
              <circle cx="23" cy="-88" r="10" fill="#ffbb50" />
              <circle cx="-27" cy="-72" r="9" fill="#ff8766" />
            </>
          )}
          <ellipse rx="42" ry="7" fill="#172244" opacity=".12" />
        </g>
      ))}
    </svg>
  );
}

export function Buddy({ land }: { land: string }) {
  return (
    <svg className="es-buddy" viewBox="0 0 160 145" aria-hidden="true">
      <ellipse cx="80" cy="134" rx="48" ry="7" fill="#243256" opacity=".16" />
      <g className="es-hop">
        <path d="M34 56Q4 -4 66 24Q91 15 103 24Q155 -5 128 58" fill="#ee7743" />
        <path d="M33 33 53 41 40 52M124 33 105 41 119 52" fill="#ffc6aa" />
        <rect x="48" y="77" width="65" height="57" rx="28" fill="#dc6037" />
        <path
          d="M44 93Q18 85 21 106M114 96Q139 96 142 73"
          stroke="#ef7842"
          strokeWidth="17"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M46 91Q80 116 116 91L101 121 75 109 53 115Z" fill="#14a5ae" />
        <rect x="26" y="23" width="108" height="80" rx="38" fill="#ff974a" />
        <path d="M29 70Q51 44 80 75Q110 43 131 70Q129 104 80 106Q31 104 29 70" fill="#fff3d6" />
        <g className="es-blink" fill="#252044">
          <ellipse cx="56" cy="65" rx="6" ry="8" />
          <ellipse cx="104" cy="65" rx="6" ry="8" />
          <path d="M73 78Q80 74 87 78Q80 91 73 78" />
        </g>
        <path
          d="M70 88Q80 98 90 88"
          fill="none"
          stroke="#382645"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {land === 'reef' ? (
          <g stroke="#145987" strokeWidth="4" fill="#69e7ff33">
            <rect x="37" y="48" width="38" height="30" rx="12" />
            <rect x="85" y="48" width="38" height="30" rx="12" />
            <path d="M75 60H85M124 62Q145 66 142 28" />
          </g>
        ) : land === 'night' ? (
          <>
            <path d="M43 38Q54 -4 106 9L117 39Z" fill="#5953ab" />
            <path d="M46 39H115" stroke="#afa8ff" strokeWidth="7" strokeLinecap="round" />
            <path
              d="M81 10 85 18 94 20 87 26 88 34 81 30 73 34 75 26 68 20 77 18Z"
              fill="#ffe684"
            />
          </>
        ) : land === 'orchard' ? (
          <>
            <path d="M42 40Q48 3 81 12Q111 7 119 40" fill="#86bf50" />
            <path d="M36 41H128" stroke="#377a59" strokeWidth="9" strokeLinecap="round" />
            <path d="M79 12Q61 -5 48 4Q58 21 79 12" fill="#278460" />
          </>
        ) : land === 'canyon' ? (
          <>
            <path d="M43 36 52 8 81 17 106 7 118 37" fill="#b36839" />
            <path d="M44 31H117" stroke="#f7c155" strokeWidth="9" />
            <path
              d="M20 31Q78 51 141 31"
              stroke="#85452e"
              strokeWidth="10"
              fill="none"
              strokeLinecap="round"
            />
          </>
        ) : (
          <g fill="#86dbed" stroke="#5c4562" strokeWidth="5">
            <path d="M31 38H129" />
            <circle cx="61" cy="36" r="14" />
            <circle cx="99" cy="36" r="14" />
          </g>
        )}
        <path d="M42 79h8m60 0h8" stroke="#ff9988" strokeWidth="6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function World({
  id,
  children,
  quiet = false,
  level,
}: {
  id: string;
  children: ReactNode;
  quiet?: boolean;
  level?: string;
}) {
  const [land, title, prop] = islands[id] ?? ['sky', 'رحلة الاكتشاف', '🧭'];
  const [sound, setSound] = useState(false);
  return (
    <div
      className="es-world"
      data-land={land}
      data-game={id}
      data-level={level}
      dir="rtl"
      onClickCapture={(e) => {
        if (!(e.target instanceof Element)) return;
        const button = e.target.closest('button');
        if (!button || button.closest('.es-tools')) return;
        if (sound && !quiet) playSoundEffect('tap');
        if (matchMediaSafe() || typeof document.body.animate !== 'function') return;
        const box = button.getBoundingClientRect();
        for (let i = 0; i < 9; i++) {
          const dot = document.createElement('i');
          dot.className = 'es-spark';
          dot.style.left = String(box.left + box.width / 2) + 'px';
          dot.style.top = String(box.top + box.height / 2) + 'px';
          dot.style.background = ['#ffbe39', '#00b6ae', '#fa7380'][i % 3] ?? '';
          document.body.append(dot);
          const a = (i * Math.PI * 2) / 9;
          dot.animate(
            [
              { transform: 'scale(1)' },
              {
                transform:
                  'translate(' +
                  String(Math.cos(a) * 62) +
                  'px,' +
                  String(Math.sin(a) * 48) +
                  'px) scale(0)',
              },
            ],
            { duration: 470 },
          );
          setTimeout(() => {
            dot.remove();
          }, 490);
        }
      }}
    >
      <div className="es-horizon">
        <Landscape land={land} />
      </div>
      <div className="es-ribbon">
        <Landscape land={land} />
        <Buddy land={land} />
        <strong>{title}</strong>
        <span aria-hidden="true">{prop}</span>
        <div className="es-tools">
          {!quiet && (
            <button
              type="button"
              aria-pressed={sound}
              onClick={() => {
                setSound(!sound);
              }}
            >
              مؤثرات {sound ? '🔊' : '🔇'}
            </button>
          )}
          {document.fullscreenEnabled && (
            <button
              type="button"
              aria-label="تبديل ملء الشاشة"
              onClick={() => {
                void (
                  document.fullscreenElement
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen()
                ).catch(() => undefined);
              }}
            >
              ⛶
            </button>
          )}
        </div>
      </div>
      <GameAudio.Provider value={sound && !quiet}>{children}</GameAudio.Provider>
    </div>
  );
}
function matchMediaSafe() {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
