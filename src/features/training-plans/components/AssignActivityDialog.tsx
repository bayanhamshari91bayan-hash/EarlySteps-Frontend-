import { mediaKeys } from '@/services/media/localMedia';
import { Check, Gamepad2, LayoutGrid, ListChecks, Plus } from 'lucide-react';
import { useState } from 'react';

import {
  describeGame,
  DOMAIN_LABELS,
  LEARNING_GAME_LIST,
  LEVEL_LABELS,
  levelsText,
  REAL_GAME_LIST,
} from '@/components/games';
import { ApiErrorAlert } from '@/components/shared/ApiErrorAlert';
import { EmptyState } from '@/components/shared/EmptyState';
import { LoadingState } from '@/components/shared/LoadingState';
import { SearchField } from '@/components/shared/SearchField';
import { ServerImage } from '@/components/shared/ServerImage';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import { Tabs, type TabItem } from '@/components/ui/Tabs';
import type { ActivityType } from '@/services/api/activityType';

import type { AvailableActivity, GameTemplatePick } from '../api/trainingPlansApi';
import { useAssignActivityMutation, useAvailableActivities } from '../api/trainingPlansQueries';

import styles from './ActivityLibrary.module.css';

type TypeFilter = 'all' | ActivityType;

const ALL_CATEGORIES = '__all__';
const TEMPLATE_PREFIX = 'template:';
const QUICK_GAMES_CATEGORY = 'ألعاب الحركة السريعة';

interface GameTemplate {
  item: AvailableActivity;
  pick: GameTemplatePick;
}

function template(slug: string, name: string, tagline: string, categoryName: string): GameTemplate {
  return {
    item: {
      id: TEMPLATE_PREFIX + slug,
      title: name,
      description: tagline,
      iconUrl: null,
      type: 'game',
      categoryName,
      isAssigned: false,
      questionCount: null,
      slug,
    },
    pick: { gameSlug: slug, gameTitle: name, gameDescription: tagline, categoryName },
  };
}

/**
 * The platform's ready games (2026-12-11) that have no activity with the same slug yet: the
 * server creates the activity when the specialist adds one (backend: `gameSlug` on assign).
 */
function gameTemplates(activities: readonly AvailableActivity[]): GameTemplate[] {
  const slugs = new Set(activities.map((activity) => activity.slug));
  return [
    ...LEARNING_GAME_LIST.map((game) =>
      template(game.slug, game.name, game.tagline, DOMAIN_LABELS[game.domain]),
    ),
    ...REAL_GAME_LIST.map((game) =>
      template(game.slug, game.name, game.tagline, QUICK_GAMES_CATEGORY),
    ),
  ].filter((entry) => !slugs.has(entry.pick.gameSlug));
}

export interface AssignActivityDialogProps {
  isOpen: boolean;
  childId: string;
  childName: string;
  onClose: () => void;
}

function typeTabs(items: readonly AvailableActivity[]): TabItem<TypeFilter>[] {
  const count = (type: ActivityType) => items.filter((item) => item.type === type).length;
  return [
    {
      value: 'all',
      label: `الكل (${String(items.length)})`,
      icon: <LayoutGrid aria-hidden="true" size={16} />,
    },
    {
      value: 'test',
      label: `الاختبارات (${String(count('test'))})`,
      icon: <ListChecks aria-hidden="true" size={16} />,
    },
    {
      value: 'game',
      label: `الألعاب (${String(count('game'))})`,
      icon: <Gamepad2 aria-hidden="true" size={16} />,
    },
  ];
}

/** Empty-list title: a search with no match, no games yet, or no activities of this kind. */
function emptyTitle(search: string, type: TypeFilter): string {
  if (search) return 'لا توجد نتائج';
  if (type === 'game') return 'لا توجد ألعاب مضافة حالياً';
  return 'لا توجد أنشطة متاحة';
}

