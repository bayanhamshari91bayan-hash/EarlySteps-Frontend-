import type { Difficulty } from '@/components/games/real/types';
import { pick } from '@/components/games/learning/kit/random';

export type VehicleType = 'car' | 'bus' | 'truck';
export type VehicleColor = 'red' | 'blue' | 'yellow' | 'green';

export interface Vehicle {
  id: number;
  type: VehicleType;
  color: VehicleColor;
}

export interface TrafficRule {
  text: string;
  allows: (vehicle: Vehicle) => boolean;
}

export const TYPE_NAMES: Record<VehicleType, string> = {
  car: 'سيارة',
  bus: 'حافلة',
  truck: 'شاحنة',
};
export const COLOR_NAMES: Record<VehicleColor, { m: string; f: string }> = {
  red: { m: 'أحمر', f: 'حمراء' },
  blue: { m: 'أزرق', f: 'زرقاء' },
  yellow: { m: 'أصفر', f: 'صفراء' },
  green: { m: 'أخضر', f: 'خضراء' },
};
export const COLOR_FILL: Record<VehicleColor, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  yellow: '#facc15',
  green: '#22c55e',
};

export function vehicleName(vehicle: Vehicle): string {
  return `${TYPE_NAMES[vehicle.type]} ${COLOR_NAMES[vehicle.color].f}`;
}

const TYPES: VehicleType[] = ['car', 'bus', 'truck'];
const COLORS: VehicleColor[] = ['red', 'blue', 'yellow', 'green'];

const MEDIUM_RULES: readonly TrafficRule[] = [
  { text: 'اسمح بمرور الحافلات فقط.', allows: (v) => v.type === 'bus' },
  { text: 'اسمح بمرور السيارات الزرقاء فقط.', allows: (v) => v.color === 'blue' },
  { text: 'أوقف الشاحنات، واسمح بمرور كل ما عداها.', allows: (v) => v.type !== 'truck' },
  { text: 'اسمح بمرور المركبات الصفراء فقط.', allows: (v) => v.color === 'yellow' },
];

const HARD_RULES: readonly TrafficRule[] = [
  {
    text: 'اسمح بمرور الحافلات الحمراء فقط.',
    allows: (v) => v.type === 'bus' && v.color === 'red',
  },
  {
    text: 'اسمح بمرور السيارات، أو أي مركبة خضراء.',
    allows: (v) => v.type === 'car' || v.color === 'green',
  },
  {
    text: 'أوقف كل مركبة زرقاء، وأوقف الشاحنات أيضًا.',
    allows: (v) => v.color !== 'blue' && v.type !== 'truck',
  },
  {
    text: 'اسمح بمرور الشاحنات التي ليست صفراء.',
    allows: (v) => v.type === 'truck' && v.color !== 'yellow',
  },
];

export interface TrafficPlan {
  rules: TrafficRule[];
  /** Index of the first vehicle under the second rule (the rule switches mid-game). */
  switchAt: number;
  vehicles: Vehicle[];
}

export function trafficPlan(level: Difficulty, random: () => number): TrafficPlan {
  const count = level === 'hard' ? 12 : 10;
  const rules = pick(level === 'hard' ? HARD_RULES : MEDIUM_RULES, 2, random);
  const switchAt = Math.floor(count / 2);
  const vehicles: Vehicle[] = [];
  for (let i = 0; i < count; i += 1) {
    const rule = rules[i < switchAt ? 0 : 1];
    // About half of the vehicles should be allowed, so both "go" and "stop" are practised.
    const wantAllowed = random() < 0.5;
    let vehicle: Vehicle = { id: i, type: 'car', color: 'red' };
    for (let attempt = 0; attempt < 30; attempt += 1) {
      vehicle = {
        id: i,
        type: pick(TYPES, 1, random)[0] ?? 'car',
        color: pick(COLORS, 1, random)[0] ?? 'red',
      };
      if (!rule || rule.allows(vehicle) === wantAllowed) break;
    }
    vehicles.push(vehicle);
  }
  return { rules, switchAt, vehicles };
}
