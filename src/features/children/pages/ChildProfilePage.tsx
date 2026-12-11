import {
  ArrowRight,
  ClipboardCheck,
  FileText,
  Pencil,
  ServerOff,
  Target,
  UserX,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';

import {
  AssessmentPlanGate,
  ChildReportSummary,
  childHeroProgress,
  DashboardPanel,
} from '@/components/shared/ChildDashboard';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { PlanActivityList, PlanGameLibrary } from '@/components/shared/PlanActivityList';
import { Button, getButtonClassName } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Tabs, type TabItem } from '@/components/ui/Tabs';
import { useToast } from '@/components/ui/Toast';
import { useAssessmentStatus } from '@/hooks/api/assessmentStatus';
import { useChildPlanActivities, useChildReport } from '@/hooks/api/childResources';
import { useRoleArea } from '@/hooks/useRoleArea';
import type { ChildSummary } from '@/services/api/childrenLists';
import { summarizePlan } from '@/services/api/planSummary';

import { useParentChild } from '../api/childrenQueries';
import { ChildFormDialog } from '../components/ChildFormDialog';
import { ParentChildCounts, ParentChildHeader } from '../components/profile/ParentChildHeader';
import styles from '../components/profile/profile.module.css';
import { StartAssessmentLink } from '../components/profile/StartAssessmentLink';
import { QueryStatus } from '../components/profile/TabStatus';
import { useChildProfile } from '../hooks/useChildProfile';

import { BACK_TO_CHILDREN } from './childrenCopy';
import pageStyles from './ChildProfilePage.module.css';

type SectionTab = 'assessment' | 'plan' | 'report';

const SECTION_TABS = [
  { value: 'assessment', label: 'التقييم المبدئي', icon: <ClipboardCheck aria-hidden="true" /> },
  { value: 'plan', label: 'الخطة التدريبية', icon: <Target aria-hidden="true" /> },
  { value: 'report', label: 'تقرير الأخصائي', icon: <FileText aria-hidden="true" /> },
] as const satisfies readonly TabItem<SectionTab>[];

/**
 * The parent's child page (client revision 2026-12-10): lavender header with the child's avatar,
 * facts and plan progress, the server's games / tests / reports counts, then the initial
 * assessment, the training plan and the specialist's report as tabs. The report is (read-only — client revision 2026-11 restores it). No
 * delete action for the parent (client request).
 */
