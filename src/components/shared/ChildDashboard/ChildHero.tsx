import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { KidAvatar } from '@/components/shared/KidAvatar';
import { Avatar } from '@/components/ui/Avatar';
import { ProgressBar } from '@/components/ui/Feedback';

import styles from './ChildHero.module.css';

export interface ChildHeroFact {
  icon: LucideIcon;
  label: string;
  /** Gender chip (client revision 2026-12-11): ♀ / ♂ in pink / blue, like the child cards. */
  gender?: 'girl' | 'boy' | undefined;
}

const GENDER_SYMBOL = { girl: '♀', boy: '♂' } as const;

/** Completion of the child's training plan, derived from the real plan rows. */
export interface ChildHeroProgress {
  /** 0–100. */
  percent: number;
  completed: number;
  total: number;
}

export interface ChildHeroProps {
  name: string;
  /**
   * `tinted` (client revision 2026-12-10): a light background in the area's own colour, like the
   * Parent's child header.
   */
  tone?: 'brand' | 'soft' | 'tinted';
  /** The child's id and gender: show the same cartoon avatar as the child's card. */
  kid?: { id: string; gender: 'ولد' | 'بنت' | null } | undefined;
  /** Short context line above the name (e.g. "ملف الطفل"). */
  eyebrow?: string;
  /** Real child facts only (age, gender, parent, …) — missing ones are simply left out. */
  facts: readonly ChildHeroFact[];
  /** Null / absent → no progress block (never a fake 0 %). */
  progress?: ChildHeroProgress | null | undefined;
  actions?: ReactNode;
}

/**
 * Dashboard-style child header (client revision 2026-10, shared by the Parent, Teacher and
 * Specialist child pages): brand cover band, avatar, name, fact chips, actions and — when the plan
 * has activities — its completion with the shared progress bar.
 */
export function ChildHero({
  name,
  eyebrow,
  facts,
  progress,
  actions,
  tone = 'brand',
  kid,
}: ChildHeroProps) {
  return (
    <header className={styles.hero} data-tone={tone}>
      <div className={styles.cover} aria-hidden="true" />
      <div className={styles.body}>
        {kid?.gender ? (
          <KidAvatar
            id={kid.id}
            gender={kid.gender === 'بنت' ? 'girl' : 'boy'}
            className={styles.kidAvatar}
          />
        ) : (
          <Avatar name={name} size="xl" shape="circle" className={styles.avatar} />
        )}
        <div className={styles.identity}>
          {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
          <h1 className={styles.name}>{name}</h1>
          {facts.length > 0 ? (
            <ul className={styles.facts} aria-label="بيانات الطفل">
              {facts.map((fact) => (
                <li key={fact.label} className={styles.fact} data-gender={fact.gender}>
                  {fact.gender ? (
                    <span aria-hidden="true" className={styles.symbol}>
                      {GENDER_SYMBOL[fact.gender]}
                    </span>
                  ) : (
                    <fact.icon aria-hidden="true" />
                  )}
                  {fact.label}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {actions ? <div className={styles.actions}>{actions}</div> : null}
      </div>
      {progress ? (
        <section className={styles.progress} aria-labelledby="child-hero-progress">
          <div className={styles.progressHead}>
            <h2 id="child-hero-progress" className={styles.progressTitle}>
              نسبة إنجاز الخطة التدريبية
            </h2>
            <span className={styles.percent} aria-hidden="true">
              <bdi>{`${progress.percent.toString()}%`}</bdi>
            </span>
          </div>
          <ProgressBar
            label="نسبة إنجاز الخطة التدريبية"
            value={progress.percent}
            max={100}
            tone="success"
            valueText={`${progress.completed.toString()} من ${progress.total.toString()} أنشطة منجزة`}
          />
          <p className={styles.progressText}>
            {`${progress.completed.toString()} من ${progress.total.toString()} أنشطة منجزة`}
          </p>
        </section>
      ) : null}
    </header>
  );
}
