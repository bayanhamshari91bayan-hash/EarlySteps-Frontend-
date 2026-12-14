import { Guide, Trail } from '@/components/games/shared/Adventure';
import { mediaKeys } from '@/services/media/localMedia';
import { ArrowLeft, ArrowRight, Flag, RotateCcw, SkipForward } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import {
  AnswerTile,
  questionSpeech,
  ReadAloudButton,
  CHOICE_HINTS,
  nextChoiceSelection,
  QuestionProgress,
  toChoiceAnswer,
  type AnswerTileState,
  type ChoiceAnswer,
} from '@/components/players';
import { ApiErrorAlert } from '@/components/shared/ApiErrorAlert';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Feedback';
import { Card } from '@/components/ui/Card';
import { ServerImage } from '@/components/shared/ServerImage';

import { useSubmitAnswer } from '../api/assessmentMutations';
import { belongsTo, isAnswerable } from '../state/assessmentRun';
import type { AssessmentCategory, AssessmentQuestion } from '../types';

import styles from './AssessmentQuestionRunner.module.css';
import { CategoryIntro } from './CategoryIntro';

/** The questions a run went through: all of them (answered or skipped) and the answered ones. */
export interface RunProgress {
  processed: readonly string[];
  answered: readonly string[];
}

export interface AssessmentQuestionRunnerProps {
  assessmentId: string;
  questions: readonly AssessmentQuestion[];
  /** After the last question. */
  onFinished: (run: RunProgress) => void;
  /** Back to the category picker; the questions done so far stay done (answers are final). */
  onExit?: (run: RunProgress) => void;
  /** Label of the last question's button. */
  finishLabel?: string;
  /**
   * A ready test (code content): each answer is handed here instead of being sent to the server,
   * and the next question follows at once.
   */
  onLocalAnswer?: (answer: ChoiceAnswer) => void;
  /**
   * The assessment's categories, in order, and the ones already introduced: before the first
   * question of a category not yet introduced the child sees its name and icon (2026-12-12).
   */
  categories?: readonly AssessmentCategory[];
  introduced?: ReadonlySet<string>;
  onIntroduce?: (categoryId: string) => void;
}

function tileState(optionId: string, selection: readonly string[]): AnswerTileState {
  return selection.includes(optionId) ? 'selected' : 'idle';
}

/**
 * Plays the server's questions in order. Answers are not marked right or wrong (assessment, not
 * a quiz). Each answer is sent on "التالي"; the next question only appears once the server
 * accepted it. Unsupported question types are shown honestly and can be skipped.
 */
