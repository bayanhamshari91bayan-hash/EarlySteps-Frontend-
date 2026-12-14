import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

import { LearningMaze } from './learning-maze/LearningMaze';
import { MemoryPairs } from './memory-pairs/MemoryPairs';
import { RealGameSession } from './RealGameSession';
import {
  difficultyForAge,
  isRetiredRealGame,
  REAL_GAME_LIST,
  REAL_GAMES,
  resolveRealGame,
} from './registry';
import { SequenceTrain } from './sequence-train/SequenceTrain';
import { SortAndMatch } from './sort-and-match/SortAndMatch';
import { TargetCatch } from './target-catch/TargetCatch';
import {
  CATCH_LEVELS,
  MAZE_LEVELS,
  MEMORY_PAIRS_LEVELS,
  SEQUENCE_LEVELS,
  numberWord,
  SORT_LEVELS,
} from './content';
import { numberChoices } from './numberChoices';
import { NumberStars } from './number-stars/NumberStars';
import { RobotCharge } from './robot-charge/RobotCharge';
import { SticksAddition } from './sticks-addition/SticksAddition';
import { DIFFICULTIES } from './types';
import { RoundLogContext, type RecordRound } from '@/components/games/shared/roundLog';

/** Deterministic shuffles; with 0 every «اصطد الهدف» balloon is a target. */
const fixed = () => 0;

const cat = { emoji: '🐱', label: 'قطة' };
const fish = { emoji: '🐟', label: 'سمكة' };

describe('real games — registry', () => {
  it('lists exactly the five real games in order', () => {
    expect(REAL_GAME_LIST.map((game) => game.slug)).toEqual([
      'memory-pairs',
      'sort-and-match',
      'target-catch',
      'sequence-train',
      'learning-maze',
    ]);
    for (const game of REAL_GAME_LIST) {
      expect(game.name).not.toBe('');
      expect(game.skill).not.toBe('');
      expect(game.instruction).not.toBe('');
    }
  });

  it('resolves a slug exactly or with a suffix, and nothing else', () => {
    expect(resolveRealGame('memory-pairs')?.name).toBe('لعبة الذاكرة');
    expect(resolveRealGame('learning-maze-2')?.name).toBe('متاهة التعلم');
    expect(resolveRealGame('memory-pairsx')).toBeNull();
    expect(resolveRealGame('letter-hunt')).toBeNull();
    expect(resolveRealGame(null)).toBeNull();
  });

  it('marks the games no longer offered, also with a suffix (2026-12-12)', () => {
    expect(isRetiredRealGame('memory-pairs')).toBe(true);
    expect(isRetiredRealGame('sort-and-match-2')).toBe(true);
    expect(isRetiredRealGame('target-catch')).toBe(false);
    expect(isRetiredRealGame('memory-game')).toBe(false);
    expect(isRetiredRealGame(null)).toBe(false);
  });

  it.each([
    [2, 'easy'],
    [4, 'easy'],
    [5, 'medium'],
    [7, 'medium'],
    [8, 'hard'],
    [10, 'hard'],
    [null, 'easy'],
  ] as const)('picks the default difficulty for age %s → %s', (age, difficulty) => {
    expect(difficultyForAge(age)).toBe(difficulty);
  });

  it('has content for every game and difficulty', () => {
    for (const difficulty of DIFFICULTIES) {
      expect(MEMORY_PAIRS_LEVELS[difficulty].pairs.length).toBeGreaterThan(0);
      expect(SORT_LEVELS[difficulty].items.length).toBeGreaterThan(0);
      expect(CATCH_LEVELS[difficulty].goal).toBeGreaterThan(0);
      expect(SEQUENCE_LEVELS[difficulty].stages.length).toBeGreaterThan(0);
      expect(MAZE_LEVELS[difficulty].targets[MAZE_LEVELS[difficulty].correct]).toBeDefined();
    }
  });
});

