import { pickVoice, toSpeechText } from '../../src/speech/speak';
import { STORIES } from '../../src/content/stories';
import { STORY_SPEECH } from '../../src/content/storySpeech';
import { TASKS } from '../../src/domain/game';
import { TASK_VIEW } from '../../src/ui/Home';

test('画面の言葉は 読み上げ用の ふつうの文 になる', () => {
  expect(toSpeechText('とじる')).toBe('閉じる');
  expect(toSpeechText('おうちのひと に みせてね')).toBe('おうちの人に、見せてね。');
});

test('表に無い文は 分かち書き の空白を取って読む（改行は残す）', () => {
  expect(toSpeechText('ミミ は いい こ\nポン も')).toBe('ミミはいいこ\nポンも');
  expect(toSpeechText('あ　い')).toBe('あい');
});

test('声は 高音質版 > 自然な声 > ほかの日本語 の順に選び、日本語が無ければ選ばない', () => {
  const ja = (name: string) => ({ name, lang: 'ja-JP' });
  expect(pickVoice([ja('Kyoko'), ja('Kyoko (Enhanced)')])!.name).toBe('Kyoko (Enhanced)');
  expect(pickVoice([ja('Kyoko'), ja('O-ren (プレミアム)'), ja('Otoya (拡張)')])!.name).toBe('O-ren (プレミアム)');
  expect(pickVoice([{ name: 'Samantha', lang: 'en-US' }, ja('Something')])!.name).toBe('Something');
  expect(pickVoice([{ name: 'Samantha', lang: 'en-US' }])).toBeNull();
  expect(pickVoice([ja('Whisper'), ja('Kyoko')])!.name).toBe('Kyoko');
});

test('お話は 22話すべて 読み上げ台本がある（空白で区切っていない）', () => {
  for (const s of STORIES) {
    const sp = STORY_SPEECH[s.id];
    expect(sp).toBeDefined();
    expect(sp.title.length).toBeGreaterThan(0);
    // 最後は問いかけで終わる
    expect(sp.text).toMatch(/？$/);
    expect(sp.text).not.toMatch(/[ 　]/);
  }
  expect(Object.keys(STORY_SPEECH).sort()).toEqual(STORIES.map((s) => s.id).sort());
});

test('やること 10こ すべてに 読み上げの言い方がある', () => {
  for (const t of TASKS) {
    expect(TASK_VIEW[t].say.length).toBeGreaterThan(0);
    expect(TASK_VIEW[t].done).toMatch(/！$/);
  }
});
