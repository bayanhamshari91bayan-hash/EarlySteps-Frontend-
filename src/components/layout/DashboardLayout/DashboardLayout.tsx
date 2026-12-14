import { Menu } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { Outlet } from 'react-router';

import { BrandMark } from '@/components/layout/BrandMark';
import type { NavItemConfig, ShellUser } from '@/components/layout/navigation';
import { IconButton } from '@/components/ui/IconButton';
import { jumpToElement } from '@/utils/inPageLink';

import styles from './DashboardLayout.module.css';
import { MobileNavDrawer } from './MobileNavDrawer';
import { SidebarContent } from './SidebarContent';

const LABELS = {
  skipLink: 'تخطَّ إلى المحتوى الرئيسي',
  openMenu: 'فتح القائمة',
} as const;

export interface DashboardLayoutProps {
  /** Role-specific navigation, supplied by the role's route module. */
  navItems: readonly NavItemConfig[];
  user?: ShellUser;
  /** Compact actions next to the brand (e.g. notifications). */
  headerActions?: ReactNode;
  /** Bottom of the sidebar (e.g. logout). */
  sidebarFooter?: ReactNode;
  /** False hides the Early Steps logo in the sidebar and the mobile header (Parent area). */
  showBrand?: boolean;
  /** Account menu shown in the top bar (desktop) and the mobile header (compact). */
  accountMenu?: ReactNode;
  accountMenuCompact?: ReactNode;
  /** Visual tone of the area: each role has its own accent (navigation, header, user card). */
  tone?: DashboardTone;
}

export type DashboardTone = 'admin' | 'specialist' | 'teacher' | 'parent';

/**
 * App shell for role areas: sticky sidebar on the inline-start (right in RTL) from 64rem,
 * mobile header + drawer below that.
 */
export function DashboardLayout({
  navItems,
  user,
  headerActions,
  sidebarFooter,
  showBrand = true,
  tone = 'admin',
  accountMenu,
  accountMenuCompact,
}: DashboardLayoutProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const drawerId = useId();
  const closeDrawer = () => {
    setIsDrawerOpen(false);
  };

  return (
    <div className={styles.shell} data-tone={tone}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          jumpToElement(event, 'main-content');
        }}
      >
        {LABELS.skipLink}
      </a>

      <aside className={styles.sidebar}>
        <SidebarContent
          navItems={navItems}
          user={user}
          headerActions={headerActions}
          footer={sidebarFooter}
          showBrand={showBrand}
        />
      </aside>

      <header className={styles.mobileHeader}>
        {showBrand ? <BrandMark /> : <span className={styles.mobileTitle}>{user?.name}</span>}
        <div className={styles.mobileHeaderActions}>
          {headerActions}
          {accountMenuCompact}
          <IconButton
            label={LABELS.openMenu}
            icon={Menu}
            variant="outline"
            aria-haspopup="dialog"
            aria-expanded={isDrawerOpen}
            aria-controls={drawerId}
            onClick={() => {
              setIsDrawerOpen(true);
            }}
          />
        </div>
      </header>

      <MobileNavDrawer id={drawerId} isOpen={isDrawerOpen} onClose={closeDrawer}>
        <SidebarContent
          navItems={navItems}
          user={user}
          footer={sidebarFooter}
          showBrand={showBrand}
          onNavigate={closeDrawer}
        />
      </MobileNavDrawer>

      <div className={styles.column}>
        {accountMenu ? <header className={styles.topBar}>{accountMenu}</header> : null}
        <main id="main-content" className={styles.main} tabIndex={-1}>
          <div className={styles.content}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
