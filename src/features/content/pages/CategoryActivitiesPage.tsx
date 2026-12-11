import {
  ArrowRight,
  ClipboardList,
  FolderTree,
  Gamepad2,
  LayoutGrid,
  Plus,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';

import { readyTestsFor } from '@/components/games';
import { EmptyState } from '@/components/shared/EmptyState';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { Button, getButtonClassName } from '@/components/ui/Button';
import { ADMIN_PATHS } from '@/constants/routes';
import type { ActivityType } from '@/services/api/activityType';

import { useActivities, useCategories } from '../api/contentQueries';
import { ActivityFormDialog } from '../components/ActivityFormDialog';
import { domainForCategory, gamesInCategory } from '../components/categoryDomain';
import { ContentPage } from '../components/ContentPage';
import { GameTemplatesSection } from '../components/GameTemplatesSection';
import cards from '../components/GameTemplatesSection.module.css';
import { ReadyTestsSection } from '../components/ReadyTestsSection';
import { SavedActivityCards } from '../components/SavedActivityCards';
import { QueryStatus } from '../components/QueryStatus';
import { ADD_LABELS, type ActivitySummary } from '../types';

import page from './CategoryActivitiesPage.module.css';

type Creating = { type: ActivityType } | null;

/** What the category page shows (client revision 2026-12-09): all by default. */
type Show = 'all' | 'test' | 'game';

const SHOW_OPTIONS: readonly { value: Show; label: string; icon: LucideIcon }[] = [
  { value: 'all', label: 'الكل', icon: LayoutGrid },
  { value: 'test', label: 'الاختبارات', icon: ClipboardList },
  { value: 'game', label: 'الألعاب', icon: Gamepad2 },
];

/**
 * One category (client revision 2026-10: clicking a category card opens it). Client revision
 * 2026-12-09: this is THE place for a category's content — its tests and its games
 * (`GET Admin/activities/{test|game}?categoryId=`): «إضافة اختبار» for this category; the games are
 * the saved ones plus the ready games of a category named like a game group (preview only, no
 * «إضافة لعبة»). There is no page listing every activity.
 */
export function CategoryActivitiesPage() {
  const { categoryId = '' } = useParams();
  const categories = useCategories();
  const tests = useActivities('test', categoryId);
  const games = useActivities('game', categoryId);
  const [creating, setCreating] = useState<Creating>(null);
  const [show, setShow] = useState<Show>('all');
  const category = categories.data?.find((item) => item.id === categoryId);
  const domain = domainForCategory(category?.name);
  const title = category?.name ? `التصنيف: ${category.name}` : 'أنشطة التصنيف';
  const testList = tests.data ?? [];
  const testCount = testList.length + readyTestsFor(domain).length;
  const gameList = games.data ?? [];
  const isLoading = tests.isPending || games.isPending || categories.isPending;
  const error = tests.error ?? games.error ?? categories.error;
  const hasNothing = testList.length === 0 && gameList.length === 0 && !domain;
  const gameCount = gamesInCategory(
    domain,
    gameList.map((game) => game.slug),
  );

  const backLink = (
    <Link to={ADMIN_PATHS.categories} className={getButtonClassName({ variant: 'outline' })}>
      <ArrowRight aria-hidden="true" />
      كل التصنيفات
    </Link>
  );

  if (categories.isSuccess && !category) {
    return (
      <ContentPage title="التصنيف غير موجود" actions={backLink}>
        <EmptyState
          icon={<FolderTree />}
          title="لم يتم العثور على التصنيف"
          description="قد يكون التصنيف محذوفاً أو أن الرابط غير صحيح."
        />
      </ContentPage>
    );
  }

  const addButton = (type: ActivityType) => (
    <Button
      size="sm"
      variant="soft"
      iconStart={<Plus aria-hidden="true" />}
      disabled={!category}
      onClick={() => {
        setCreating({ type });
      }}
    >
      {ADD_LABELS[type]}
    </Button>
  );

  return (
    <ContentPage
      title={title}
      subtitle="الاختبارات والألعاب الخاصة بهذا التصنيف فقط."
      actions={backLink}
    >
      <QueryStatus
        isLoading={isLoading}
        error={error}
        isEmpty={hasNothing}
        emptyTitle="لا توجد أنشطة ضمن هذا التصنيف."
        emptyDescription="أضف اختباراً لهذا التصنيف من الزر أدناه."
        onRetry={() => {
          void tests.refetch();
          void games.refetch();
          void categories.refetch();
        }}
      />
      {!isLoading && !error ? (
        <>
          <div className={page.filter} role="group" aria-label="عرض محتوى التصنيف">
            {SHOW_OPTIONS.map((option) => {
              const Icon = option.icon;
              const counts: Record<Show, number> = {
                all: testCount + gameCount,
                test: testCount,
                game: gameCount,
              };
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
                  <Icon aria-hidden="true" />
                  {option.label}
                  <span className={page.filterCount}>{counts[option.value]}</span>
                </button>
              );
            })}
          </div>

          {show === 'game' ? null : (
            <section className={page.block} aria-labelledby="category-tests">
              <SectionHeader
                id="category-tests"
                title={`الاختبارات (${testCount.toString()})`}
                icon={ClipboardList}
                action={addButton('test')}
              />
              {domain ? (
                <ReadyTestsSection
                  domain={domain}
                  label={`اختبارات ${title}`}
                  leading={<SavedActivityCards type="test" activities={testList} />}
                />
              ) : (
                <SavedCardsGrid label={`اختبارات ${title}`} type="test" activities={testList} />
              )}
              {testCount === 0 ? (
                <p className={page.none}>لا توجد اختبارات في هذا التصنيف بعد.</p>
              ) : null}
            </section>
          )}

          {show === 'test' ? null : (
            <section className={page.block} aria-labelledby="category-games">
              <SectionHeader
                id="category-games"
                title={`الألعاب (${gameCount.toString()})`}
                icon={Gamepad2}
                iconTone="violet"
              />
              {domain ? (
                <GameTemplatesSection
                  domain={domain}
                  bare
                  listLabel={`ألعاب ${title}`}
                  leading={<SavedActivityCards type="game" activities={gameList} />}
                />
              ) : (
                <SavedCardsGrid label={`ألعاب ${title}`} type="game" activities={gameList} />
              )}
              {gameCount === 0 ? (
                <p className={page.none}>لا توجد ألعاب في هذا التصنيف بعد.</p>
              ) : null}
            </section>
          )}
        </>
      ) : null}

      {creating && category ? (
        <ActivityFormDialog
          type={creating.type}
          activity={null}
          categories={categories.data ?? []}
          initialCategoryId={category.id}
          onClose={() => {
            setCreating(null);
          }}
        />
      ) : null}
    </ContentPage>
  );
}

/** A category of no game group: its saved tests or games alone, as cards. */
function SavedCardsGrid({
  label,
  type,
  activities,
}: {
  label: string;
  type: ActivityType;
  activities: readonly ActivitySummary[];
}) {
  if (activities.length === 0) return null;
  return (
    <section className={cards.group} aria-label={label}>
      <ul className={cards.grid} aria-label={label}>
        <SavedActivityCards type={type} activities={activities} />
      </ul>
    </section>
  );
}