function ActivityCard({
  item,
  isTemplate,
  isSelected,
  onToggle,
}: {
  item: AvailableActivity;
  isTemplate: boolean;
  isSelected: boolean;
  onToggle: () => void;
}) {
  const isGame = item.type === 'game';
  const game = isGame ? describeGame(item.slug) : null;
  const GameIcon = game?.icon ?? Gamepad2;
  const state = item.isAssigned ? 'assigned' : isSelected ? 'selected' : undefined;
  return (
    <li className={styles.card} data-state={state} data-kind={isGame ? 'game' : 'test'}>
      <label className={styles.cardLabel}>
        <input
          type="checkbox"
          className={styles.checkbox}
          checked={item.isAssigned || isSelected}
          disabled={item.isAssigned}
          aria-label={
            item.isAssigned ? `«${item.title}» مُضاف إلى الخطة` : `اختيار «${item.title}»`
          }
          onChange={onToggle}
        />
        <span className={styles.tick} aria-hidden="true">
          <Check />
        </span>
        <span className={styles.icon} aria-hidden="true">
          <ServerImage
            path={item.iconUrl}
            mediaKey={mediaKeys.activity(isGame ? 'game' : 'test', item.id)}
            alt=""
            className={styles.iconImage}
            fallback={isGame ? <GameIcon /> : <ListChecks />}
          />
        </span>
        <span className={styles.text}>
          <span className={styles.title}>{item.title || 'نشاط'}</span>
          <span className={styles.badges}>
            <Badge tone={isGame ? 'accent' : 'primary'}>{isGame ? 'لعبة' : 'اختبار'}</Badge>
            {item.categoryName ? <Badge>{item.categoryName}</Badge> : null}
            {isTemplate ? <Badge tone="success">من ألعاب المنصة</Badge> : null}
            {game && game.name !== item.title ? <Badge tone="accent">{game.name}</Badge> : null}
            {game?.fixedLevel ? (
              <Badge>{`المستوى: ${LEVEL_LABELS[game.fixedLevel].name}`}</Badge>
            ) : null}
            {item.questionCount !== null ? (
              <Badge>{`${String(item.questionCount)} أسئلة`}</Badge>
            ) : null}
          </span>
          {game?.objective ? (
            <span className={styles.meta}>
              {`الهدف: ${game.objective}`}
              {game.levels && !game.fixedLevel ? ` · يناسب: ${levelsText(game.levels)}` : ''}
            </span>
          ) : null}
          {item.isAssigned ? <span className={styles.assigned}>مُضاف إلى الخطة</span> : null}
        </span>
      </label>
    </li>
  );
}

/**
 * The activity library inside the plan (client revision 2026-12-11): every activity of the site
 * — tests and games together — from `available-activities` (no type filter), filtered by kind,
 * category and search. The specialist ticks several and adds them in one go (one
 * `POST …/activities { activityId }` each); those already in the plan show as added.
 */
