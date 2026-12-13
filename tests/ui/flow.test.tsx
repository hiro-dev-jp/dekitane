import { act, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../src/ui/App';
import { STORAGE_KEY } from '../../src/storage/storage';
import { STORIES } from '../../src/content/stories';

// speak モジュールは差し替えず、偽の speechSynthesis で実際の呼び出し順を見る
let log: string[];

class FakeUtterance {
  text: string;
  lang = '';
  rate = 1;
  voice: unknown = null;
  constructor(text: string) {
    this.text = text;
  }
}

function seed(totalDone: number, cardIds: string[], days: Record<string, string[]> = {}) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 1,
      name: 'はな',
      totalDone,
      days,
      cards: cardIds.map((id, i) => ({ id, atTotal: (i + 1) * 9 })),
    }),
  );
}

function wait(ms = 500) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function click(name: string | RegExp | ((n: string) => boolean)) {
  fireEvent.click(screen.getByRole('button', { name }));
}

/** 最後に speak された文 */
function lastSpoken(): string | undefined {
  const spoken = log.filter((l) => l.indexOf('speak:') === 0);
  return spoken.length ? spoken[spoken.length - 1].slice(6) : undefined;
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  log = [];
  vi.stubGlobal('speechSynthesis', {
    speak: (u: FakeUtterance) => log.push('speak:' + u.text),
    cancel: () => log.push('cancel'),
    getVoices: () => [],
  });
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test('おはなしの「とじる」は最後に「とじる」と読み上げる（後片付けで消えない）', () => {
  seed(9, ['s01']);
  render(<App />);
  click(/ずかん/);
  wait();
  click((n) => n.indexOf(STORIES[0].title) !== -1);
  wait();
  click('とじる');
  expect(lastSpoken()).toBe('とじる');
  expect(log[log.length - 1]).toBe('speak:とじる');
});

test('できた済みを押すと、ラベルと「とりけす？」を1つの文で読む', () => {
  seed(1, [], { '2099-01-01': [] });
  render(<App />);
  click(/ごはん/);
  wait(1000);
  log.length = 0;
  click(/ごはん/);
  const spoken = log.filter((l) => l.indexOf('speak:') === 0);
  expect(spoken).toEqual(['speak:ごはん とりけす？']);
});

test('はじめて「できた」を押すと「ごはん できた！」と読む', () => {
  seed(0, []);
  render(<App />);
  log.length = 0;
  click(/ごはん/);
  expect(log.filter((l) => l.indexOf('speak:') === 0)).toEqual(['speak:ごはん できた！']);
});

test('咲くときはお祝いの読み上げが最後に残る', () => {
  seed(8, []);
  render(<App />);
  click(/ごはん/);
  expect(lastSpoken()).toBe('さいたよ！');
});

test('ダイアログの「はい」直後の2回目のタップでは、もう一度「できた」にならない', () => {
  seed(0, []);
  render(<App />);
  click(/ごはん/);
  wait(1000);
  click(/ごはん/); // とりけす？ が出る
  wait();
  click('はい'); // 取り消し
  expect(screen.getByText('あと 9 つで さくよ！')).toBeInTheDocument();
  // 同じ場所をすぐもう一度押しても、下のごはんには届かない
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  expect(screen.getByText('あと 9 つで さくよ！')).toBeInTheDocument();
  wait();
  click(/ごはん/);
  expect(screen.getByText('あと 8 つで さくよ！')).toBeInTheDocument();
});

test('とりけす？ が出た直後の「はい」の位置への2回目のタップは無視される', () => {
  seed(0, []);
  render(<App />);
  click(/ごはん/);
  wait(1000);
  click(/ごはん/);
  click('はい'); // すぐ押しても何も起きない
  expect(screen.getByText('とりけす？')).toBeInTheDocument();
  wait();
  click('はい');
  expect(screen.queryByText('とりけす？')).not.toBeInTheDocument();
});

test('ずかんを素早く2回押しても、ホームに戻らない', () => {
  seed(0, []);
  render(<App />);
  click(/ずかん/);
  const back = screen.getByRole('button', { name: 'もどる' });
  fireEvent.click(back);
  expect(screen.getByRole('button', { name: 'もどる' })).toBeInTheDocument();
  wait();
  click('もどる');
  expect(screen.getByText('あと 9 つで さくよ！')).toBeInTheDocument();
});

test('お祝いの「とじる」も、咲いた直後の2回目のタップでは閉じない', () => {
  seed(89, STORIES.map((s) => s.id));
  render(<App />);
  click(/ごはん/);
  fireEvent.click(screen.getByRole('button', { name: 'とじる' }));
  expect(screen.getByText('さいたよ！')).toBeInTheDocument();
  wait();
  click('とじる');
  expect(screen.queryByText('さいたよ！')).not.toBeInTheDocument();
});

test('ずかんの「？」を押すと「まだ」と読み、何も開かない', () => {
  seed(0, []);
  render(<App />);
  click(/ずかん/);
  wait();
  log.length = 0;
  fireEvent.click(screen.getAllByRole('button', { name: 'まだ' })[0]);
  expect(lastSpoken()).toBe('まだ');
  expect(screen.getByRole('button', { name: 'もどる' })).toBeInTheDocument();
});

test('ずかんの枚数は、お話があるカードだけ数える', () => {
  seed(18, ['s01', 'ghost']);
  render(<App />);
  expect(screen.getByText('ずかん 1まい')).toBeInTheDocument();
});

test('ボタンの絵は読み上げ名に入らず、見た目にはある', () => {
  seed(0, []);
  render(<App />);
  const zukan = screen.getByRole('button', { name: 'ずかん 0まい' });
  expect(zukan.textContent).toContain('📚');
});

function flowerKind(): string | null {
  return document.querySelector('.flower-area svg')!.getAttribute('data-kind');
}

test('9回目で咲く → お話 → とじる → えらぶ画面。ひまわりを選ぶと保存される', () => {
  seed(8, []);
  render(<App />);
  click(/ごはん/);
  wait();
  click('おはなし を よむ');
  wait();
  click('とじる');
  expect(screen.getByRole('dialog', { name: 'つぎ は どの はな に する？' })).toBeInTheDocument();
  expect(lastSpoken()).toBe('つぎ は どの はな に する？');
  // 出た直後の2回目のタップでは えらべない
  fireEvent.click(screen.getByRole('button', { name: 'ひまわり' }));
  expect(screen.getByRole('dialog', { name: 'つぎ は どの はな に する？' })).toBeInTheDocument();
  wait();
  click('ひまわり');
  expect(lastSpoken()).toBe('ひまわり');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(flowerKind()).toBe('himawari');
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).flower).toBe('himawari');
});

test('全部あつめたあとに咲いても、お祝いを閉じるとえらぶ画面が出る', () => {
  seed(89, STORIES.map((s) => s.id));
  render(<App />);
  click(/ごはん/);
  wait();
  click('とじる');
  wait();
  expect(screen.getByRole('dialog', { name: 'つぎ は どの はな に する？' })).toBeInTheDocument();
  click('さくら');
  expect(flowerKind()).toBe('sakura');
});

test('ずかんから お話を開いて閉じても、えらぶ画面は出ない', () => {
  seed(9, ['s01']);
  render(<App />);
  click(/ずかん/);
  wait();
  click((n) => n.indexOf(STORIES[0].title) !== -1);
  wait();
  click('とじる');
  wait();
  click('もどる');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
