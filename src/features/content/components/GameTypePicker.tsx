import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';

import type { Difficulty } from '@/components/games';

import { cx } from '@/utils/classNames';

import styles from './content.module.css';

export interface GameTypeOption {
  slug: string;
  name: string;
  description: string;
  skill: string;
  icon: LucideIcon;
  /** An older template kept only for activities that already use it. */
  isLegacy?: boolean;
  /** Section the card is listed under (e.g. «الحروف والكتابة»). */
  group?: string;
  /** Age groups the game fits, in words. */
  ages?: string;
  /** Levels the game supports (learning games only). */
  levels?: readonly Difficulty[];
}

export interface GameTypePickerProps {
  options: readonly GameTypeOption[];
  value: string;
  onChange: (slug: string) => void;
}

/**
 * «نوع اللعبة» as visual cards (client revision 2026-11): icon, name, description and skill,
 * one native radio per card (arrow keys move between them; the selected card has a ✓ and text,
 * not colour alone).
 */
export function GameTypePicker({ options, value, onChange }: GameTypePickerProps) {
  const [query, setQuery] = useState('');
  const groups = [...new Set(options.map((option) => option.group ?? 'قوالب سابقة'))];
  const [group, setGroup] = useState<string>('all');
  const needle = query.trim();
  const visible = options.filter(
    (option) =>
      option.slug === value ||
      ((group === 'all' || (option.group ?? 'قوالب سابقة') === group) &&
        (!needle ||
          option.name.includes(needle) ||
          option.skill.includes(needle) ||
          option.description.includes(needle))),
  );
  return (
    <fieldset className={styles.typePicker}>
      <legend className={styles.typeLegend}>نوع اللعبة</legend>
      {options.length > 6 ? (
        <div className={styles.typeFilters}>
          <label className={styles.typeSearch}>
            <span className="visually-hidden">ابحث عن لعبة</span>
            <input
              type="search"
              value={query}
              placeholder="ابحث بالاسم أو المهارة…"
              onChange={(event) => {
                setQuery(event.target.value);
              }}
            />
          </label>
          <div className={styles.typeChips} role="group" aria-label="المجال">
            {['all', ...groups].map((item) => (
              <button
                key={item}
                type="button"
                className={cx(styles.typeChip, group === item && styles.typeChipActive)}
                aria-pressed={group === item}
                onClick={() => {
                  setGroup(item);
                }}
              >
                {item === 'all' ? 'الكل' : item}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div className={styles.typeGrid}>
        {visible.map((option) => {
          const Icon = option.icon;
          const isSelected = option.slug === value;
          return (
            <label
              key={option.slug}
              className={cx(styles.typeCard, isSelected && styles.typeCardSelected)}
            >
              <input
                type="radio"
                name="game-type"
                value={option.slug}
                checked={isSelected}
                className={styles.typeRadio}
                onChange={() => {
                  onChange(option.slug);
                }}
              />
              <span className={styles.templateIcon} aria-hidden="true">
                <Icon />
              </span>
              <span className={styles.typeText}>
                <span className={styles.rowTitle}>{option.name}</span>
                <span className={styles.muted}>{option.description}</span>
                <span className={styles.typeSkill}>{`المهارة: ${option.skill}`}</span>
                {option.ages ? (
                  <span className={styles.muted}>{`يناسب: ${option.ages}`}</span>
                ) : null}
                {option.isLegacy ? (
                  <span className={styles.muted}>قالب سابق — متاح لهذا النشاط فقط</span>
                ) : null}
              </span>
              {isSelected ? <span className={styles.typeChosen}>✓ مختار</span> : null}
            </label>
          );
        })}
      </div>
      {visible.length === 0 ? <p className={styles.muted}>لا توجد لعبة بهذا الوصف.</p> : null}
    </fieldset>
  );
}
