import boy1 from '@/assets/images/avatars/boy-brown-hair.webp';
import boy2 from '@/assets/images/avatars/boy-purple-hair.webp';
import girl1 from '@/assets/images/avatars/girl-hair-bun.webp';
import girl2 from '@/assets/images/avatars/girl-hair-bow.webp';

/**
 * Picks a stable cartoon picture for a child from its id (client revision 2026-12-10): the same
 * child always gets the same picture and ring colour on every device. Nothing is stored — the
 * look is derived from the id and the gender the API returns. The pictures were supplied by the
 * client.
 */

export type KidGender = 'boy' | 'girl';

export interface KidLook {
  image: string;
  ring: string;
}

const IMAGES: Record<KidGender, readonly string[]> = {
  boy: [boy1, boy2],
  girl: [girl1, girl2],
};

const RINGS: Record<KidGender, readonly string[]> = {
  boy: ['#93c5fd', '#86d9ad', '#fbc27a', '#b4a3f5'],
  girl: ['#f5a3c7', '#c4b0f8', '#84d6c8', '#fbc27a'],
};

/** Small, stable string hash (FNV-1a). */
function hash(text: string): number {
  let value = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function pick(list: readonly string[], seed: number, salt: number): string {
  const item = list[(seed >>> salt) % list.length];
  if (item === undefined) throw new Error('empty list');
  return item;
}

export function kidLook(id: string, gender: KidGender): KidLook {
  const seed = hash(id);
  return { image: pick(IMAGES[gender], seed, 0), ring: pick(RINGS[gender], seed, 5) };
}
