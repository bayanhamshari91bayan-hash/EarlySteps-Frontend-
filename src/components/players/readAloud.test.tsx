import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { questionSpeech } from './questionSpeech';
import { ReadAloudButton } from './ReadAloudButton';

class FakeUtterance {
  text: string;
  voice: unknown = null;
  lang = '';
  rate = 1;
  volume = 1;
  constructor(text: string) {
    this.text = text;
  }
}

function installSpeech(voices: { lang: string; localService: boolean }[]) {
  const speak = vi.fn();
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    value: { getVoices: () => voices, speak, cancel: vi.fn() },
  });
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  return speak;
}

afterEach(() => {
  Reflect.deleteProperty(window, 'speechSynthesis');
  vi.unstubAllGlobals();
});

describe('questionSpeech', () => {
  it('reads the question, then the written choices, skipping picture-only ones', () => {
    expect(questionSpeech('ما الحرف الأول؟', ['ب', null, ' ت '])).toBe(
      'ما الحرف الأول؟. الخيارات: ب، ت',
    );
    expect(questionSpeech('اختر الصورة', [null, ''])).toBe('اختر الصورة');
  });
});

describe('ReadAloudButton (client request 2026-12-12)', () => {
  it('reads the text with the Arabic device voice', async () => {
    const speak = installSpeech([{ lang: 'ar-SA', localService: true }]);
    render(<ReadAloudButton text="ما الحرف الأول؟" />);

    await userEvent.click(screen.getByRole('button', { name: 'اقرأ السؤال' }));
    expect(speak).toHaveBeenCalledTimes(1);
    expect((speak.mock.calls[0]?.[0] as FakeUtterance).text).toBe('ما الحرف الأول؟');
  });

  it('says so when the device has no Arabic voice', async () => {
    installSpeech([{ lang: 'en-US', localService: true }]);
    render(<ReadAloudButton text="سؤال" />);

    await userEvent.click(screen.getByRole('button', { name: 'اقرأ السؤال' }));
    expect(screen.getByRole('status')).toHaveTextContent('لا يتوفر صوت عربي');
  });

  it('is hidden where the browser has no speech synthesis', () => {
    render(<ReadAloudButton text="سؤال" />);
    expect(screen.queryByRole('button', { name: 'اقرأ السؤال' })).not.toBeInTheDocument();
  });
});
