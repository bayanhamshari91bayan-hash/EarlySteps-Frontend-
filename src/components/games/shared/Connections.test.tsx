import { fireEvent, render, screen, within } from '@testing-library/react';
import { Connections } from './Connections';
it.each([
  [2, 2],
  [5, 3],
  [7, 4],
  [10, 5],
])('builds and resets matching bridges at age %i', (age, count) => {
  render(<Connections age={age} labels={Array.from('أبجده')} />);
  fireEvent.click(screen.getByText(/جسور الكلمات/));
  const region = screen.getByRole('region');
  const sources = Array.from(region.querySelectorAll<HTMLButtonElement>('[data-piece]'));
  expect(sources).toHaveLength(count);
  const first = sources[0];
  if (!first) throw new Error('missing source');
  fireEvent.click(first);
  const wrong = Array.from(region.querySelectorAll<HTMLButtonElement>('[data-dock]')).find(
    (b) => b.textContent !== first.textContent,
  );
  if (!wrong) throw new Error('missing distractor');
  fireEvent.click(wrong);
  expect(screen.getByRole('status')).toHaveTextContent('جرّب');
  for (const source of sources) {
    fireEvent.click(source);
    const match = within(region)
      .getAllByText(source.textContent)
      .find((b) => b.hasAttribute('data-dock'));
    if (!match) throw new Error('missing match');
    fireEvent.click(match);
  }
  expect(region.querySelectorAll('path')).toHaveLength(count);
  fireEvent.click(screen.getByText('جولة جديدة'));
  expect(region.querySelectorAll('path')).toHaveLength(0);
});
it('omits bridges without distinct labels', () => {
  const { container } = render(<Connections labels={['أ', 'أ', '']} age={null} />);
  expect(container).toBeEmptyDOMElement();
});