describe('real games — engines', () => {
  it('memory pairs: flips cards and finishes when every pair is found', async () => {
    const onComplete = vi.fn();
    render(
      <MemoryPairs
        level={{ pairs: [{ id: 'p', a: cat, b: cat }] }}
        onComplete={onComplete}
        random={fixed}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'بطاقة 1 مقلوبة' }));
    expect(screen.getByRole('button', { name: 'قطة' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'بطاقة 2 مقلوبة' }));
    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
    expect(screen.getAllByRole('button', { name: 'قطة — زوج مكتشف' })).toHaveLength(2);
  });

  it('sort and match: tap a picture, then its group; a wrong group only bounces it back', async () => {
    const onComplete = vi.fn();
    render(
      <SortAndMatch
        level={{
          zones: [
            { id: 'farm', label: 'المزرعة', emoji: '🏡' },
            { id: 'sea', label: 'البحر', emoji: '🌊' },
          ],
          items: [{ id: 'fish', visual: fish, zoneId: 'sea' }],
        }}
        onComplete={onComplete}
        random={fixed}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'سمكة' }));
    expect(screen.getByRole('button', { name: 'سمكة' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: /^المزرعة/ }));
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'سمكة' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'سمكة' }));
    await userEvent.click(screen.getByRole('button', { name: /^البحر/ }));
    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledWith([
        { label: 'العناصر الصحيحة', value: '1 من 1' },
        { label: 'المحاولات الخاطئة', value: '1' },
      ]);
    });
  });

  it('target catch: tapping targets fills the goal, a distractor only wiggles', async () => {
    const onComplete = vi.fn();
    let flip = true;
    // Alternate target / distractor balloons.
    const alternate = () => {
      flip = !flip;
      return flip ? 0.9 : 0;
    };
    render(
      <TargetCatch
        level={{
          prompt: 'المس القطط',
          targets: [cat],
          distractors: [fish],
          goal: 2,
          balloons: 3,
          floatSeconds: 8,
        }}
        onComplete={onComplete}
        random={alternate}
      />,
    );
    const field = screen.getByRole('list', { name: 'منطقة اللعب' });
    const distractor = within(field).queryAllByRole('button', { name: 'بالون: سمكة' })[0];
    if (distractor) {
      await userEvent.click(distractor);
      expect(screen.getByRole('status')).toHaveTextContent('هذا سمكة، ابحث عن الهدف.');
    }
    for (let caught = 0; caught < 2; caught += 1) {
      const target = within(field).getAllByRole('button', { name: 'بالون: قطة' })[0];
      if (!target) throw new Error('a target balloon is always kept in the air');
      await userEvent.click(target);
    }
    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByRole('progressbar', { name: 'الأهداف التي جمعتها' })).toHaveAttribute(
      'aria-valuenow',
      '2',
    );
  });

  it('sequence train: places cards in order, supports undo / reset and finishes', async () => {
    const onComplete = vi.fn();
    render(
      <SequenceTrain
        level={{ stages: [{ prompt: 'رتّب من الصغير إلى الكبير', items: [fish, cat] }] }}
        onComplete={onComplete}
        random={fixed}
      />,
    );
    const cards = screen.getByRole('list', { name: 'البطاقات' });
    // Wrong order first: a gentle message, nothing finishes.
    await userEvent.click(within(cards).getByRole('button', { name: 'قطة' }));
    await userEvent.click(screen.getByRole('button', { name: 'تراجع' }));
    expect(within(cards).getByRole('button', { name: 'قطة' })).toBeInTheDocument();
    await userEvent.click(within(cards).getByRole('button', { name: 'قطة' }));
    await userEvent.click(within(cards).getByRole('button', { name: 'سمكة' }));
    expect(screen.getByRole('status')).toHaveTextContent('الترتيب غير صحيح بعد');
    await userEvent.click(screen.getByRole('button', { name: 'إعادة' }));
    await userEvent.click(within(cards).getByRole('button', { name: 'سمكة' }));
    await userEvent.click(within(cards).getByRole('button', { name: 'قطة' }));
    expect(screen.getByRole('status')).toHaveTextContent('أحسنت! القطار مرتّب بشكل صحيح.');
    await userEvent.click(screen.getByRole('button', { name: 'إنهاء اللعبة' }));
    expect(onComplete).toHaveBeenCalledWith([
      { label: 'المراحل المكتملة', value: '1 من 1' },
      { label: 'محاولات الترتيب الخاطئة', value: '1' },
    ]);
  });

  it('learning maze: walls block, arrow buttons and keyboard move, the right target finishes', async () => {
    const onComplete = vi.fn();
    render(
      <LearningMaze
        level={{
          prompt: 'أوصل السلحفاة إلى القطة',
          grid: ['S#', '.B', 'A.'],
          targets: { A: cat, B: fish },
          correct: 'A',
        }}
        onComplete={onComplete}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'يمين' }));
    expect(screen.getByRole('status')).toHaveTextContent('هنا جدار، جرّب اتجاهاً آخر.');
    await userEvent.click(screen.getByRole('button', { name: 'أسفل' }));
    await userEvent.click(screen.getByRole('button', { name: 'يمين' }));
    expect(screen.getByRole('status')).toHaveTextContent('هذا سمكة، ابحث عن قطة.');
    expect(onComplete).not.toHaveBeenCalled();
    const board = screen.getByRole('grid', { name: 'المتاهة — استخدم الأسهم للتحرّك' });
    fireEvent.keyDown(board, { key: 'ArrowLeft' });
    fireEvent.keyDown(board, { key: 'ArrowDown' });
    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledWith([
        { label: 'الهدف', value: 'تم الوصول إلى قطة' },
        { label: 'عدد الخطوات', value: '4' },
      ]);
    });
  });
});

