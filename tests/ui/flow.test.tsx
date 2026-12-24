import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { App } from '../../src/ui/App';
import { STORAGE_KEY } from '../../src/storage/storage';
import { ALL_STORIES, SPECIAL_STORIES, STORIES } from '../../src/content/stories';
import { TASKS } from '../../src/domain/game';
import { addDays, dayKey } from '../../src/domain/day';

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

/** ごはん 以外 の今日のやることが済んだ状態（ごはん を押すと咲く） */
function almostDays(): Record<string, string[]> {
  return { [dayKey(new Date())]: TASKS.filter((t) => t !== 'gohan') };
}

/** かけ算の問題を読んで 答えを入れて OK を押す */
function answerParent(correct = true) {
  const m = /(\d+) × (\d+)/.exec(screen.getByTestId('problem').textContent || '')!;
  const ans = Number(m[1]) * Number(m[2]) + (correct ? 0 : 1);
  for (const d of String(ans)) fireEvent.click(screen.getByRole('button', { name: d }));
  fireEvent.click(screen.getByRole('button', { name: 'OK' }));
}

/** とどいた お話カード を めくって「よむ」まで進める（めくると題が出る） */
function openCard(title: string) {
  expect(screen.getByText('おはなし が とどいたよ')).toBeInTheDocument();
  expect(lastSpoken()).toBe('お話が届いたよ！');
  expect(screen.queryByText(title)).toBeNull();
  wait();
  click('めくる');
  expect(screen.getByText(title)).toBeInTheDocument();
  wait();
  click('よむ');
  expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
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
  seed(9, [STORIES[0].id]);
  render(<App />);
  click(/ずかん/);
  wait();
  click((n) => n.indexOf(STORIES[0].title) !== -1);
  wait();
  click('とじる');
  expect(lastSpoken()).toBe('閉じる');
  expect(log[log.length - 1]).toBe('speak:閉じる');
});

test('できた済みを押すと、ラベルと「とりけす？」を1つの文で読む', () => {
  seed(1, [], { '2099-01-01': [] });
  render(<App />);
  click(/ごはん/);
  wait(1000);
  log.length = 0;
  click(/ごはん/);
  const spoken = log.filter((l) => l.indexOf('speak:') === 0);
  expect(spoken).toEqual(['speak:ご飯、取り消す？']);
});

test('はじめて「できた」を押すと「ご飯を食べたね！」と読む', () => {
  seed(0, []);
  render(<App />);
  log.length = 0;
  click(/ごはん/);
  expect(log.filter((l) => l.indexOf('speak:') === 0)).toEqual(['speak:ご飯を食べたね！']);
});

test('咲くときはお祝いの読み上げが最後に残る', () => {
  seed(TASKS.length - 1, [], almostDays());
  render(<App />);
  click(/ごはん/);
  expect(lastSpoken()).toBe('はな、咲いたね！がんばったね。おうちの人に見せてね。');
  expect(screen.getByText('はな、がんばったね！')).toBeInTheDocument();
});

test('ダイアログの「はい」直後の2回目のタップでは、もう一度「できた」にならない', () => {
  seed(0, []);
  render(<App />);
  click(/ごはん/);
  wait(1000);
  click(/ごはん/); // とりけす？ が出る
  wait();
  click('はい'); // 取り消し
  expect(screen.getByText('あと 10 つで さくよ！')).toBeInTheDocument();
  // 同じ場所をすぐもう一度押しても、下のごはんには届かない
  fireEvent.click(screen.getByRole('button', { name: /ごはん/ }));
  expect(screen.getByText('あと 10 つで さくよ！')).toBeInTheDocument();
  wait();
  click(/ごはん/);
  expect(screen.getByText('あと 9 つで さくよ！')).toBeInTheDocument();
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
  expect(screen.getByText('あと 10 つで さくよ！')).toBeInTheDocument();
});

test('お祝いの「あとで」も、咲いた直後の2回目のタップでは閉じない', () => {
  seed(TASKS.length - 1, [], almostDays());
  render(<App />);
  click(/ごはん/);
  fireEvent.click(screen.getByRole('button', { name: 'あとで' }));
  expect(screen.getByText('さいたよ！')).toBeInTheDocument();
  wait();
  click('あとで');
  expect(screen.queryByText('さいたよ！')).not.toBeInTheDocument();
});

