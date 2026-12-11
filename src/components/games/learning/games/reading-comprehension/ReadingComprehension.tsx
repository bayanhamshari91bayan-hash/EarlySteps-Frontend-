import { PASSAGES } from '@/components/games/learning/content/reading';
import type { LearningGameProps } from '@/components/games/learning/types';
import { ReadingGame } from '../reading-shared/ReadingGame';

/** Reading comprehension: main idea, detail, sequence and simple inference on a short passage. */
export function ReadingComprehension(props: LearningGameProps) {
  const texts = PASSAGES[props.level].length > 0 ? PASSAGES[props.level] : PASSAGES.medium;
  return <ReadingGame {...props} texts={texts} scene="library" place="ركن القراءة" count={2} />;
}
