import { useState } from 'react';
import { Select, FormField } from '@/components/ui/Field';
import { ArrowRight, Eye, FileText, MessageSquareText, Target, UserX } from 'lucide-react';
import { Link, useParams } from 'react-router';

import {
  AssessmentPlanGate,
  ChildHero,
  DashboardPanel,
  PlanProgressCard,
} from '@/components/shared/ChildDashboard';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { Button, getButtonClassName } from '@/components/ui/Button';
import { Tabs, type TabItem } from '@/components/ui/Tabs';
import { childFacts } from '@/features/children';
import {
  ChildQuestionsSection,
  TeacherNotesSection,
  useChildQuestionCounts,
} from '@/features/feedback';
import { ChildReportReadOnly } from '@/features/reports';
import { ChildPlanPanel, PlanActivityResultDetails } from '@/features/training-plans';
import { useAssessmentStatus } from '@/hooks/api/assessmentStatus';
import { useChildPlanActivities, useChildrenForRole } from '@/hooks/api/childResources';
import { useRoleArea } from '@/hooks/useRoleArea';
import { summarizePlan } from '@/services/api/planSummary';
import { useSession } from '@/services/session';

import styles from './ChildDashboardPage.module.css';
import { PlanSections } from './PlanSections';

type TeacherTab = 'plan' | 'notes' | 'answers' | 'report';

/** The teacher's child file as tabs, like the specialist's (client revision 2026-12-11). */
const TABS: readonly TabItem<TeacherTab>[] = [
  { value: 'plan', label: 'الخطة التدريبية', icon: <Target aria-hidden="true" /> },
  { value: 'notes', label: 'ملاحظات المعلم', icon: <MessageSquareText aria-hidden="true" /> },
  { value: 'answers', label: 'إجابات الطفل', icon: <Eye aria-hidden="true" /> },
  { value: 'report', label: 'تقرير الأخصائي', icon: <FileText aria-hidden="true" /> },
];

/**
 * Teacher child file (client revision 2026-11): full-width header with the child's facts (parent,
 * specialist when sent, teacher), plan progress across the page (ring, %, figures), the filterable
 * activity history with read-only «عرض النتيجة», teacher notes, the child's answers as separate
 * question cards and the specialist's report (read-only, 2026-12-11). The Teacher does not play the child's activities and has no initial-assessment
 * card or page; the plan still opens only after the assessment (server status). The teacher
 * cannot edit the plan or the report.
 */
export function TeacherChildPage() {
  const { childId = '' } = useParams();
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [tab, setTab] = useState<TeacherTab>('plan');
  const { paths } = useRoleArea();
  const children = useChildrenForRole('Teacher');
  // Teacher/children lists the signed-in teacher's own children: they are this child's teacher.
  const session = useSession();
  const child = children.data?.find((item) => item.id === childId);
  const plan = useChildPlanActivities(child?.id);
  const assessment = useAssessmentStatus(child ? child.id : undefined);
  const questionCounts = useChildQuestionCounts(child?.id ?? '');
  const isPlanOpen = assessment.state === 'complete' || assessment.state === 'unavailable';
  const summary = plan.data && isPlanOpen ? summarizePlan(plan.data) : null;

  const completedActivities = (plan.data ?? []).filter((activity) => activity.isCompleted);
  const selectedActivity =
    completedActivities.find((activity) => activity.id === selectedActivityId) ??
    completedActivities[0];

  let body;
  if (children.isPending) {
    body = <LoadingState />;
  } else if (children.error) {
    body = (
      <ErrorState
        title="تعذّر تحميل بيانات الطفل"
        description={children.error.message}
        action={
          <Button variant="outline" onClick={() => void children.refetch()}>
            إعادة المحاولة
          </Button>
        }
      />
    );
  } else if (!child) {
    body = (
      <EmptyState
        icon={<UserX />}
        title="لم يتم العثور على الطفل"
        description="قد يكون الرابط غير صحيح أو أن الطفل غير مُسنَد إليك."
        action={
          <Link to={paths.children} className={getButtonClassName()}>
            العودة إلى الأطفال
          </Link>
        }
      />
    );
  } else {
    body = (
      <>
        {/* Full-width header, then the file as three tabs (client revision 2026-12-11). */}
        <ChildHero
          tone="tinted"
          kid={{ id: child.id, gender: child.gender }}
          name={child.fullName}
          eyebrow="الخطة التدريبية وملاحظات المعلم"
          facts={childFacts(child, {
            withParent: true,
            teacherName: session?.user.name ?? null,
          })}
        />
        <Tabs
          className={styles.fileTabs}
          label="ملف الطفل"
          items={TABS}
          value={tab}
          onChange={setTab}
        >
          {/* Panels stay mounted so an unsaved note survives switching tabs. */}
          <div className={styles.main} hidden={tab !== 'plan'}>
            {summary && summary.total > 0 ? <PlanProgressCard summary={summary} /> : null}
            {/* Activities and the specialist's yes/no questions as two sections (2026-12-11);
                the badge counts the questions still waiting for an answer. */}
            <PlanSections
              questionsLabel="أسئلة الأخصائي"
              questionsCount={questionCounts.pending}
              activities={
                <AssessmentPlanGate status={assessment}>
                  <ChildPlanPanel
                    childId={child.id}
                    showSummary={false}
                    onSelectResult={(activity) => {
                      setSelectedActivityId(activity.id);
                      setTab('answers');
                    }}
                    showAnswers
                  />
                </AssessmentPlanGate>
              }
              questions={<ChildQuestionsSection childId={child.id} viewer="Teacher" />}
            />
          </div>
          <div className={styles.main} hidden={tab !== 'notes'}>
            <TeacherNotesSection childId={child.id} />
          </div>
          <div className={styles.main} hidden={tab !== 'answers'}>
            <DashboardPanel
              id="teacher-child-answers"
              title="نتيجة النشاط وإجابات الطفل"
              icon={Eye}
              iconTone="area"
            >
              {selectedActivity ? (
                <>
                  <FormField label="النشاط المكتمل">
                    {(field) => (
                      <Select
                        {...field}
                        value={selectedActivity.id}
                        onChange={(event) => {
                          setSelectedActivityId(event.target.value);
                        }}
                      >
                        {completedActivities.map((activity) => (
                          <option value={activity.id} key={activity.id}>
                            {activity.title}
                          </option>
                        ))}
                      </Select>
                    )}
                  </FormField>
                  <PlanActivityResultDetails
                    key={selectedActivity.id}
                    childId={child.id}
                    planActivityId={selectedActivity.id}
                    title={selectedActivity.title}
                    activityType={selectedActivity.type}
                    initiallyOpen
                  />
                </>
              ) : (
                <p>تظهر إجابات الطفل هنا بعد إكمال أحد الأنشطة.</p>
              )}
            </DashboardPanel>
          </div>
          <div className={styles.main} hidden={tab !== 'report'}>
            <ChildReportReadOnly childId={child.id} />
          </div>
        </Tabs>
      </>
    );
  }

  return (
    <div className={styles.page}>
      <Link to={paths.children} className={styles.backLink}>
        <ArrowRight aria-hidden="true" />
        العودة إلى الأطفال
      </Link>
      {body}
    </div>
  );
}
