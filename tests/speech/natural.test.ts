import { toSpeechText } from '../../src/speech/speak';
import { ALL_STORIES } from '../../src/content/stories';
import { STORY_SPEECH } from '../../src/content/storySpeech';
import { TASKS } from '../../src/domain/game';
import { TASK_VIEW } from '../../src/ui/Home';

test('画面の言葉は 読み上げ用の ふつうの文 になる', () => {
  expect(toSpeechText('とじる')).toBe('閉じる');
  expect(toSpeechText('おうちのひと に みせてね')).toBe('おうちの人に見せてね。');
});

test('表に無い文は 分かち書き の空白を取って読む（改行は残す）', () => {
  expect(toSpeechText('ミミ は いい こ\nポン も')).toBe('ミミはいいこ\nポンも');
  expect(toSpeechText('あ　い')).toBe('あい');
});

test('お話は とくべつな分も すべて 読み上げ台本がある（空白で区切っていない）', () => {
  for (const s of ALL_STORIES) {
    const sp = STORY_SPEECH[s.id];
    expect(sp).toBeDefined();
    expect(sp.title.length).toBeGreaterThan(0);
    // 最後は問いかけで終わる
    expect(sp.text).toMatch(/？$/);
    expect(sp.text).not.toMatch(/[ 　]/);
  }
  expect(Object.keys(STORY_SPEECH).sort()).toEqual(ALL_STORIES.map((s) => s.id).sort());
});

test('やること 10こ すべてに 読み上げの言い方がある', () => {
  for (const t of TASKS) {
    expect(TASK_VIEW[t].say.length).toBeGreaterThan(0);
    expect(TASK_VIEW[t].done).toMatch(/！$/);
  }
});
