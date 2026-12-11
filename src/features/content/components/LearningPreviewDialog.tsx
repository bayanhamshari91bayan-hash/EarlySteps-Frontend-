import {
  LearningGameSession,
  type Difficulty,
  type LearningGameDefinition,
} from '@/components/games';
import { Modal } from '@/components/ui/Modal';

import styles from './content.module.css';

export interface LearningPreviewDialogProps {
  game: LearningGameDefinition;
  /** A level fixed in the saved slug; otherwise the game's first level. */
  level?: Difficulty | null;
  onClose: () => void;
}

/**
 * Admin preview of a learning game. Nothing is recorded: the preview runs the same session the
 * child plays, with the end screen saying it is a preview. Client revision 2026-12-09: no level
 * (age) picker — the game opens at its saved level, or its first one.
 */
export function LearningPreviewDialog({ game, level = null, onClose }: LearningPreviewDialogProps) {
  return (
    <Modal isOpen size="lg" title={`معاينة: ${game.name}`} onClose={onClose}>
      <p className={styles.muted}>{`الهدف التعليمي: ${game.objective}`}</p>
      <p
        className={styles.muted}
      >{`طريقة اللعب: ${game.mechanic} · البيئة: ${game.environment}`}</p>
      <LearningGameSession
        game={game}
        level={level ?? game.levels[0] ?? 'easy'}
        onExit={onClose}
        exitLabel="إغلاق المعاينة"
      />
    </Modal>
  );
}
