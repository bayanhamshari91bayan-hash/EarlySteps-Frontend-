import { RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { LearningGameSession, levelFor } from '@/components/games';
import { ApiErrorAlert } from '@/components/shared/ApiErrorAlert';
import { LoadingState } from '@/components/shared/LoadingState';
import { Button } from '@/components/ui/Button';

import { useSubmitGameResult } from '../api/assessmentMutations';
import {
  isReadyAnswerCorrect,
  readyAnswerRow,
  readyTestQuestions,
  resolveAssessmentGame,
  scoreFromSummary,
  summaryRows,
  type GameScore,
} from '../state/assessmentGames';
import type { AssessmentGameAnswer, AssessmentGameItem } from '../types';
import { AssessmentQuestionRunner } from './AssessmentQuestionRunner';

export interface AssessmentGameStepProps {
  assessmentId: string;
  item: AssessmentGameItem;
  /** The game's level follows the child's age, as in the plan. */
  childAge: number | null;
  /** Whether more games/tests follow (the last one says «إنهاء التقييم»). */
  isLast: boolean;
  /** After the server saved this game's result. */
  onSaved: () => void;
}

/**
 * One ready game or ready test of the initial assessment (backend change 2026-12-09): the child
 * plays it, then its score is sent (`POST initial-assessment/{id}/games/{slug}/result`). A ready
 * test is graded here with its code answers; a game's score comes from its end figures.
 */
/** Whole seconds since `start` (a `performance.now()` value); 0 when it is unknown. */
function secondsSince(start: number | null): number {
  const now = performance.now();
  return Math.round((now - (start ?? now)) / 1000);
}

type GameResult = GameScore & {
  durationSeconds: number;
  answers: readonly AssessmentGameAnswer[];
};

export function AssessmentGameStep({
  assessmentId,
  item,
  childAge,
  isLast,
  onSaved,
}: AssessmentGameStepProps) {
  const submit = useSubmitGameResult();
  const [result, setResult] = useState<GameResult | null>(null);
  const started = useRef<number | null>(null);
  const correct = useRef(0);
  const answers = useRef<AssessmentGameAnswer[]>([]);
  const resolved = resolveAssessmentGame(item.slug);
  const doneLabel = isLast ? 'إنهاء التقييم' : 'التالي';

  useEffect(() => {
    started.current = performance.now();
  }, []);

  const send = (value: GameResult) => {
    setResult(value);
    submit.mutate(
      {
        assessmentId,
        categoryId: item.categoryId,
        slug: item.slug,
        score: Math.round(value.score * 100) / 100,
        correctCount: value.correctCount,
        totalCount: value.totalCount,
        durationSeconds: value.durationSeconds,
        answers: value.answers,
      },
      { onSuccess: onSaved },
    );
  };

  if (result) {
    if (submit.isError) {
      return (
        <div>
          <ApiErrorAlert error={submit.error} />
          <Button
            size="lg"
            iconStart={<RotateCcw aria-hidden="true" />}
            onClick={() => {
              send(result);
            }}
          >
            إعادة محاولة الإرسال
          </Button>
        </div>
      );
    }
    return <LoadingState label="جارٍ حفظ النتيجة…" />;
  }

  if (resolved?.kind === 'test') {
    const questions = readyTestQuestions(resolved.test, item);
    return (
      <AssessmentQuestionRunner
        assessmentId={assessmentId}
        questions={questions}
        finishLabel={doneLabel}
        onLocalAnswer={(answer) => {
          if (isReadyAnswerCorrect(resolved.test, answer)) correct.current += 1;
          const row = readyAnswerRow(resolved.test, answer);
          if (row) answers.current = [...answers.current, row];
        }}
        onFinished={() => {
          const total = questions.length;
          send({
            score: total === 0 ? 100 : (100 * correct.current) / total,
            correctCount: correct.current,
            totalCount: total,
            durationSeconds: secondsSince(started.current),
            answers: answers.current,
          });
        }}
      />
    );
  }

  if (resolved?.kind === 'game') {
    return (
      <LearningGameSession
        game={resolved.game}
        level={levelFor(resolved.game, null, childAge)}
        mode="assessment"
        doneLabel={doneLabel}
        onDone={(summary, seconds) => {
          send({
            ...scoreFromSummary(summary),
            durationSeconds: seconds,
            answers: summaryRows(summary),
          });
        }}
      />
    );
  }

  return null;
}
