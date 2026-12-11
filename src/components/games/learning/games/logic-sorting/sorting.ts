import type { Difficulty } from '@/components/games/real/types';
import {
  PICTURE_WORDS,
  TOPIC_LABELS,
  type WordTopic,
} from '@/components/games/learning/content/words';
import type { ArtId } from '@/components/games/learning/kit/art';
import { pick, shuffle } from '@/components/games/learning/kit/random';

export type Form = 'circle' | 'square' | 'triangle';
export type Tint = 'red' | 'blue' | 'yellow';
export type Size = 'big' | 'small';

export type SortItem =
  | { id: string; kind: 'shape'; form: Form; tint: Tint; size: Size }
  | { id: string; kind: 'picture'; art: ArtId; word: string; topic: WordTopic };

export interface SortBox {
  id: string;
  label: string;
  accepts: (item: SortItem) => boolean;
  sample?: { form?: Form; tint?: Tint; size?: Size };
}

export interface SortRound {
  rule: string;
  boxes: SortBox[];
  items: SortItem[];
}

export const FORM_NAMES: Record<Form, string> = {
  circle: 'دوائر',
  square: 'مربعات',
  triangle: 'مثلثات',
};
export const FORM_ONE: Record<Form, string> = { circle: 'دائرة', square: 'مربع', triangle: 'مثلث' };
export const TINT_NAMES: Record<Tint, string> = { red: 'حمراء', blue: 'زرقاء', yellow: 'صفراء' };
export const TINT_ONE: Record<Tint, string> = { red: 'أحمر', blue: 'أزرق', yellow: 'أصفر' };
export const SIZE_NAMES: Record<Size, string> = { big: 'كبيرة', small: 'صغيرة' };
export const SIZE_ONE: Record<Size, string> = { big: 'كبير', small: 'صغير' };

const FORMS: Form[] = ['circle', 'square', 'triangle'];
const TINTS: Tint[] = ['red', 'blue', 'yellow'];

export function itemName(item: SortItem): string {
  if (item.kind === 'picture') return item.word;
  return `${FORM_ONE[item.form]} ${TINT_ONE[item.tint]} ${SIZE_ONE[item.size]}`;
}

function shapes(
  count: number,
  random: () => number,
  prefix: string,
  only?: { forms?: Form[]; tints?: Tint[] },
): SortItem[] {
  const forms = only?.forms ?? FORMS;
  const tints = only?.tints ?? TINTS;
  const all: SortItem[] = [];
  for (const form of forms) {
    for (const tint of tints) {
      for (const size of ['big', 'small'] as const) {
        all.push({ id: `${prefix}-${form}-${tint}-${size}`, kind: 'shape', form, tint, size });
      }
    }
  }
  return pick(all, count, random);
}

const isShape = (item: SortItem): item is Extract<SortItem, { kind: 'shape' }> =>
  item.kind === 'shape';

function byTint(random: () => number, count: number, tints: Tint[], prefix: string): SortRound {
  return {
    rule: 'صنّف حسب اللون',
    boxes: tints.map((tint) => ({
      id: tint,
      label: `أشكال ${TINT_NAMES[tint]}`,
      accepts: (item) => isShape(item) && item.tint === tint,
      sample: { tint, form: 'circle' },
    })),
    items: shapes(count, random, prefix, { tints }),
  };
}

function byForm(random: () => number, count: number, forms: Form[], prefix: string): SortRound {
  return {
    rule: 'صنّف حسب الشكل',
    boxes: forms.map((form) => ({
      id: form,
      label: FORM_NAMES[form],
      accepts: (item) => isShape(item) && item.form === form,
      sample: { form },
    })),
    items: shapes(count, random, prefix, { forms }),
  };
}

function bySize(random: () => number, prefix: string): SortRound {
  return {
    rule: 'صنّف حسب الحجم',
    boxes: (['big', 'small'] as Size[]).map((size) => ({
      id: size,
      label: `أشكال ${SIZE_NAMES[size]}`,
      accepts: (item) => isShape(item) && item.size === size,
      sample: { size, form: 'square' },
    })),
    items: shapes(8, random, prefix),
  };
}

function byUse(random: () => number, prefix: string): SortRound {
  const topics = pick<WordTopic>(['food', 'clothes', 'vehicles', 'school'], 3, random);
  const items = shuffle(
    topics.flatMap((topic) =>
      pick(
        PICTURE_WORDS.filter((word) => word.topic === topic),
        3,
        random,
      ).map((word): SortItem => ({
        id: `${prefix}-${word.art}`,
        kind: 'picture',
        art: word.art,
        word: word.word,
        topic,
      })),
    ),
    random,
  );
  return {
    rule: 'صنّف حسب الاستخدام',
    boxes: topics.map((topic) => ({
      id: topic,
      label: TOPIC_LABELS[topic],
      accepts: (item) => item.kind === 'picture' && item.topic === topic,
    })),
    items,
  };
}

function twoRules(random: () => number, prefix: string): SortRound {
  const tints = pick(TINTS, 2, random);
  const forms = pick(FORMS, 2, random);
  const boxes: SortBox[] = [];
  for (const tint of tints) {
    for (const form of forms) {
      boxes.push({
        id: `${tint}-${form}`,
        label: `${FORM_NAMES[form]} ${TINT_NAMES[tint]}`,
        accepts: (item) => isShape(item) && item.tint === tint && item.form === form,
        sample: { tint, form },
      });
    }
  }
  return {
    rule: 'صنّف حسب قاعدتين: الشكل واللون معًا',
    boxes,
    items: shapes(8, random, prefix, { forms, tints }),
  };
}

function andRule(random: () => number, prefix: string): SortRound {
  const tint = pick(TINTS, 1, random)[0] ?? 'blue';
  const items = shapes(9, random, prefix);
  return {
    rule: `ضع الأشكال الكبيرة ${TINT_NAMES[tint]} وحدها`,
    boxes: [
      {
        id: 'yes',
        label: `كبيرة و${TINT_NAMES[tint]}`,
        accepts: (item) => isShape(item) && item.size === 'big' && item.tint === tint,
        sample: { size: 'big', tint, form: 'circle' },
      },
      {
        id: 'no',
        label: 'كل الباقي',
        accepts: (item) => !(isShape(item) && item.size === 'big' && item.tint === tint),
      },
    ],
    items,
  };
}

export function sortRounds(level: Difficulty, random: () => number): SortRound[] {
  if (level === 'easy') {
    return [
      byTint(random, 6, pick(TINTS, 2, random), 'r0'),
      byForm(random, 6, pick(FORMS, 2, random), 'r1'),
    ];
  }
  if (level === 'medium') {
    return [byForm(random, 8, FORMS, 'r0'), bySize(random, 'r1'), byUse(random, 'r2')];
  }
  return [twoRules(random, 'r0'), andRule(random, 'r1'), byUse(random, 'r2')];
}
