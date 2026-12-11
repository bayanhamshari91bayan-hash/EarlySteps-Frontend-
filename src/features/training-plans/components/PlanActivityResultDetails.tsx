import { mediaKeys } from '@/services/media/localMedia';
import { CalendarCheck, CircleCheck, CircleX, Gauge, Timer } from 'lucide-react';
import { useState } from 'react';

import { CHOICE_TYPE_LABELS, toChoiceQuestionType } from '@/components/players';
import { AnswerOptionList } from '@/components/shared/AnswerOptionList';
import { ApiErrorAlert } from '@/components/shared/ApiErrorAlert';
import { ServerImage } from '@/components/shared/ServerImage';
import { Badge } from '@/components/ui/Badge';
import type { ActivityType } from '@/services/api/activityType';
import { HTTP_STATUS } from '@/services/http/httpStatus';
import { Spinner } from '@/components/ui/Feedback';

import type { PlanActivityResult } from '../api/trainingPlansApi';
import { usePlanActivityResult } from '../api/trainingPlansQueries';

import styles from './plans.module.css';

export interface PlanActivityResultDetailsProps {
  childId: string;
  planActivityId: string;
  title: string;
  initiallyOpen?: boolean;
  /** Games are saved as one result (score and counts), never question by question. */
  activityType?: ActivityType | null;
  /** Inside the result box: the content only, loaded at once, without the «عرض…» toggle. */
  bare?: boolean;
}

/**
 * The child's answers to a submitted activity (`GET …/{planActivityId}/result`, Specialist only),
 * loaded the first time the details are opened. Client revision 2026-11: one separated card per
 * question («السؤال n», type, the child's answer, the correct answer and a ✓ / ✕ chip with text —
 * never colour alone). The server sends the child's choices and a verdict per question, not the
 * correct answers: the correct answer is shown only when the verdict says the child's answer is
 * it (BACKEND_REQUESTS — correct options in the result).
 */
