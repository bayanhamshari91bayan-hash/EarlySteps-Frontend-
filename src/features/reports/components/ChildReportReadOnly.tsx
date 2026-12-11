import { Download, FileText } from 'lucide-react';

import { ApiErrorAlert } from '@/components/shared/ApiErrorAlert';
import { DashboardPanel } from '@/components/shared/ChildDashboard';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { Button } from '@/components/ui/Button';
import { useChildReport } from '@/hooks/api/childResources';
import type { ChildReport } from '@/services/api/childReports';
import { cx } from '@/utils/classNames';
import { formatDisplayDate } from '@/utils/dateFormat';

import { useDownloadReportMutation } from '../api/reportsQueries';
import { toLines } from '../lines';
import detail from '../pages/ReportDetailPage.module.css';

import styles from './ChildReportReadOnly.module.css';

/**
 * The specialist's report shown in full, read-only, inside the teacher's child file (client
 * request 2026-12-11). Source: `GET Reports/child/{childId}` (any signed-in role; 404 → none yet).
 * The teacher can download the server PDF but cannot edit or delete the report.
 */
export function ChildReportReadOnly({ childId }: { childId: string }) {
  const report = useChildReport(childId);

  let body;
  if (report.isPending) {
    body = <LoadingState label="جارٍ تحميل التقرير…" />;
  } else if (report.isError) {
    body = (
      <ErrorState
        isBoxed={false}
        title="تعذّر تحميل التقرير"
        description={report.error.message}
        action={
          <Button variant="outline" size="sm" onClick={() => void report.refetch()}>
            إعادة المحاولة
          </Button>
        }
      />
    );
  } else if (!report.data) {
    body = <p className={styles.muted}>لم يكتب الأخصائي تقريراً لهذا الطفل بعد.</p>;
  } else {
    body = <ReportBody report={report.data} />;
  }

  return (
    <DashboardPanel
      id="teacher-child-report"
      title="تقرير الأخصائي"
      icon={FileText}
      iconTone="success"
    >
      {body}
    </DashboardPanel>
  );
}

function ReportBody({ report }: { report: ChildReport }) {
  const download = useDownloadReportMutation();
  const weaknesses = toLines(report.weaknesses);
  const recommendations = toLines(report.recommendations);
  const meta = [
    report.authorName ? `بقلم: ${report.authorName}` : null,
    report.createdAt ? formatDisplayDate(report.createdAt) : null,
  ].filter(Boolean);

  return (
    <div className={styles.report}>
      <div className={styles.header}>
        <div>
          <p className={styles.title}>{report.title || 'تقرير بلا عنوان'}</p>
          {meta.length > 0 ? <p className={styles.muted}>{meta.join(' · ')}</p> : null}
        </div>
        <Button
          variant="outline"
          size="sm"
          iconStart={<Download aria-hidden="true" />}
          isLoading={download.isPending}
          onClick={() => {
            download.mutate(report.id);
          }}
        >
          تحميل PDF
        </Button>
      </div>
      <ApiErrorAlert
        error={download.error}
        message={download.error ? 'تعذّر تحميل ملف التقرير. حاول مرة أخرى.' : undefined}
      />
      <section className={styles.part} aria-labelledby="teacher-report-areas">
        <h3 id="teacher-report-areas" className={styles.partTitle}>
          جوانب تحتاج إلى دعم
        </h3>
        {weaknesses.length > 0 ? (
          <ul className={detail.bullets}>
            {weaknesses.map((item) => (
              <li key={item} className={cx(detail.bullet, detail.area)}>
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>لم تُكتب ملاحظات في هذا القسم.</p>
        )}
      </section>
      <section className={styles.part} aria-labelledby="teacher-report-recommendations">
        <h3 id="teacher-report-recommendations" className={styles.partTitle}>
          التوصيات
        </h3>
        {recommendations.length > 0 ? (
          <ol className={detail.recommendations}>
            {recommendations.map((item) => (
              <li key={item} className={detail.recommendation}>
                {item}
              </li>
            ))}
          </ol>
        ) : (
          <p className={styles.muted}>لم تُكتب توصيات في هذا التقرير.</p>
        )}
      </section>
    </div>
  );
}
