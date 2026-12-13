import { act, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../src/ui/App';
import { Lotus } from '../../src/ui/Lotus';
import { STORAGE_KEY } from '../../src/storage/storage';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function startGame(name = 'はな') {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: /はじめる/ }));
}

function pass() {
  act(() => {
    vi.advanceTimersByTime(1000);
  });
}

test('保存データが無ければ名前入力が出て、入れると Home になる', () => {
  render(<App />);
  const start = screen.getByRole('button', { name: /はじめる/ });
  expect(start).toBeDisabled();
  startGame();
  expect(screen.getByText('あと 9 つで さくよ！')).toBeInTheDocument();
  expect(screen.getByText('ずかん 0まい')).toBeInTheDocument();
});

test('保存データが壊れていても名前入力が出る（落ちない）', () => {
  localStorage.setItem(STORAGE_KEY, '{こわれた');
  render(<App />);
  expect(screen.getByRole('textbox')).toBeInTheDocument();
});

test('ごはんを押すと ✅ になり「あと 8 つで さくよ！」', () => {
  render(<App />);
  startGame();
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  expect(screen.getByRole('button', { name: /ごはん/ })).toHaveTextContent('✅');
  expect(screen.getByText('あと 8 つで さくよ！')).toBeInTheDocument();
});

test('ごはんを素早く2回押しても「あと 8 つ」のまま', () => {
  render(<App />);
  startGame();
  const b = screen.getByRole('button', { name: /ごはん/ });
  fireEvent.click(b);
  fireEvent.click(b);
  expect(screen.getByText('あと 8 つで さくよ！')).toBeInTheDocument();
  expect(screen.queryByText('とりけす？')).not.toBeInTheDocument();
});

test('完了済みを押して「はい」で取り消すと「あと 9 つ」に戻る', () => {
  render(<App />);
  startGame();
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  pass();
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  expect(screen.getByText('とりけす？')).toBeInTheDocument();
  pass();
  fireEvent.click(screen.getByRole('button', { name: 'はい' }));
  expect(screen.getByText('あと 9 つで さくよ！')).toBeInTheDocument();
  expect(screen.queryByText('とりけす？')).not.toBeInTheDocument();
});

test('再読み込み（再マウント）しても状態が残る', () => {
  const first = render(<App />);
  startGame();
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  first.unmount();
  render(<App />);
  expect(screen.getByText('あと 8 つで さくよ！')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /ごはん/ })).toHaveTextContent('✅');
});

test('ごはん→おふろ→ごはんと続けて押しても、取り消しの確認は出ない', () => {
  render(<App />);
  startGame();
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  fireEvent.click(screen.getByRole('button', { name: /おふろ/ }));
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  expect(screen.queryByText('とりけす？')).not.toBeInTheDocument();
  expect(screen.getByText('あと 7 つで さくよ！')).toBeInTheDocument();
});

test('午前3時をまたいで戻ってきたら ✅ が消える', () => {
  vi.setSystemTime(new Date(2026, 11, 13, 10, 0));
  render(<App />);
  startGame();
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  expect(screen.getByRole('button', { name: /ごはん/ })).toHaveTextContent('✅');
  act(() => {
    vi.setSystemTime(new Date(2026, 11, 14, 4, 0));
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(screen.getByRole('button', { name: /ごはん/ })).not.toHaveTextContent('✅');
});

test('蓮の絵の名前は め / は / つぼみ / はな', () => {
  const label = (g: number, b: boolean) => {
    const { unmount } = render(<Lotus growth={g} blooming={b} />);
    const l = screen.getByRole('img').getAttribute('aria-label');
    unmount();
    return l;
  };
  expect([label(0, false), label(3, false), label(6, false), label(8, true)]).toEqual([
    'め',
    'は',
    'つぼみ',
    'はな',
  ]);
});
