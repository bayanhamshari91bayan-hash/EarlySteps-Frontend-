import { zodResolver } from '@hookform/resolvers/zod';
import { Check, CircleHelp, Clock, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';

import { ApiErrorAlert } from '@/components/shared/ApiErrorAlert';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormField, Input, Textarea } from '@/components/ui/Field';
import { IconButton } from '@/components/ui/IconButton';
import { ConfirmDialog } from '@/components/ui/Modal';
import { cx } from '@/utils/classNames';

import {
  useAnswerChildQuestion,
  useAskChildQuestion,
  useChildQuestions,
  useDeleteChildQuestion,
  useUpdateChildQuestion,
} from '../api/questionsQueries';
import {
  ANSWER_NOTE_MAX_LENGTH,
  QUESTION_MAX_LENGTH,
  answerFormSchema,
  questionFormSchema,
  type AnswerFormValues,
  type ChildQuestion,
  type QuestionFormValues,
} from '../schemas/question';

import styles from './questions.module.css';

export type QuestionsViewer = 'Specialist' | 'Teacher';

const COPY = {
  Specialist: {
    title: 'أسئلة للمعلم',
    hint: 'اكتب سؤالاً يجيب عليه معلم الطفل بنعم أو لا، مثل: هل يميّز الطفل بين حرف «ك» وحرف «ق»؟ ويمكن للمعلم إضافة ملاحظة.',
    empty: 'لم تكتب أسئلة للمعلم بعد',
  },
  Teacher: {
    title: 'أسئلة الأخصائي',
    hint: 'اختر نعم أو لا لكل سؤال حسب ما تلاحظه على الطفل، وأضف ملاحظة إذا أردت. يمكنك تغيير إجابتك لاحقاً.',
    empty: 'لا توجد أسئلة من الأخصائي بعد',
  },
} as const;

const PLACEHOLDER = 'هل يميّز الطفل بين حرف «ك» وحرف «ق»؟';

/**
 * Specialist → teacher yes/no questions as cards (client revision 2026-12-11). The specialist adds,
 * edits and deletes; the teacher picks «نعم» / «لا» (two circles) with an optional note.
 */
export function ChildQuestionsSection({
  childId,
  viewer,
}: {
  childId: string;
  viewer: QuestionsViewer;
}) {
  const headingId = useId();
  const questions = useChildQuestions(childId);
  const copy = COPY[viewer];

  let list;
  if (questions.isPending) {
    list = <LoadingState label="جارٍ تحميل الأسئلة…" />;
  } else if (questions.error) {
    list = (
      <ErrorState
        isBoxed={false}
        title="تعذّر تحميل الأسئلة"
        description={questions.error.message}
        action={
          <Button variant="outline" onClick={() => void questions.refetch()}>
            إعادة المحاولة
          </Button>
        }
      />
    );
  } else if (questions.data.length === 0) {
    list = <EmptyState isBoxed={false} icon={<CircleHelp />} title={copy.empty} />;
  } else {
    const pending = questions.data.filter((q) => q.answer == null).length;
    // Oldest first so «سؤال 1» stays the first question asked.
    const ordered = [...questions.data].reverse();
    list = (
      <>
        <p className={styles.count}>
          {questions.data.length.toString()} سؤال · {pending.toString()} بانتظار الإجابة
        </p>
        <ul className={styles.list} aria-label="الأسئلة">
          {ordered.map((question, index) => (
            <QuestionCard
              key={question.id}
              childId={childId}
              number={index + 1}
              question={question}
              viewer={viewer}
            />
          ))}
        </ul>
      </>
    );
  }

  return (
    <Card as="section" className={styles.section} aria-labelledby={headingId}>
      <SectionHeader id={headingId} title={copy.title} icon={CircleHelp} />
      <p className={styles.hint}>{copy.hint}</p>
      {viewer === 'Specialist' ? <NewQuestionCard childId={childId} /> : null}
      {list}
    </Card>
  );
}

