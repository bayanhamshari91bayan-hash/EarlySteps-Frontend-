import { mediaKeys } from '@/services/media/localMedia';
import {
  CircleCheck,
  CircleDashed,
  ClipboardList,
  Gamepad2,
  LayoutGrid,
  Pencil,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { ApiErrorAlert } from '@/components/shared/ApiErrorAlert';
import { ServerImage } from '@/components/shared/ServerImage';
import { Badge } from '@/components/ui/Badge';
import { getButtonClassName } from '@/components/ui/Button';
import { ADMIN_PATHS } from '@/constants/routes';
import type { ActivityType } from '@/services/api/activityType';

import { readAssessmentGames, setAssessmentGame } from '../api/assessmentGameSelection';
import { readAssessmentActions, type QuestionActions } from '../api/assessmentSelectionCache';
import type { CategoryQuestionGroup } from '../api/contentApi';
import {
  useAssessmentCategoryIds,
  useAssessmentGames,
  useAssessmentTotals,
  useCategories,
  useCategoryQuestions,
  useSetAssessmentQuestions,
  useToggleAssessmentCategory,
  useToggleAssessmentGame,
} from '../api/contentQueries';
import { AssessmentMembershipCheckbox } from '../components/AssessmentMembershipCheckbox';
import { domainForCategory } from '../components/categoryDomain';
import { categoryLook } from '../components/categoryLook';
import {
  LEARNING_GAME_LIST,
  LEARNING_GAMES,
  READY_TESTS,
  readyTestFor,
  readyTestsFor,
} from '@/components/games';

import { ContentPage } from '../components/ContentPage';
import { GameTemplatesSection } from '../components/GameTemplatesSection';
import { ReadyTestsSection } from '../components/ReadyTestsSection';
import { QueryStatus } from '../components/QueryStatus';
import { ACTIVITY_TYPE_SINGULAR, QUESTION_TYPE_LABELS, type Category } from '../types';

import page from './InitialAssessmentAdminPage.module.css';

/** What step 2 shows: all by default. */
type Show = 'all' | ActivityType;

const SHOW_OPTIONS: readonly { value: Show; label: string; icon: LucideIcon }[] = [
  { value: 'all', label: 'الكل', icon: LayoutGrid },
  { value: 'test', label: 'الاختبارات', icon: ClipboardList },
  { value: 'game', label: 'الألعاب', icon: Gamepad2 },
];

interface PickProps {
  actions: QuestionActions;
  pending: boolean;
  onPick: (questionIds: string[], include: boolean) => void;
}

interface GamePickProps {
  games: ReadonlySet<string>;
  onPickGame: (slug: string, include: boolean) => void;
  /** Saved on the server per category: old slugs the app no longer knows can be removed. */
  showStale?: boolean;
}

/** A chosen slug that is neither a learning game nor a ready test of this app (e.g. old tests). */
function isStaleSlug(slug: string): boolean {
  return !Object.hasOwn(LEARNING_GAMES, slug) && readyTestFor(slug) === null;
}

/** All questions added → true, all removed → false, otherwise unknown / partial (mixed). */
function groupState(group: CategoryQuestionGroup, actions: QuestionActions): boolean | null {
  if (group.questions.every((question) => actions[question.id] === 'added')) return true;
  if (group.questions.every((question) => actions[question.id] === 'removed')) return false;
  return null;
}

function cannotAnswer(group: CategoryQuestionGroup): boolean {
  return group.questions.some(
    (question) => question.options.length === 0 || question.type === null,
  );
}

/** One test or game of a chosen category: a card to include it, with its questions folded. */
function ActivityPick({
  group,
  actions,
  pending,
  onPick,
}: { group: CategoryQuestionGroup } & PickProps) {
  const { activity, questions } = group;
  const type = activity.type;
  const state = groupState(group, actions);
  return (
    <li className={page.activity} data-type={type ?? 'test'} data-selected={state === true}>
      <section aria-label={activity.title} className={page.activityInner}>
        <div className={page.activityHead}>
          <AssessmentMembershipCheckbox
            compact
            label={`تضمين جميع أسئلة ${activity.title}`}
            value={state}
            disabled={pending || cannotAnswer(group)}
            onChange={(include) => {
              onPick(
                questions.map((question) => question.id),
                include,
              );
            }}
          />
          <span className={page.activityIcon} aria-hidden="true">
            <ServerImage
              path={activity.iconUrl}
              mediaKey={mediaKeys.activity(type ?? '', activity.id)}
              alt=""
              fallback={type === 'game' ? <Gamepad2 /> : <ClipboardList />}
            />
          </span>
          <h4 className={page.activityTitle}>{activity.title || 'نشاط بلا عنوان'}</h4>
        </div>
        <div className={page.activityMeta}>
          <Badge tone={type === 'game' ? 'accent' : 'primary'}>
            {type ? ACTIVITY_TYPE_SINGULAR[type] : 'نشاط'}
          </Badge>
          <Badge>{`${questions.length.toString()} أسئلة`}</Badge>
          {type ? (
            <Link
              to={ADMIN_PATHS.activityDetail(type, activity.id)}
              className={getButtonClassName({ variant: 'ghost', size: 'sm' })}
              aria-label={`تعديل أسئلة «${activity.title}»`}
            >
              <Pencil aria-hidden="true" />
              تعديل
            </Link>
          ) : null}
        </div>
        <details className={page.questions}>
          <summary>{`اختيار أسئلة محددة (${questions.length.toString()})`}</summary>
          <ol className={page.questionList}>
            {questions.map((question, index) => {
              const label = question.text || `السؤال ${(index + 1).toString()}`;
              const action = actions[question.id];
              return (
                <li key={question.id} className={page.question}>
                  <AssessmentMembershipCheckbox
                    compact
                    label={`تضمين السؤال: ${label}`}
                    value={action ? action === 'added' : null}
                    disabled={pending || question.options.length === 0 || question.type === null}
                    onChange={(include) => {
                      onPick([question.id], include);
                    }}
                  />
                  <span className={page.questionNumber} aria-hidden="true">
                    {(index + 1).toString()}
                  </span>
                  <span className={page.questionText}>
                    {label}
                    {question.type ? (
                      <span className={page.muted}>{QUESTION_TYPE_LABELS[question.type]}</span>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ol>
        </details>
      </section>
    </li>
  );
}

/** Step 2 for one chosen category: its tests and games (those with questions) as cards. */
function CategoryPicks({
  category,
  show,
  games,
  onPickGame,
  showStale = false,
  ...pickProps
}: { category: Category; show: Show } & PickProps & GamePickProps) {
  const stale = showStale ? [...games].filter(isStaleSlug) : [];
  const query = useCategoryQuestions(category.id);
  const look = categoryLook(category.name);
  const Icon = look.icon;
  const domain = domainForCategory(category.name);
  const showReadyGames = domain !== null && show !== 'test';
  const readyTests = show === 'game' ? [] : readyTestsFor(domain);
  const groups = (query.data ?? []).filter(
    (group) => show === 'all' || group.activity.type === show,
  );
  const readyGames = showReadyGames
    ? LEARNING_GAME_LIST.filter((game) => game.domain === domain)
    : [];
  const chosen =
    groups.filter((group) => groupState(group, pickProps.actions) === true).length +
    readyGames.filter((game) => games.has(game.slug)).length +
    readyTests.filter((test) => games.has(test.slug)).length;
  const available = groups.length + readyGames.length + readyTests.length;
  const emptyText =
    show === 'game'
      ? 'لا توجد ألعاب بأسئلة محفوظة في هذا التصنيف.'
      : 'لا توجد اختبارات بأسئلة في هذا التصنيف بعد.';
  return (
    <li className={page.categoryBlock} data-tone={look.tone}>
      <div className={page.categoryHead}>
        <span className={page.categoryIcon} aria-hidden="true">
          <Icon />
        </span>
        <h3 className={page.categoryTitle}>{`التصنيف: ${category.name}`}</h3>
        {query.data ? (
          <span className={page.chosenCount}>
            {`المختار: ${chosen.toString()} من ${available.toString()}`}
          </span>
        ) : null}
      </div>
      <QueryStatus
        isLoading={query.isPending}
        error={query.error}
        isEmpty={false}
        emptyTitle=""
        onRetry={() => void query.refetch()}
      />
      {stale.length > 0 ? (
        <div className={page.readyGames} role="alert">
          <p className={page.readyTitle}>عناصر قديمة لم تعد موجودة في الموقع</p>
          <p className={page.muted}>
            هذه الألعاب أو الاختبارات ما زالت مختارة في التقييم لكنها حُذفت من الموقع، فلا يستطيع
            الطفل حلّها ولا يمكن إنهاء التقييم. أزلها من التقييم.
          </p>
          <ul aria-label={`عناصر قديمة: ${category.name}`}>
            {stale.map((slug) => (
              <li key={slug}>
                <code dir="ltr">{slug}</code>{' '}
                <button
                  type="button"
                  className={getButtonClassName({ variant: 'outline', size: 'sm' })}
                  onClick={() => {
                    onPickGame(slug, false);
                  }}
                >
                  إزالة من التقييم
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {query.data && available === 0 ? <p className={page.none}>{emptyText}</p> : null}
      {groups.length > 0 ? (
        <ul className={page.activityGrid} aria-label={`أنشطة ${category.name}`}>
          {groups.map((group) => (
            <ActivityPick key={group.activity.id} group={group} {...pickProps} />
          ))}
        </ul>
      ) : null}
      {domain && readyTests.length > 0 ? (
        <div className={page.readyGames}>
          <p className={page.readyTitle}>
            <ClipboardList aria-hidden="true" />
            اختبارات التصنيف الجاهزة
          </p>
          <ReadyTestsSection
            domain={domain}
            label={`الاختبارات الجاهزة: ${category.name}`}
            selection={{ selected: games, onToggle: onPickGame }}
          />
        </div>
      ) : null}
      {domain && showReadyGames ? (
        <div className={page.readyGames}>
          <p className={page.readyTitle}>
            <Gamepad2 aria-hidden="true" />
            ألعاب التصنيف الجاهزة
          </p>
          <p className={page.muted}>
            علّم على الألعاب التي تريدها في التقييم، واضغط على اللعبة لمعاينتها.
          </p>
          <GameTemplatesSection
            domain={domain}
            bare
            selection={{ selected: games, onToggle: onPickGame }}
          />
        </div>
      ) : null}
    </li>
  );
}

/**
 * Initial-assessment composition (client revision 2026-12-09), two steps:
 * 1. every category as a card — click to add it to / remove it from the assessment
 *    (`POST` / `DELETE initial-assessment/categories/{id}`, immediate);
 * 2. the tests and games (with questions) of the chosen categories — tick an activity to add all
 *    its questions (`POST initial-assessment/questions`), or open it to pick single questions.
 * The API has no list of the questions already in the assessment (BACKEND_REQUESTS), so an
 * activity's tick shows the actions saved on this browser; unknown is shown as mixed.
 */
export function InitialAssessmentAdminPage() {
  const categoriesQuery = useCategories();
  const memberIds = useAssessmentCategoryIds();
  const toggleCategory = useToggleAssessmentCategory();
  const pickQuestions = useSetAssessmentQuestions();
  const [actions, setActions] = useState<QuestionActions>(readAssessmentActions);
  const [show, setShow] = useState<Show>('all');
  const [localGames, setLocalGames] = useState<ReadonlySet<string>>(readAssessmentGames);
  // Ready games and tests are saved on the server (`initial-assessment/games`, per category); a
  // server without that endpoint (`null`) keeps the older choice on this browser.
  const serverGames = useAssessmentGames();
  const toggleGame = useToggleAssessmentGame();
  const onServer = Array.isArray(serverGames.data);
  const picksFor = (categoryId: string): ReadonlySet<string> => {
    if (serverGames.data === null) return localGames;
    return new Set(
      (serverGames.data ?? [])
        .filter((pick) => pick.categoryId === categoryId)
        .map((pick) => pick.slug),
    );
  };
  const pickGame = (categoryId: string, slug: string, include: boolean) => {
    if (onServer) toggleGame.mutate({ pick: { categoryId, slug }, include });
    else setLocalGames(setAssessmentGame(slug, include));
  };
  const [activeId, setActiveId] = useState<string | null>(null);

  const memberSet = new Set(memberIds.data ?? []);
  const categories = categoriesQuery.data ?? [];
  const chosen = categories.filter((category) => memberSet.has(category.id));
  // Step 2 shows one chosen category at a time (client revision 2026-12-09: no long stack).
  const active = chosen.find((category) => category.id === activeId) ?? chosen[0];
  const totals = useAssessmentTotals(chosen.map((category) => category.id));
  const isLoading = categoriesQuery.isPending || memberIds.isPending;
  const loadError = categoriesQuery.error ?? memberIds.error;
  const chosenDomains = new Set(chosen.map((category) => domainForCategory(category.name)));
  const chosenIds = new Set(chosen.map((category) => category.id));
  const chosenGames = onServer
    ? (serverGames.data ?? []).filter((pick) => chosenIds.has(pick.categoryId)).length
    : LEARNING_GAME_LIST.filter(
        (game) => chosenDomains.has(game.domain) && localGames.has(game.slug),
      ).length +
      READY_TESTS.filter((test) => chosenDomains.has(test.domain) && localGames.has(test.slug))
        .length;
  // Old picks (removed tests/games) block the child's assessment from completing.
  const staleCategories = onServer
    ? chosen.filter((category) =>
        (serverGames.data ?? []).some(
          (pick) => pick.categoryId === category.id && isStaleSlug(pick.slug),
        ),
      )
    : [];
  const chosenTests = totals?.groups.filter((group) => groupState(group, actions) === true).length;
  const chosenActivities = chosenTests === undefined ? null : chosenTests + chosenGames;

  const onPick = (ids: string[], include: boolean) => {
    pickQuestions.mutate(
      { ids, include },
      {
        onSettled: () => {
          setActions(readAssessmentActions());
        },
      },
    );
  };

  return (
    <ContentPage
      title="التقييم المبدئي"
      subtitle="اختر التصنيفات التي يتكوّن منها التقييم، ثم اختر الاختبارات والألعاب من كل تصنيف."
    >
      {staleCategories.length > 0 ? (
        <p className={page.none} role="alert">
          {`في التقييم ألعاب أو اختبارات قديمة حُذفت من الموقع وتمنع إنهاء التقييم، في: ${staleCategories
            .map((category) => category.name)
            .join('، ')}. افتح التصنيف وأزلها.`}
        </p>
      ) : null}
      <ApiErrorAlert error={toggleCategory.error} />
      <ApiErrorAlert error={pickQuestions.error} />
      <QueryStatus
        isLoading={isLoading}
        error={loadError}
        isEmpty={false}
        emptyTitle=""
        onRetry={() => {
          void categoriesQuery.refetch();
          void memberIds.refetch();
        }}
      />

      {!isLoading && !loadError ? (
        <>
          <ul className={page.summary} aria-label="ملخص التقييم المبدئي">
            <li>
              <span className={page.summaryValue}>{chosen.length.toString()}</span>
              <span>التصنيفات المختارة</span>
            </li>
            <li>
              <span className={page.summaryValue}>{chosenActivities?.toString() ?? '…'}</span>
              <span>الأنشطة المختارة</span>
            </li>
          </ul>

          <section className={page.step} aria-labelledby="step-categories">
            <header className={page.stepHead}>
              <span className={page.stepNumber} aria-hidden="true">
                1
              </span>
              <div>
                <h2 id="step-categories" className={page.stepTitle}>
                  اختر التصنيفات
                </h2>
                <p className={page.muted}>اضغط على التصنيف لإضافته إلى التقييم أو إزالته منه.</p>
              </div>
            </header>
            {categories.length === 0 ? (
              <p className={page.none}>لا توجد تصنيفات. أنشئ تصنيفاً من صفحة التصنيفات أولاً.</p>
            ) : (
              <ul className={page.categoryGrid} aria-label="كل التصنيفات">
                {categories.map((category) => {
                  const look = categoryLook(category.name);
                  const Icon = look.icon;
                  const isMember = memberSet.has(category.id);
                  const busy =
                    toggleCategory.isPending && toggleCategory.variables.id === category.id;
                  return (
                    <li key={category.id}>
                      <label className={page.choice} data-tone={look.tone} data-selected={isMember}>
                        <input
                          type="checkbox"
                          className={page.choiceInput}
                          checked={isMember}
                          disabled={busy}
                          aria-label={`تضمين ${category.name} في التقييم`}
                          onChange={() => {
                            toggleCategory.mutate({ id: category.id, include: !isMember });
                            if (!isMember) setActiveId(category.id);
                          }}
                        />
                        <span className={page.choiceIcon} aria-hidden="true">
                          <Icon />
                        </span>
                        <span className={page.choiceText}>
                          <span className={page.choiceName}>{category.name}</span>
                          <span className={page.choiceState}>
                            {isMember ? (
                              <CircleCheck aria-hidden="true" />
                            ) : (
                              <CircleDashed aria-hidden="true" />
                            )}
                            {isMember ? 'ضمن التقييم' : 'غير مضاف'}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className={page.step} aria-labelledby="step-activities">
            <header className={page.stepHead}>
              <span className={page.stepNumber} aria-hidden="true">
                2
              </span>
              <div>
                <h2 id="step-activities" className={page.stepTitle}>
                  اختر الاختبارات والألعاب
                </h2>
                <p className={page.muted}>
                  علّم على الاختبارات والألعاب التي تريدها في التقييم، واضغط على البطاقة لعرضها.
                </p>
                {serverGames.data === null ? (
                  <p className={page.muted} role="note">
                    الخادم الحالي لا يحفظ الاختبارات والألعاب الجاهزة في التقييم بعد، لذلك يبقى
                    اختيارها على هذا المتصفح فقط إلى أن يُنشر تحديث الخادم.
                  </p>
                ) : null}
                {toggleGame.error ? <ApiErrorAlert error={toggleGame.error} /> : null}
              </div>
            </header>
            {chosen.length === 0 ? (
              <p className={page.none}>
                لا توجد تصنيفات في التقييم المبدئي بعد. اختر تصنيفاً واحداً على الأقل من الخطوة 1.
              </p>
            ) : (
              <>
                <div className={page.filter} role="group" aria-label="عرض الأنشطة">
                  {SHOW_OPTIONS.map((option) => {
                    const OptionIcon = option.icon;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        className={page.filterButton}
                        data-tone={option.value}
                        aria-pressed={show === option.value}
                        onClick={() => {
                          setShow(option.value);
                        }}
                      >
                        <OptionIcon aria-hidden="true" />
                        {option.label}
                      </button>
                    );
                  })}
                </div>
                {chosen.length > 1 ? (
                  <div className={page.tabs} role="group" aria-label="التصنيف المعروض">
                    {chosen.map((category) => {
                      const look = categoryLook(category.name);
                      const TabIcon = look.icon;
                      return (
                        <button
                          key={category.id}
                          type="button"
                          className={page.tab}
                          data-tone={look.tone}
                          aria-pressed={category.id === active?.id}
                          onClick={() => {
                            setActiveId(category.id);
                          }}
                        >
                          <TabIcon aria-hidden="true" />
                          {category.name}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
                <ol className={page.categoryList} aria-label="تصنيفات التقييم المبدئي">
                  {(active ? [active] : []).map((category) => (
                    <CategoryPicks
                      key={category.id}
                      category={category}
                      show={show}
                      actions={actions}
                      pending={pickQuestions.isPending}
                      onPick={onPick}
                      games={picksFor(category.id)}
                      showStale={onServer}
                      onPickGame={(slug, include) => {
                        pickGame(category.id, slug, include);
                      }}
                    />
                  ))}
                </ol>
              </>
            )}
          </section>
        </>
      ) : null}
    </ContentPage>
  );
}