describe('real games — session (start screen, end screen, replay)', () => {
  function renderSession() {
    return render(
      <MemoryRouter>
        <RealGameSession
          game={REAL_GAMES['target-catch']}
          difficulty="easy"
          exitTo="/parent/children/c-1"
          random={fixed}
        />
      </MemoryRouter>,
    );
  }

  it('shows a start screen with the game and its instruction — no level picker', () => {
    renderSession();
    expect(screen.getByRole('heading', { name: 'اصطد الهدف' })).toBeInTheDocument();
    expect(screen.getByText(REAL_GAMES['target-catch'].instruction)).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'مستوى الصعوبة' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^(سهل|متوسط|صعب)$/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ابدأ اللعب' })).toBeInTheDocument();
  });

  it('ends with a real session summary and is always replayable — no stars or coins', async () => {
    renderSession();
    await userEvent.click(screen.getByRole('button', { name: 'ابدأ اللعب' }));
    const goal = CATCH_LEVELS.easy.goal;
    for (let caught = 0; caught < goal; caught += 1) {
      const balloon = screen.getAllByRole('button', { name: /^بالون:/ })[0];
      if (!balloon) throw new Error('no balloon');
      await userEvent.click(balloon);
    }

    expect(await screen.findByRole('heading', { name: 'أحسنت!' })).toBeInTheDocument();
    expect(screen.getByText('أنهيت اللعبة بنجاح')).toBeInTheDocument();
    const summary = screen.getByLabelText('ملخص اللعب');
    expect(summary).toHaveTextContent(`${goal.toString()} من ${goal.toString()}`);
    expect(screen.queryByText(/نجوم|نجمة|عملات|⭐/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'العودة للخطة' })).toHaveAttribute(
      'href',
      '/parent/children/c-1',
    );
    // Replay starts a fresh round right away (no submission involved).
    await userEvent.click(screen.getByRole('button', { name: 'العب مرة أخرى' }));
    expect(screen.getByRole('progressbar', { name: 'الأهداف التي جمعتها' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
  });
});

it('lets children pause and resume balloon movement without changing progress', async () => {
  const complete = vi.fn();
  render(<TargetCatch level={CATCH_LEVELS.easy} onComplete={complete} random={fixed} />);
  const field = screen.getByLabelText('منطقة اللعب');
  await userEvent.click(screen.getByRole('button', { name: 'ثبّت البالونات' }));
  expect(field).toHaveAttribute('data-paused', 'true');
  await userEvent.click(screen.getByRole('button', { name: 'حرّك البالونات' }));
  expect(field).toHaveAttribute('data-paused', 'false');
  expect(complete).not.toHaveBeenCalled();
});

describe('real games — number games', () => {
  it('number choices: distinct, never negative, always include the answer', () => {
    for (const answer of [0, 1, 7, 15]) {
      const values = numberChoices(answer, 4, fixed);
      expect(values).toHaveLength(4);
      expect(new Set(values).size).toBe(4);
      expect(values).toContain(answer);
      expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
    }
    expect(numberWord(13)).toBe('ثلاثة عشر');
  });

  it('number stars: one attempt per number, every pick is recorded, then it finishes', async () => {
    const onComplete = vi.fn();
    const record = vi.fn<RecordRound>();
    render(
      <RoundLogContext.Provider value={record}>
        <NumberStars
          level={{
            rounds: [
              { target: 13, others: [12, 16] },
              { target: 5, others: [4] },
            ],
          }}
          onComplete={onComplete}
          random={fixed}
        />
      </RoundLogContext.Provider>,
    );
    expect(screen.getByText('ثلاثة عشر')).toBeInTheDocument();
    // A wrong star is recorded and the game moves straight on (no retry).
    await userEvent.click(screen.getByRole('button', { name: 'نجمة: 16' }));
    expect(screen.getByText('خمسة')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'نجمة: 5' }));
    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
    expect(record.mock.calls.map((call) => call[0])).toEqual([
      {
        prompt: 'اجمع النجمة التي عليها الرقم: ثلاثة عشر',
        childAnswer: '16',
        correctAnswer: '13',
        isCorrect: false,
        attempts: 1,
      },
      {
        prompt: 'اجمع النجمة التي عليها الرقم: خمسة',
        childAnswer: '5',
        correctAnswer: '5',
        isCorrect: true,
        attempts: 1,
      },
    ]);
    expect(onComplete.mock.calls[0]?.[0]).toEqual([{ label: 'الإجابات الصحيحة', value: '1 من 2' }]);
  });

  it('sticks addition: build with sticks, merge, one count per problem is recorded', async () => {
    const onComplete = vi.fn();
    const record = vi.fn<RecordRound>();
    render(
      <RoundLogContext.Provider value={record}>
        <SticksAddition
          level={{
            problems: [
              { a: 2, b: 1 },
              { a: 1, b: 1 },
            ],
            sticks: 5,
          }}
          onComplete={onComplete}
          random={fixed}
        />
      </RoundLogContext.Provider>,
    );
    const zone = (name: RegExp) => screen.getByRole('button', { name });
    // Tap a stick in the box, then a zone (three times for the first number: one too many).
    for (let count = 0; count < 3; count += 1) {
      const stick = screen.getAllByRole('button', { name: 'عود في الصندوق' })[0];
      if (!stick) throw new Error('no stick left');
      await userEvent.click(stick);
      await userEvent.click(zone(/^العدد الأول/));
    }
    // Tapping a stick inside a zone returns it to the box.
    const extra = screen.getAllByRole('button', { name: 'عود في العدد الأول' })[0];
    if (!extra) throw new Error('no stick in the first number');
    await userEvent.click(extra);
    expect(screen.getAllByRole('button', { name: 'عود في الصندوق' })).toHaveLength(3);
    zone(/^العدد الثاني/).focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'دمج' }));
    const answers = () => screen.getByRole('group', { name: 'كم عوداً صار المجموع؟' });
    // A wrong count is recorded and the next problem starts with an empty board.
    await userEvent.click(within(answers()).getByRole('button', { name: '2' }));
    expect(screen.getAllByRole('button', { name: 'عود في الصندوق' })).toHaveLength(5);
    // A wrong build is not blocked: merging is always allowed and the result is recorded.
    const stick = screen.getAllByRole('button', { name: 'عود في الصندوق' })[0];
    if (!stick) throw new Error('no stick left');
    await userEvent.click(stick);
    await userEvent.click(zone(/^العدد الأول/));
    await userEvent.click(screen.getByRole('button', { name: 'دمج' }));
    await userEvent.click(within(answers()).getByRole('button', { name: '2' }));
    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
    expect(record.mock.calls.map((call) => call[0])).toEqual([
      {
        prompt: 'كوّن بالعيدان: 2 + 1',
        childAnswer: 'العيدان: 2 + 1، المجموع: 2',
        correctAnswer: 'العيدان: 2 + 1، المجموع: 3',
        isCorrect: false,
        attempts: 1,
      },
      {
        prompt: 'كوّن بالعيدان: 1 + 1',
        childAnswer: 'العيدان: 1 + 0، المجموع: 2',
        correctAnswer: 'العيدان: 1 + 1، المجموع: 2',
        isCorrect: false,
        attempts: 1,
      },
    ]);
    expect(onComplete.mock.calls[0]?.[0]).toEqual([{ label: 'الإجابات الصحيحة', value: '0 من 2' }]);
  });

  it('robot charge: one answer per question, right answers charge the battery', async () => {
    const onComplete = vi.fn();
    const record = vi.fn<RecordRound>();
    render(
      <RoundLogContext.Provider value={record}>
        <RobotCharge
          level={{
            problems: [
              { a: 16, b: 8 },
              { a: 5, b: 2 },
            ],
            choices: 3,
          }}
          onComplete={onComplete}
          random={fixed}
        />
      </RoundLogContext.Provider>,
    );
    const battery = screen.getByRole('progressbar', { name: 'شحن البطارية' });
    expect(battery).toHaveAttribute('aria-valuenow', '0');
    const answers = () => screen.getByRole('group', { name: 'اختر الناتج' });
    await userEvent.click(within(answers()).getByRole('button', { name: '9' }));
    // No retry: the next question is shown and the battery did not charge.
    expect(screen.getByText(/5 − 2/)).toBeInTheDocument();
    expect(battery).toHaveAttribute('aria-valuenow', '0');
    await userEvent.click(within(answers()).getByRole('button', { name: '3' }));
    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
    expect(battery).toHaveAttribute('aria-valuenow', '1');
    expect(record.mock.calls.map((call) => call[0])).toEqual([
      {
        prompt: 'ما ناتج 16 − 8؟',
        childAnswer: '9',
        correctAnswer: '8',
        isCorrect: false,
        attempts: 1,
      },
      {
        prompt: 'ما ناتج 5 − 2؟',
        childAnswer: '3',
        correctAnswer: '3',
        isCorrect: true,
        attempts: 1,
      },
    ]);
    expect(onComplete.mock.calls[0]?.[0]).toEqual([{ label: 'الإجابات الصحيحة', value: '1 من 2' }]);
  });
});
