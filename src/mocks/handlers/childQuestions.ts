import { http, HttpResponse, type HttpHandler } from 'msw';

import { MOCK_USERS, mockId, registerMockTable } from '../db';
import { findMockChild } from '../fixtures/children';
import { apiUrl, badRequest, notFound, requireRole } from '../http';

/**
 * Specialist → teacher yes/no questions (`ChildQuestionsController`, client revision
 * 2026-12-11). Mirrors the backend rules: access comes from the child's specialistId /
 * teacherId; asking needs a teacher on the child (409); text 1–300 chars.
 */
interface MockQuestionRow {
  id: string;
  childId: string;
  specialistId: string;
  text: string;
  answer: boolean | null;
  teacherNote: string | null;
  answeredById: string | null;
  answeredAt: string | null;
  createdAt: string;
}

const MAX_TEXT = 300;
const MAX_NOTE = 500;
const rows: MockQuestionRow[] = [];
registerMockTable(() => {
  rows.splice(0, rows.length);
});

function nameOf(id: string | null): string | null {
  if (!id) return null;
  return MOCK_USERS.find((user) => user.id === id)?.fullName ?? null;
}

function toResponse(row: MockQuestionRow) {
  return {
    id: row.id,
    childId: row.childId,
    specialistId: row.specialistId,
    specialistName: nameOf(row.specialistId) ?? '',
    text: row.text,
    answer: row.answer,
    teacherNote: row.teacherNote,
    answeredByName: nameOf(row.answeredById),
    answeredAt: row.answeredAt,
    createdAt: row.createdAt,
  };
}

export const childQuestionsHandlers: HttpHandler[] = [
  http.get(apiUrl('ChildQuestions/children/:childId'), ({ request, params }) => {
    const user = requireRole(request, ['Specialist', 'Teacher']);
    if (user instanceof Response) return user;
    const child = findMockChild(String(params.childId));
    const isOwn =
      user.role === 'Teacher' ? child?.teacherId === user.id : child?.specialistId === user.id;
    if (!child || !isOwn) return notFound('الطفل غير موجود أو ليس لديك صلاحية لعرض أسئلته.');
    return HttpResponse.json(
      rows
        .filter((row) => row.childId === child.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(toResponse),
    );
  }),
  http.post(apiUrl('ChildQuestions/children/:childId'), async ({ request, params }) => {
    const user = requireRole(request, ['Specialist']);
    if (user instanceof Response) return user;
    const body = (await request.json()) as { text?: unknown };
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (text.length === 0) return badRequest('اكتب نص السؤال.');
    if (text.length > MAX_TEXT) return badRequest('السؤال طويل جداً (الحد 300 حرفاً).');
    const child = findMockChild(String(params.childId));
    if (child?.specialistId !== user.id) {
      return notFound('الطفل غير موجود أو ليس لديك صلاحية عليه.');
    }
    if (!child.teacherId) {
      return HttpResponse.json(
        { message: 'لم يُعيَّن معلم لهذا الطفل بعد، عيّن معلماً أولاً.' },
        { status: 409 },
      );
    }
    const row: MockQuestionRow = {
      id: mockId(),
      childId: child.id,
      specialistId: user.id,
      text,
      answer: null,
      teacherNote: null,
      answeredById: null,
      answeredAt: null,
      createdAt: new Date().toISOString(),
    };
    rows.push(row);
    return HttpResponse.json(toResponse(row));
  }),
  http.put(apiUrl('ChildQuestions/:questionId'), async ({ request, params }) => {
    const user = requireRole(request, ['Specialist']);
    if (user instanceof Response) return user;
    const row = rows.find(
      (item) => item.id === String(params.questionId) && item.specialistId === user.id,
    );
    if (!row) return notFound('السؤال غير موجود أو ليس لديك صلاحية لتعديله.');
    const body = (await request.json()) as { text?: unknown };
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (text.length === 0) return badRequest('اكتب نص السؤال.');
    if (text.length > MAX_TEXT) return badRequest('السؤال طويل جداً (الحد 300 حرفاً).');
    if (row.text !== text) {
      // An edited question waits for a new answer (backend rule).
      row.text = text;
      row.answer = null;
      row.teacherNote = null;
      row.answeredById = null;
      row.answeredAt = null;
    }
    return HttpResponse.json(toResponse(row));
  }),
  http.put(apiUrl('ChildQuestions/:questionId/answer'), async ({ request, params }) => {
    const user = requireRole(request, ['Teacher']);
    if (user instanceof Response) return user;
    const row = rows.find((item) => item.id === String(params.questionId));
    if (!row || findMockChild(row.childId)?.teacherId !== user.id) {
      return notFound('السؤال غير موجود أو ليس لديك صلاحية للإجابة عليه.');
    }
    const body = (await request.json()) as { answer?: unknown; note?: unknown };
    if (typeof body.answer !== 'boolean') return badRequest('الإجابة يجب أن تكون نعم أو لا.');
    const note = typeof body.note === 'string' ? body.note.trim() : '';
    if (note.length > MAX_NOTE) return badRequest('الملاحظة طويلة جداً (الحد 500 حرفاً).');
    row.answer = body.answer;
    row.teacherNote = note || null;
    row.answeredById = user.id;
    row.answeredAt = new Date().toISOString();
    return HttpResponse.json(toResponse(row));
  }),
  http.delete(apiUrl('ChildQuestions/:questionId'), ({ request, params }) => {
    const user = requireRole(request, ['Specialist']);
    if (user instanceof Response) return user;
    const index = rows.findIndex(
      (item) => item.id === String(params.questionId) && item.specialistId === user.id,
    );
    if (index < 0) return notFound('السؤال غير موجود أو ليس لديك صلاحية لحذفه.');
    rows.splice(index, 1);
    return HttpResponse.json({ message: 'تم حذف السؤال.' });
  }),
];
