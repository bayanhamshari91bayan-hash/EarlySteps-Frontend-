import { z } from 'zod';

/** Same limit as the backend (`ChildQuestionRepository.MaxTextLength`). */
export const QUESTION_MAX_LENGTH = 300;

export const questionFormSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'اكتب نص السؤال')
    .max(QUESTION_MAX_LENGTH, `يجب ألا يتجاوز السؤال ${QUESTION_MAX_LENGTH.toString()} حرفاً`),
});

/** Same limit as the backend (`ChildQuestionRepository.MaxNoteLength`). */
export const ANSWER_NOTE_MAX_LENGTH = 500;

export const answerFormSchema = z.object({
  answer: z.enum(['yes', 'no'], { error: 'اختر نعم أو لا' }),
  note: z
    .string()
    .trim()
    .max(
      ANSWER_NOTE_MAX_LENGTH,
      `يجب ألا تتجاوز الملاحظة ${ANSWER_NOTE_MAX_LENGTH.toString()} حرف`,
    ),
});

export type AnswerFormValues = z.infer<typeof answerFormSchema>;

export type QuestionFormValues = z.infer<typeof questionFormSchema>;

export const childQuestionSchema = z.looseObject({
  id: z.string(),
  childId: z.string(),
  specialistName: z.string().nullish(),
  text: z.string(),
  answer: z.boolean().nullish(),
  teacherNote: z.string().nullish(),
  answeredByName: z.string().nullish(),
  answeredAt: z.string().nullish(),
  createdAt: z.string().nullish(),
});

export type ChildQuestion = z.infer<typeof childQuestionSchema>;