function ParentChildDashboard({ child }: { child: ChildSummary }) {
  const { paths } = useRoleArea();
  const plan = useChildPlanActivities(child.id);
  // Same query as the page (`GET Parent/{childId}`, cached): its games / tests / reports counts.
  const detail = useParentChild(child.id, true);
  const assessment = useAssessmentStatus(child.id);
  // The report names its specialist: the only per-child staff name the Parent API sends.
  const report = useChildReport(child.id);
  // Client revision 2026-10: the plan appears after the initial assessment is completed.
  const isPlanOpen = assessment.state === 'complete' || assessment.state === 'unavailable';
  const [isEditOpen, setIsEditOpen] = useState(false);
  // Client revision 2026-12-10: the three sections are tabs. Until the parent picks one, open the
  // assessment while it is still to do, otherwise the plan.
  const [selectedTab, setSelectedTab] = useState<SectionTab | null>(null);
  const tab: SectionTab = selectedTab ?? (isPlanOpen ? 'plan' : 'assessment');
  const toast = useToast();
  const summary = plan.data && isPlanOpen ? summarizePlan(plan.data) : null;

  let planBody: ReactNode;
  if (plan.isPending || plan.isError) {
    planBody = <QueryStatus query={plan} errorTitle="تعذّر تحميل الخطة التدريبية" />;
  } else if (plan.data.length === 0) {
    planBody = (
      <p className={styles.muted}>
        لا توجد أنشطة في الخطة بعد. يُضيف الأخصائي الأنشطة والألعاب بعد مراجعة التقييم المبدئي.
      </p>
    );
  } else {
    const playTo = (activity: { activityId: string }) =>
      paths.planActivityPlay(child.id, activity.activityId);
    const games = plan.data.filter((activity) => activity.type === 'game');
    const others = plan.data.filter((activity) => activity.type !== 'game');
    // Client revision 2026-11: games as a picture library, tests as a list — they look different.
    planBody = (
      <div className={pageStyles.planGroups}>
        {games.length > 0 ? (
          <section aria-labelledby="child-plan-games" className={pageStyles.planGroup}>
            <h3 id="child-plan-games" className={pageStyles.planGroupTitle}>
              الألعاب
            </h3>
            <PlanGameLibrary games={games} playTo={playTo} />
          </section>
        ) : null}
        {others.length > 0 ? (
          <section aria-labelledby="child-plan-tests" className={pageStyles.planGroup}>
            <h3 id="child-plan-tests" className={pageStyles.planGroupTitle}>
              الاختبارات
            </h3>
            <PlanActivityList activities={others} playTo={playTo} />
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <ParentChildHeader
        child={child}
        specialistName={
          detail.data?.specialistName ?? child.specialistName ?? report.data?.authorName ?? null
        }
        teacherName={detail.data?.teacherName ?? child.teacherName}
        progress={childHeroProgress(summary)}
        actions={
          <IconButton
            label="تعديل البيانات"
            icon={Pencil}
            variant="outline"
            className={pageStyles.editButton}
            onClick={() => {
              setIsEditOpen(true);
            }}
          />
        }
        stats={detail.data ? <ParentChildCounts child={detail.data} /> : null}
      />
      <Tabs
        className={pageStyles.sectionTabs}
        label="أقسام ملف الطفل"
        items={SECTION_TABS}
        value={tab}
        onChange={setSelectedTab}
      >
        {tab === 'assessment' ? (
          <DashboardPanel
            id="child-assessment-title"
            title="التقييم المبدئي"
            icon={ClipboardCheck}
            action={
              assessment.state === 'complete' ? undefined : (
                <StartAssessmentLink childId={child.id} childName={child.fullName} />
              )
            }
          >
            <p className={styles.muted}>
              {assessment.state === 'complete'
                ? 'أكمل الطفل التقييم المبدئي، ويراجع الأخصائي نتيجته.'
                : 'يتكوّن التقييم المبدئي من أنشطة وألعاب قصيرة مناسبة لعمر الطفل، ويراجع الأخصائي نتيجته.'}
            </p>
          </DashboardPanel>
        ) : null}
        {tab === 'plan' ? (
          <DashboardPanel
            id="child-plan-title"
            title="الخطة التدريبية"
            icon={Target}
            iconTone="accent"
          >
            <AssessmentPlanGate status={assessment}>{planBody}</AssessmentPlanGate>
          </DashboardPanel>
        ) : null}
        {tab === 'report' ? <ChildReportSummary childId={child.id} /> : null}
      </Tabs>
      <ChildFormDialog
        isOpen={isEditOpen}
        child={child}
        onClose={() => {
          setIsEditOpen(false);
        }}
        onSaved={() => {
          setIsEditOpen(false);
          toast.success('تم حفظ البيانات بنجاح');
        }}
      />
    </>
  );
}

/**
 * Child page of the Parent (`GET Parent/{childId}`). Teacher and Specialist have their own
 * plan-focused pages (`app/pages`); the Admin has no child endpoint (BLOCKED BY BACKEND).
 */
export function ChildProfilePage() {
  const { role, paths } = useRoleArea();
  const { childId = '' } = useParams();
  const profile = useChildProfile(role, childId);
  const backLabel = BACK_TO_CHILDREN[role];
  const backToList = (
    <Link to={paths.children} className={getButtonClassName()}>
      {backLabel}
    </Link>
  );

  let content: ReactNode;
  switch (profile.status) {
    case 'loading':
      content = <LoadingState label="جارٍ تحميل ملف الطفل…" />;
      break;
    case 'error':
      content = (
        <ErrorState
          title="تعذّر تحميل ملف الطفل"
          description={profile.error.message}
          action={
            <Button variant="outline" onClick={profile.retry}>
              إعادة المحاولة
            </Button>
          }
        />
      );
      break;
    case 'blocked':
      content = (
        <EmptyState
          icon={<ServerOff />}
          title="ملف الطفل غير متاح للمدير من الخادم"
          description="لا يوفّر الخادم حالياً بيانات ملف الطفل لحساب المدير."
          action={backToList}
        />
      );
      break;
    case 'not-found':
      content = (
        <EmptyState
          icon={<UserX />}
          title="لم يتم العثور على الطفل"
          description="قد يكون الرابط غير صحيح أو أن الملف غير متاح."
          action={backToList}
        />
      );
      break;
    case 'ready':
      content = <ParentChildDashboard child={profile.child} />;
      break;
  }

  return (
    <div className={pageStyles.page}>
      <Link to={paths.children} className={pageStyles.backLink}>
        <ArrowRight aria-hidden="true" />
        {backLabel}
      </Link>
      {content}
    </div>
  );
}
