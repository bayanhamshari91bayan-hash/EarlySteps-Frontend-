import { shuffle } from '@/components/games/learning/kit/random';

import type { MissionSpec, WorldId } from './content';

/**
 * Platform layouts of the three worlds (game units: a 1280 × 720 view). The child starts on the
 * right and travels left, in the reading direction of Arabic, to the exit door. There are no pits
 * and nothing to fall into: the ground runs the whole width. Platforms are one-way (the child can
 * jump up through them), and every platform is reachable with a normal jump from the ground or a
 * lower platform — the tests check this.
 */

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const GROUND_TOP = 640;
export const WORLD_WIDTH = 3300;
export const START_X = WORLD_WIDTH - 170;
/** Left part of the world kept free for the exit door(s). */
export const EXIT_ZONE_END = 720;

/** Physics tuned for children: a generous jump, slow fall, no running speed to master. */
export const PHYSICS = {
  gravity: 1500,
  walkSpeed: 300,
  jumpVelocity: 760,
  assistedJumpVelocity: 860,
  /** Height of a normal jump (v² / 2g). */
  get jumpHeight(): number {
    return (this.jumpVelocity * this.jumpVelocity) / (2 * this.gravity);
  },
} as const;

export interface PlatformSpec {
  /** Centre x and top edge y. */
  x: number;
  top: number;
  width: number;
  /** Moving platforms (space): offset range and axis. */
  move?: { axis: 'x' | 'y'; range: number; speed: number };
}

export interface Point {
  x: number;
  y: number;
}

const LETTER_LIFT = 78;

const PLATFORMS: Record<WorldId, readonly PlatformSpec[]> = {
  garden: [
    { x: 2700, top: 520, width: 260 },
    { x: 2380, top: 410, width: 220 },
    { x: 2020, top: 520, width: 300 },
    { x: 1660, top: 400, width: 240 },
    { x: 1320, top: 510, width: 280 },
    { x: 1000, top: 405, width: 220 },
  ],
  school: [
    { x: 2730, top: 510, width: 240 },
    { x: 2440, top: 395, width: 210 },
    { x: 2130, top: 505, width: 260 },
    { x: 1830, top: 390, width: 220 },
    { x: 1530, top: 500, width: 240 },
    { x: 1240, top: 400, width: 220 },
    { x: 970, top: 300, width: 190 },
  ],
  space: [
    { x: 2720, top: 505, width: 230 },
    {
      x: 2390,
      top: 420,
      width: 190,
      move: { axis: 'x', range: 90, speed: 60 },
    },
    { x: 2060, top: 330, width: 210 },
    {
      x: 1740,
      top: 460,
      width: 200,
      move: { axis: 'y', range: 60, speed: 45 },
    },
    { x: 1400, top: 380, width: 220 },
    {
      x: 1060,
      top: 480,
      width: 210,
      move: { axis: 'x', range: 80, speed: 55 },
    },
  ],
};

const GROUND_SLOTS: readonly number[] = [2880, 2540, 2200, 1850, 1500, 1150, 850];

export function platformsOf(world: WorldId): readonly PlatformSpec[] {
  return PLATFORMS[world];
}

/** Where letters may float: above the ground and above each platform's resting position. */
export function letterSlots(world: WorldId): {
  ground: Point[];
  raised: Point[];
} {
  return {
    ground: GROUND_SLOTS.map((x) => ({ x, y: GROUND_TOP - LETTER_LIFT })),
    raised: PLATFORMS[world].map((p) => ({ x: p.x, y: p.top - LETTER_LIFT })),
  };
}

export interface LetterPlacement extends Point {
  letter: string;
  /** Index in the word for letters of the word; null for a distractor. */
  index: number | null;
}

/**
 * Places the letters to collect and the distractors. Easy: on the ground, in reading order from
 * the start (right) towards the door (left), with the distractor among them. Medium and hard:
 * randomly over ground and platforms, so the child must look for the right letter.
 */
export function placeLetters(
  spec: MissionSpec,
  random: () => number = Math.random,
): LetterPlacement[] {
  const needed: { letter: string; index: number | null }[] = spec.letters
    .map((letter, index) => ({ letter, index }))
    .filter((entry) => !spec.given[entry.index]);
  const distractors: { letter: string; index: number | null }[] = spec.distractors.map(
    (letter) => ({ letter, index: null }),
  );
  const { ground, raised } = letterSlots(spec.world);

  if (spec.orderedPlacement) {
    // Ground slots right → left; the distractor takes a random place in the line.
    const items = [...needed];
    for (const distractor of distractors) {
      const at = 1 + Math.floor(random() * items.length);
      items.splice(at, 0, distractor);
    }
    const slots = [...ground, ...raised].slice(0, items.length);
    return items.map((item, i) => {
      const slot = slots[i] ?? {
        x: GROUND_SLOTS[0] ?? START_X,
        y: GROUND_TOP - LETTER_LIFT,
      };
      return { ...item, x: slot.x, y: slot.y };
    });
  }

  const items = [...needed, ...distractors];
  const slots = shuffle([...ground, ...raised], random).slice(0, items.length);
  return shuffle(items, random).map((item, i) => {
    const slot = slots[i] ?? {
      x: GROUND_SLOTS[i % GROUND_SLOTS.length] ?? START_X,
      y: GROUND_TOP - LETTER_LIFT,
    };
    return { ...item, x: slot.x, y: slot.y };
  });
}

/** Exit door positions (one door, or three signed doors for the hard reading challenge). */
export function doorPositions(count: number): number[] {
  if (count <= 1) return [260];
  return [180, 400, 620].slice(0, count);
}

/**
 * A platform is reachable when, from the ground or from a lower platform it overlaps horizontally
 * within one jump's air distance, the climb is smaller than a normal jump.
 */
export function unreachablePlatforms(world: WorldId): PlatformSpec[] {
  const list = PLATFORMS[world];
  const climb = PHYSICS.jumpHeight - 20;
  const airDistance = 260;
  const standing: { left: number; right: number; top: number }[] = [
    { left: 0, right: WORLD_WIDTH, top: GROUND_TOP },
  ];
  const reached = new Set<PlatformSpec>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const platform of list) {
      if (reached.has(platform)) continue;
      const range = platform.move ? platform.move.range : 0;
      const top = platform.top + (platform.move?.axis === 'y' ? range : 0);
      const left = platform.x - platform.width / 2;
      const right = platform.x + platform.width / 2;
      const ok = standing.some(
        (from) =>
          from.top - top <= climb &&
          from.top - top >= -400 &&
          left - airDistance <= from.right &&
          right + airDistance >= from.left,
      );
      if (ok) {
        reached.add(platform);
        standing.push({ left, right, top });
        changed = true;
      }
    }
  }
  return list.filter((platform) => !reached.has(platform));
}
