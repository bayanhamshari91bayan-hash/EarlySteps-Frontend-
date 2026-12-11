import { CircleHelp, ListChecks } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { Tabs, type TabItem } from '@/components/ui/Tabs';

import styles from './ChildDashboardPage.module.css';

type PlanSection = 'activities' | 'questions';

/**
 * Inside the plan tab: «أنشطة الخطة» and the yes/no questions as two switchable sections instead
 * of one long page (client revision 2026-12-11). Both panels stay mounted so a draft survives.
 */
export function PlanSections({
  activities,
  questions,
  questionsLabel,
  questionsCount,
}: {
  activities: ReactNode;
  questions: ReactNode;
  questionsLabel: string;
  questionsCount: number;
}) {
  const [section, setSection] = useState<PlanSection>('activities');
  const items: readonly TabItem<PlanSection>[] = [
    { value: 'activities', label: 'أنشطة الخطة', icon: <ListChecks aria-hidden="true" /> },
    {
      value: 'questions',
      label: questionsLabel,
      icon: <CircleHelp aria-hidden="true" />,
      ...(questionsCount > 0 ? { count: questionsCount } : {}),
    },
  ];
  return (
    <Tabs
      className={styles.planSections}
      label="أقسام الخطة"
      items={items}
      value={section}
      onChange={setSection}
    >
      <div className={styles.main} hidden={section !== 'activities'}>
        {activities}
      </div>
      <div className={styles.main} hidden={section !== 'questions'}>
        {questions}
      </div>
    </Tabs>
  );
}
