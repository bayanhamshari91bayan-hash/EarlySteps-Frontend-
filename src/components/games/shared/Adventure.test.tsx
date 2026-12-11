import { fireEvent, render, screen } from '@testing-library/react';
import { Guide, Recall, Trail } from './Adventure';

it.each([2, 3, 4, 5, 6, 7, 8, 9, 10])('plays recall at age %i', (age) => {
  render(<Recall age={age} labels={Array.from('أبجدهو')} />);
  fireEvent.click(screen.getByText(/تحدّي الذاكرة الإضافي/));
  const target = screen.getAllByRole('listitem').map((item) => item.textContent);
  expect(target).toHaveLength(age < 4 ? 1 : age < 6 ? 2 : age < 8 ? 3 : 5);
  fireEvent.click(screen.getByText('أنا جاهز'));
  const wrong = Array.from('أبجدهو').find(
    (c) => c !== target[0] && screen.queryByRole('button', { name: c }),
  );
  if (!wrong) throw new Error('Expected a distractor');
  fireEvent.click(screen.getByRole('button', { name: wrong }));
  expect(screen.getByText(/جرّب مرة أخرى/)).toBeVisible();
  for (const name of target) fireEvent.click(screen.getByRole('button', { name: name }));
  expect(screen.getByText('جولة جديدة')).toBeVisible();
});
it('moves a selected item without changing identifiers', () => {
  const change = vi.fn();
  render(
    <Trail
      ids={['a', 'b']}
      options={[
        { id: 'b', text: null },
        { id: 'a', text: null },
      ]}
      change={change}
    />,
  );
  fireEvent.click(screen.getByText(/صورة 1/, { selector: 'button:enabled' }));
  expect(change).toHaveBeenCalledWith(['b', 'a']);
});
it('keeps a readable fallback without speech', () => {
  render(<Guide instruction="اختر" />);
  fireEvent.click(screen.getByText(/اسمع التعليمات/));
  expect(screen.getByRole('status')).toBeVisible();
});