export function AssessmentQuestionRunner({
  assessmentId,
  questions,
  onFinished,
  onExit,
  finishLabel = 'إنهاء التقييم',
  onLocalAnswer,
  categories = [],
  introduced,
  onIntroduce,
}: AssessmentQuestionRunnerProps) {
  const [index, setIndex] = useState(0);
  const [selection, setSelection] = useState<string[]>([]);
  const [answered, setAnswered] = useState<readonly string[]>([]);
  const promptRef = useRef<HTMLParagraphElement>(null);
  const sending = useRef(false);
  const submit = useSubmitAnswer();

  const total = questions.length;
  const question = questions[index];
  const isLast = index === total - 1;

  const categoryIndex = question
    ? categories.findIndex((category) => belongsTo(question, category))
    : -1;
  const category = categories[categoryIndex];
  const showIntro =
    category !== undefined && introduced !== undefined && !introduced.has(category.id);

  useEffect(() => {
    if (index > 0 && !showIntro) promptRef.current?.focus();
  }, [index, showIntro]);

  if (!question) return null;
  if (showIntro) {
    return (
      <CategoryIntro
        category={category}
        index={categoryIndex}
        onStart={() => {
          onIntroduce?.(category.id);
        }}
      />
    );
  }
  const supported = isAnswerable(question);
  const { type } = question;
  const answer =
    type === null ? null : toChoiceAnswer(question.id, type, question.options.length, selection);

  const processedUpTo = (count: number) => questions.slice(0, count).map((item) => item.id);

  const advance = (answeredIds: readonly string[]) => {
    if (isLast) {
      onFinished({ processed: processedUpTo(total), answered: answeredIds });
      return;
    }
    submit.reset();
    setSelection([]);
    setIndex(index + 1);
  };

  const send = (choice: ChoiceAnswer | null) => {
    if (choice === null || sending.current) return;
    if (onLocalAnswer) {
      onLocalAnswer(choice);
      const next = [...answered, question.id];
      setAnswered(next);
      advance(next);
      return;
    }
    sending.current = true;
    submit.mutate(
      { assessmentId, answer: choice },
      {
        onError: () => {
          sending.current = false;
        },
        onSuccess: () => {
          if (!isLast) sending.current = false;
          const next = [...answered, question.id];
          setAnswered(next);
          advance(next);
        },
      },
    );
  };

  const sendAndAdvance = () => {
    if (!supported) {
      advance(answered);
      return;
    }
    send(answer);
  };

  /**
   * Client revision 2026-12-12: no score, no stars, no "answer chosen" step — a single choice (or
   * a complete order) is sent at once and the next question appears. Multi-select keeps «التالي»
   * because only the child knows when the selection is complete.
   */
  const choose = (optionId: string) => {
    if (type === null) return;
    const next = nextChoiceSelection(type, selection, optionId);
    setSelection(next);
    const isComplete =
      type === 'SingleChoice' || (type === 'Sequence' && next.length === question.options.length);
    if (isComplete) send(toChoiceAnswer(question.id, type, question.options.length, next));
  };
  const showAction = !supported || type === 'MultiSelect' || submit.isError;

  let actionLabel = 'تخطّي السؤال';
  if (supported) actionLabel = isLast ? finishLabel : 'التالي';

  return (
    <section className={styles.runner} aria-labelledby="assessment-section-title">
      <div className={styles.header}>
        <div className={styles.headerText}>
          <h2 id="assessment-section-title" className={styles.title}>
            {question.sectionTitle ?? 'أسئلة التقييم'}
          </h2>
        </div>
        {onExit ? (
          <Button
            variant="ghost"
            size="sm"
            iconStart={<ArrowRight aria-hidden="true" />}
            disabled={submit.isPending}
            onClick={() => {
              onExit({ processed: processedUpTo(index), answered });
            }}
          >
            العودة إلى مقدمة التقييم
          </Button>
        ) : null}
      </div>

      <Card className={styles.card}>
        <Guide instruction={type === null ? 'اختر إجابتك' : CHOICE_HINTS[type]} />
        <div aria-hidden="true" className={styles.journey}>
          <svg
            viewBox="0 0 64 50"
            style={{ insetInlineStart: String((94 * index) / Math.max(1, total - 1)) + '%' }}
          >
            <path fill="#ee9952" d="M6 29L3 3 23 12Q32 8 41 12L61 3 58 29Q53 47 32 47T6 29" />
            <path fill="#fff3d9" d="M7 28Q16 16 32 33Q49 16 57 28Q51 47 32 47T7 28" />
            <g fill="#242544">
              <circle cx="20" cy="23" r="3" />
              <circle cx="44" cy="23" r="3" />
              <ellipse cx="32" cy="34" rx="4" ry="3" />
            </g>
          </svg>
        </div>
        <QuestionProgress current={index + 1} total={total} />
        <p ref={promptRef} tabIndex={-1} className={styles.prompt}>
          {question.text}
        </p>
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
          className={styles.image}
        />

        {supported && type !== null ? (
          <>
            <p className={styles.hint}>{CHOICE_HINTS[type]}</p>
            <div className={styles.answers} role="group" aria-label="الإجابات">
              {question.options.map((option) => {
                const position = selection.indexOf(option.id);
                return (
                  <AnswerTile
                    key={option.id}
                    label={option.text}
                    imagePath={option.imageUrl}
                    imageKey={mediaKeys.option(option.id)}
                    badge={
                      type === 'Sequence' && position >= 0 ? (position + 1).toString() : undefined
                    }
                    state={tileState(option.id, selection)}
                    disabled={submit.isPending}
                    onClick={() => {
                      choose(option.id);
                    }}
                  />
                );
              })}
            </div>
            {type === 'Sequence' && selection.length > 0 ? (
              <Button
                variant="outline"
                iconStart={<RotateCcw aria-hidden="true" />}
                disabled={submit.isPending}
                onClick={() => {
                  setSelection([]);
                }}
              >
                إعادة الترتيب
              </Button>
            ) : null}
            {type === 'Sequence' && (
              <Trail
                ids={selection}
                options={question.options}
                change={setSelection}
                disabled={submit.isPending}
              />
            )}
          </>
        ) : (
          <Alert tone="warning">
            لا يمكن الإجابة عن هذا السؤال: لم يُرسل الخادم خيارات له. يمكنك تخطّيه، لكن قد لا يقبل
            الخادم إنهاء التقييم قبل إصلاحه.
          </Alert>
        )}

        {question.isLocalContent ? (
          <Alert tone="info">
            تُعرض آخر خيارات محفوظة لهذا السؤال على هذا المتصفح، ويُتحقق من إجابتك عند الإرسال.
          </Alert>
        ) : null}
        <ApiErrorAlert error={submit.error} />

        {showAction ? (
          <div className={styles.actions}>
            <Button
              size="lg"
              disabled={supported && answer === null}
              isLoading={submit.isPending}
              iconStart={supported ? undefined : <SkipForward aria-hidden="true" />}
              iconEnd={isLast ? <Flag aria-hidden="true" /> : <ArrowLeft aria-hidden="true" />}
              onClick={sendAndAdvance}
            >
              {actionLabel}
            </Button>
          </div>
        ) : null}
      </Card>
    </section>
  );
}
