import {
  NUMBER_STARS_LEVELS,
  ROBOT_CHARGE_LEVELS,
  STICKS_ADDITION_LEVELS,
} from '@/components/games/real/content';
import { NumberStars } from '@/components/games/real/number-stars/NumberStars';
import { RobotCharge } from '@/components/games/real/robot-charge/RobotCharge';
import { SticksAddition } from '@/components/games/real/sticks-addition/SticksAddition';
import { GameFrame } from '@/components/games/learning/kit/GameFrame';
import type { LearningGameProps } from '@/components/games/learning/types';

/**
 * The number games (2026-12-12) as learning games of «الرياضيات والحساب», inside the shared game
 * frame (place, audio instruction). Each level picks its content: easy to 5, medium to 10, hard
 * to 20. The engines live in `real/` with their own tests.
 */
export function NumberStarsGame({ level, mode, onComplete, random }: LearningGameProps) {
  return (
    <GameFrame
      scene="space"
      place="سماء الأرقام"
      instruction="اجمع النجمة التي عليها الرقم المطلوب."
      mode={mode}
    >
      <NumberStars
        level={NUMBER_STARS_LEVELS[level]}
        onComplete={onComplete}
        {...(random ? { random } : {})}
      />
    </GameFrame>
  );
}

export function SticksAdditionGame({ level, mode, onComplete, random }: LearningGameProps) {
  return (
    <GameFrame
      scene="workshop"
      place="ورشة العيدان"
      instruction="ضع العيدان في المنطقتين واضغط «دمج» لتعرف الناتج."
      mode={mode}
    >
      <SticksAddition
        level={STICKS_ADDITION_LEVELS[level]}
        onComplete={onComplete}
        {...(random ? { random } : {})}
      />
    </GameFrame>
  );
}

export function RobotChargeGame({ level, mode, onComplete, random }: LearningGameProps) {
  return (
    <GameFrame
      scene="lab"
      place="مختبر الروبوت"
      instruction="اختر ناتج الطرح الصحيح لتشحن بطارية الروبوت."
      mode={mode}
    >
      <RobotCharge
        level={ROBOT_CHARGE_LEVELS[level]}
        onComplete={onComplete}
        {...(random ? { random } : {})}
      />
    </GameFrame>
  );
}
