import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarDays, FileText, ListChecks, Pencil, Save, Sprout, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { DashboardPanel } from '@/components/shared/ChildDashboard';
import { ApiErrorAlert } from '@/components/shared/ApiErrorAlert';
import { LoadingState } from '@/components/shared/LoadingState';
import { Button } from '@/components/ui/Button';
import { FormField, Input, Textarea } from '@/components/ui/Field';
import { IconButton } from '@/components/ui/IconButton';
import { ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useChildReport } from '@/hooks/api/childResources';
import type { ChildReport } from '@/services/api/childReports';
import { formatDisplayDate } from '@/utils/dateFormat';

import {
  useCreateReportMutation,
  useDeleteReportMutation,
  useUpdateReportMutation,
} from '../api/reportsQueries';
import { toLines } from '../lines';
import { reportFieldsSchema, type ReportFieldsValues } from '../schemas/createReport';
import styles from './ChildReportEditor.module.css';

interface ReportFormProps {
  childId: string;
  report: ChildReport | null;
  /** Editing an existing report: «إلغاء» goes back to the report view. */
  onCancel?: (() => void) | undefined;
  onSaved?: (() => void) | undefined;
}

function ReportForm({ childId, report, onCancel, onSaved }: ReportFormProps) {
  const create = useCreateReportMutation();
  const update = useUpdateReportMutation(report?.id ?? '');
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<ReportFieldsValues>({
    resolver: zodResolver(reportFieldsSchema),
    defaultValues: {
      title: report?.title ?? '',
      weaknesses: report?.weaknesses ?? '',
      recommendations: report?.recommendations ?? '',
    },
  });
  const pending = create.isPending || update.isPending;
  const submit = handleSubmit(async (values) => {
    try {
      if (report) await update.mutateAsync(values);
      else await create.mutateAsync({ ...values, childId });
      reset(values);
      toast.success('تم حفظ التقرير بنجاح');
      onSaved?.();
    } catch {
      /* The normalized error is shown below; keep the draft for retry. */
    }
  });
  return (
    <form className={styles.form} noValidate onSubmit={(event) => void submit(event)}>
      <ApiErrorAlert error={create.error ?? update.error} />
      <FormField label="عنوان التقرير" error={errors.title?.message} isRequired>
        {(field) => <Input {...field} {...register('title')} disabled={pending} />}
      </FormField>
      <div className={styles.fields}>
        <FormField label="جوانب تحتاج إلى دعم" error={errors.weaknesses?.message} isRequired>
          {(field) => (
            <Textarea
              {...field}
              {...register('weaknesses')}
              rows={4}
              placeholder="اكتب ملاحظاتك حول نتيجة التقييم…"
              disabled={pending}
            />
          )}
        </FormField>
        <FormField label="التوصيات" error={errors.recommendations?.message} isRequired>
          {(field) => (
            <Textarea
              {...field}
              {...register('recommendations')}
              rows={4}
              placeholder="اكتب توصياتك للأسرة والمعلم…"
              disabled={pending}
            />
          )}
        </FormField>
      </div>
      <div className={styles.buttons}>
        {onCancel ? (
          <Button
            variant="outline"
            iconStart={<X aria-hidden="true" />}
            disabled={pending}
            onClick={onCancel}
          >
            إلغاء
          </Button>
        ) : null}
        <Button
          type="submit"
          iconStart={<Save aria-hidden="true" />}
          isLoading={pending}
          disabled={!isDirty}
        >
          حفظ التقرير
        </Button>
      </div>
    </form>
  );
}

/** The saved report, read-only (client revision 2026-12-10): title, date and both sections. */
function ReportView({ report }: { report: ChildReport }) {
  const sections = [
    {
      key: 'weaknesses',
      title: 'جوانب تحتاج إلى دعم',
      icon: Sprout,
      lines: toLines(report.weaknesses),
    },
    {
      key: 'recommendations',
      title: 'التوصيات',
      icon: ListChecks,
      lines: toLines(report.recommendations),
    },
  ] as const;
  return (
    <div className={styles.view}>
      <div className={styles.viewHead}>
        <h3 className={styles.viewTitle}>{report.title || 'تقرير بلا عنوان'}</h3>
        {report.createdAt ? (
          <p className={styles.meta}>
            <CalendarDays aria-hidden="true" />
            {formatDisplayDate(report.createdAt)}
          </p>
        ) : null}
      </div>
      <div className={styles.sections}>
        {sections.map((section) => (
          <section
            key={section.key}
            className={styles.section}
            data-kind={section.key}
            aria-label={section.title}
          >
            <h4 className={styles.sectionTitle}>
              <section.icon aria-hidden="true" />
              {section.title}
            </h4>
            {section.lines.length > 0 ? (
              <ul className={styles.lines}>
                {section.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            ) : (
              <p className={styles.meta}>—</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

/**
 * The specialist's report for this child (client revision 2026-12-10): the saved report is shown
 * with edit and delete icons; with no report yet, the form to write one.
 */
export function ChildReportEditor({ childId }: { childId: string }) {
  const query = useChildReport(childId);
  const report = query.data ?? null;
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const remove = useDeleteReportMutation();
  const toast = useToast();
  const showView = query.isSuccess && report !== null && !isEditing;

  return (
    <DashboardPanel
      id="child-report-editor"
      title="تقرير الأخصائي"
      icon={FileText}
      iconTone="area"
      action={
        showView ? (
          <div className={styles.icons}>
            <IconButton
              label="تعديل التقرير"
              icon={Pencil}
              variant="outline"
              className={styles.editIcon}
              onClick={() => {
                setIsEditing(true);
              }}
            />
            <IconButton
              label="حذف التقرير"
              icon={Trash2}
              variant="danger"
              className={styles.deleteIcon}
              onClick={() => {
                remove.reset();
                setIsConfirmOpen(true);
              }}
            />
          </div>
        ) : undefined
      }
    >
      {query.isPending ? <LoadingState label="جارٍ تحميل التقرير…" /> : null}
      <ApiErrorAlert error={query.error ?? remove.error} onRetry={() => void query.refetch()} />
      {showView ? <ReportView report={report} /> : null}
      {query.isSuccess && !showView ? (
        <ReportForm
          key={report?.id ?? 'new'}
          childId={childId}
          report={report}
          onCancel={
            report
              ? () => {
                  setIsEditing(false);
                }
              : undefined
          }
          onSaved={() => {
            setIsEditing(false);
          }}
        />
      ) : null}
      {report ? (
        <ConfirmDialog
          isOpen={isConfirmOpen}
          title="حذف التقرير"
          description={`سيتم حذف «${report.title || 'التقرير'}» نهائياً. لا يمكن التراجع عن هذا الإجراء.`}
          confirmLabel="حذف"
          isConfirming={remove.isPending}
          onCancel={() => {
            setIsConfirmOpen(false);
          }}
          onConfirm={() => {
            remove.mutate(report.id, {
              onSuccess: () => {
                toast.success('تم حذف التقرير');
              },
              onSettled: () => {
                setIsConfirmOpen(false);
              },
            });
          }}
        />
      ) : null}
    </DashboardPanel>
  );
}
