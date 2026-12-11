import { Hand, MoveRight } from 'lucide-react';
import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';
import { COLOR_FILL, COLOR_NAMES, trafficPlan, vehicleName, type Vehicle } from './traffic';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './TrafficController.module.css';

function VehicleArt({ vehicle }: { vehicle: Vehicle }) {
  const fill = COLOR_FILL[vehicle.color];
  if (vehicle.type === 'bus') {
    return (
      <svg viewBox="0 0 120 60" className={styles.vehicleSvg} aria-hidden="true">
        <rect
          x="4"
          y="6"
          width="112"
          height="40"
          rx="8"
          fill={fill}
          stroke="#1e293b"
          strokeWidth="3"
        />
        {[14, 38, 62, 86].map((x) => (
          <rect
            key={x}
            x={x}
            y="12"
            width="18"
            height="14"
            rx="2"
            fill="#e0f2fe"
            stroke="#1e293b"
            strokeWidth="2"
          />
        ))}
        <circle cx="28" cy="48" r="9" fill="#1e293b" />
        <circle cx="92" cy="48" r="9" fill="#1e293b" />
      </svg>
    );
  }
  if (vehicle.type === 'truck') {
    return (
      <svg viewBox="0 0 120 60" className={styles.vehicleSvg} aria-hidden="true">
        <rect
          x="4"
          y="4"
          width="76"
          height="42"
          rx="4"
          fill={fill}
          stroke="#1e293b"
          strokeWidth="3"
        />
        <path d="M82 16 H102 L116 30 V46 H82 Z" fill={fill} stroke="#1e293b" strokeWidth="3" />
        <rect
          x="90"
          y="20"
          width="12"
          height="10"
          fill="#e0f2fe"
          stroke="#1e293b"
          strokeWidth="2"
        />
        <circle cx="24" cy="48" r="9" fill="#1e293b" />
        <circle cx="96" cy="48" r="9" fill="#1e293b" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 60" className={styles.vehicleSvg} aria-hidden="true">
      <path
        d="M10 44 V30 L30 26 L44 10 H80 L96 26 L112 30 V44 Z"
        fill={fill}
        stroke="#1e293b"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M48 14 H62 V26 H38 Z M66 14 H78 L90 26 H66 Z"
        fill="#e0f2fe"
        stroke="#1e293b"
        strokeWidth="2"
      />
      <circle cx="34" cy="46" r="9" fill="#1e293b" />
      <circle cx="88" cy="46" r="9" fill="#1e293b" />
    </svg>
  );
}

/** Traffic controller: read the rule, then let the right vehicles pass and stop the others. */
export function TrafficController({
  level,
  mode,
  onComplete,
  random = Math.random,
}: LearningGameProps) {
  const plan = useMemo(() => trafficPlan(level, random), [level, random]);
  const [index, setIndex] = useState(0);
  const [passes, setPasses] = useState(0);
  const [stops, setStops] = useState(0);
  const [errors, setErrors] = useState(0);
  const [motion, setMotion] = useState<'go' | 'stop' | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const vehicle = plan.vehicles[index];
  const rule = plan.rules[index < plan.switchAt ? 0 : 1];
  if (!vehicle || !rule) return null;

  const switched = index === plan.switchAt;
  const decide = (go: boolean) => {
    if (motion) return;
    const ok = rule.allows(vehicle) === go;
    const nextPasses = passes + (ok && go ? 1 : 0);
    const nextStops = stops + (ok && !go ? 1 : 0);
    const nextErrors = errors + (ok ? 0 : 1);
    setPasses(nextPasses);
    setStops(nextStops);
    setErrors(nextErrors);
    sound(ok ? 'correct' : 'wrong');
    if (mode === 'training') {
      const name = vehicleName(vehicle);
      setFeedback(
        ok
          ? { tone: 'good', text: go ? `صحيح، ${name} مسموح لها.` : `صحيح، ${name} تنتظر.` }
          : { tone: 'try', text: `انتبه للقاعدة: ${rule.text}` },
      );
    }
    setMotion(go ? 'go' : 'stop');
    window.setTimeout(() => {
      setMotion(null);
      setFeedback(null);
      if (index + 1 < plan.vehicles.length) {
        setIndex(index + 1);
        return;
      }
      sound('win');
      const total = plan.vehicles.length;
      onComplete([
        { label: 'قرارات صحيحة', value: outOf(nextPasses + nextStops, total) },
        { label: 'سمحت بالمرور بشكل صحيح', value: String(nextPasses) },
        { label: 'أوقفت بشكل صحيح', value: String(nextStops) },
        { label: 'أخطاء', value: String(nextErrors) },
      ]);
    }, 1000);
  };

  return (
    <GameFrame
      scene="city"
      place="تقاطع المدينة"
      instruction="اقرأ القاعدة، ثم قرّر لكل مركبة: تمرّ أم تقف؟"
      speech={`القاعدة: ${rule.text}`}
      step={{ current: index + 1, total: plan.vehicles.length }}
      mode={mode}
      hints={['اقرأ القاعدة قبل كل مركبة.', 'انظر إلى نوع المركبة ولونها معًا.']}
      feedback={feedback}
    >
      <div className={cx(styles.rule, switched && styles.ruleNew)} role="status">
        <span className={styles.ruleTag}>{index < plan.switchAt ? 'القاعدة' : 'قاعدة جديدة!'}</span>
        <strong>{rule.text}</strong>
      </div>
      <div className={styles.road} dir="ltr">
        <div className={styles.light} aria-hidden="true">
          <span className={cx(styles.lamp, styles.lampRed, motion !== 'go' && styles.lampOn)} />
          <span className={cx(styles.lamp, styles.lampGreen, motion === 'go' && styles.lampOn)} />
        </div>
        <div className={styles.stopLine} aria-hidden="true" />
        <div
          key={vehicle.id}
          className={cx(
            styles.vehicle,
            motion === 'go' && styles.vehicleGo,
            motion === 'stop' && styles.vehicleStop,
          )}
          role="img"
          aria-label={vehicleName(vehicle)}
        >
          <VehicleArt vehicle={vehicle} />
          <span className={styles.vehicleLabel} dir="rtl">
            {vehicleName(vehicle)}
          </span>
        </div>
        <span className={styles.queue} aria-hidden="true">
          {`في الانتظار: ${String(plan.vehicles.length - index - 1)}`}
        </span>
      </div>
      <div className={styles.controls}>
        <button
          type="button"
          className={cx(kit.primary, styles.go)}
          onClick={() => {
            decide(true);
          }}
          disabled={motion !== null}
        >
          <MoveRight aria-hidden="true" />
          إشارة خضراء: مُرّ
        </button>
        <button
          type="button"
          className={cx(kit.primary, styles.stop)}
          onClick={() => {
            decide(false);
          }}
          disabled={motion !== null}
        >
          <Hand aria-hidden="true" />
          إشارة حمراء: قف
        </button>
      </div>
      <p className={kit.note}>{`لون المركبة: ${COLOR_NAMES[vehicle.color].m}`}</p>
    </GameFrame>
  );
}
