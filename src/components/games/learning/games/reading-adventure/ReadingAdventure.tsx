import { ADVENTURES } from '@/components/games/learning/content/reading';
import type { LearningGameProps } from '@/components/games/learning/types';
import { ReadingGame } from '../reading-shared/ReadingGame';

/** Reading adventure: a short story and missions (select, place, order) in the story's world. */
export function ReadingAdventure(props: LearningGameProps) {
  const texts = ADVENTURES[props.level].length > 0 ? ADVENTURES[props.level] : ADVENTURES.medium;
  return <ReadingGame {...props} texts={texts} scene="city" place="مغامرة القراءة" count={2} />;
}
