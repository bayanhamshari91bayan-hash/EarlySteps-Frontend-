import {
  BriefcaseMedical,
  CalendarDays,
  GraduationCap,
  FileText,
  Gamepad2,
  ListChecks,
  Target,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import type { ChildHeroProgress } from '@/components/shared/ChildDashboard';
import { KidAvatar } from '@/components/shared/KidAvatar';
import { Avatar } from '@/components/ui/Avatar';
import { ProgressBar } from '@/components/ui/Feedback';
import type { ChildSummary, ParentChildDetail } from '@/services/api/childrenLists';
import { formatAge } from '@/utils/age';

import styles from './ParentChildHeader.module.css';

const GENDER_SYMBOL = { ولد: '♂', بنت: '♀' } as const;

export interface ParentChildHeaderProps {
  child: ChildSummary;
  specialistName: string | null;
  /** The child's teacher (client revision 2026-12-11); null until one is assigned. */
  teacherName?: string | null | undefined;
  progress: ChildHeroProgress | null;
  actions?: ReactNode;
  /** The server counts (games / tests / reports), shown in the header's lower strip. */
  stats?: ReactNode;
}

/**
 * The Parent's child header (client revision 2026-12-10): the same cartoon avatar as the child's
 * card, name, age / gender / specialist chips, the edit action and — when the plan has
 * activities — its real completion. Only fields the server sent; nothing invented.
 */
export function ParentChildHeader({
  child,
  specialistName,
  teacherName,
  progress,
  actions,
  stats,
}: ParentChildHeaderProps) {
  const gender = child.gender === 'بنت' ? 'girl' : 'boy';
  return (
    <>
      <header className={styles.header} data-gender={gender}>
        <span className={styles.blobA} aria-hidden="true" />
        <span className={styles.blobB} aria-hidden="true" />
        <div className={styles.main}>
          {child.gender ? (
            <KidAvatar id={child.id} gender={gender} className={styles.avatar} />
          ) : (
            <Avatar name={child.fullName} size="xl" shape="circle" />
          )}
          <div className={styles.identity}>
            <p className={styles.eyebrow}>ملف الطفل</p>
            <h1 className={styles.name}>{child.fullName}</h1>
            <ul className={styles.chips} aria-label="بيانات الطفل">
              {child.age === null ? null : (
                <li className={styles.chip}>
                  <CalendarDays aria-hidden="true" />
                  {`العمر: ${formatAge(child.age)}`}
                </li>
              )}
              {child.gender ? (
                <li className={styles.chip} data-tone="gender">
                  <span aria-hidden="true" className={styles.symbol}>
                    {GENDER_SYMBOL[child.gender]}
                  </span>
                  {child.gender}
                </li>
              ) : null}
              {specialistName ? (
                <li className={styles.chip}>
                  <BriefcaseMedical aria-hidden="true" />
                  {`الأخصائي: ${specialistName}`}
                </li>
              ) : null}
              {teacherName ? (
                <li className={styles.chip}>
                  <GraduationCap aria-hidden="true" />
                  {`المعلم: ${teacherName}`}
                </li>
              ) : null}
            </ul>
          </div>
          {actions ? <div className={styles.actions}>{actions}</div> : null}
        </div>
      </header>
      {/* Client revision 2026-12-11: progress and each count in its own card, below the header. */}
      {progress || stats ? (
        <div className={styles.lower}>
          {progress ? (
            <section className={styles.progress} aria-labelledby="child-hero-progress">
              <span className={styles.progressIcon} aria-hidden="true">
                <Target />
              </span>
              <div className={styles.progressText}>
                <div className={styles.progressHead}>
                  <h2 id="child-hero-progress" className={styles.progressTitle}>
                    نسبة إنجاز الخطة التدريبية
                  </h2>
                  <span className={styles.percent} aria-hidden="true">
                    <bdi>{`${progress.percent.toString()}%`}</bdi>
                  </span>
                </div>
                <p className={styles.progressNote}>
                  {`${progress.completed.toString()} من ${progress.total.toString()} أنشطة منجزة`}
                </p>
                <ProgressBar
                  label="نسبة إنجاز الخطة التدريبية"
                  value={progress.percent}
                  valueText={`${progress.completed.toString()} من ${progress.total.toString()} أنشطة منجزة`}
                />
              </div>
            </section>
          ) : null}
          {stats}
        </div>
      ) : null}
    </>
  );
}

interface CountTile {
  label: string;
  value: number;
  icon: LucideIcon;
  tone: 'violet' | 'pink' | 'teal';
}

/**
 * The counts `GET Parent/{childId}` sends (games, tests, reports) — a count the server did not
 * send is left out, never shown as 0.
 */
export function ParentChildCounts({ child }: { child: ParentChildDetail }) {
  const tiles: CountTile[] = [];
  if (child.gamesCount !== null) {
    tiles.push({ label: 'الألعاب', value: child.gamesCount, icon: Gamepad2, tone: 'violet' });
  }
  if (child.testsCount !== null) {
    tiles.push({ label: 'الاختبارات', value: child.testsCount, icon: ListChecks, tone: 'pink' });
  }
  if (child.reportsCount !== null) {
    tiles.push({ label: 'التقارير', value: child.reportsCount, icon: FileText, tone: 'teal' });
  }
  if (tiles.length === 0) return null;
  return (
    <ul className={styles.counts} aria-label="ملخص الطفل">
      {tiles.map((tile) => (
        <li key={tile.label} className={styles.count} data-tone={tile.tone}>
          <span className={styles.countIcon} aria-hidden="true">
            <tile.icon />
          </span>
          <span className={styles.countText}>
            <span className={styles.countLabel}>{tile.label}</span>
            <span className={styles.countValue}>{tile.value}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