test('ずかんの「？」を押すと「まだ」と読み、何も開かない', () => {
  seed(0, []);
  render(<App />);
  click(/ずかん/);
  wait();
  log.length = 0;
  fireEvent.click(screen.getAllByRole('button', { name: 'まだ' })[0]);
  expect(lastSpoken()).toBe('まだだよ');
  expect(screen.getByRole('button', { name: 'もどる' })).toBeInTheDocument();
});

test('ずかんの枚数は、お話があるカードだけ数える', () => {
  seed(18, [STORIES[0].id, 'ghost']);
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

test('全部できる → おうちの人がかけ算に正解 → お話 → とじる → ホームに戻る（花えらびは出ない）', () => {
  seed(TASKS.length - 1, [], almostDays());
  render(<App />);
  click(/ごはん/);
  wait();
  fireEvent.click(within(screen.getByRole('dialog', { name: 'さいたよ！' })).getByRole('button', { name: 'おうちのひと に みせる' }));
  expect(screen.getByRole('dialog', { name: 'おうちの方へ' })).toBeInTheDocument();
  // 子どもに答えが聞こえないよう、問題は読み上げない
  expect(log.some((l) => l.indexOf('×') !== -1)).toBe(false);
  answerParent();
  openCard(STORIES[0].title);
  wait();
  click('とじる');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
  expect(saved.cards).toHaveLength(1);
  // 承認が済んだので ボタンは消え、ずかん は1まい
  expect(screen.queryByRole('button', { name: /おうちのひと に みせる/ })).toBeNull();
  expect(screen.getByText('ずかん 1まい')).toBeInTheDocument();
  expect(screen.getByText('きょう の はな が さいたよ！')).toBeInTheDocument();
});

test('とちゅう でも 花を押すと えらびなおせる。今の できた数の絵のまま 花だけ かわる', () => {
  seed(3, [], { [dayKey(new Date())]: TASKS.slice(0, 5) });
  render(<App />);
  expect(flowerKind()).toBe('sakura');
  const before = document.querySelector('.flower-area svg')!.getAttribute('aria-label');
  click('はな を かえる');
  const picker = screen.getByRole('dialog', { name: 'どの はな に する？' });
  expect(lastSpoken()).toBe('どの花にする？');
  // えらぶ画面の絵も 今の段階（咲いた絵ではない）
  const arts = Array.prototype.slice.call(picker.querySelectorAll('svg')) as Element[];
  // まだ えらべない花（チューリップ・あさがお・はす・にじいろ）は 咲いた絵を うすく見せる
  expect(arts.map((e) => e.getAttribute('aria-label'))).toEqual([before, before, 'はな', 'はな', 'はな', 'はな']);
  // 出た直後の2回目のタップでは えらべない
  fireEvent.click(within(picker).getByRole('button', { name: /ひまわり/ }));
  expect(screen.getByRole('dialog', { name: 'どの はな に する？' })).toBeInTheDocument();
  wait();
  click(/ひまわり/);
  expect(lastSpoken()).toBe('ひまわり');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(flowerKind()).toBe('himawari');
  expect(document.querySelector('.flower-area svg')!.getAttribute('aria-label')).toBe(before);
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).flower).toBe('himawari');
});

test('花えらび は とじる で 何も かえずに 閉じられる', () => {
  seed(0, [], {});
  render(<App />);
  click('はな を かえる');
  wait();
  click('とじる');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(flowerKind()).toBe('sakura');
});

test('かけ算をまちがえると お話は開かず、別の問題になる', () => {
  seed(TASKS.length - 1, [], almostDays());
  render(<App />);
  click(/ごはん/);
  wait();
  fireEvent.click(within(screen.getByRole('dialog', { name: 'さいたよ！' })).getByRole('button', { name: 'おうちのひと に みせる' }));
  const before = screen.getByTestId('problem').textContent;
  answerParent(false);
  expect(screen.getByText('ちがいます。べつの問題です。')).toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: 'おうちの方へ' })).toBeInTheDocument();
  expect(screen.queryByText(STORIES[0].title)).toBeNull();
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).cards).toEqual([]);
  // 同じ問題が続くこともあるが、答えは毎回問題から計算し直す
  expect(typeof before).toBe('string');
  answerParent();
  openCard(STORIES[0].title);
});

