import { HeroSection } from '../components/HeroSection';
import { AudienceSection, HOW_SECTION_ID, HowItWorksSection } from '../components/InfoSections';
import { LandingFooter } from '../components/LandingFooter';
import { LandingNavbar } from '../components/LandingNavbar';

import styles from './LandingPage.module.css';

/** Public landing page — rebuilt from the Replit landing (navbar, hero, footer); «كيف تعمل» and «لمن المنصة» added and the closing CTA removed 2026-12-11. */
export function LandingPage() {
  return (
    <div className={styles.page}>
      <LandingNavbar />
      <main className={styles.main}>
        <HeroSection nextSectionId={HOW_SECTION_ID} />
        <HowItWorksSection />
        <AudienceSection />
      </main>
      <LandingFooter />
    </div>
  );
}
