import { act, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../src/ui/App';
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