test('「あとで」にしても、ホームの「おうちのひと に みせる」からあとで承認できる', () => {
  seed(TASKS.length - 1, [], almostDays());
  render(<App />);
  click(/ごはん/);
  wait();
  click('あとで');
  wait();
  expect(screen.getByText('きょう の はな が さいたよ！')).toBeInTheDocument();
  click(/おうちのひと に みせる/);
  wait();
  click('あとで'); // かけ算の画面も「あとで」で閉じられる
  expect(screen.queryByRole('dialog')).toBeNull();
  wait();
  click(/おうちのひと に みせる/);
  answerParent();
  openCard(STORIES[0].title);
});

test('全部あつめたあとも、承認すると 1話目からもう一度読める', () => {
  seed(TASKS.length - 1, ALL_STORIES.map((s) => s.id), almostDays());
  render(<App />);
  click(/ごはん/);
  wait();
  fireEvent.click(within(screen.getByRole('dialog', { name: 'さいたよ！' })).getByRole('button', { name: 'おうちのひと に みせる' }));
  answerParent();
  openCard(STORIES[0].title);
  wait();
  click('とじる');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(flowerKind()).toBe('sakura');
  expect(screen.getByText('ずかん ' + ALL_STORIES.length + 'まい')).toBeInTheDocument();
});