function NewQuestionCard({ childId }: { childId: string }) {
  const ask = useAskChildQuestion(childId);
  return (
    <div className={styles.newCard}>
      <ApiErrorAlert error={ask.error} />
      <QuestionTextForm
        label="سؤال جديد للمعلم"
        submitLabel="إضافة السؤال"
        submitIcon={<Plus aria-hidden="true" />}
        isSubmitting={ask.isPending}
        resetAfterSubmit
        onSubmit={(text) => ask.mutateAsync(text)}
      />
    </div>
  );
}

function QuestionTextForm({
  label,
  submitLabel,
  submitIcon,
  initialText = '',
  isSubmitting,
  resetAfterSubmit = false,
  onSubmit,
  onCancel,
}: {
  label: string;
  submitLabel: string;
  submitIcon?: React.ReactNode;
  initialText?: string;
  isSubmitting: boolean;
  resetAfterSubmit?: boolean;
  onSubmit: (text: string) => Promise<unknown>;
  onCancel?: () => void;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<QuestionFormValues>({
    resolver: zodResolver(questionFormSchema),
    defaultValues: { text: initialText },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values.text);
      if (resetAfterSubmit) reset({ text: '' });
    } catch {
      // Shown by the caller's mutation error; keep the text for another try.
    }
  });

  return (
    <form className={styles.textForm} noValidate onSubmit={(event) => void submit(event)}>
      <FormField label={label} error={errors.text?.message} isRequired>
        {(field) => (
          <Input
            {...field}
            {...register('text')}
            maxLength={QUESTION_MAX_LENGTH}
            placeholder={PLACEHOLDER}
          />
        )}
      </FormField>
      <div className={styles.formActions}>
        <Button type="submit" isLoading={isSubmitting}>
          {submitIcon}
          {submitLabel}
        </Button>
        {onCancel ? (
          <Button variant="ghost" onClick={onCancel} disabled={isSubmitting}>
            إلغاء
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function QuestionCard({
  childId,
  number,
  question,
  viewer,
}: {
  childId: string;
  number: number;
  question: ChildQuestion;
  viewer: QuestionsViewer;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const update = useUpdateChildQuestion(childId);
  const remove = useDeleteChildQuestion(childId);
  const answered = question.answer != null;
  const isSpecialist = viewer === 'Specialist';

  return (
    <li className={cx(styles.card, answered && styles.answered)}>
      <div className={styles.cardHead}>
        <span className={styles.number}>سؤال {number.toString()}</span>
        <span className={cx(styles.status, answered ? styles.statusDone : styles.statusWaiting)}>
          {answered ? <Check aria-hidden="true" /> : <Clock aria-hidden="true" />}
          {answered ? 'تمت الإجابة' : 'بانتظار إجابة المعلم'}
        </span>
        {isSpecialist && !isEditing ? (
          <span className={styles.cardActions}>
            <IconButton
              label={`تعديل السؤال: ${question.text}`}
              icon={Pencil}
              variant="ghost"
              onClick={() => {
                setIsEditing(true);
              }}
            />
            <IconButton
              label={`حذف السؤال: ${question.text}`}
              icon={Trash2}
              variant="danger"
              onClick={() => {
                setIsConfirmingDelete(true);
              }}
            />
          </span>
        ) : null}
      </div>

      <ApiErrorAlert error={update.error ?? remove.error} />
      {isEditing ? (
        <QuestionTextForm
          label="تعديل السؤال"
          submitLabel="حفظ التعديل"
          initialText={question.text}
          isSubmitting={update.isPending}
          onSubmit={async (text) => {
            await update.mutateAsync({ questionId: question.id, text });
            setIsEditing(false);
          }}
          onCancel={() => {
            setIsEditing(false);
          }}
        />
      ) : (
        <p className={styles.text}>{question.text}</p>
      )}
      {isSpecialist && isEditing && answered ? (
        <p className={styles.editNote}>تعديل نص السؤال يمسح إجابة المعلم الحالية ليجيب من جديد.</p>
      ) : null}

      {isSpecialist ? (
        <AnswerView question={question} />
      ) : (
        <AnswerForm
          key={`${question.id}-${question.answeredAt ?? 'new'}`}
          childId={childId}
          question={question}
        />
      )}

      {isSpecialist ? (
        <ConfirmDialog
          isOpen={isConfirmingDelete}
          title="حذف السؤال"
          description={`سيُحذف السؤال «${question.text}» وإجابة المعلم عليه.`}
          confirmLabel="حذف"
          tone="danger"
          isConfirming={remove.isPending}
          onConfirm={() => {
            remove.mutate(question.id, {
              onSettled: () => {
                setIsConfirmingDelete(false);
              },
            });
          }}
          onCancel={() => {
            setIsConfirmingDelete(false);
          }}
        />
      ) : null}
    </li>
  );
}

/** Two big circles: «نعم» and «لا». */
function Circles({
  name,
  value,
  disabled,
  register,
}: {
  name: string;
  value: 'yes' | 'no' | null;
  disabled?: boolean;
  register?: ReturnType<ReturnType<typeof useForm<AnswerFormValues>>['register']>;
}) {
  return (
    <div className={styles.circles}>
      {(['yes', 'no'] as const).map((option) => (
        <label
          key={option}
          className={cx(styles.circleOption, option === 'yes' ? styles.yes : styles.no)}
        >
          <input
            type="radio"
            value={option}
            className={styles.radio}
            disabled={disabled}
            {...(register ?? { name, checked: value === option, readOnly: true })}
          />
          <span className={styles.circle} aria-hidden="true">
            {option === 'yes' ? <Check /> : <X />}
          </span>
          <span className={styles.circleLabel}>{option === 'yes' ? 'نعم' : 'لا'}</span>
        </label>
      ))}
    </div>
  );
}

function AnswerView({ question }: { question: ChildQuestion }) {
  const name = useId();
  let value: 'yes' | 'no' | null = null;
  if (question.answer === true) value = 'yes';
  if (question.answer === false) value = 'no';
  return (
    <fieldset className={styles.answerBox} aria-label={`إجابة المعلم: ${question.text}`}>
      <legend className={styles.legend}>إجابة المعلم</legend>
      <Circles name={name} value={value} disabled />
      {question.teacherNote ? (
        <p className={styles.note}>
          <span className={styles.noteLabel}>ملاحظة المعلم: </span>
          {question.teacherNote}
        </p>
      ) : null}
      {question.answeredByName ? <p className={styles.by}>أجاب {question.answeredByName}</p> : null}
    </fieldset>
  );
}

function AnswerForm({ childId, question }: { childId: string; question: ChildQuestion }) {
  const name = useId();
  const answer = useAnswerChildQuestion(childId);
  const defaults: Partial<AnswerFormValues> = { note: question.teacherNote ?? '' };
  if (question.answer === true) defaults.answer = 'yes';
  if (question.answer === false) defaults.answer = 'no';
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AnswerFormValues>({
    resolver: zodResolver(answerFormSchema),
    defaultValues: defaults,
  });

  const submit = handleSubmit(async (values) => {
    try {
      await answer.mutateAsync({
        questionId: question.id,
        answer: values.answer === 'yes',
        note: values.note,
      });
    } catch {
      // Shown below via the mutation error.
    }
  });

  return (
    <form className={styles.answerForm} noValidate onSubmit={(event) => void submit(event)}>
      <fieldset className={styles.answerBox} aria-label={`إجابة: ${question.text}`}>
        <legend className={styles.legend}>إجابتك</legend>
        <Circles name={name} value={null} register={register('answer')} />
        {errors.answer ? (
          <p className={styles.error} role="alert">
            {errors.answer.message}
          </p>
        ) : null}
      </fieldset>
      <FormField label="ملاحظة إضافية (اختياري)" error={errors.note?.message}>
        {(field) => (
          <Textarea {...field} {...register('note')} rows={2} maxLength={ANSWER_NOTE_MAX_LENGTH} />
        )}
      </FormField>
      <ApiErrorAlert error={answer.error} />
      <div className={styles.formActions}>
        <Button type="submit" isLoading={answer.isPending}>
          {question.answer == null ? 'حفظ الإجابة' : 'تحديث الإجابة'}
        </Button>
      </div>
    </form>
  );
}
