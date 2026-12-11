import { CalendarDays, Download, Eye, FileText, Pencil, Trash2, UserRound } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { formatDisplayDate } from '@/utils/dateFormat';

import type { ReportView } from '../api/reportsQueries';
import styles from './ReportsTable.module.css';

interface ReportsTableProps {
  reports: ReportView[];
  detailPath: (reportId: string) => string;
  /** The specialist's own reports: edit page and delete action (client revision 2026-12-10). */
  editPath?: ((reportId: string) => string) | undefined;
  onDelete?: ((report: ReportView) => void) | undefined;
  onDownload: (report: ReportView) => void;
  /** The Admin sees every specialist's reports: show who wrote each one. */
  showAuthor?: boolean;
  /** The report whose PDF is being downloaded right now. */
  downloadingId: string | null;
}

/** Reports as a table — file name, date, download (client revision 2026-12-10). */
export function ReportsTable({
  reports,
  detailPath,
  editPath,
  onDelete,
  onDownload,
  showAuthor = false,
  downloadingId,
}: ReportsTableProps) {
  return (
    <div className={styles.tableCard}>
      <table className={styles.table} aria-label="قائمة التقارير">
        <thead>
          <tr>
            <th scope="col">اسم الملف</th>
            {showAuthor ? <th scope="col">الأخصائي</th> : null}
            <th scope="col">التاريخ</th>
            <th scope="col">تنزيل</th>
            <th scope="col">
              <span className={styles.visuallyHidden}>إجراءات</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => {
            const title = report.title || 'تقرير بلا عنوان';
            return (
              <tr key={report.id}>
                <td className={styles.fileCell}>
                  <span className={styles.file}>
                    <span className={styles.fileIcon} aria-hidden="true">
                      <FileText />
                    </span>
                    <span className={styles.fileText}>
                      <Link to={detailPath(report.id)} className={styles.fileName}>
                        {title}
                      </Link>
                      {report.childName ? (
                        <span className={styles.childName}>{report.childName}</span>
                      ) : null}
                    </span>
                  </span>
                </td>
                {showAuthor ? (
                  <td className={styles.authorCell}>
                    <span className={styles.date}>
                      <UserRound aria-hidden="true" />
                      {report.authorName ?? '—'}
                    </span>
                  </td>
                ) : null}
                <td className={styles.dateCell}>
                  <span className={styles.date}>
                    <CalendarDays aria-hidden="true" />
                    {report.createdAt ? formatDisplayDate(report.createdAt) : '—'}
                  </span>
                </td>
                <td className={styles.downloadCell}>
                  <Button
                    variant="soft"
                    size="sm"
                    className={styles.download}
                    iconStart={<Download aria-hidden="true" />}
                    isLoading={downloadingId === report.id}
                    aria-label={`تنزيل التقرير: ${title}`}
                    onClick={() => {
                      onDownload(report);
                    }}
                  >
                    PDF
                  </Button>
                </td>
                <td className={styles.actionsCell}>
                  <span className={styles.actions}>
                    <Link
                      to={detailPath(report.id)}
                      className={styles.iconLink}
                      aria-label={`عرض التقرير: ${title}`}
                      title="عرض التقرير"
                    >
                      <Eye aria-hidden="true" />
                    </Link>
                    {editPath ? (
                      <Link
                        to={editPath(report.id)}
                        className={styles.iconLink}
                        aria-label={`تعديل التقرير: ${title}`}
                        title="تعديل التقرير"
                      >
                        <Pencil aria-hidden="true" />
                      </Link>
                    ) : null}
                    {onDelete ? (
                      <IconButton
                        label={`حذف التقرير: ${title}`}
                        icon={Trash2}
                        variant="danger"
                        className={styles.deleteButton}
                        onClick={() => {
                          onDelete(report);
                        }}
                      />
                    ) : null}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
