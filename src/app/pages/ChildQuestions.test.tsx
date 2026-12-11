import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { RoleAreaContext } from '@/hooks/useRoleArea';
import { renderWithRouter } from '@/test/renderWithRouter';
import { signInAs } from '@/test/session';

import { SpecialistChildPage } from './SpecialistChildPage';
import { TeacherChildPage } from './TeacherChildPage';

const YOUSEF = 'c0000000-0000-4000-8000-000000000001';
const QUESTION = 'هل يميّز الطفل بين حرف «ك» وحرف «ق»؟';
const NOTE = 'يخلط بينهما أحياناً عند السرعة';

function renderAs(role: 'Specialist' | 'Teacher') {
  signInAs(role);
  const area = role === 'Specialist' ? 'specialist' : 'teacher';
  return renderWithRouter(
    [
      {
        path: `/${area}/children/:childId`,
        element: (
          <RoleAreaContext value={role}>
            {role === 'Specialist' ? <SpecialistChildPage /> : <TeacherChildPage />}
          </RoleAreaContext>
        ),
      },
    ],
    `/${area}/children/${YOUSEF}`,
  );
}

async function openTab(name: string | RegExp) {
  await userEvent.click(await screen.findByRole('tab', { name }));
}

async function addQuestion(text: string) {
  await userEvent.type(screen.getByLabelText(/سؤال جديد للمعلم/), text);
  await userEvent.click(screen.getByRole('button', { name: 'إضافة السؤال' }));
  return screen.findByRole('list', { name: 'الأسئلة' });
}

describe('Specialist → teacher yes/no question cards (client revision 2026-12-11)', () => {
  it('the specialist adds a card, the teacher answers «نعم» with a note, the specialist sees both', async () => {
    const specialist = renderAs('Specialist');
    await openTab('الخطة التدريبية');
    await openTab(/^أسئلة للمعلم/);
    const list = await addQuestion(QUESTION);
    expect(within(list).getByText(QUESTION)).toBeInTheDocument();
    expect(within(list).getByText('بانتظار إجابة المعلم')).toBeInTheDocument();
    specialist.unmount();

    // Teacher: two circles and an optional note; cannot add, edit or delete.
    const teacher = renderAs('Teacher');
    await openTab('الخطة التدريبية');
    await openTab(/^أسئلة الأخصائي/);
    const group = await screen.findByRole('group', { name: `إجابة: ${QUESTION}` });
    expect(screen.queryByRole('button', { name: 'إضافة السؤال' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /تعديل السؤال|حذف السؤال/ }),
    ).not.toBeInTheDocument();
    // Saving without a choice asks for one.
    await userEvent.click(screen.getByRole('button', { name: 'حفظ الإجابة' }));
    expect(await screen.findByText('اختر نعم أو لا')).toBeInTheDocument();
    await userEvent.click(within(group).getByRole('radio', { name: 'نعم' }));
    await userEvent.type(screen.getByLabelText('ملاحظة إضافية (اختياري)'), NOTE);
    await userEvent.click(screen.getByRole('button', { name: 'حفظ الإجابة' }));
    expect(await screen.findByRole('button', { name: 'تحديث الإجابة' })).toBeInTheDocument();
    teacher.unmount();

    // Specialist: «نعم» circle filled, the note and «تمت الإجابة».
    renderAs('Specialist');
    await openTab('الخطة التدريبية');
    await openTab(/^أسئلة للمعلم/);
    const answer = await screen.findByRole('group', { name: `إجابة المعلم: ${QUESTION}` });
    expect(await within(answer).findByRole('radio', { name: 'نعم', checked: true })).toBeDisabled();
    expect(within(answer).getByRole('radio', { name: 'لا', checked: false })).toBeInTheDocument();
    expect(within(answer).getByText(NOTE)).toBeInTheDocument();
    expect(screen.getByText('تمت الإجابة')).toBeInTheDocument();
  });

  it('validates, edits and deletes a question card', async () => {
    renderAs('Specialist');
    await openTab('الخطة التدريبية');
    await openTab(/^أسئلة للمعلم/);
    await userEvent.click(await screen.findByRole('button', { name: 'إضافة السؤال' }));
    expect(await screen.findByText('اكتب نص السؤال')).toBeInTheDocument();

    await addQuestion(QUESTION);
    await userEvent.click(await screen.findByRole('button', { name: `تعديل السؤال: ${QUESTION}` }));
    const edit = screen.getByLabelText(/تعديل السؤال/);
    await userEvent.clear(edit);
    await userEvent.type(edit, 'هل يكتب اسمه دون مساعدة؟');
    await userEvent.click(screen.getByRole('button', { name: 'حفظ التعديل' }));
    expect(await screen.findByText('هل يكتب اسمه دون مساعدة؟')).toBeInTheDocument();
    expect(screen.queryByText(QUESTION)).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'حذف السؤال: هل يكتب اسمه دون مساعدة؟' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'حذف السؤال' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'حذف' }));
    expect(await screen.findByText('لم تكتب أسئلة للمعلم بعد')).toBeInTheDocument();
  });
});
