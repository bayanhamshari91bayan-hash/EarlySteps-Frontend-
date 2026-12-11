import styles from './ParentChildrenBanner.module.css';

/**
 * Light lavender header of the Parent's «أطفالي» page (client revision 2026-12-10, from the
 * client's mock-up): parent-and-child icon with a heart, title and subtitle, a dashed path that
 * runs through an outlined heart, and soft background shapes.
 */
export function ParentChildrenBanner({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header className={styles.banner}>
      <svg className={styles.icon} viewBox="0 0 104 92" aria-hidden="true" focusable="false">
        {/* Parent */}
        <circle cx="38" cy="25" r="17" className={styles.parent} />
        <path d="M6 90 C6 62 20 48 38 48 C56 48 70 62 70 90 Z" className={styles.parent} />
        {/* Child, in front, with a ponytail */}
        <circle cx="86" cy="36" r="6" className={styles.child} />
        <circle cx="72" cy="46" r="14" className={styles.child} />
        <path d="M46 91 C46 71 57 62 72 62 C87 62 98 71 98 91 Z" className={styles.child} />
        {/* Small heart */}
        <path
          d="M95 16 C88 11 86 6 89.5 3.5 C91.6 2 94 3 95 5 C96 3 98.4 2 100.5 3.5 C104 6 102 11 95 16 Z"
          className={styles.smallHeart}
        />
      </svg>
      <div className={styles.text}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{subtitle}</p>
      </div>
      <svg className={styles.decor} viewBox="0 0 300 90" aria-hidden="true" focusable="false">
        <path
          className={styles.dash}
          d="M4 44 Q 46 66 84 60 C 130 52, 150 26, 200 24 C 250 22, 282 40, 288 74"
        />
        <path
          className={styles.heart}
          d="M84 60 C 62 46, 56 30, 64 20 C 71 12, 82 15, 84 25 C 86 15, 97 12, 104 20 C 112 30, 106 46, 84 60 Z"
        />
      </svg>
      <span className={styles.blobA} aria-hidden="true" />
      <span className={styles.blobB} aria-hidden="true" />
    </header>
  );
}