export function PlanActivityResultDetails({
  childId,
  planActivityId,
  title,
  initiallyOpen = false,
  activityType = null,
  bare = false,
}: PlanActivityResultDetailsProps) {
  const [isOpen, setIsOpen] = useState(initiallyOpen || bare);
  const query = usePlanActivityResult(childId, planActivityId, isOpen);

  const content = (
    <>
      {query.isPending && isOpen ? <Spinner label="جارٍ تحميل النتيجة…" /> : null}
      {query.error?.status === HTTP_STATUS.FORBIDDEN ? (
        <p className={styles.meta}>
          تفاصيل الإجابات متاحة للأخصائي المتابع للطفل. يمكنك متابعة حالة الأنشطة وإرسال ملاحظاتك
          له.
        </p>
      ) : (
        <ApiErrorAlert error={query.error} onRetry={() => void query.refetch()} />
      )}
      {query.data?.questions.length === 0 ? <OverallResult result={query.data} /> : null}
      {query.data && query.data.questions.length > 0 ? (
        <ol className={styles.resultList} aria-label={`إجابات «${title}»`}>
          {query.data.questions.map((question, index) => {
            const type = toChoiceQuestionType(question.type);
            return (
              <li key={question.id} className={styles.resultItem}>
                <article aria-labelledby={`result-q-${question.id}`}>
                  <div className={styles.resultHead}>
                    <h4 id={`result-q-${question.id}`} className={styles.resultNumber}>
                      {`السؤال ${(index + 1).toString()}`}
                    </h4>
                    {type ? <Badge tone="neutral">{CHOICE_TYPE_LABELS[type]}</Badge> : null}
                    <ResultChip isCorrect={question.isCorrect} />
                  </div>
                  <p className={styles.itemTitle}>{question.text}</p>
                  {question.imageUrl || question.id ? (
                    <ServerImage
                      path={question.imageUrl}
                      mediaKey={mediaKeys.question(question.id)}
                      alt=""
                      className={styles.resultImage}
                    />
                  ) : null}
                  <div className={styles.answerBlock}>
                    <AnswerOptionList
                      label="إجابة الطفل"
                      options={question.selected}
                      isOrdered={type === 'Sequence'}
                    />
                  </div>
                  <div className={styles.answerBlock}>
                    {question.isCorrect === true ? (
                      <AnswerOptionList
                        label="الإجابة الصحيحة"
                        options={question.selected}
                        isOrdered={type === 'Sequence'}
                      />
                    ) : (
                      <p className={styles.meta}>
                        <span className={styles.answerLabel}>الإجابة الصحيحة: </span>
                        لا يرسلها الخادم حالياً.
                      </p>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      ) : null}
    </>
  );
  if (bare) return <div className={styles.resultBox}>{content}</div>;

  return (
    <details
      className={styles.result}
      open={isOpen}
      onToggle={(event) => {
        setIsOpen(event.currentTarget.open);
      }}
    >
      <summary>{activityType === 'game' ? 'عرض نتيجة اللعبة' : 'عرض إجابات الطفل'}</summary>
      {content}
    </details>
  );
}

function ResultChip({ isCorrect }: { isCorrect: boolean | null }) {
  if (isCorrect === null) return null;
  return (
    <span className={isCorrect ? styles.chipCorrect : styles.chipWrong}>
      {isCorrect ? <CircleCheck aria-hidden="true" /> : <CircleX aria-hidden="true" />}
      {isCorrect ? 'إجابة صحيحة' : 'إجابة غير صحيحة'}
    </span>
  );
}

/**
 * The saved overall result when there are no per-question answers (client revision 2026-12-11):
 * games are saved once with a score and counts (`complete-game`), so this is their whole result.
 */
function OverallResult({ result }: { result: PlanActivityResult }) {
  const { activity, durationSeconds, gameAnswers } = result;
  const figures: { label: string; value: string; icon: typeof Gauge; tone: string }[] = [];
  if (activity.score !== null) {
    figures.push({
      label: 'النتيجة',
      value: `${activity.score.toString()}%`,
      icon: Gauge,
      tone: 'primary',
    });
  }
  if (activity.correctAnswers !== null) {
    figures.push({
      label: 'إجابات صحيحة',
      value: activity.correctAnswers.toString(),
      icon: CircleCheck,
      tone: 'success',
    });
  }
  if (activity.wrongAnswers !== null) {
    figures.push({
      label: 'إجابات خاطئة',
      value: activity.wrongAnswers.toString(),
      icon: CircleX,
      tone: 'danger',
    });
  }
  if (durationSeconds !== null) {
    figures.push({
      label: 'مدة اللعب',
      value: formatDuration(durationSeconds),
      icon: Timer,
      tone: 'primary',
    });
  }
  if (activity.completedAt) {
    figures.push({
      label: 'تاريخ الإكمال',
      value: new Date(activity.completedAt).toLocaleDateString('ar', { dateStyle: 'medium' }),
      icon: CalendarCheck,
      tone: 'neutral',
    });
  }
  // Rounds carry a verdict or the correct answer; games without rounds send their end figures.
  const hasRounds = gameAnswers.some(
    (answer) => answer.isCorrect !== null || answer.correctAnswer !== null,
  );
  return (
    <div className={styles.overall}>
      {figures.length > 0 ? (
        <ul className={styles.overallFigures} aria-label="نتيجة النشاط">
          {figures.map((figure) => (
            <li key={figure.label} className={styles.overallFigure} data-tone={figure.tone}>
              <figure.icon aria-hidden="true" />
              <span className={styles.overallLabel}>{figure.label}</span>
              <bdi className={styles.overallValue}>{figure.value}</bdi>
            </li>
          ))}
        </ul>
      ) : null}
      {hasRounds ? (
        <ol className={styles.resultList} aria-label="جولات اللعبة">
          {gameAnswers.map((answer, index) => (
            <li key={`${index.toString()}-${answer.prompt}`} className={styles.resultItem}>
              <article>
                <div className={styles.resultHead}>
                  <h4 className={styles.resultNumber}>{`الجولة ${(index + 1).toString()}`}</h4>
                  {answer.attempts !== null ? (
                    <Badge tone="neutral">{`المحاولات: ${answer.attempts.toString()}`}</Badge>
                  ) : null}
                  <ResultChip isCorrect={answer.isCorrect} />
                </div>
                <p className={styles.itemTitle}>{answer.prompt}</p>
                {answer.childAnswer ? (
                  <p className={styles.meta}>
                    <span className={styles.answerLabel}>إجابة الطفل: </span>
                    <bdi>{answer.childAnswer}</bdi>
                  </p>
                ) : null}
                {answer.correctAnswer ? (
                  <p className={styles.meta}>
                    <span className={styles.answerLabel}>الإجابة الصحيحة: </span>
                    <bdi>{answer.correctAnswer}</bdi>
                  </p>
                ) : null}
              </article>
            </li>
          ))}
        </ol>
      ) : null}
      {!hasRounds && gameAnswers.length > 0 ? (
        <dl className={styles.gameSummary} aria-label="ملخص اللعبة">
          {gameAnswers.map((answer) => (
            <div key={answer.prompt} className={styles.gameSummaryRow}>
              <dt>{answer.prompt}</dt>
              <dd>
                <bdi>{answer.childAnswer ?? '—'}</bdi>
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}

/** «3 د 05 ث» / «45 ث». */
function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  if (minutes === 0) return `${rest.toString()} ث`;
  return `${minutes.toString()} د ${rest.toString().padStart(2, '0')} ث`;
}
