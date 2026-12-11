import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { LearningSettingsContext } from '@/components/games/learning/kit/settings';

import { LetterAdventure } from '../LetterAdventure';
import { EMPTY_METRICS } from '../mission';
import type { AdventureController, EngineHooks } from '../types';

/*
 * The React shell around the Phaser world. Phaser itself needs a real browser (WebGL/canvas), so
 * the engine is replaced by a recording controller here; movement, jumping, collisions and the
 * world are covered by the play test in Edge (see the game's README).
 */
const engine = vi.hoisted(() => ({
  hooks: null as EngineHooks | null,
  host: null as HTMLElement | null,
  controller: null as AdventureController | null,
  created: 0,
}));

vi.mock('../engine', () => ({
  createAdventure: (host: HTMLElement, _options: unknown, hooks: EngineHooks) => {
    engine.created += 1;
    engine.host = host;
    engine.hooks = hooks;
    const controller: AdventureController = {
      startMission: vi.fn(),
      restart: vi.fn(),
      input: vi.fn(),
      jump: vi.fn(),
      releaseAll: vi.fn(),
      setPaused: vi.fn(),
      setAssist: vi.fn(),
      hint: vi.fn(),
      destroy: vi.fn(),
    };
    engine.controller = controller;
    return controller;
  },
}));

function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function Harness({ onComplete }: { onComplete: () => void }) {
  const [muted, setMuted] = useState(false);
  return (
    <LearningSettingsContext.Provider
      value={{ muted, volume: 0.5, setMuted, setVolume: () => undefined }}
    >
      <LetterAdventure level="easy" mode="training" onComplete={onComplete} random={seeded(42)} />
    </LearningSettingsContext.Provider>
  );
}

beforeEach(() => {
  engine.hooks = null;
  engine.controller = null;
  engine.created = 0;
  // jsdom has no canvas; the adventure only checks that one can be drawn.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => ({}) as unknown as null,
  );
  Element.prototype.scrollIntoView = vi.fn();
});

async function startAdventure(onComplete = vi.fn()) {
  const view = render(<Harness onComplete={onComplete} />);
  expect(screen.getByRole('heading', { name: 'اختر عالمك' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /مغامرة الفضاء/ }));
  // No level picker (client request 2026-12-11): the level comes from the activity.
  expect(screen.queryByText('مستوى التعلّم')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /تأسيسي|متوسط|متقدم/ })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /ابدأ المغامرة/ }));
  await waitFor(() => {
    expect(engine.controller).not.toBeNull();
  });
  act(() => {
    engine.hooks?.ready();
  });
  return { view, onComplete };
}

