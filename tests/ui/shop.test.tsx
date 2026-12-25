import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { App } from '../../src/ui/App';
import { STORAGE_KEY } from '../../src/storage/storage';
import { TASKS } from '../../src/domain/game';

function seed(extra: Record<string, unknown> = {}) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ version: 1, name: 'はな', flower: 'sakura', totalDone: 0, days: {}, cards: [], ...extra }),
  );
}
const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!);
function wait(ms = 1000) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}
function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
  wait();
}
const points = () => [screen.getByTestId('usable').textContent, screen.getByTestId('pending').textContent];
function answerParent() {
  const m = /(\d+) × (\d+)/.exec(screen.getByTestId('problem').textContent || '')!;
  for (const d of String(Number(m[1]) * Number(m[2]))) fireEvent.click(screen.getByRole('button', { name: d }));
  click('OK');
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 26, 12));
  localStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
});

test('押すと「もうすぐ」が増え、おうちの人の確認で「つかえる」に移る', () => {
  seed({ days: { '2026-12-26': TASKS.slice(1, 9) } });
  render(<App />);
  expect(points()).toEqual(['30', '8']);
  click(/ごはん/);
  expect(points()).toEqual(['30', '9']);
  click(/すなお/);
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'おうちのひと に みせる' }));
  wait();
  answerParent();
  click('めくる');
  expect(screen.getByText('⭐ 15ポイント つかえるよ！')).toBeInTheDocument();
  click('よむ');
  click('とじる');
  expect(points()).toEqual(['45', '0']);
});

test('いちごを買うと お弁当箱に入り、読みなおしても残る。いいえ では買わない', () => {
  seed();
  const { unmount } = render(<App />);
  click('おみせ');
  click(/いちご/);
  click('いいえ');
  expect(points()[0]).toBe('30');
  click(/いちご/);
  const yes = screen.getByRole('button', { name: 'はい' });
  fireEvent.click(yes);
  fireEvent.click(yes); // 続けて押しても1回だけ
  wait();
  expect(screen.getByText('おべんとうばこ に はいったよ！')).toBeInTheDocument();
  expect(saved().shop).toEqual({ spent: 3, box: ['ichigo'], bentos: 0, toys: [] });
  click('とじる');
  expect(points()[0]).toBe('27');
  unmount();
  render(<App />);
  click('おへや');
  expect(screen.getByText('あと 5こ で できあがり')).toBeInTheDocument();
});

test('足りない品物は「あと」を出し、予定ポイントがあっても買えない', () => {
  seed({ days: { '2026-12-26': TASKS } });
  render(<App />);
  expect(points()).toEqual(['30', '10']);
  click('おみせ');
  expect(screen.getByRole('button', { name: /でんしゃ/ })).toHaveTextContent('あと 10');
  click(/でんしゃ/);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(saved().shop).toBeUndefined();
});

test('お弁当箱がいっぱいなら買えず、いただきます で空になる', () => {
  seed({ shop: { spent: 18, box: ['ichigo', 'ichigo', 'banana', 'banana', 'broccoli', 'broccoli'], bentos: 0, toys: [] } });
  render(<App />);
  click('おみせ');
  click(/いちご/);
  expect(screen.getByRole('dialog', { name: 'いっぱい' })).toBeInTheDocument();
  click('みにいく');
  click('いただきます！');
  expect(screen.getByText('🍱 1こ たべたよ')).toBeInTheDocument();
  expect(saved().shop).toMatchObject({ box: [], bentos: 1, spent: 18 });
});

test('乗りものを買って、場所を移し、しまって、また出せる', () => {
  seed();
  render(<App />);
  click('おみせ');
  click(/ミニカー/);
  click('はい');
  click('とじる');
  expect(screen.getByRole('button', { name: /ミニカー/ })).toHaveTextContent('もってるよ');
  click('おへや');
  click('1ばん ミニカー');
  click('8ばん');
  expect(screen.getByRole('button', { name: '8ばん ミニカー' })).toBeInTheDocument();
  click('8ばん ミニカー');
  click('しまう');
  expect(saved().shop.toys).toEqual([{ id: 'minicar', place: null }]);
  click('しまってある ミニカー');
  click('3ばん');
  expect(saved().shop.toys).toEqual([{ id: 'minicar', place: 2 }]);
});

test('アプリを開いたまま3時を過ぎると、戻ったときに予定が「つかえる」に移っている', () => {
  seed({ days: { '2026-12-26': TASKS.slice(0, 7) } });
  render(<App />);
  expect(points()).toEqual(['30', '7']);
  vi.setSystemTime(new Date(2026, 11, 27, 3, 1));
  act(() => {
    window.dispatchEvent(new Event('focus'));
  });
  expect(points()).toEqual(['37', '0']);
});

function fix(day: string) {
  click(/ずかん/);
  click('おうちの方');
  answerParent();
  click(day);
  click('ぜんぶ えらぶ');
  click('ほぞん');
}

test('記録なおし：24日はポイントが付かず、25日は足りなかった分だけ付く', () => {
  seed({ days: { '2026-12-25': TASKS.slice(0, 7) } });
  render(<App />);
  expect(points()[0]).toBe('37');
  fix('12月24日（まだ）');
  expect(screen.getByRole('status')).not.toHaveTextContent('ポイント');
  fireEvent.click(within(document.body).getByRole('button', { name: '12月25日（とちゅう）' }));
  wait();
  click('ぜんぶ えらぶ');
  click('ほぞん');
  expect(screen.getByRole('status')).toHaveTextContent('つかえる ポイントが 8 ふえました。');
});
