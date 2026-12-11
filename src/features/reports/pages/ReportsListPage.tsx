import { FilePlus2, FileText, SearchX } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { ApiErrorAlert } from '@/components/shared/ApiErrorAlert';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { PageBanner } from '@/components/shared/PageBanner';
import { SearchField } from '@/components/shared/SearchField';
import { Button, getButtonClassName } from '@/components/ui/Button';
import { FormField, Select } from '@/components/ui/Field';
import { ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { canCreateReports } from '@/constants/routes';
import { useRoleArea } from '@/hooks/useRoleArea';

import {
  useDeleteReportMutation,
  useDownloadReportMutation,
  useRoleReports,
  type ReportView,
} from '../api/reportsQueries';
import { ReportsTable } from '../components/ReportsTable';
import { ReportsBlocked } from '../components/ReportsBlocked';

import styles from './ReportsListPage.module.css';

const ALL_CHILDREN = '';

const SUBTITLE: Record<'Parent' | 'Admin' | 'Staff', string> = {
  Parent: 'تقارير الأخصائي عن أطفالك وتوصياته للمتابعة.',
  Admin: 'كل التقارير التي كتبها الأخصائيون — للاطلاع فقط.',
  Staff: 'تقارير الأطفال الذين تتابعهم: ملاحظات وتوصيات.',
};

function matchesSearch(report: ReportView, query: string): boolean {
  if (!query) return true;
  return (
    report.childName.includes(query) ||
    report.title.includes(query) ||
    (report.authorName?.includes(query) ?? false)
  );
}

/** Reports list (real API). Child filter + search; no report types (the API has none). */
export function ReportsListPage() {
  const { role, paths } = useRoleArea();
  const [query, setQuery] = useState('');
  const [childFilter, setChildFilter] = useState(ALL_CHILDREN);
  const { isSupported, reports, isPending, error, refetch } = useRoleReports(role);
  // The specialist edits or deletes a report straight from the list (client revision 2026-12-10).
  const canEdit = canCreateReports(role);
  const deleteMutation = useDeleteReportMutation();
  const downloadMutation = useDownloadReportMutation();
  const toast = useToast();
  const [toDelete, setToDelete] = useState<ReportView | null>(null);

  const createLink = canCreateReports(role) ? (
    <Link to={paths.reportCreate} className={getButtonClassName({ variant: 'soft' })}>
      <FilePlus2 aria-hidden="true" />
      تقرير جديد
    </Link>
  ) : null;

  const childOptions = [
    ...new Map(
      reports
        .filter((report) => report.childId)
        .map((report) => [report.childId, report.childName]),
    ),
  ];
  const trimmedQuery = query.trim();
  const visible = reports
    .filter((report) => matchesSearch(report, trimmedQuery))
    .filter((report) => !childFilter || report.childId === childFilter);

  let content;
  if (!isSupported) {
    content = <ReportsBlocked />;
  } else if (isPending) {
    content = <LoadingState label="جارٍ تحميل التقارير…" />;
  } else if (error) {
    content = (
      <ErrorState
        title="تعذّر تحميل التقارير"
        description={error.message}
        action={
          <Button variant="outline" onClick={refetch}>
            إعادة المحاولة
          </Button>
        }
      />
    );
  } else if (reports.length === 0) {
    content = (
      <EmptyState
        icon={<FileText />}
        title="لا توجد تقارير بعد"
        description="ستظهر هنا التقارير التي يضيفها الأخصائي."
      />
    );
  } else {
    content = (
      <>
        <div className={styles.toolbar}>
          <SearchField
            label="البحث في التقارير"
            placeholder={
              role === 'Admin'
                ? 'ابحث باسم الطفل أو الأخصائي أو عنوان التقرير…'
                : 'ابحث باسم الطفل أو عنوان التقرير…'
            }
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
          />
          {childOptions.length > 1 ? (
            <FormField label="الطفل">
              {(field) => (
                <Select
                  {...field}
                  value={childFilter}
                  onChange={(event) => {
                    setChildFilter(event.target.value);
                  }}
                >
                  <option value={ALL_CHILDREN}>كل الأطفال</option>
                  {childOptions.map(([id, name]) => (
                    <option key={id} value={id ?? ''}>
                      {name}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
          ) : null}
        </div>

        {visible.length === 0 ? (
          <EmptyState
            icon={<SearchX />}
            title="لا توجد نتائج"
            description="جرّب كلمة بحث أخرى أو طفلاً آخر."
          />
        ) : (
          <ReportsTable
            reports={visible}
            detailPath={paths.reportDetail}
            editPath={canEdit ? paths.reportEdit : undefined}
            onDelete={
              canEdit
                ? (report) => {
                    deleteMutation.reset();
                    setToDelete(report);
                  }
                : undefined
            }
            onDownload={(report) => {
              downloadMutation.mutate(report.id);
            }}
            showAuthor={role === 'Admin'}
            downloadingId={downloadMutation.isPending ? downloadMutation.variables : null}
          />
        )}
      </>
    );
  }

  return (
    <div className={styles.page}>
      <PageBanner
        tone={role === 'Specialist' ? 'mint' : 'violet'}
        title="التقارير"
        subtitle={SUBTITLE[role === 'Parent' || role === 'Admin' ? role : 'Staff']}
        actions={createLink}
        aside={
          <span className={styles.bannerIcon} aria-hidden="true">
            <FileText />
          </span>
        }
      />
      {content}
      {deleteMutation.error ? <ApiErrorAlert error={deleteMutation.error} /> : null}
      {downloadMutation.error ? (
        <ApiErrorAlert
          error={downloadMutation.error}
          message="تعذّر تحميل ملف التقرير. حاول مرة أخرى."
        />
      ) : null}
      {canEdit ? (
        <ConfirmDialog
          isOpen={toDelete !== null}
          title="حذف التقرير"
          description={`سيتم حذف «${toDelete?.title ?? 'التقرير'}» نهائياً. لا يمكن التراجع عن هذا الإجراء.`}
          confirmLabel="حذف"
          isConfirming={deleteMutation.isPending}
          onCancel={() => {
            setToDelete(null);
          }}
          onConfirm={() => {
            if (!toDelete) return;
            deleteMutation.mutate(toDelete.id, {
              onSuccess: () => {
                toast.success('تم حذف التقرير');
              },
              onSettled: () => {
                setToDelete(null);
              },
            });
          }}
        />
      ) : null}
    </div>
  );
}
