import { CircleCheck, ClipboardX, RotateCcw, UserX } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';

import { PlayerShell } from '@/components/players';
import { ApiErrorAlert } from '@/components/shared/ApiErrorAlert';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { Button, getButtonClassName } from '@/components/ui/Button';
import { useChildrenForRole } from '@/hooks/api/childResources';
import { useRoleArea } from '@/hooks/useRoleArea';
import type { AppError } from '@/services/http/apiError';
import { HTTP_STATUS } from '@/services/http/httpStatus';

import { useCompleteAssessment, useStartAssessment } from '../api/assessmentMutations';
import { useAssessmentCategories } from '../api/assessmentQueries';
import { AssessmentCategoryPicker, PLAY_ALL } from '../components/AssessmentCategoryPicker';
import { AssessmentGameStep } from '../components/AssessmentGameStep';
import { AssessmentQuestionRunner, type RunProgress } from '../components/AssessmentQuestionRunner';
import { AssessmentResults } from '../components/AssessmentResults';
import { CategoryIntro } from '../components/CategoryIntro';
import { gameItemKey, resolveAssessmentGame } from '../state/assessmentGames';
import { isAnswerable, categoryProgress } from '../state/assessmentRun';
import type { AssessmentCategory, AssessmentGameItem } from '../types';

const TITLE = 'التقييم الأولي';
const EMOJI = '🎯';

/**
 * Initial assessment (Replit `/assessment/:id`) — full-screen, light child style.
 * Parent only: start all categories → answer each question → complete (Swagger
 * `initial-assessment/*`). The flow ends with the submission; the saved result is for staff
 * (product decision 2026-10-14).
 */
export function AssessmentPage() {
  const { childId = '' } = useParams();
  const { role, paths } = useRoleArea();
  const profilePath = paths.childProfile(childId);
  const shell = { exitTo: profilePath, category: 'attention' as const, emoji: EMOJI };

  if (role !== 'Parent') {
    return (
      <PlayerShell {...shell} title={TITLE}>
        <EmptyState
          icon={<ClipboardX />}
          title="يبدأ ولي الأمر التقييم الأولي"
          description="يُجرى التقييم الأولي من حساب ولي أمر الطفل."
          action={
            <Link to={profilePath} className={getButtonClassName()}>
              العودة إلى ملف الطفل
            </Link>
          }
        />
      </PlayerShell>
    );
  }

  return <ParentAssessment childId={childId} />;
}

/**
 * VERIFIED LIVE: once the child has completed the one-time assessment, `start` answers 404 with this
 * text. The same text is sent when the assessment has no categories, so it only means "completed"
 * while the categories read lists some (client revision 2026-11: not an error for the parent).
 */
const NO_ASSESSMENT_MESSAGE = 'لا يوجد تقييم أولي متاح حالياً.';

function isAlreadyCompleted(error: AppError | null, categoryCount: number): boolean {
  return (
    error?.status === HTTP_STATUS.NOT_FOUND &&
    error.message.trim() === NO_ASSESSMENT_MESSAGE &&
    categoryCount > 0
  );
}

const addAll = (set: ReadonlySet<string>, ids: readonly string[]) => new Set([...set, ...ids]);

