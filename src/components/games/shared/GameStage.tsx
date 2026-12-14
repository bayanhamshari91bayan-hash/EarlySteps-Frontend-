import { useCarry } from '@/components/games/shared/useCarry';
import { Guide } from '@/components/games/shared/Adventure';
import { mediaKeys } from '@/services/media/localMedia';
import type { ReactNode, Ref } from 'react';

import {
  CHOICE_HINTS,
  QuestionProgress,
  questionSpeech,
  ReadAloudButton,
} from '@/components/players';
import { ServerImage } from '@/components/shared/ServerImage';

import type { GameQuestion, GameTemplate } from '../types';

import styles from './Game.module.css';

export interface GameStageProps {
  selection?: readonly string[];
  template: GameTemplate;
  question: GameQuestion;
  index: number;
  total: number;
  /** Receives focus when the next challenge appears. */
  promptRef?: Ref<HTMLHeadingElement>;
  /** The challenge (one question's interaction). */
  children: ReactNode;
  /** Next / finish controls. */
  footer: ReactNode;
}

/**
 * The shared Early Steps game stage: the game's identity, progress, the real question (text and
 * image from the server), a short instruction, the challenge and the controls.
 */
export function GameStage({
  selection = [],
  template,
  question,
  index,
  total,
  promptRef,
  children,
  footer,
}: GameStageProps) {
  const carry = useCarry();
  const Icon = template.icon;
  const instruction = template.questionTypes.includes(question.type)
    ? template.instruction
    : CHOICE_HINTS[question.type];
  return (
    <section
      {...carry}
      className={styles.stage}
      data-tone={template.tone}
      aria-label={template.name}
    >
      <header className={styles.stageHead}>
        <span className={styles.stageIcon} aria-hidden="true">
          <Icon />
        </span>
        <div className={styles.stageTitles}>
          <p className={styles.stageName}>{template.name}</p>
          <p className={styles.stagePurpose}>{template.purpose}</p>
        </div>
      </header>
      <Guide instruction={instruction} stars={index} />
      <QuestionProgress current={index + 1} total={total} noun="المستوى" />
      <div className={styles.prompt}>
        <h2 ref={promptRef} tabIndex={-1} className={styles.promptText}>
          {question.text || 'مهمة جديدة'}
        </h2>
        <ReadAloudButton
          text={questionSpeech(
            question.text,
            question.options.map((option) => option.text),
          )}
        />
        <ServerImage
          path={question.imageUrl}
          mediaKey={mediaKeys.question(question.id)}
          alt=""
          className={styles.promptImage}
        />
        <p className={styles.instruction}>{instruction}</p>
      </div>
      <div className="es-dock" data-dock="answer">
        <b aria-hidden="true">🎒</b>{' '}
        {selection.length
          ? selection.map((id, i) => (
              <span key={id}>
                {question.options.find((o) => o.id === id && o.text)?.text ?? String(i + 1)}
              </span>
            ))
          : 'اسحب اختيارك هنا أو المسه'}
      </div>
      {children}
      <div className={styles.footer}>{footer}</div>
    </section>
  );
}
