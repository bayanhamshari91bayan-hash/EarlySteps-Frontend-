import {
  ArrowRight,
  BriefcaseMedical,
  CalendarDays,
  ClipboardCheck,
  Clock,
  Mail,
  UserX,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useId, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';

import { ChildCard, type ChildCardDetail } from '@/components/shared/ChildCard';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button, getButtonClassName } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ADMIN_PATHS, getAreaPaths } from '@/constants/routes';
import type { ChildSummary } from '@/services/api/childrenLists';
import { HTTP_STATUS } from '@/services/http/httpStatus';
import type { UserRole } from '@/types/roles';
import { formatAge } from '@/utils/age';

import { useAdminUser } from '../api/usersQueries';
import { AssignChildSpecialistDialog } from '../components/AssignChildSpecialistDialog';
import { AssignSpecialistButton } from '../components/ChildrenAssignmentList';
import { RoleBadge } from '../components/RoleBadge';

import styles from './users.module.css';

const BACK_LABEL = 'العودة إلى المستخدمين';

function childDetails(child: ChildSummary): ChildCardDetail[] {
  const details: ChildCardDetail[] = [];
  const facts = [child.age !== null ? `العمر: ${formatAge(child.age)}` : null, child.gender]
    .filter(Boolean)
    .join(' · ');
  if (facts) details.push({ icon: CalendarDays, label: facts });
  details.push({
    icon: BriefcaseMedical,
    label: `الأخصائي: ${child.specialistName ?? 'لم يُعيَّن بعد'}`,
  });
  return details;
}

interface ProfileFact {
  key: string;
  label: string;
  value: number;
  icon: LucideIcon;
  tone: 'primary' | 'success' | 'warning';
}

/** Counts from the parent's real children list (`GET Admin/users/{id}`). */
function parentFacts(children: readonly ChildSummary[]): ProfileFact[] {
  const assigned = children.filter((child) => child.specialistName !== null).length;
  return [
    { key: 'children', label: 'عدد الأطفال', value: children.length, icon: Users, tone: 'primary' },
    {
      key: 'assigned',
      label: 'لهم أخصائي',
      value: assigned,
      icon: BriefcaseMedical,
      tone: 'success',
    },
    {
      key: 'waiting',
      label: 'بانتظار أخصائي',
      value: children.length - assigned,
      icon: Clock,
      tone: 'warning',
    },
  ];
}

/** A teacher's or specialist's `childrenCount` as the server counts it. */
function staffFacts(role: UserRole | null, count: number | null): ProfileFact[] {
  if (count === null || (role !== 'Teacher' && role !== 'Specialist')) return [];
  return [
    {
      key: 'children',
      label: role === 'Teacher' ? 'الأطفال في خططه' : 'الأطفال المُسنَدون',
      value: count,
      icon: Users,
      tone: 'primary',
    },
  ];
}

