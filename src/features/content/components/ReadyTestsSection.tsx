import { Check, ClipboardList, ListChecks } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import type { LearningDomain } from '@/components/games';
import { Modal } from '@/components/ui/Modal';

import { QUESTION_TYPE_LABELS } from '../types';

import cards from './GameTemplatesSection.module.css';
import { readyTestsFor, type ReadyTest } from '@/components/games';
import styles from './ReadyTestsSection.module.css';

export interface ReadyTestsSelection {
  selected: ReadonlySet<string>;
  onToggle: (slug: string, include: boolean) => void;
}

/**
 * The ready tests of a game group as cards (client revision 2026-12-09): the whole card opens the
 * questions with their right answers; in the initial assessment each card has a tick.
 */
export function ReadyTestsSection({
  domain,
  label,
  selection,
  leading,
}: {
  domain: LearningDomain;
  label: string;
  selection?: ReadyTestsSelection | undefined;
  /** Cards shown first in the same grid (the category's saved tests). */
  leading?: ReactNode;
}) {
  const [preview, setPreview] = useState<ReadyTest | null>(null);
  const tests = readyTestsFor(domain);
  return (
    <section className={cards.group} data-domain={domain} aria-label={label}>
      <ul className={cards.grid} aria-label={label} data-compact={selection ? 'true' : undefined}>
        {leading}
        {tests.map((test) => (
          <li
            key={test.slug}
            className={cards.card}
            data-clickable="true"
            data-selected={selection?.selected.has(test.slug) ? 'true' : undefined}
          >
            <div className={cards.head}>
              {selection ? (
                <input
                  type="checkbox"
                  className={cards.pick}
                  checked={selection.selected.has(test.slug)}
                  aria-label={`اختيار ${test.title} للتقييم`}
                  onChange={(event) => {
                    selection.onToggle(test.slug, event.target.checked);
                  }}
                />
              ) : null}
              <span className={cards.icon} aria-hidden="true">
                <ClipboardList />
              </span>
              <h2 className={cards.name}>
                <button
                  type="button"
                  className={cards.open}
                  aria-label={`عرض أسئلة ${test.title}`}
                  onClick={() => {
                    setPreview(test);
                  }}
                >
                  {test.title}
                </button>
              </h2>
            </div>
            <p className={cards.tagline}>{test.description}</p>
            <p className={cards.skill}>
              <ListChecks aria-hidden="true" />
              {`${test.questions.length.toString()} أسئلة: إجابة واحدة، إجابتان، ترتيب`}
            </p>
          </li>
        ))}
      </ul>

      {preview ? (
        <Modal
          isOpen
          size="lg"
          title={preview.title}
          description={preview.description}
          onClose={() => {
            setPreview(null);
          }}
        >
          <ol className={styles.questions}>
            {preview.questions.map((question) => (
              <li key={question.text} className={styles.question}>
                <p className={styles.text}>{question.text}</p>
                <span className={styles.type}>{QUESTION_TYPE_LABELS[question.type]}</span>
                <ul className={styles.options} aria-label={`خيارات: ${question.text}`}>
                  {question.options.map((option) => (
                    <li
                      key={option.text}
                      className={styles.option}
                      data-correct={option.isCorrect ? 'true' : undefined}
                    >
                      {question.type === 'Sequence' ? (
                        <span className={styles.order}>{option.correctOrder}</span>
                      ) : null}
                      {option.text}
                      {option.isCorrect ? (
                        <span className={styles.correct}>
                          <Check aria-hidden="true" />
                          إجابة صحيحة
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
                {question.type === 'Sequence' ? (
                  <p className={styles.hint}>الرقم بجانب كل خيار هو مكانه في الترتيب الصحيح.</p>
                ) : null}
              </li>
            ))}
          </ol>
        </Modal>
      ) : null}
    </section>
  );
}
