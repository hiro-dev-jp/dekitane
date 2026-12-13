import { fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../src/ui/App';
import { STORAGE_KEY } from '../../src/storage/storage';
import { STORIES } from '../../src/content/stories';
import { speak, stopSpeaking } from '../../src/speech/speak';
import { StoryView } from '../../src/ui/StoryView';

vi.mock('../../src/speech/speak', () => ({ speak: vi.fn(), stopSpeaking: vi.fn() }));

const ALL_IDS = STORIES.map((s) => s.id);

function seed(totalDone: number, cardIds: string[]) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 1,
      name: 'はな',
      totalDone,
      days: {
        '2020-01-01': ['gohan', 'ofuro', 'neru'],
        '2020-01-02': ['gohan', 'ofuro', 'neru'],
      },
      cards: cardIds.map((id, i) => ({ id, atTotal: (i + 1) * 9 })),
    }),
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.mocked(speak).mockClear();
  vi.mocked(stopSpeaking).mockClear();
});

test('9回目の完了でお祝いが出て、1話目のタイトルが表示される', () => {
  seed(8, []);
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  expect(screen.getByText('さいたよ！')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'おはなし を よむ' }));
  expect(screen.getByText(STORIES[0].title)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'とじる' }));
  expect(screen.getByText('ずかん 1まい')).toBeInTheDocument();
});

test('10話すべて持っている状態で咲くと「ぜんぶ あつめたね」が出て落ちない', () => {
  seed(89, ALL_IDS);
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  expect(screen.getByText('ぜんぶ あつめたね！ ずかんで よみかえせるよ')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'おはなし を よむ' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'とじる' }));
  expect(screen.getByText('ずかん 10まい')).toBeInTheDocument();
});

test('ずかんに持っている話はタイトル、持っていない枠は「？」', () => {
  seed(18, ['s01', 's02']);
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /ずかん/ }));
  expect(screen.getByText(STORIES[0].title)).toBeInTheDocument();
  expect(screen.getByText(STORIES[1].title)).toBeInTheDocument();
  expect(screen.getAllByText('？')).toHaveLength(8);
  expect(screen.getAllByRole('button')).toHaveLength(3); // 2話 + もどる
  fireEvent.click(screen.getByRole('button', { name: 'もどる' }));
  expect(screen.getByText('ずかん 2まい')).toBeInTheDocument();
});

test('ずかんから開いた話で「きく」を押すと speak が呼ばれ、とじるでずかんに戻る', () => {
  seed(9, ['s01']);
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /ずかん/ }));
  fireEvent.click(screen.getByRole('button', { name: (n) => n.indexOf(STORIES[0].title) !== -1 }));
  fireEvent.click(screen.getByRole('button', { name: 'きく' }));
  expect(speak).toHaveBeenCalledWith(
    STORIES[0].body + ' ' + STORIES[0].question,
    STORIES[0].audio,
  );
  fireEvent.click(screen.getByRole('button', { name: 'とじる' }));
  expect(screen.getByRole('button', { name: 'もどる' })).toBeInTheDocument();
});

test('とじる は読み上げを止めて閉じ、「とじる」と読む。外れると止める', () => {
  const onClose = vi.fn();
  const { unmount } = render(<StoryView story={STORIES[0]} onClose={onClose} />);
  fireEvent.click(screen.getByRole('button', { name: 'とじる' }));
  expect(stopSpeaking).toHaveBeenCalled();
  expect(onClose).toHaveBeenCalled();
  expect(speak).toHaveBeenCalledWith('とじる');
  vi.mocked(stopSpeaking).mockClear();
  unmount();
  expect(stopSpeaking).toHaveBeenCalled();
});
