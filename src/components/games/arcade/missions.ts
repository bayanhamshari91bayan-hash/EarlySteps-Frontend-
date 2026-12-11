import type { Difficulty, RealGameSlug } from '../real/types';
import {
  CATCH_LEVELS,
  MAZE_LEVELS,
  MEMORY_PAIRS_LEVELS,
  SEQUENCE_LEVELS,
  SORT_LEVELS,
} from '../real/content';
import type { GameQuestion } from '../types';

export type Mode =
  'hunt' | 'pairs' | 'cargo' | 'order' | 'echo' | 'maze' | 'plan' | 'repair' | 'listen';
export interface Item {
  id: string;
  label: string;
  group?: string;
  station?: boolean;
  picture?: string;
}
export interface Mission {
  mode: Mode;
  story: string;
  items: Item[];
  goal: number;
  solutions?: readonly (readonly string[])[];
  maze?: typeof MAZE_LEVELS.easy;
  clue?: string;
  pattern?: readonly (readonly (string | null)[])[];
}
export function shuffle<T>(items: readonly T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = copy[i],
      b = copy[j];
    if (a !== undefined && b !== undefined) {
      copy[i] = b;
      copy[j] = a;
    }
  }
  return copy;
}
export function ordered(
  story: string,
  labels: readonly string[],
  solutions: readonly (readonly string[])[] = [labels],
): Mission {
  return {
    mode: 'order',
    story,
    items: shuffle(labels.map((label, i) => ({ id: String(i), label }))),
    goal: labels.length,
    solutions,
  };
}
export function pairs(story: string, values: readonly [string, string][]): Mission {
  return {
    mode: 'pairs',
    story,
    items: shuffle(
      values.flatMap(([a, b], i) =>
        [a, b].map((label, j) => ({ id: String(i) + '-' + String(j), label, group: String(i) })),
      ),
    ),
    goal: values.length,
  };
}
export function planMission(question: GameQuestion): Mission {
  return {
    mode: 'plan',
    story: question.text,
    items: question.options.map((o) => ({
      id: o.id,
      label: o.text,
      ...(o.imageUrl ? { picture: o.imageUrl } : {}),
    })),
    goal: question.options.length,
  };
}
export function boards(id: RealGameSlug, d: Difficulty): Mission[] {
  switch (id) {
    case 'memory-pairs': {
      const all = MEMORY_PAIRS_LEVELS[d].pairs.map(
        (p) => [p.a.label, p.b.label] as [string, string],
      );
      return [
        pairs('أيقظ النجوم التوأم. افتح نجمتين وتذكّر مكانهما.', all.slice(0, 2)),
        pairs(
          d === 'medium'
            ? 'صل الحرف بالكلمة التي تبدأ به.'
            : d === 'hard'
              ? 'صل العدد بالكمية المناسبة.'
              : 'ابحث عن التوأمين بعد أن بدّلا مكانهما.',
          all,
        ),
      ];
    }
    case 'sort-and-match': {
      const l = SORT_LEVELS[d];
      return [l.items.slice(0, 2), l.items.slice(2)]
        .filter((v) => v.length)
        .map((items) => ({
          mode: 'cargo',
          story: 'ساعد بائع السوق. خذ غرضاً ثم أوصله إلى الدكان المناسب.',
          items: [
            ...l.zones.map((z) => ({ id: z.id, label: z.label, station: true })),
            ...shuffle(items.map((t) => ({ id: t.id, label: t.visual.label, group: t.zoneId }))),
          ],
          goal: items.length,
        }));
    }
    case 'target-catch': {
      const l = CATCH_LEVELS[d];
      return [Math.ceil(l.goal / 2), Math.floor(l.goal / 2)].map((goal) => ({
        mode: 'hunt',
        story: l.prompt,
        goal,
        items: shuffle(
          [
            ...Array.from({ length: goal }, (_, i) => l.targets[i % l.targets.length]),
            ...l.distractors,
          ].map((v, i) => ({
            id: String(i),
            label: v?.label ?? '',
            group: i < goal ? 'yes' : 'no',
          })),
        ),
      }));
    }
    case 'sequence-train': {
      const stages = SEQUENCE_LEVELS[d].stages;
      return (
        stages.length === 1
          ? stages.flatMap((stage) => [{ ...stage, items: stage.items.slice(0, 2) }, stage])
          : stages
      ).map((s) =>
        ordered(
          s.prompt,
          s.items.map((v) => v.label),
        ),
      );
    }
    case 'learning-maze':
      return (
        d === 'hard'
          ? (['medium', 'hard'] as const)
          : d === 'medium'
            ? (['easy', 'medium'] as const)
            : (['easy', 'easy'] as const)
      ).map((k, index) => ({
        mode: 'maze',
        story: MAZE_LEVELS[k].prompt,
        items: [],
        goal: 1,
        maze:
          d === 'easy' && index === 1
            ? {
                ...MAZE_LEVELS[k],
                grid: MAZE_LEVELS[k].grid.map((row) => Array.from(row).reverse().join('')),
              }
            : MAZE_LEVELS[k],
      }));
  }
}

// Only deliberate choices affect local practice. Plan selections go directly to the existing runner.
export class Run {
  taken = new Set<string>();
  opened: string[] = [];
  order: string[] = [];
  held = '';
  mistakes = 0;
  points = 0;
  message = '';
  locked = false;
  done = false;
  constructor(readonly mission: Mission) {}
  needsRevealDelay() {
    return this.locked;
  }
  wrong(message: string) {
    this.mistakes++;
    this.message = message;
    return false;
  }
  success() {
    this.points++;
    this.done = this.points >= this.mission.goal;
    this.message = this.done ? 'وصلنا! اكتملت المهمة.' : 'أحسنت، تابع الرحلة!';
    return true;
  }
  choose(item: Item): boolean | null {
    if (this.done || this.locked || this.taken.has(item.id)) return null;
    const m = this.mission;
    switch (m.mode) {
      case 'pairs': {
        if (this.opened.includes(item.id)) return null;
        const first = m.items.find((v) => v.id === this.opened[0]);
        this.opened.push(item.id);
        if (!first) {
          this.message = 'أين توأمها؟';
          return null;
        }
        if (first.group !== item.group) {
          this.locked = true;
          return this.wrong('تذكّر مكانهما وجرّب نجمة أخرى');
        }
        this.taken.add(first.id);
        this.taken.add(item.id);
        this.opened = [];
        return this.success();
      }
      case 'cargo': {
        if (!item.station) {
          this.held = item.id;
          this.message = 'أوصل ' + item.label + ' إلى مكانه';
          return null;
        }
        const cargo = m.items.find((v) => v.id === this.held);
        if (!cargo) {
          this.message = 'خذ غرضاً أولاً';
          return null;
        }
        if (cargo.group !== item.id) return this.wrong('جرّب دكاناً آخر لهذا الغرض');
        this.taken.add(cargo.id);
        this.held = '';
        return this.success();
      }
      case 'order':
      case 'echo': {
        const next = [...this.order, item.label];
        if (!m.solutions?.some((s) => next.every((v, i) => s[i] === v)))
          return this.wrong('فكّر في الخطوة التالية وجرّب من جديد');
        this.order = next;
        if (m.mode === 'order') this.taken.add(item.id);
        return this.success();
      }
      case 'hunt':
      case 'repair':
      case 'listen':
        if (item.group !== 'yes') return this.wrong('انظر إلى الهدف وجرّب مرة أخرى');
        this.taken.add(item.id);
        return this.success();
      default:
        return null;
    }
  }
}
