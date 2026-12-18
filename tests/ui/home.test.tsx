import { act, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../src/ui/App';
import { Flower, MAX_STEP, flowerStep } from '../../src/ui/Flower';
import { FLOWERS, type FlowerId } from '../../src/domain/game';
import { STORAGE_KEY } from '../../src/storage/storage';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function startGame(name = 'はな', flower = 'さくら') {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: /はじめる/ }));
  act(() => {
    vi.advanceTimersByTime(500);
  });
  fireEvent.click(screen.getByRole('button', { name: flower }));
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
  expect(screen.getByText('あと 10 つで さくよ！')).toBeInTheDocument();
  expect(screen.getByText('ずかん 0まい')).toBeInTheDocument();
});

test('保存データが壊れていても名前入力が出る（落ちない）', () => {
  localStorage.setItem(STORAGE_KEY, '{こわれた');
  render(<App />);
  expect(screen.getByRole('textbox')).toBeInTheDocument();
});

test('ごはんを押すと ✅ になり「あと 9 つで さくよ！」', () => {
  render(<App />);
  startGame();
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  expect(screen.getByRole('button', { name: /ごはん/ })).toHaveTextContent('✅');
  expect(screen.getByText('あと 9 つで さくよ！')).toBeInTheDocument();
});

test('ごはんを素早く2回押しても「あと 9 つ」のまま', () => {
  render(<App />);
  startGame();
  const b = screen.getByRole('button', { name: /ごはん/ });
  fireEvent.click(b);
  fireEvent.click(b);
  expect(screen.getByText('あと 9 つで さくよ！')).toBeInTheDocument();
  expect(screen.queryByText('とりけす？')).not.toBeInTheDocument();
});

test('完了済みを押して「はい」で取り消すと「あと 10 つ」に戻る', () => {
  render(<App />);
  startGame();
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  pass();
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  expect(screen.getByText('とりけす？')).toBeInTheDocument();
  pass();
  fireEvent.click(screen.getByRole('button', { name: 'はい' }));
  expect(screen.getByText('あと 10 つで さくよ！')).toBeInTheDocument();
  expect(screen.queryByText('とりけす？')).not.toBeInTheDocument();
});

test('再読み込み（再マウント）しても状態が残る', () => {
  const first = render(<App />);
  startGame();
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  first.unmount();
  render(<App />);
  expect(screen.getByText('あと 9 つで さくよ！')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /ごはん/ })).toHaveTextContent('✅');
});

test('ごはん→おふろ→ごはんと続けて押しても、取り消しの確認は出ない', () => {
  render(<App />);
  startGame();
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  fireEvent.click(screen.getByRole('button', { name: /おふろ/ }));
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  expect(screen.queryByText('とりけす？')).not.toBeInTheDocument();
  expect(screen.getByText('あと 8 つで さくよ！')).toBeInTheDocument();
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

test('はなの絵の名前は め / は / つぼみ / はな（どちらの花でも）', () => {
  const label = (k: FlowerId, g: number, b: boolean) => {
    const { unmount } = render(<Flower kind={k} growth={g} total={10} blooming={b} />);
    const img = screen.getByRole('img');
    const l = img.getAttribute('aria-label');
    expect(img.getAttribute('data-kind')).toBe(k);
    unmount();
    return l;
  };
  FLOWERS.forEach((k) => {
    // 10こ のうち 0〜3 め、4〜6 は、7〜9 つぼみ、全部で はな
    expect([3, 4, 6, 7, 9].map((g) => label(k, g, false))).toEqual(['め', 'は', 'は', 'つぼみ', 'つぼみ']);
    expect([label(k, 0, false), label(k, 10, true)]).toEqual(['め', 'はな']);
  });
});

test('はじめる だけでは始まらず、はなを えらぶと Home になる', () => {
  render(<App />);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'はな' } });
  screen.getByRole('textbox').focus();
  fireEvent.click(screen.getByRole('button', { name: /はじめる/ }));
  expect(screen.getByRole('dialog', { name: 'どの はな を そだてる？' })).toBeInTheDocument();
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  expect(document.activeElement).not.toBe(screen.getByRole('textbox'));
  // 出た直後の重なったタップでは えらべない
  fireEvent.click(screen.getByRole('button', { name: 'ひまわり' }));
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  pass();
  fireEvent.click(screen.getByRole('button', { name: 'ひまわり' }));
  expect(screen.getByText('あと 10 つで さくよ！')).toBeInTheDocument();
  expect(document.querySelector('.flower-area svg')!.getAttribute('data-kind')).toBe('himawari');
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).flower).toBe('himawari');
});

test('やることが10こ並び、ねるじゅんび は無い', () => {
  render(<App />);
  startGame();
  for (const n of ['ごはん', 'やさい を たべる', 'はみがき', 'おふろ', 'ぬりぬり', 'パジャマ に きがえ', 'おかたづけ', 'あした の したく', 'なかよく できた', 'すなお で いる']) {
    expect(screen.getByRole('button', { name: new RegExp(n) })).toBeInTheDocument();
  }
  expect(screen.queryByRole('button', { name: /ねるじゅんび/ })).toBeNull();
});

test('花の絵は 1こ できるごとに 1段階 すすむ（0〜9、咲いたら 10）', () => {
  expect(Array.from({ length: 10 }, (_, g) => flowerStep(g, 10, false))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  expect(flowerStep(10, 10, true)).toBe(MAX_STEP);
  // 咲く前は 10 にならない
  expect(flowerStep(10, 10, false)).toBe(9);
  // やることの数が変わっても 0〜10 に収まる
  expect(flowerStep(3, 7, false)).toBe(4);
  expect(flowerStep(0, 0, false)).toBe(0);
});

test('11段階の絵は どれも ちがう（どちらの花でも）', () => {
  FLOWERS.forEach((k) => {
    const seen: string[] = [];
    for (let g = 0; g <= 10; g++) {
      const { container, unmount } = render(<Flower kind={k} growth={g} total={10} blooming={g === 10} />);
      const svg = container.querySelector('svg')!;
      expect(svg.getAttribute('data-step')).toBe(String(g));
      seen.push(svg.innerHTML);
      unmount();
    }
    expect(new Set(seen).size).toBe(11);
  });
});

test('ホームで ごはん を押すと 花の絵が 1段階 すすむ', () => {
  render(<App />);
  startGame();
  const step = () => document.querySelector('.flower-area svg')!.getAttribute('data-step');
  expect(step()).toBe('0');
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  expect(step()).toBe('1');
});
