import { act, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../src/ui/App';
import { STORAGE_KEY } from '../../src/storage/storage';
import { ALL_STORIES, STORIES } from '../../src/content/stories';
import { speak, stopSpeaking } from '../../src/speech/speak';
import { StoryView, storySpeechText } from '../../src/ui/StoryView';

vi.mock('../../src/speech/speak', () => ({ speak: vi.fn(), stopSpeaking: vi.fn() }));

function seed(totalDone: number, cardIds: string[]) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 1,
      name: 'はな',
      totalDone,
      days: {
        '2020-01-01': ['gohan', 'ofuro'],
        '2020-01-02': ['gohan', 'ofuro'],
      },
      cards: cardIds.map((id, i) => ({ id, atTotal: (i + 1) * 9 })),
    }),
  );
}

// 画面が変わった直後のタップは無視されるので、操作の間に時間を進める
function wait() {
  act(() => {
    vi.advanceTimersByTime(500);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  vi.mocked(speak).mockClear();
  vi.mocked(stopSpeaking).mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

test('ずかんに持っている話はタイトル、持っていない枠は「？」', () => {
  seed(18, [STORIES[0].id, STORIES[1].id]);
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /ずかん/ }));
  expect(screen.getByText(STORIES[0].title)).toBeInTheDocument();
  expect(screen.getByText(STORIES[1].title)).toBeInTheDocument();
  expect(screen.getAllByText('？')).toHaveLength(STORIES.length - 2);
  expect(screen.getAllByRole("button")).toHaveLength(ALL_STORIES.length + 2); // 2話 + 「？」「★」 + もどる + おうちの方
  wait();
  fireEvent.click(screen.getByRole('button', { name: 'もどる' }));
  expect(screen.getByText('ずかん 2まい')).toBeInTheDocument();
});

test('ずかんから開いた話で「きく」を押すと speak が呼ばれ、とじるでずかんに戻る', () => {
  seed(9, [STORIES[0].id]);
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /ずかん/ }));
  wait();
  fireEvent.click(screen.getByRole('button', { name: (n) => n.indexOf(STORIES[0].title) !== -1 }));
  wait();
  fireEvent.click(screen.getByRole('button', { name: 'きく' }));
  expect(speak).toHaveBeenCalledWith(storySpeechText(STORIES[0]), STORIES[0].audio);
  wait();
  fireEvent.click(screen.getByRole('button', { name: 'とじる' }));
  expect(screen.getByRole('button', { name: 'もどる' })).toBeInTheDocument();
});

test('とじる は「とじる」と読んで閉じる。閉じる以外で外れると読み上げを止める', () => {
  const onClose = vi.fn();
  const closed = render(<StoryView story={STORIES[0]} onClose={onClose} />);
  fireEvent.click(screen.getByRole('button', { name: 'とじる' }));
  expect(onClose).toHaveBeenCalled();
  expect(speak).toHaveBeenCalledWith('とじる');
  vi.mocked(stopSpeaking).mockClear();
  closed.unmount();
  expect(stopSpeaking).not.toHaveBeenCalled(); // 「とじる」を止めない

  const other = render(<StoryView story={STORIES[0]} onClose={onClose} />);
  other.unmount();
  expect(stopSpeaking).toHaveBeenCalled();
});