function ProfileFacts({ facts }: { facts: readonly ProfileFact[] }) {
  if (facts.length === 0) return null;
  return (
    <dl className={styles.facts}>
      {facts.map((fact) => (
        <div key={fact.key} className={styles.fact} data-tone={fact.tone}>
          <dt>
            <span className={styles.factIcon} aria-hidden="true">
              <fact.icon />
            </span>
            {fact.label}
          </dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Opens the child's initial assessment (client revision 2026-12-10: the result is not shown on the
 * card any more, only on its own page, which also says when it is not completed yet).
 */
function AssessmentLink({ child }: { child: ChildSummary }) {
  const { pathname } = useLocation();
  return (
    <Link
      to={getAreaPaths('Admin').childAssessment(child.id)}
      state={{ from: pathname }}
      className={getButtonClassName({ variant: 'outline', size: 'sm' })}
      aria-label={`التقييم الأولي لـ ${child.fullName}`}
    >
      <ClipboardCheck aria-hidden="true" />
      التقييم الأولي
    </Link>
  );
}

/**
 * Admin user detail (`GET Admin/users/{userId}`) with the parent's children, each with
 * «+ تعيين أخصائي» (client revision 2026-10).
 */
export function AdminUserDetailPage() {
  const { userId } = useParams();
  const user = useAdminUser(userId);
  const childrenHeadingId = useId();
  const [assigning, setAssigning] = useState<ChildSummary | null>(null);

  const backLink = (
    <Link to={ADMIN_PATHS.users} className={styles.backLink}>
      <ArrowRight aria-hidden="true" />
      {BACK_LABEL}
    </Link>
  );

  if (user.isPending) {
    return (
      <div className={styles.page}>
        {backLink}
        <LoadingState label="جارٍ تحميل بيانات المستخدم…" />
      </div>
    );
  }

  if (user.error) {
    const isMissing = user.error.status === HTTP_STATUS.NOT_FOUND;
    return (
      <div className={styles.page}>
        {backLink}
        {isMissing ? (
          <EmptyState
            icon={<UserX />}
            title="المستخدم غير موجود"
            action={
              <Link to={ADMIN_PATHS.users} className={getButtonClassName()}>
                {BACK_LABEL}
              </Link>
            }
          />
        ) : (
          <ErrorState
            title="تعذّر تحميل بيانات المستخدم"
            description={user.error.message}
            action={
              <Button variant="outline" onClick={() => void user.refetch()}>
                إعادة المحاولة
              </Button>
            }
          />
        )}
      </div>
    );
  }

  const data = user.data;
  const isParent = data.role === 'Parent';

  return (
    <div className={styles.page}>
      {backLink}
      <Card className={styles.profile} data-role={data.role ?? undefined}>
        <div className={styles.profileBand} aria-hidden="true" />
        <div className={styles.profileHeader}>
          <Avatar name={data.name} size="xl" shape="circle" className={styles.profileAvatar} />
          <div className={styles.profileIdentity}>
            <h1 className={styles.profileName}>{data.name}</h1>
            {data.email ? (
              <bdi dir="ltr" className={styles.profileEmail}>
                <Mail aria-hidden="true" />
                {data.email}
              </bdi>
            ) : null}
            <div className={styles.profileBadges}>
              <RoleBadge role={data.role} roleValue={data.roleValue} />
              {data.emailConfirmed === null ? null : (
                <Badge tone={data.emailConfirmed ? 'success' : 'warning'}>
                  {data.emailConfirmed ? 'البريد مؤكَّد' : 'البريد غير مؤكَّد'}
                </Badge>
              )}
            </div>
          </div>
        </div>
        <ProfileFacts
          facts={isParent ? parentFacts(data.children) : staffFacts(data.role, data.childrenCount)}
        />
      </Card>

      {isParent ? (
        <section className={styles.page} aria-labelledby={childrenHeadingId}>
          <SectionHeader id={childrenHeadingId} title="الأطفال" icon={Users} />
          {data.children.length === 0 ? (
            <EmptyState icon={<Users />} title="لم يُضِف ولي الأمر أطفالاً بعد" />
          ) : (
            <ul className={styles.childGrid} aria-label="أطفال ولي الأمر">
              {data.children.map((child) => (
                <li key={child.id}>
                  <ChildCard
                    name={child.fullName}
                    tone={child.gender === 'بنت' ? 'violet' : 'primary'}
                    status={
                      child.specialistName ? (
                        <Badge tone="success">له أخصائي</Badge>
                      ) : (
                        <Badge tone="warning">بانتظار أخصائي</Badge>
                      )
                    }
                    details={childDetails(child)}
                    footer={
                      <div className={styles.childActions}>
                        <AssessmentLink child={child} />
                        <AssignSpecialistButton
                          child={child}
                          onClick={() => {
                            setAssigning(child);
                          }}
                        />
                      </div>
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {assigning ? (
        <AssignChildSpecialistDialog
          child={assigning}
          onClose={() => {
            setAssigning(null);
          }}
        />
      ) : null}
    </div>
  );
}