describe('LetterAdventure (React shell)', () => {
  it('shows a notice instead of the world when the device cannot draw', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => null);
    render(<LetterAdventure level="easy" mode="training" onComplete={vi.fn()} />);
    expect(screen.getByRole('status')).toHaveTextContent('لا يدعم هذا الجهاز');
  });

  it('starts the chosen world at the activity level, inside one canvas host', async () => {
    await startAdventure();
    expect(engine.created).toBe(1);
    expect(engine.host).toHaveAttribute('data-letter-adventure-host');
    const first = engine.controller
      ? vi.mocked(engine.controller.startMission).mock.calls[0]?.[0]
      : undefined;
    expect(first?.world).toBe('space');
    expect(first?.difficulty).toBe('easy');
    expect(screen.getByText(/العالم 3: مغامرة الفضاء/)).toBeInTheDocument();
  });

  it('maps arrows, A/D and Space/Up to the controller and pauses with Escape', async () => {
    await startAdventure();
    const controller = engine.controller;
    fireEvent.keyDown(window, { code: 'ArrowLeft' });
    fireEvent.keyUp(window, { code: 'ArrowLeft' });
    fireEvent.keyDown(window, { code: 'KeyD' });
    fireEvent.keyDown(window, { code: 'Space' });
    fireEvent.keyDown(window, { code: 'ArrowUp' });
    expect(controller?.input).toHaveBeenCalledWith('left', true);
    expect(controller?.input).toHaveBeenCalledWith('left', false);
    expect(controller?.input).toHaveBeenCalledWith('right', true);
    expect(controller?.jump).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(window, { code: 'Escape' });
    expect(await screen.findByRole('dialog', { name: 'استراحة' })).toBeInTheDocument();
    expect(controller?.setPaused).toHaveBeenLastCalledWith(true);
    vi.mocked(controller?.input ?? vi.fn()).mockClear();
    fireEvent.keyDown(window, { code: 'ArrowLeft' });
    expect(controller?.input).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: /متابعة اللعب/ }));
    expect(controller?.setPaused).toHaveBeenLastCalledWith(false);
  });

  it('offers restart, instructions, hints and mute', async () => {
    await startAdventure();
    const controller = engine.controller;
    await userEvent.click(screen.getByRole('button', { name: 'مساعدة' }));
    expect(controller?.hint).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'كتم الأصوات' }));
    expect(screen.getByRole('button', { name: 'تشغيل الأصوات' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await userEvent.click(screen.getByRole('button', { name: /إيقاف مؤقت/ }));
    await userEvent.click(screen.getByRole('button', { name: /ابدأ هذه الكلمة من جديد/ }));
    expect(controller?.restart).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'أعد التعليمات' }));
    // The instruction is shown again in the feedback toast (and stays in the instruction bar).
    const instruction = controller
      ? (vi.mocked(controller.startMission).mock.calls[0]?.[0].instruction ?? '')
      : '';
    expect(screen.getAllByText(instruction).length).toBe(2);
  });

  it('drives the hero from large touch buttons', async () => {
    await startAdventure();
    await userEvent.click(screen.getByRole('checkbox', { name: 'أزرار اللمس' }));
    const left = screen.getByRole('button', { name: 'امشِ يسارًا' });
    left.setPointerCapture = vi.fn();
    fireEvent.pointerDown(left, { pointerId: 1 });
    fireEvent.pointerUp(left, { pointerId: 1 });
    fireEvent.pointerDown(screen.getByRole('button', { name: 'اقفز' }), {
      pointerId: 2,
    });
    expect(engine.controller?.input).toHaveBeenCalledWith('left', true);
    expect(engine.controller?.input).toHaveBeenCalledWith('left', false);
    expect(engine.controller?.jump).toHaveBeenCalled();
  });

  it('shows the collected letters, then moves on to the next word after the door', async () => {
    await startAdventure();
    act(() => {
      engine.hooks?.hud({
        slots: [
          { letter: 'ك', filled: true, given: false, next: false },
          { letter: 'و', filled: false, given: false, next: true },
          { letter: 'ك', filled: false, given: false, next: false },
          { letter: 'ب', filled: false, given: false, next: false },
        ],
        next: 'و',
        wordComplete: false,
        doorOpen: false,
        hintLevel: 0,
      });
      engine.hooks?.feedback('try', 'هذا حرف «ث».');
    });
    expect(screen.getByRole('list', { name: 'لوحة بناء الكلمة' })).toHaveTextContent('ك');
    expect(screen.getByText('هذا حرف «ث».')).toBeInTheDocument();
    act(() => {
      engine.hooks?.missionDone({
        ...EMPTY_METRICS,
        correctLetters: 4,
        wordsCompleted: 1,
        attempts: 5,
        incorrectLetters: 1,
      });
    });
    expect(await screen.findByRole('dialog', { name: /كلمة جديدة/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /تابع المغامرة/ }));
    expect(engine.controller?.startMission).toHaveBeenCalledTimes(2);
    expect(engine.created).toBe(1);
  });

  it('exits with the educational measures (never claiming they are saved) and destroys the world', async () => {
    const { view, onComplete } = await startAdventure();
    act(() => {
      engine.hooks?.missionDone({
        ...EMPTY_METRICS,
        correctLetters: 4,
        wordsCompleted: 1,
        attempts: 6,
        incorrectLetters: 2,
        hintsUsed: 1,
      });
    });
    await userEvent.click(screen.getByRole('button', { name: /^خروج$/ }));
    await userEvent.click(screen.getByRole('button', { name: /نعم، أنهِ المغامرة/ }));
    const figures = vi.mocked(onComplete).mock.calls[0]?.[0] as {
      label: string;
      value: string;
    }[];
    expect(figures.find((f) => f.label === 'الكلمات المكتملة')?.value).toBe('1 من 6');
    expect(figures.find((f) => f.label === 'حروف غير صحيحة')?.value).toBe('2');
    expect(figures.find((f) => f.label === 'التلميحات المستخدمة')?.value).toBe('1');
    expect(figures.map((f) => f.label)).toContain('محاولات الالتقاط');
    const controller = engine.controller;
    view.unmount();
    expect(controller?.destroy).toHaveBeenCalledTimes(1);
  });
});