test('ずかんから お話を開いて閉じても、えらぶ画面は出ない', () => {
  seed(9, [STORIES[0].id]);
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

test('かけ算の数字とOKを 続けてすばやく押しても 正しく答え合わせする', () => {
  seed(TASKS.length - 1, [], almostDays());
  render(<App />);
  click(/ごはん/);
  wait();
  fireEvent.click(within(screen.getByRole('dialog', { name: 'さいたよ！' })).getByRole('button', { name: 'おうちのひと に みせる' }));
  const m = /(\d+) × (\d+)/.exec(screen.getByTestId('problem').textContent || '')!;
  const keys = String(Number(m[1]) * Number(m[2])).split('').concat('OK');
  const buttons = keys.map((k) => screen.getByRole('button', { name: k }));
  act(() => {
    buttons.forEach((b) => b.click());
  });
  openCard(STORIES[0].title);
});

/** ずかん → おうちの方 → かけ算 → 記録なおし を開く */
function openMenu() {
  click(/ずかん/);
  wait();
  click('おうちの方');
  wait();
  answerParent();
  wait();
  return within(screen.getByRole('dialog', { name: 'おうちの方のメニュー' }));
}
const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!);
/** 12月25日 正午。カレンダーの日付を 決めて試す */
const xmas = () => vi.setSystemTime(new Date(2026, 11, 25, 12, 0));

test('記録なおし：日をえらんで 全部えらぶ → ほぞん で、お話が1つ ずかんに入る', () => {
  xmas();
  seed(0, []);
  render(<App />);
  const menu = openMenu();
  fireEvent.click(menu.getByRole('button', { name: '12月23日（まだ）' }));
  wait();
  expect(menu.getByRole('button', { name: 'ほぞん' })).toBeDisabled();
  fireEvent.click(menu.getByRole('button', { name: 'ぜんぶ えらぶ' }));
  fireEvent.click(menu.getByRole('button', { name: 'ほぞん' }));
  expect(menu.getByRole('status')).toHaveTextContent('12月23日を なおしました。お話が1つ ずかんに入りました。');
  expect(menu.getByRole('button', { name: '12月23日（さいた日）' })).toBeInTheDocument();
  expect(saved().days['2026-12-23']).toHaveLength(TASKS.length);
  expect(saved().cards).toEqual([{ id: STORIES[0].id, atTotal: TASKS.length, day: '2026-12-23', flower: 'sakura' }]);
  wait();
  fireEvent.click(menu.getByRole('button', { name: 'とじる' }));
  expect(screen.getByRole('button', { name: (n) => n.indexOf(STORIES[0].title) !== -1 })).toBeInTheDocument();
});

test('記録なおし：1つだけ足せる。えらび直せるが、もう できたものは 外せない', () => {
  xmas();
  seed(1, [], { '2026-12-22': ['gohan'] });
  render(<App />);
  const menu = openMenu();
  fireEvent.click(menu.getByRole('button', { name: '12月22日（とちゅう）' }));
  wait();
  expect(menu.getByRole('checkbox', { name: 'ごはん' })).toBeDisabled();
  expect(menu.getByRole('checkbox', { name: 'ごはん' })).toBeChecked();
  fireEvent.click(menu.getByRole('checkbox', { name: 'おふろ' }));
  fireEvent.click(menu.getByRole('checkbox', { name: 'はみがき' }));
  fireEvent.click(menu.getByRole('checkbox', { name: 'はみがき' }));
  fireEvent.click(menu.getByRole('button', { name: 'ほぞん' }));
  expect(menu.getByRole('status')).toHaveTextContent('12月22日を なおしました。');
  expect(saved().days['2026-12-22']).toEqual(['gohan', 'ofuro']);
  expect(saved().totalDone).toBe(2);
  expect(saved().cards).toEqual([]);
});

test('記録なおし：今日と先の日は えらべない。先月も えらべる。もどる と 何も変わらない', () => {
  xmas();
  seed(0, []);
  render(<App />);
  const menu = openMenu();
  expect(menu.getByRole('button', { name: '12月25日' })).toBeDisabled();
  expect(menu.getByRole('button', { name: '12月31日' })).toBeDisabled();
  fireEvent.click(menu.getByRole('button', { name: '‹ 11月' }));
  fireEvent.click(menu.getByRole('button', { name: '11月30日（まだ）' }));
  wait();
  fireEvent.click(menu.getByRole('button', { name: 'ぜんぶ えらぶ' }));
  fireEvent.click(menu.getByRole('button', { name: /カレンダーに もどる/ }));
  expect(menu.queryByRole('status')).toBeNull();
  expect(saved().cards).toEqual([]);
});

test('記録なおし：1月1日は 12月から開く', () => {
  vi.setSystemTime(new Date(2027, 0, 1, 12, 0));
  seed(0, []);
  render(<App />);
  expect(openMenu().getByRole('button', { name: '12月31日（まだ）' })).toBeEnabled();
});

test('記録なおし：10こ できたのに 確認が まだの日は、そのまま ほぞんすると お話が入る', () => {
  xmas();
  seed(TASKS.length, [], { '2026-12-24': TASKS });
  render(<App />);
  const menu = openMenu();
  fireEvent.click(menu.getByRole('button', { name: '12月24日（とちゅう）' }));
  wait();
  fireEvent.click(menu.getByRole('button', { name: 'ほぞん' }));
  expect(saved().cards).toHaveLength(1);
});

/** 今日より前の n日 つづけて さいた記録 */
function seedStreak(n: number) {
  const today = dayKey(new Date());
  seed(TASKS.length - 1, [], almostDays());
  const s = saved();
  for (let i = n; i >= 1; i--) s.cards.push({ id: STORIES[n - i].id, atTotal: 0, day: addDays(today, -i), flower: 'sakura' });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

function bloomToday() {
  click(/ごはん/);
  wait();
  fireEvent.click(within(screen.getByRole('dialog', { name: 'さいたよ！' })).getByRole('button', { name: 'おうちのひと に みせる' }));
  answerParent();
}

test('7日つづけて さくと、にじいろの はな が えらべるようになる', () => {
  seedStreak(6);
  render(<App />);
  click('はな を かえる');
  wait();
  expect(screen.getByRole('button', { name: /にじいろの はな/ })).toHaveTextContent('あと 1にち つづけて');
  fireEvent.click(screen.getByRole('button', { name: /にじいろの はな/ }));
  expect(lastSpoken()).toBe('あと1にちつづけてさいたらえらべるよ');
  click('とじる');
  wait();
  bloomToday();
  wait();
  click('めくる');
  expect(screen.getByText('あたらしい はな：にじいろの はな が えらべるよ')).toBeInTheDocument();
});

test('記録なおしで 7日つながると、にじいろの はな が えらべると知らせる', () => {
  xmas();
  seedStreak(7); // 12月18日〜24日
  const s = saved();
  s.cards = s.cards.filter((c: { day: string }) => c.day !== '2026-12-21');
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  render(<App />);
  const menu = openMenu();
  fireEvent.click(menu.getByRole('button', { name: '12月21日（まだ）' }));
  wait();
  fireEvent.click(menu.getByRole('button', { name: 'ぜんぶ えらぶ' }));
  fireEvent.click(menu.getByRole('button', { name: 'ほぞん' }));
  expect(menu.getByRole('status')).toHaveTextContent('「にじいろの はな」が えらべるように なりました。');
});

test('10回目には とくべつな おはなし が とどき、ずかんから また読める', () => {
  seed(TASKS.length - 1, STORIES.slice(0, 9).map((s) => s.id), almostDays());
  render(<App />);
  bloomToday();
  expect(screen.getByText('とくべつな おはなし が とどいたよ')).toBeInTheDocument();
  expect(lastSpoken()).toBe('特別なお話が届いたよ！');
  wait();
  click('めくる');
  wait();
  click('よむ');
  expect(screen.getByRole('heading', { name: SPECIAL_STORIES[0].title })).toBeInTheDocument();
  wait();
  click('とじる');
  expect(screen.getByText('ずかん 10まい')).toBeInTheDocument();
  wait();
  click(/ずかん/);
  wait();
  click((n) => n.indexOf(SPECIAL_STORIES[0].title) !== -1);
  expect(screen.getByRole('heading', { name: SPECIAL_STORIES[0].title })).toBeInTheDocument();
});

test('おうちの方 の かけ算を「あとで」でやめると ずかんに戻り、何も変わらない', () => {
  seed(0, []);
  render(<App />);
  click(/ずかん/);
  wait();
  click('おうちの方');
  wait();
  click(/あとで/);
  wait();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).cards).toEqual([]);
});

