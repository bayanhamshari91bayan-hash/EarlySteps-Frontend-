import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { readyTestsFor } from '@/components/games';
import { ApiErrorAlert } from '@/components/shared/ApiErrorAlert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { ADMIN_PATHS } from '@/constants/routes';

import {
  useActivities,
  useCategories,
  useCategoryActivityCounts,
  useDeleteCategory,
  type CategoryActivityCount,
} from '../api/contentQueries';
import { domainForCategory, gamesInCategory } from '../components/categoryDomain';
import { categoryLook } from '../components/categoryLook';
import { CategoryFormDialog } from '../components/CategoryFormDialog';
import { CategoryMenu } from '../components/CategoryMenu';
import styles from '../components/content.module.css';
import { ContentPage } from '../components/ContentPage';
import { QueryStatus } from '../components/QueryStatus';
import type { Category } from '../types';

import page from './CategoriesPage.module.css';

type Editing = { mode: 'create' } | { mode: 'edit'; category: Category } | null;

const NO_COUNT: CategoryActivityCount = { tests: 0, games: 0 };

/** Saved tests plus the ready tests written in the code (client revision 2026-12-09). */
function withReadyTests(count: CategoryActivityCount, ready: number): CategoryActivityCount {
  return { ...count, tests: count.tests + ready };
}

/**
 * Admin categories: list, create, rename, delete (confirmed). Client revision 2026-10: the whole
 * category card is a link to its activities, and the counts come from the real activity lists.
 * 2026-12-09: clicking anywhere on the card opens that category's page (its tests and games
 * only); «تعديل» / «حذف» sit in the «⋮» menu.
 */
export function CategoriesPage() {
  const categoriesQuery = useCategories();
  const activityCounts = useCategoryActivityCounts();
  const savedGames = useActivities('game');
  const deleteMutation = useDeleteCategory();
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const categories = categoriesQuery.data ?? [];

  return (
    <ContentPage
      title="التصنيفات"
      subtitle="تصنيفات الأنشطة (مثل الذاكرة، القراءة، الحساب)."
      actions={
        <Button
          iconStart={<Plus aria-hidden="true" />}
          onClick={() => {
            setEditing({ mode: 'create' });
          }}
        >
          إضافة تصنيف
        </Button>
      }
    >
      <ApiErrorAlert error={deleteMutation.error} />
      <ApiErrorAlert
        error={activityCounts.error}
        message="تعذّر تحميل أعداد الأنشطة."
        onRetry={activityCounts.refetch}
      />
      <QueryStatus
        isLoading={categoriesQuery.isPending}
        error={categoriesQuery.error}
        isEmpty={categories.length === 0}
        emptyTitle="لا توجد تصنيفات بعد"
        emptyDescription="أضف أول تصنيف لتنظيم الأنشطة."
        onRetry={() => void categoriesQuery.refetch()}
      />
      {categories.length > 0 ? (
        <ul className={page.grid} aria-label="التصنيفات">
          {categories.map((category) => {
            const name = category.name || 'تصنيف بلا اسم';
            const domain = domainForCategory(category.name);
            const look = categoryLook(category.name);
            const Icon = look.icon;
            return (
              <li key={category.id} className={page.card} data-tone={look.tone}>
                <div className={page.head}>
                  <span className={page.icon} aria-hidden="true">
                    <Icon />
                  </span>
                  <span className={page.titles}>
                    <h2 className={page.title}>{name}</h2>
                    <p className={page.subtitle}>{look.subtitle}</p>
                  </span>
                  <div className={page.tools}>
                    <CategoryMenu
                      name={category.name}
                      onEdit={() => {
                        setEditing({ mode: 'edit', category });
                      }}
                      onDelete={() => {
                        setDeleting(category);
                      }}
                    />
                  </div>
                </div>
                <div className={page.body}>
                  <Link
                    to={ADMIN_PATHS.categoryActivities(category.id)}
                    className={page.link}
                    aria-label={`أنشطة التصنيف ${name}`}
                  >
                    <span className={page.counts}>
                      <CategoryCounts
                        count={withReadyTests(
                          activityCounts.counts.get(category.id) ?? NO_COUNT,
                          readyTestsFor(domain).length,
                        )}
                        isPending={activityCounts.isPending}
                        hasError={activityCounts.error !== null}
                        games={gamesInCategory(
                          domain,
                          (savedGames.data ?? [])
                            .filter((game) => game.categoryId === category.id)
                            .map((game) => game.slug),
                        )}
                      />
                    </span>
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      {editing ? (
        <CategoryFormDialog
          category={editing.mode === 'edit' ? editing.category : null}
          onClose={() => {
            setEditing(null);
          }}
        />
      ) : null}
      <ConfirmDialog
        isOpen={deleting !== null}
        title="حذف التصنيف"
        description={`سيتم حذف التصنيف «${deleting?.name ?? ''}». تأكد من أنه لم يعد مستخدماً في أي نشاط.`}
        confirmLabel="حذف"
        tone="danger"
        isConfirming={deleteMutation.isPending}
        onConfirm={() => {
          if (!deleting) return;
          deleteMutation.mutate(deleting.id, {
            onSettled: () => {
              setDeleting(null);
            },
          });
        }}
        onCancel={() => {
          setDeleting(null);
        }}
      />
    </ContentPage>
  );
}

/**
 * «اختبارات: n · ألعاب: m» (nothing shown while loading / failed). Tests come from the real
 * activity lists; games also include the ready games of a category named like a game group.
 */
function CategoryCounts({
  count,
  isPending,
  hasError,
  games,
}: {
  count: CategoryActivityCount;
  isPending: boolean;
  hasError: boolean;
  games: number;
}) {
  if (isPending || hasError) return null;
  const total = count.tests + games;
  return (
    <span className={styles.meta}>
      <Badge tone={total > 0 ? 'primary' : 'neutral'}>{`الأنشطة: ${total.toString()}`}</Badge>
      <Badge>{`اختبارات: ${count.tests.toString()}`}</Badge>
      <Badge tone={games > 0 ? 'accent' : 'neutral'}>{`ألعاب: ${games.toString()}`}</Badge>
    </span>
  );
}