/** One assessment over all categories. Returning to the intro preserves answers in this visit. */
function ParentAssessment({ childId }: { childId: string }) {
  const { paths } = useRoleArea();
  const children = useChildrenForRole('Parent');
  const categories = useAssessmentCategories();
  const start = useStartAssessment();
  const complete = useCompleteAssessment();
  const [isRunning, setIsRunning] = useState(false);
  const [run, setRun] = useState(0);
  const [answered, setAnswered] = useState<ReadonlySet<string>>(new Set());
  // Ready games / tests already saved (`categoryId/slug`), played after the questions.
  const [played, setPlayed] = useState<ReadonlySet<string>>(new Set());
  const [isFinished, setIsFinished] = useState(false);
  // Categories whose name and icon the child has seen in this visit (client revision 2026-12-12).
  const [introduced, setIntroduced] = useState<ReadonlySet<string>>(new Set());
  const introduce = (categoryId: string) => {
    setIntroduced(new Set(introduced).add(categoryId));
  };

  const profilePath = paths.childProfile(childId);
  const shell = { exitTo: profilePath, category: 'attention' as const, emoji: EMOJI };

  if (children.isPending) {
    return (
      <PlayerShell {...shell} title={TITLE}>
        <LoadingState />
      </PlayerShell>
    );
  }
  if (children.isError) {
    return (
      <PlayerShell {...shell} title={TITLE}>
        <ErrorState
          title="تعذّر تحميل بيانات الطفل"
          description={children.error.message}
          action={<Button onClick={() => void children.refetch()}>إعادة المحاولة</Button>}
        />
      </PlayerShell>
    );
  }

  const child = children.data.find((item) => item.id === childId);
  if (!child) {
    return (
      <PlayerShell exitTo={paths.children} title={TITLE} category="attention" emoji={EMOJI}>
        <EmptyState
          icon={<UserX />}
          title="لم يتم العثور على الطفل"
          description="قد يكون الرابط غير صحيح أو أن الملف غير متاح."
          action={
            <Link to={paths.children} className={getButtonClassName()}>
              العودة إلى قائمة الأطفال
            </Link>
          }
        />
      </PlayerShell>
    );
  }

  const title = `${TITLE} · ${child.fullName}`;
  const assessment = start.data;
  const allQuestions = assessment?.questions ?? [];
  // A chosen slug the app no longer knows (the ready tests removed 2026-12-12) is skipped rather
  // than blocking the assessment; completing the assessment does not require every chosen game.
  const allGames = (assessment?.games ?? []).filter(
    (item) => resolveAssessmentGame(item.slug) !== null,
  );
  const answeredCount = allQuestions.filter((question) => answered.has(question.id)).length;
  const skippedGames = (assessment?.games.length ?? 0) - allGames.length;
  const remainingGames = allGames.filter((item) => !played.has(gameItemKey(item)));
  const backToProfile = (
    <Link to={profilePath} className={getButtonClassName()}>
      العودة إلى ملف الطفل
    </Link>
  );

  const play = () => {
    setRun((count) => count + 1);
    setIsRunning(true);
  };

  const select = () => {
    if (assessment) play();
    else start.mutate(childId, { onSuccess: play });
  };

  const finish = (assessmentId: string) => {
    setIsRunning(false);
    setIsFinished(true);
    complete.mutate(assessmentId);
  };

  /** Back to the intro: the questions answered so far stay answered. */
  const exitRun = (progress: RunProgress) => {
    setAnswered(addAll(answered, progress.answered));
    setIsRunning(false);
  };

  /** After the questions: the chosen games and tests follow, then the assessment is completed. */
  const endQuestions = (progress: RunProgress) => {
    const nextAnswered = addAll(answered, progress.answered);
    setAnswered(nextAnswered);
    if (!assessment || !allQuestions.every((question) => nextAnswered.has(question.id))) {
      setIsRunning(false);
      return;
    }
    if (remainingGames.length === 0) finish(assessment.assessmentId);
  };

  const gameSaved = (item: AssessmentGameItem) => {
    const nextPlayed = new Set(played).add(gameItemKey(item));
    setPlayed(nextPlayed);
    if (assessment && allGames.every((game) => nextPlayed.has(gameItemKey(game)))) {
      finish(assessment.assessmentId);
    }
  };

  const progressOf = (category: AssessmentCategory) => {
    const questions = categoryProgress(allQuestions, category, answered);
    const games = allGames.filter((item) => item.categoryId === category.id);
    return {
      total: questions.total + games.length,
      done: questions.done + games.filter((item) => played.has(gameItemKey(item))).length,
    };
  };

  const renderCompletion = (assessmentId: string | undefined) => {
    if (complete.isSuccess) {
      return <AssessmentResults childName={child.fullName} profilePath={profilePath} />;
    }
    if (complete.isError && assessmentId) {
      return (
        <div>
          <ApiErrorAlert error={complete.error} />
          {skippedGames > 0 ? (
            <p role="note">
              {`يحتوي هذا التقييم على ${skippedGames.toString()} من الألعاب أو الاختبارات القديمة التي حُذفت من الموقع، لذلك لا يمكن إنهاؤه. يجب أن تزيلها الإدارة من صفحة «التقييم المبدئي».`}
            </p>
          ) : null}
          <details>
            <summary>تفاصيل للدعم الفني</summary>
            <ul dir="ltr">
              <li>{`assessment: ${assessmentId}`}</li>
              <li>{`questions answered: ${answeredCount.toString()} / ${allQuestions.length.toString()}`}</li>
              <li>{`games saved: ${played.size.toString()} / ${(assessment?.games.length ?? 0).toString()}`}</li>
              {(assessment?.games ?? []).map((item) => (
                <li key={gameItemKey(item)}>
                  {`${item.slug} — ${played.has(gameItemKey(item)) ? 'saved' : resolveAssessmentGame(item.slug) ? 'not saved' : 'unknown to the app'}`}
                </li>
              ))}
            </ul>
          </details>
          <Button
            size="lg"
            iconStart={<RotateCcw aria-hidden="true" />}
            onClick={() => {
              complete.mutate(assessmentId);
            }}
          >
            إعادة محاولة إنهاء التقييم
          </Button>
        </div>
      );
    }
    return <LoadingState label="جارٍ إرسال التقييم…" />;
  };

  const renderBody = () => {
    if (isFinished) return renderCompletion(assessment?.assessmentId);
    if (isAlreadyCompleted(start.error, categories.data?.length ?? 0)) {
      return (
        <EmptyState
          icon={<CircleCheck />}
          title={`أكمل ${child.fullName} التقييم المبدئي 🎉`}
          description="يُجرى التقييم المبدئي مرة واحدة فقط، وقد حُفظت إجاباته. يراجع الأخصائي النتيجة ويُعدّ الخطة التدريبية للطفل."
          action={backToProfile}
        />
      );
    }
    if (assessment && allQuestions.length === 0 && allGames.length === 0) {
      return (
        <EmptyState
          icon={<ClipboardX />}
          title="لا تتوفر أسئلة التقييم من الخادم حالياً"
          description="لم يُرسل الخادم أي سؤال لهذا التقييم. حاول لاحقاً أو تواصل مع إدارة المنصة."
          action={backToProfile}
        />
      );
    }
    if (assessment && allQuestions.some((question) => !isAnswerable(question))) {
      return (
        <EmptyState
          icon={<ClipboardX />}
          title="التقييم يحتاج إلى استكمال محتواه"
          description="يوجد سؤال بلا خيارات أو من نوع غير مدعوم. يُرجى التواصل مع إدارة المنصة لاستكماله قبل بدء الإجابة عن التقييم."
          action={backToProfile}
        />
      );
    }
    if (!assessment || !isRunning) {
      return (
        <AssessmentCategoryPicker
          childName={child.fullName}
          cards={(categories.data ?? []).map((category) => ({
            category,
            progress: assessment ? progressOf(category) : null,
          }))}
          isLoading={categories.isPending}
          loadError={categories.error}
          onRetry={() => void categories.refetch()}
          startError={start.error}
          pendingKey={start.isPending ? PLAY_ALL : null}
          notice={null}
          exitAction={backToProfile}
          onSelect={select}
        />
      );
    }
    const questions = allQuestions.filter((question) => !answered.has(question.id));
    if (questions.length > 0) {
      return (
        <AssessmentQuestionRunner
          key={run}
          assessmentId={assessment.assessmentId}
          questions={questions}
          finishLabel={remainingGames.length > 0 ? 'التالي' : 'إنهاء التقييم'}
          onFinished={endQuestions}
          onExit={exitRun}
          categories={categories.data ?? []}
          introduced={introduced}
          onIntroduce={introduce}
        />
      );
    }
    const [nextGame] = remainingGames;
    if (!nextGame) return null;
    const gameCategories = categories.data ?? [];
    const gameCategoryIndex = gameCategories.findIndex((item) => item.id === nextGame.categoryId);
    const gameCategory = gameCategories[gameCategoryIndex];
    if (gameCategory && !introduced.has(gameCategory.id)) {
      return (
        <CategoryIntro
          category={gameCategory}
          index={gameCategoryIndex}
          onStart={() => {
            introduce(gameCategory.id);
          }}
        />
      );
    }
    return (
      <AssessmentGameStep
        key={gameItemKey(nextGame)}
        assessmentId={assessment.assessmentId}
        item={nextGame}
        childAge={child.age ?? null}
        isLast={remainingGames.length === 1}
        onSaved={() => {
          gameSaved(nextGame);
        }}
      />
    );
  };

  return (
    <PlayerShell {...shell} title={title} width={isRunning ? 'player' : 'wide'}>
      {renderBody()}
    </PlayerShell>
  );
}
