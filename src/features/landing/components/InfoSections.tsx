import { CircleCheck } from 'lucide-react';

import { AUDIENCES, HOW_STEPS, LANDING_COPY } from '../content';

import styles from './InfoSections.module.css';

export const HOW_SECTION_ID = 'how';
export const AUDIENCE_SECTION_ID = 'audience';

/** «كيف تعمل المنصة؟»: the four real steps, numbered (client revision 2026-12-11). */
export function HowItWorksSection() {
  return (
    <section id={HOW_SECTION_ID} className={styles.section} aria-labelledby="how-title">
      <header className={styles.head}>
        <h2 id="how-title" className={styles.title}>
          {LANDING_COPY.how.title}
        </h2>
        <p className={styles.subtitle}>{LANDING_COPY.how.subtitle}</p>
      </header>
      <ol className={styles.steps}>
        {HOW_STEPS.map((step, index) => (
          <li key={step.title} className={styles.step}>
            <span className={styles.number} aria-hidden="true">
              {index + 1}
            </span>
            <span className={styles.stepIcon} aria-hidden="true">
              <step.icon />
            </span>
            <h3 className={styles.stepTitle}>{step.title}</h3>
            <p className={styles.stepText}>{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** «لمن المنصة؟»: what each role does in the app. */
export function AudienceSection() {
  return (
    <section
      id={AUDIENCE_SECTION_ID}
      className={`${styles.section} ${styles.tinted}`}
      aria-labelledby="audience-title"
    >
      <header className={styles.head}>
        <h2 id="audience-title" className={styles.title}>
          {LANDING_COPY.audience.title}
        </h2>
        <p className={styles.subtitle}>{LANDING_COPY.audience.subtitle}</p>
      </header>
      <ul className={styles.audiences}>
        {AUDIENCES.map((audience) => (
          <li key={audience.title} className={styles.audience} data-tone={audience.tone}>
            <span className={styles.audienceIcon} aria-hidden="true">
              <audience.icon />
            </span>
            <h3 className={styles.stepTitle}>{audience.title}</h3>
            <ul className={styles.points}>
              {audience.points.map((point) => (
                <li key={point}>
                  <CircleCheck aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
