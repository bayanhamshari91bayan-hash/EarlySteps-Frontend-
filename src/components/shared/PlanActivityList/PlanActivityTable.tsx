import { CircleCheck, Clock, Eye, Gamepad2, ListChecks, Trash2 } from 'lucide-react';
import { Fragment, useState } from 'react';
import { Link } from 'react-router';

import { Button, getButtonClassName } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { formatDisplayDate } from '@/utils/dateFormat';

import type { PlanActivity } from '@/services/api/childPlan';

import type { PlanActivityListProps } from './PlanActivityList';
import { availabilityHint, canPlay, playLabel, statusLabel } from './activityWording';
import styles from './PlanActivityTable.module.css';

type Filter = 'all' | 'test' | 'game' | 'completed';
const FILTERS: readonly { value: Filter; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'test', label: 'الاختبارات' },
  { value: 'game', label: 'الألعاب' },
  { value: 'completed', label: 'المكتملة' },
];

/** Activity history with real scores and dates; filters never change the saved plan. */
export function PlanActivityTable({
  activities,
  playTo,
  onRemove,
  renderDetails,
  onSelectResult,
}: PlanActivityListProps) {
  const [filter, setFilter] = useState<Filter>('all');
  // The eye opens the result in a box (client revision 2026-12-11), never an inline row.
  const [opened, setOpened] = useState<PlanActivity | null>(null);
  const visible = activities.filter(
    (activity) =>
      filter === 'all' ||
      (filter === 'completed' ? activity.isCompleted : activity.type === filter),
  );
  return (
    <div className={styles.root}>
      <div className={styles.filters} role="group" aria-label="تصفية سجل الأنشطة">
        {FILTERS.map((item) => (
          <Button
            key={item.value}
            variant={filter === item.value ? 'primary' : 'ghost'}
            size="sm"
            aria-pressed={filter === item.value}
            onClick={() => {
              setFilter(item.value);
            }}
          >
            {item.label}
          </Button>
        ))}
      </div>
      <div className={styles.scroll} tabIndex={0} role="region" aria-label="سجل الأنشطة">
        <table className={styles.table}>
          <caption className={styles.caption}>أنشطة الخطة التدريبية</caption>
          <thead>
            <tr>
              <th scope="col">النشاط</th>
              <th scope="col">النوع</th>
              <th scope="col">الحالة</th>
              <th scope="col">النتيجة / الإجابات الصحيحة</th>
              <th scope="col">تاريخ الإكمال</th>
              <th scope="col">الإجراء</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((activity) => (
              <Fragment key={activity.id}>
                <tr>
                  <th scope="row">
                    <span className={styles.activity}>
                      {activity.type === 'game' ? (
                        <Gamepad2 aria-hidden="true" />
                      ) : (
                        <ListChecks aria-hidden="true" />
                      )}
                      {activity.title || 'نشاط'}
                    </span>
                  </th>
                  <td>
                    {activity.type ? (
                      <Badge tone={activity.type === 'game' ? 'accent' : 'primary'}>
                        {activity.type === 'game' ? 'لعبة' : 'اختبار'}
                      </Badge>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    <Badge tone={activity.isCompleted ? 'success' : 'warning'}>
                      {activity.isCompleted ? (
                        <CircleCheck aria-hidden="true" />
                      ) : (
                        <Clock aria-hidden="true" />
                      )}
                      {statusLabel(activity)}
                    </Badge>
                    {!playTo && availabilityHint(activity) ? (
                      <span className={styles.meta}>{availabilityHint(activity)}</span>
                    ) : null}
                  </td>
                  <td>
                    <bdi>{activity.score === null ? '—' : `${activity.score.toString()}%`}</bdi>
                    {activity.correctAnswers !== null ? (
                      <span
                        className={styles.meta}
                      >{`${activity.correctAnswers.toString()} إجابات صحيحة`}</span>
                    ) : null}
                  </td>
                  <td>{activity.completedAt ? formatDisplayDate(activity.completedAt) : '—'}</td>
                  <td>
                    <div className={styles.actions}>
                      {playTo && canPlay(activity) ? (
                        <Link
                          to={playTo(activity)}
                          className={getButtonClassName({ size: 'sm' })}
                          aria-label={`${playLabel(activity)}: ${activity.title}`}
                        >
                          {playLabel(activity)}
                        </Link>
                      ) : null}
                      {onRemove && !activity.isCompleted ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          iconStart={<Trash2 aria-hidden="true" />}
                          aria-label={`إزالة «${activity.title}» من الخطة`}
                          onClick={() => {
                            onRemove(activity);
                          }}
                        >
                          إزالة
                        </Button>
                      ) : null}
                      {activity.isCompleted && onSelectResult ? (
                        <Button
                          size="sm"
                          variant="soft"
                          iconStart={<Eye aria-hidden="true" />}
                          onClick={() => {
                            onSelectResult(activity);
                          }}
                        >
                          عرض النتيجة
                        </Button>
                      ) : null}
                      {activity.isCompleted && renderDetails && !onSelectResult ? (
                        <IconButton
                          className={styles.answerIcon}
                          icon={Eye}
                          label={`عرض نتيجة «${activity.title}»`}
                          onClick={() => {
                            setOpened(activity);
                          }}
                        />
                      ) : null}
                    </div>
                  </td>
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
        {visible.length === 0 ? (
          <p className={styles.empty}>لا توجد أنشطة مطابقة للتصفية.</p>
        ) : null}
      </div>
      {renderDetails ? (
        <Modal
          isOpen={opened !== null}
          onClose={() => {
            setOpened(null);
          }}
          title={opened ? `نتيجة «${opened.title || 'النشاط'}»` : 'النتيجة'}
          size="lg"
        >
          {opened ? renderDetails(opened) : null}
        </Modal>
      ) : null}
    </div>
  );
}