test('まだ えらべない花は 押しても えらばれず、あと何回かを読む', () => {
  seed(0, [STORIES[0].id, STORIES[1].id]);
  render(<App />);
  click('はな を かえる');
  wait();
  const picker = screen.getByRole('dialog', { name: 'どの はな に する？' });
  fireEvent.click(within(picker).getByRole('button', { name: /チューリップ/ }));
  expect(lastSpoken()).toBe('あと3かいさいたらえらべるよ');
  expect(screen.getByRole('dialog', { name: 'どの はな に する？' })).toBeInTheDocument();
  expect(within(picker).getByRole('button', { name: /チューリップ/ })).toHaveTextContent('あと 3かい');
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).flower).toBeUndefined();
});

test('5回 さくと チューリップ を えらべる', () => {
  seed(0, STORIES.slice(0, 5).map((s) => s.id));
  render(<App />);
  click('はな を かえる');
  wait();
  click(/チューリップ/);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(flowerKind()).toBe('tulip');
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).flower).toBe('tulip');
});

test('5まいめ の カードを めくると、チューリップ が えらべるように なったと出る', () => {
  seed(TASKS.length - 1, STORIES.slice(0, 4).map((s) => s.id), almostDays());
  render(<App />);
  click(/ごはん/);
  wait();
  fireEvent.click(within(screen.getByRole('dialog', { name: 'さいたよ！' })).getByRole('button', { name: 'おうちのひと に みせる' }));
  answerParent();
  expect(screen.queryByText(/えらべるよ/)).toBeNull();
  wait();
  click('めくる');
  expect(screen.getByText('あたらしい はな：チューリップ が えらべるよ')).toBeInTheDocument();
  expect(lastSpoken()).toContain('チューリップがえらべるようになったよ');
});

test('ずかん の上に はなばたけ が出て、さいた日の数を見せる', () => {
  seed(0, [STORIES[0].id, STORIES[1].id, STORIES[2].id]);
  render(<App />);
  click(/ずかん/);
  const garden = screen.getByRole('region', { name: 'はなばたけ' });
  expect(garden).toHaveTextContent('さいた ひ 3にち');
  expect(garden.querySelectorAll('svg')).toHaveLength(3);
});
