import {
  ArrowLeft,
  Check,
  Clock,
  Eye,
  EyeOff,
  Gamepad2,
  Info,
  ListChecks,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { useState, type CSSProperties } from 'react';

import { LEARNING_GAMES, readyTestFor, type LearningGameDefinition } from '@/components/games';
import { CHOICE_TYPE_LABELS, toChoiceQuestionType } from '@/components/players';
import { AnswerOptionList } from '@/components/shared/AnswerOptionList';
import { Badge } from '@/components/ui/Badge';
import { IconButton } from '@/components/ui/IconButton';
import type {
  AssessmentResult,
  AssessmentResultCategory,
  AssessmentResultGame,
  AssessmentResultGameAnswer,
  AssessmentResultQuestion,
} from '@/services/api/assessmentResult';

import styles from './AssessmentResultView.module.css';
import profileStyles from './profile.module.css';

type Level = 'high' | 'mid' | 'low';

/** Colour band only (no wording: the result is not a diagnosis). */
function levelOf(percent: number): Level {
  if (percent >= 75) return 'high';
  if (percent >= 50) return 'mid';
  return 'low';
}

const percentText = (value: number) => `${Math.round(value).toString()}%`;

function durationText(seconds: number): string {
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  if (minutes === 0) return `${rest.toString()} ث`;
  return rest === 0 ? `${minutes.toString()} د` : `${minutes.toString()} د ${rest.toString()} ث`;
}

interface Counts {
  correct: number;
  total: number;
}

/** Correct / total from what the server sent: question counts plus each game's counts. */
function countsOf(category: AssessmentResultCategory): Counts | null {
  let correct = 0;
  let total = 0;
  if (category.totalQuestions !== null && category.correctAnswers !== null) {
    correct += category.correctAnswers;
    total += category.totalQuestions;
  }
  for (const game of category.games) {
    if (game.correctCount !== null && game.totalCount !== null) {
      correct += game.correctCount;
      total += game.totalCount;
    }
  }
  return total > 0 ? { correct, total } : null;
}

function durationOf(games: readonly AssessmentResultGame[]): number | null {
  const known = games.filter((game) => game.durationSeconds !== null);
  if (known.length === 0) return null;
  return known.reduce((sum, game) => sum + (game.durationSeconds ?? 0), 0);
}

function QuestionRow({ question }: { question: AssessmentResultQuestion }) {
  const type = toChoiceQuestionType(question.type);
  const isOrdered = type === 'Sequence';
  return (
    <li className={profileStyles.resultQuestion}>
      <div className={profileStyles.resultQuestionHead}>
        <span className={profileStyles.lead}>{question.text}</span>
        {question.isCorrect === null ? null : (
          <Badge tone={question.isCorrect ? 'success' : 'warning'} hasDot>
            {question.isCorrect ? 'إجابة صحيحة' : 'إجابة غير صحيحة'}
          </Badge>
        )}
      </div>
      {type ? <p className={profileStyles.muted}>{CHOICE_TYPE_LABELS[type]}</p> : null}
      <AnswerOptionList label="إجابة الطفل" options={question.childAnswers} isOrdered={isOrdered} />
      <AnswerOptionList
        label="الإجابة الصحيحة"
        options={question.correctAnswers}
        isOrdered={isOrdered}
      />
    </li>
  );
}

const REMOVED_READY_TEST = /^[a-z]+-test-\d+$/;

function gameInfo(slug: string): { name: string; isTest: boolean } {
  const games = LEARNING_GAMES as Readonly<Record<string, LearningGameDefinition | undefined>>;
  const game = games[slug];
  if (game) return { name: game.name, isTest: false };
  const test = readyTestFor(slug);
  if (test) return { name: test.title, isTest: true };
  // A ready test removed from the code (2026-12-12) whose saved result is still on the server.
  if (REMOVED_READY_TEST.test(slug)) return { name: 'اختبار جاهز محذوف', isTest: true };
  return { name: slug, isTest: false };
}

const ORDER_PROMPT = /رتّ?ب/;

/** The saved answer text back into its options («أ، ب» → [أ, ب]). */
const optionsOf = (text: string) =>
  text
    .split('،')
    .map((part) => part.trim())
    .filter(Boolean);

function OptionChips({
  text,
  isOrdered,
  tone,
}: {
  text: string;
  isOrdered: boolean;
  tone: 'child' | 'correct';
}) {
  const options = optionsOf(text);
  return (
    <span className={styles.chipRow}>
      {options.map((option, index) => (
        <span key={`${String(index)}-${option}`} className={styles.optionWrap}>
          {isOrdered && index > 0 ? (
            <ArrowLeft className={styles.orderArrow} aria-hidden="true" />
          ) : null}
          <bdi className={styles.option} data-tone={tone}>
            {option}
          </bdi>
        </span>
      ))}
    </span>
  );
}

/**
 * One question of a ready test (client revision 2026-12-11): number and verdict mark, the
 * question, then the child's answer next to the correct one (shown when the answer was wrong);
 * the options as chips, in order with arrows for an ordering question.
 */
function AnswerRow({ answer, index }: { answer: AssessmentResultGameAnswer; index: number }) {
  const verdict = answer.isCorrect === null ? undefined : String(answer.isCorrect);
  const isOrdered = ORDER_PROMPT.test(answer.prompt);
  const showCorrect = answer.correctAnswer !== null && answer.isCorrect !== true;
  return (
    <li className={styles.answer} data-correct={verdict}>
      <div className={styles.answerHead}>
        <span className={styles.answerMark} aria-hidden="true">
          {answer.isCorrect === true ? <Check /> : null}
          {answer.isCorrect === false ? <X /> : null}
          {answer.isCorrect === null ? String(index + 1) : null}
        </span>
        <span className={styles.answerTitle}>
          <span className={styles.answerNumber}>{`السؤال ${String(index + 1)}`}</span>
          <span className={styles.answerPrompt}>{answer.prompt}</span>
        </span>
        {answer.isCorrect === null ? null : (
          <Badge tone={answer.isCorrect ? 'success' : 'warning'} hasDot>
            {answer.isCorrect ? 'إجابة صحيحة' : 'إجابة غير صحيحة'}
          </Badge>
        )}
      </div>
      <div className={styles.answerBoxes} data-single={showCorrect ? undefined : 'true'}>
        <div className={styles.answerBox} data-kind="child">
          <span className={styles.answerLabel}>إجابة الطفل</span>
          {answer.childAnswer !== null ? (
            <OptionChips text={answer.childAnswer} isOrdered={isOrdered} tone="child" />
          ) : (
            <span className={styles.noAnswer}>لم يُجب</span>
          )}
        </div>
        {showCorrect && answer.correctAnswer !== null ? (
          <div className={styles.answerBox} data-kind="correct">
            <span className={styles.answerLabel}>الإجابة الصحيحة</span>
            <OptionChips text={answer.correctAnswer} isOrdered={isOrdered} tone="correct" />
          </div>
        ) : null}
      </div>
    </li>
  );
}

/** «2 صحيحة · 1 غير صحيحة» above a test's questions. */
function AnswersTally({ answers }: { answers: readonly AssessmentResultGameAnswer[] }) {
  const right = answers.filter((answer) => answer.isCorrect === true).length;
  const wrong = answers.filter((answer) => answer.isCorrect === false).length;
  return (
    <p className={styles.tally}>
      <span data-correct="true">
        <Check aria-hidden="true" />
        {`${String(right)} صحيحة`}
      </span>
      <span data-correct="false">
        <X aria-hidden="true" />
        {`${String(wrong)} غير صحيحة`}
      </span>
    </p>
  );
}

/** A game's end figures (no chosen answers in a game): label → value chips. */
function FigureList({
  name,
  figures,
}: {
  name: string;
  figures: readonly AssessmentResultGameAnswer[];
}) {
  return (
    <ul className={styles.figures} aria-label={`نتائج «${name}»`}>
      {figures.map((figure) => (
        <li key={figure.prompt}>
          <span>{figure.prompt}</span>
          <strong>{figure.childAnswer ?? '—'}</strong>
        </li>
      ))}
    </ul>
  );
}

function GameRow({ game, isExpanded }: { game: AssessmentResultGame; isExpanded: boolean }) {
  const { name, isTest } = gameInfo(game.slug);
  const Icon = isTest ? ListChecks : Gamepad2;
  const level = levelOf(game.score);
  // Answers per question when the rows carry a verdict or an expected answer; else end figures.
  const isAnswers = game.answers.some(
    (answer) => answer.isCorrect !== null || answer.correctAnswer !== null,
  );
  const details =
    game.answers.length === 0 ? null : isAnswers ? (
      <div className={styles.answersBlock}>
        <AnswersTally answers={game.answers} />
        <ol className={styles.answers} aria-label={`إجابات «${name}»`}>
          {game.answers.map((answer, index) => (
            <AnswerRow key={`${String(index)}-${answer.prompt}`} answer={answer} index={index} />
          ))}
        </ol>
      </div>
    ) : (
      <FigureList name={name} figures={game.answers} />
    );
  return (
    <li className={styles.gameItem}>
      <div className={styles.game} data-level={level}>
        <span className={styles.gameIcon} aria-hidden="true">
          <Icon />
        </span>
        <span className={styles.gameName}>
          <span className={styles.gameTitle}>{name}</span>
          <span className={styles.gameKind}>{isTest ? 'اختبار' : 'لعبة'}</span>
        </span>
        <span className={styles.gameBar} aria-hidden="true">
          <span style={{ inlineSize: percentText(Math.min(100, Math.max(0, game.score))) }} />
        </span>
        <span className={styles.gameFacts}>
          {game.correctCount !== null && game.totalCount !== null ? (
            <span>{`${game.correctCount.toString()} من ${game.totalCount.toString()} صحيحة`}</span>
          ) : null}
          {game.durationSeconds !== null ? (
            <span className={styles.time}>
              <Clock aria-hidden="true" />
              {durationText(game.durationSeconds)}
            </span>
          ) : null}
        </span>
        <span className={styles.score}>{percentText(game.score)}</span>
      </div>
      {details && (isExpanded || !isAnswers) ? details : null}
      {details && !isExpanded && isAnswers ? (
        <details className={styles.more}>
          <summary>{`إجابات الطفل (${game.answers.length.toString()})`}</summary>
          {details}
        </details>
      ) : null}
    </li>
  );
}

function CategoryCard({
  category,
  isExpanded,
  showBar = true,
}: {
  category: AssessmentResultCategory;
  isExpanded: boolean;
  /** Off under the table, whose row already has the bar. */
  showBar?: boolean;
}) {
  // Only counts the server sent (a missing one is never shown as 0).
  const questionCounts =
    category.totalQuestions === null ||
    category.correctAnswers === null ||
    category.totalQuestions === 0
      ? null
      : `${category.correctAnswers.toString()} من ${category.totalQuestions.toString()} إجابات صحيحة`;
  const duration = durationOf(category.games);
  const questions =
    category.questions.length > 0 ? (
      <ul className={profileStyles.list} aria-label={`أسئلة ${category.name}`}>
        {category.questions.map((question) => (
          <QuestionRow key={question.id} question={question} />
        ))}
      </ul>
    ) : null;
  return (
    <li className={styles.category} data-level={levelOf(category.percentage)}>
      <div className={styles.categoryHead}>
        <h3 className={styles.categoryName}>{category.name}</h3>
        <span className={styles.categoryPercent}>{percentText(category.percentage)}</span>
      </div>
      {showBar ? <PercentBar name={category.name} percent={category.percentage} /> : null}
      <ul className={styles.chips} aria-label={`أرقام ${category.name}`}>
        {category.games.length > 0 ? (
          <li>
            <Gamepad2 aria-hidden="true" />
            {`${category.games.length.toString()} ألعاب واختبارات`}
          </li>
        ) : null}
        {questionCounts ? (
          <li>
            <ListChecks aria-hidden="true" />
            {questionCounts}
          </li>
        ) : null}
        {duration !== null ? (
          <li>
            <Clock aria-hidden="true" />
            {durationText(duration)}
          </li>
        ) : null}
      </ul>
      {category.games.length > 0 ? (
        <ul className={styles.games} aria-label={`ألعاب واختبارات ${category.name}`}>
          {category.games.map((game) => (
            <GameRow key={game.slug} game={game} isExpanded={isExpanded} />
          ))}
        </ul>
      ) : null}
      {questions && isExpanded ? questions : null}
      {questions && !isExpanded ? (
        <details>
          <summary>{`تفاصيل الأسئلة (${category.questions.length.toString()})`}</summary>
          {questions}
        </details>
      ) : null}
    </li>
  );
}

function PercentBar({ name, percent }: { name: string; percent: number }) {
  return (
    <div
      className={styles.bar}
      data-level={levelOf(percent)}
      role="progressbar"
      aria-label={name}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
    >
      <span style={{ inlineSize: percentText(Math.min(100, Math.max(0, percent))) }} />
    </div>
  );
}

/**
 * One row per category: its %, games / tests, correct answers, time, and an eye that opens its
 * games and tests with the child's answers under the table (client revision 2026-12-11).
 */
function CategoryTable({ categories }: { categories: readonly AssessmentResultCategory[] }) {
  const [openName, setOpenName] = useState<string | null>(null);
  const open = categories.find((category) => category.name === openName);
  return (
    <>
      <div className={styles.tableCard}>
        <table className={styles.table} aria-label="النتيجة حسب التصنيف">
          <thead>
            <tr>
              <th scope="col">التصنيف</th>
              <th scope="col">النسبة</th>
              <th scope="col">ألعاب واختبارات</th>
              <th scope="col">الإجابات الصحيحة</th>
              <th scope="col">المدة</th>
              <th scope="col">
                <span className={styles.visuallyHidden}>الإجابات</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => {
              const counts = countsOf(category);
              const duration = durationOf(category.games);
              const isOpen = category.name === openName;
              return (
                <tr key={category.name} data-open={isOpen || undefined}>
                  <th scope="row" className={styles.nameCell}>
                    {category.name}
                  </th>
                  <td className={styles.percentCell}>
                    <span className={styles.percentWrap} data-level={levelOf(category.percentage)}>
                      <PercentBar name={category.name} percent={category.percentage} />
                      <span className={styles.percentValue}>
                        {percentText(category.percentage)}
                      </span>
                    </span>
                  </td>
                  <td data-label="ألعاب واختبارات">{category.games.length}</td>
                  <td data-label="الإجابات الصحيحة">
                    {counts ? `${counts.correct.toString()} من ${counts.total.toString()}` : '—'}
                  </td>
                  <td data-label="المدة">{duration !== null ? durationText(duration) : '—'}</td>
                  <td className={styles.eyeCell}>
                    <IconButton
                      label={
                        isOpen ? `إخفاء إجابات ${category.name}` : `عرض إجابات ${category.name}`
                      }
                      icon={isOpen ? EyeOff : Eye}
                      variant="outline"
                      className={styles.eye}
                      aria-expanded={isOpen}
                      onClick={() => {
                        setOpenName(isOpen ? null : category.name);
                      }}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {open ? (
        <ul className={styles.categories} aria-label={`إجابات ${open.name}`}>
          <CategoryCard category={open} isExpanded showBar={false} />
        </ul>
      ) : null}
    </>
  );
}

function Summary({ result }: { result: AssessmentResult }) {
  const { categories } = result;
  const gamesCount = categories.reduce((sum, category) => sum + category.games.length, 0);
  const counts = categories.map(countsOf).filter((item): item is Counts => item !== null);
  const correct = counts.reduce((sum, item) => sum + item.correct, 0);
  const total = counts.reduce((sum, item) => sum + item.total, 0);
  const duration = durationOf(categories.flatMap((category) => category.games));
  const sorted = [...categories].sort((a, b) => b.percentage - a.percentage);
  const top = sorted[0];
  const bottom = sorted[sorted.length - 1];
  const showRange = top && bottom && categories.length > 1 && top.percentage !== bottom.percentage;
  const score = Math.min(100, Math.max(0, result.overallScore));
  return (
    <section className={styles.summary} aria-label="ملخص نتيجة التقييم">
      <div
        className={styles.ring}
        data-level={levelOf(result.overallScore)}
        role="progressbar"
        aria-label="النتيجة العامة للتقييم المبدئي"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(result.overallScore)}
        style={{ '--p': score } as CSSProperties}
      >
        <span className={styles.ringValue}>{percentText(result.overallScore)}</span>
      </div>
      <div className={styles.summaryBody}>
        <p className={styles.summaryTitle}>النتيجة العامة للتقييم المبدئي</p>
        <ul className={styles.stats} aria-label="أرقام التقييم">
          <li>
            <span className={styles.statValue}>{categories.length}</span>
            <span className={styles.statLabel}>تصنيفات</span>
          </li>
          {gamesCount > 0 ? (
            <li>
              <span className={styles.statValue}>{gamesCount}</span>
              <span className={styles.statLabel}>ألعاب واختبارات</span>
            </li>
          ) : null}
          {total > 0 ? (
            <li>
              <span className={styles.statValue}>
                {`${correct.toString()} من ${total.toString()}`}
              </span>
              <span className={styles.statLabel}>إجابات صحيحة</span>
            </li>
          ) : null}
          {duration !== null ? (
            <li>
              <span className={styles.statValue}>{durationText(duration)}</span>
              <span className={styles.statLabel}>مدة اللعب</span>
            </li>
          ) : null}
        </ul>
        {showRange ? (
          <ul className={styles.range} aria-label="أعلى وأدنى تصنيف">
            <li data-level="high">
              <TrendingUp aria-hidden="true" />
              {`أعلى تصنيف: ${top.name} (${percentText(top.percentage)})`}
            </li>
            <li data-level="low">
              <TrendingDown aria-hidden="true" />
              {`أدنى تصنيف: ${bottom.name} (${percentText(bottom.percentage)})`}
            </li>
          </ul>
        ) : null}
      </div>
    </section>
  );
}

/**
 * The server's initial-assessment result, in neutral words (no diagnosis or interpretation).
 * Client revision 2026-12-11: a summary (ring, counts, total time, highest / lowest area) and one
 * card per area with its games and tests (kind, bar, correct of total, time, score). Only figures
 * the server sent. Per-question details appear only when the server sends them (staff roles);
 * `isExpanded` shows them directly instead of behind «تفاصيل الأسئلة». `showSummary={false}`
 * when one area is shown under a table that already has the overall result.
 */
export function AssessmentResultView({
  result,
  isExpanded = false,
  showSummary = true,
}: {
  result: AssessmentResult;
  isExpanded?: boolean;
  showSummary?: boolean;
}) {
  return (
    <div className={styles.view}>
      {showSummary ? <Summary result={result} /> : null}
      {showSummary && result.categories.length > 0 ? (
        <CategoryTable categories={result.categories} />
      ) : null}
      {!showSummary && result.categories.length > 0 ? (
        <ul className={styles.categories} aria-label="النتيجة حسب التصنيف">
          {result.categories.map((category) => (
            <CategoryCard key={category.name} category={category} isExpanded={isExpanded} />
          ))}
        </ul>
      ) : null}
      <p className={styles.note}>
        <Info aria-hidden="true" size={16} /> هذه نتيجة مبدئية يراجعها الأخصائي، وليست تشخيصاً.
      </p>
    </div>
  );
}