export function AssignActivityDialog({
  isOpen,
  childId,
  childName,
  onClose,
}: AssignActivityDialogProps) {
  const [type, setType] = useState<TypeFilter>('all');
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [added, setAdded] = useState<readonly string[] | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const available = useAvailableActivities(childId, isOpen);
  const assignMutation = useAssignActivityMutation(childId);

  const activities = available.data ?? [];
  const templates = available.data ? gameTemplates(activities) : [];
  const picks = new Map(templates.map((entry) => [entry.item.id, entry.pick]));
  const all = [...activities, ...templates.map((entry) => entry.item)];
  const ofType = all.filter((item) => type === 'all' || item.type === type);
  const categories = [
    ...new Set(ofType.flatMap((item) => (item.categoryName ? [item.categoryName] : []))),
  ];
  const activeCategory = categories.includes(category) ? category : ALL_CATEGORIES;
  const trimmed = query.trim();
  const items = ofType.filter(
    (item) =>
      (activeCategory === ALL_CATEGORIES || item.categoryName === activeCategory) &&
      (!trimmed || item.title.includes(trimmed) || (item.categoryName ?? '').includes(trimmed)),
  );
  const selectable = items.filter((item) => !item.isAssigned);
  const allShownSelected =
    selectable.length > 0 && selectable.every((item) => selected.includes(item.id));

  const toggle = (id: string) => {
    setAdded(null);
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  };

  const addSelected = async () => {
    const titles: string[] = [];
    setIsAdding(true);
    setAdded(null);
    try {
      for (const id of selected) {
        await assignMutation.mutateAsync(picks.get(id) ?? id);
        titles.push(all.find((item) => item.id === id)?.title ?? 'نشاط');
        setSelected((current) => current.filter((value) => value !== id));
      }
    } catch {
      // The error shows from the mutation; what was added before it stays added.
    } finally {
      setIsAdding(false);
      if (titles.length > 0) setAdded(titles);
    }
  };

  const close = () => {
    setSelected([]);
    setAdded(null);
    setCategory(ALL_CATEGORIES);
    setQuery('');
    assignMutation.reset();
    onClose();
  };

  let list;
  if (available.isPending) {
    list = <LoadingState label="جارٍ تحميل الأنشطة…" />;
  } else if (available.error) {
    list = <ApiErrorAlert error={available.error} onRetry={() => void available.refetch()} />;
  } else if (items.length === 0) {
    list = (
      <EmptyState
        isBoxed={false}
        title={emptyTitle(trimmed, type)}
        {...(!trimmed && type === 'game'
          ? { description: 'يمكن للإدارة إضافة ألعاب ليتم إسنادها لاحقاً ضمن الخطة التدريبية.' }
          : {})}
      />
    );
  } else {
    list = (
      <ul className={styles.grid} aria-label="الأنشطة المتاحة">
        {items.map((item) => (
          <ActivityCard
            key={item.id}
            item={item}
            isTemplate={picks.has(item.id)}
            isSelected={selected.includes(item.id)}
            onToggle={() => {
              toggle(item.id);
            }}
          />
        ))}
      </ul>
    );
  }

  let addedText: string | null = null;
  if (added?.length === 1) addedText = `تمت إضافة «${added[0] ?? ''}» إلى الخطة.`;
  else if (added && added.length > 1) {
    addedText = `تمت إضافة ${String(added.length)} أنشطة إلى الخطة.`;
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      title="إضافة أنشطة إلى الخطة"
      description={`كل الاختبارات والألعاب في الموقع. اختر ما يناسب ${childName} ثم أضفه إلى خطته.`}
      size="xl"
      footer={
        <div className={styles.footer}>
          <span className={styles.count} aria-live="polite">
            {selected.length > 0
              ? `تم اختيار ${String(selected.length)}`
              : 'لم يتم اختيار أنشطة بعد'}
          </span>
          <Button variant="ghost" onClick={close}>
            إغلاق
          </Button>
          <Button
            iconStart={<Plus aria-hidden="true" />}
            disabled={selected.length === 0 || isAdding}
            isLoading={isAdding}
            onClick={() => void addSelected()}
          >
            {selected.length > 0
              ? `إضافة إلى الخطة (${String(selected.length)})`
              : 'إضافة إلى الخطة'}
          </Button>
        </div>
      }
    >
      <div className={styles.library}>
        {addedText ? <Alert tone="success">{addedText}</Alert> : null}
        {/* Live 2026-10-14: the server explains failures itself, e.g. 400 "يجب تعيين معلم للطفل
            قبل إنشاء الخطة التدريبية." for a first activity without a teacher. */}
        <ApiErrorAlert error={assignMutation.error} />
        <Tabs label="نوع النشاط" items={typeTabs(all)} value={type} onChange={setType}>
          <div className={styles.library}>
            <div className={styles.filters}>
              <SearchField
                label="البحث في الأنشطة"
                placeholder="ابحث بالعنوان أو التصنيف…"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                }}
              />
              {categories.length > 1 ? (
                <div className={styles.categories} role="group" aria-label="التصنيف">
                  {[ALL_CATEGORIES, ...categories].map((name) => (
                    <button
                      key={name}
                      type="button"
                      className={styles.categoryChip}
                      aria-pressed={activeCategory === name}
                      onClick={() => {
                        setCategory(name);
                      }}
                    >
                      {name === ALL_CATEGORIES ? 'كل التصنيفات' : name}
                    </button>
                  ))}
                </div>
              ) : null}
              {selectable.length > 0 ? (
                <Button
                  size="sm"
                  variant="soft"
                  className={styles.selectAll}
                  onClick={() => {
                    setAdded(null);
                    const ids = selectable.map((item) => item.id);
                    setSelected((current) =>
                      allShownSelected
                        ? current.filter((id) => !ids.includes(id))
                        : [...new Set([...current, ...ids])],
                    );
                  }}
                >
                  {allShownSelected ? 'إلغاء تحديد الظاهر' : 'تحديد كل الظاهر'}
                </Button>
              ) : null}
            </div>
            {list}
          </div>
        </Tabs>
      </div>
    </Modal>
  );
}
