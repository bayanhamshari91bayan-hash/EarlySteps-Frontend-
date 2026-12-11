import { CheckCircle2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import type { Mission, ReadingText } from '@/components/games/learning/content/reading';
import { Art } from '@/components/games/learning/kit/art';
import { shuffle } from '@/components/games/learning/kit/random';
import { SequenceBoard } from '@/components/games/learning/kit/SequenceBoard';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { PlayMode } from '@/components/games/learning/types';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './Missions.module.css';

export interface MissionResult {
  correct: boolean;
  wrong: number;
}

interface MissionProps<M extends Mission> {
  mission: M;
  text: ReadingText;
  mode: PlayMode;
  random: () => number;
  onDone: (result: MissionResult) => void;
  onMessage: (tone: 'good' | 'try' | 'info', text: string) => void;
}

/** The passage; in a highlight mission each sentence is a button. */
export function Passage({
  text,
  onPick,
  picked,
}: {
  text: ReadingText;
  onPick?: (index: number) => void;
  picked?: number | null;
}) {
  return (
    <article className={styles.passage} aria-label={`النص: ${text.title}`}>
      <h3 className={styles.title}>{text.title}</h3>
      <p className={styles.body}>
        {text.sentences.map((sentence, i) =>
          onPick ? (
            <button
              key={i}
              type="button"
              className={cx(styles.sentence, picked === i && styles.sentencePicked)}
              aria-pressed={picked === i}
              onClick={() => {
                onPick(i);
              }}
            >
              {sentence}
            </button>
          ) : (
            <span key={i}>{`${sentence} `}</span>
          ),
        )}
      </p>
    </article>
  );
}

function PickMission({
  mission,
  mode,
  onDone,
  onMessage,
}: MissionProps<Extract<Mission, { kind: 'pick' }>>) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [wrong, setWrong] = useState(0);
  const sound = useGameSound();
  const check = () => {
    const ok =
      chosen.length === mission.answer.length && mission.answer.every((id) => chosen.includes(id));
    if (ok || mode === 'assessment') {
      sound(ok ? 'correct' : 'tap');
      onDone({ correct: ok, wrong: wrong + (ok ? 0 : 1) });
      return;
    }
    sound('wrong');
    setWrong(wrong + 1);
    const missing = mission.answer.filter((id) => !chosen.includes(id)).length;
    const extra = chosen.filter((id) => !mission.answer.includes(id)).length;
    onMessage(
      'try',
      extra > 0
        ? 'اخترت شيئًا لم يُذكر في النص. ارجع إلى النص.'
        : `بقي ${String(missing)} لم تختره بعد.`,
    );
  };
  return (
    <div className={styles.mission}>
      <p className={styles.prompt}>{mission.prompt}</p>
      <ul className={styles.things} aria-label="الأشياء">
        {mission.things.map((thing) => {
          const on = chosen.includes(thing.id);
          return (
            <li key={thing.id}>
              <button
                type="button"
                className={cx(kit.tile, styles.thing)}
                aria-pressed={on}
                onClick={() => {
                  setChosen(on ? chosen.filter((id) => id !== thing.id) : [...chosen, thing.id]);
                }}
              >
                <Art id={thing.art} className={kit.tileArt} />
                <span className={kit.tileLabel}>{thing.name}</span>
                {on ? (
                  <span className={styles.tick} aria-hidden="true">
                    ✓
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" className={kit.primary} disabled={chosen.length === 0} onClick={check}>
        <CheckCircle2 aria-hidden="true" />
        تمّ
      </button>
    </div>
  );
}

function PlaceMission({
  mission,
  mode,
  onDone,
  onMessage,
}: MissionProps<Extract<Mission, { kind: 'place' }>>) {
  const [wrong, setWrong] = useState(0);
  const [placedAt, setPlacedAt] = useState<string | null>(null);
  const sound = useGameSound();
  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (_item, zone) => {
      if (placedAt) return;
      const ok = zone === mission.answer;
      if (!ok && mode === 'training') {
        sound('wrong');
        setWrong(wrong + 1);
        onMessage('try', 'ليس هذا المكان. اقرأ النص مرة أخرى.');
        return;
      }
      sound(ok ? 'correct' : 'tap');
      setPlacedAt(zone);
      window.setTimeout(() => {
        onDone({ correct: ok, wrong: wrong + (ok ? 0 : 1) });
      }, 600);
    },
  });
  return (
    <div className={styles.mission}>
      <p className={styles.prompt}>{mission.prompt}</p>
      <div className={styles.placeRow}>
        {placedAt ? null : (
          <button
            type="button"
            className={cx(kit.tile, styles.thing)}
            aria-label={mission.thing.name}
            {...itemProps(mission.thing.id)}
          >
            <Art id={mission.thing.art} className={kit.tileArt} />
            <span className={kit.tileLabel}>{mission.thing.name}</span>
          </button>
        )}
      </div>
      <ul className={styles.things} aria-label="الأماكن">
        {mission.places.map((place) => (
          <li key={place.id}>
            <button
              type="button"
              className={cx(kit.zone, styles.place, placedAt === place.id && kit.zoneFilled)}
              aria-label={place.name}
              {...zoneProps(place.id)}
            >
              <Art id={place.art} size="4rem" />
              <span className={kit.tileLabel}>{place.name}</span>
              {placedAt === place.id ? (
                <Art id={mission.thing.art} size="2.5rem" className={kit.pop} />
              ) : null}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function OrderMission({
  mission,
  mode,
  random,
  onDone,
  onMessage,
}: MissionProps<Extract<Mission, { kind: 'order' }>>) {
  const items = useMemo(
    () =>
      shuffle(
        mission.events.map((event, i) => ({
          id: String(i),
          label: event,
          content: <span>{event}</span>,
        })),
        random,
      ),
    [mission, random],
  );
  return (
    <div className={styles.mission}>
      <p className={styles.prompt}>{mission.prompt}</p>
      <SequenceBoard
        items={items}
        answers={[mission.events.map((_, i) => String(i))]}
        mode={mode}
        slotLabel={(i) => `الحدث ${String(i + 1)}`}
        onMessage={onMessage}
        onSolved={(result) => {
          onDone({ correct: result.correct, wrong: result.wrongChecks });
        }}
      />
    </div>
  );
}

function HighlightMission({
  mission,
  text,
  mode,
  onDone,
  onMessage,
}: MissionProps<Extract<Mission, { kind: 'highlight' }>>) {
  const [picked, setPicked] = useState<number | null>(null);
  const [wrong, setWrong] = useState(0);
  const sound = useGameSound();
  return (
    <div className={styles.mission}>
      <p className={styles.prompt}>{mission.prompt}</p>
      <Passage
        text={text}
        picked={picked}
        onPick={(index) => {
          setPicked(index);
          const ok = index === mission.answer;
          if (!ok && mode === 'training') {
            sound('wrong');
            setWrong(wrong + 1);
            onMessage('try', 'اقرأ الجمل مرة أخرى: أيّها يجيب عن السؤال؟');
            return;
          }
          sound(ok ? 'correct' : 'tap');
          window.setTimeout(() => {
            onDone({ correct: ok, wrong: wrong + (ok ? 0 : 1) });
          }, 600);
        }}
      />
    </div>
  );
}

/** One mission of a reading text, with the right interaction for its kind. */
export function MissionView(props: MissionProps<Mission>) {
  const { mission } = props;
  switch (mission.kind) {
    case 'pick':
      return <PickMission {...props} mission={mission} />;
    case 'place':
      return <PlaceMission {...props} mission={mission} />;
    case 'order':
      return <OrderMission {...props} mission={mission} />;
    case 'highlight':
      return <HighlightMission {...props} mission={mission} />;
  }
}
