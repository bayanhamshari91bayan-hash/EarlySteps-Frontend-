import { LogIn } from 'lucide-react';
import { Link } from 'react-router';

import { BrandMark } from '@/components/layout/BrandMark';
import { getButtonClassName } from '@/components/ui/Button';
import { ROUTE_PATHS } from '@/constants/routes';
import { jumpToElement } from '@/utils/inPageLink';

import { LANDING_COPY } from '../content';
import { AUDIENCE_SECTION_ID, HOW_SECTION_ID } from './InfoSections';

import styles from './LandingNavbar.module.css';

const HOME_LABEL = 'الصفحة الرئيسية';

export function LandingNavbar() {
  return (
    <header className={styles.nav}>
      <div className={styles.inner}>
        <Link to={ROUTE_PATHS.home} className={styles.brandLink} aria-label={HOME_LABEL}>
          <BrandMark size="lg" />
        </Link>
        <nav className={styles.sections} aria-label="أقسام الصفحة">
          {[
            { id: HOW_SECTION_ID, label: LANDING_COPY.nav.how },
            { id: AUDIENCE_SECTION_ID, label: LANDING_COPY.nav.audience },
          ].map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              className={styles.sectionLink}
              onClick={(event) => {
                jumpToElement(event, link.id);
              }}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <nav className={styles.actions} aria-label="روابط الحساب">
          <Link to={ROUTE_PATHS.login} className={getButtonClassName({ size: 'md' })}>
            <LogIn aria-hidden="true" />
            {LANDING_COPY.nav.login}
          </Link>
        </nav>
      </div>
    </header>
  );
}
