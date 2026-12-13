import { validateStories, countBodyChars, countKanji } from '../../src/domain/stories';
import type { Story } from '../../src/domain/stories';

/** 300字ちょうどの、ひらがなだけの本文 */
const okBody = 'あいうえお かきくけ。\n'.repeat(30);

function story(over: Partial<Story> = {}): Story {
  return {
    id: 'x01',
    title: 'ためし の おはなし',
    source: 'jataka',
    theme: 'しょうじき',
    body: okBody,
    question: 'きみ なら どう する？',
    image: 'stories/x01.svg',
    ...over,
  };
}

test('ためしの本文は空白・改行を除いて300字', () => {
  expect(countBodyChars(okBody)).toBe(300);
});

test('正しい話なら問題0件', () => {
  expect(validateStories([story(), story({ id: 'x02', image: 'stories/x02.svg' })])).toEqual([]);
});

test('id の重複を見つける', () => {
  const problems = validateStories([story(), story()]);
  expect(problems.some((p) => p.includes('x01') && p.includes('重複'))).toBe(true);
});

test('必須の項目が空なら問題', () => {
  const problems = validateStories([story({ title: '' }), story({ id: 'x02', image: '' })]);
  expect(problems.some((p) => p.includes('title'))).toBe(true);
  expect(problems.some((p) => p.includes('image'))).toBe(true);
});

test('source が決められた値でなければ問題', () => {
  const bad = story({ source: 'grimm' as Story['source'] });
  expect(validateStories([bad]).some((p) => p.includes('source'))).toBe(true);
});

test('本文が300字未満・400字超なら問題', () => {
  const short = story({ body: 'あ'.repeat(299) });
  const long = story({ id: 'x02', body: 'あ'.repeat(401) });
  expect(validateStories([short]).some((p) => p.includes('299'))).toBe(true);
  expect(validateStories([long]).some((p) => p.includes('401'))).toBe(true);
  expect(validateStories([story({ body: 'あ'.repeat(400) })])).toEqual([]);
});

test('文字数は空白（半角・全角）と改行を数えない', () => {
  expect(countBodyChars('あ い\u3000う\nえ')).toBe(4);
});

test('漢字は1話5字まで', () => {
  expect(countKanji('山と川と木')).toBe(3);
  const five = story({ body: '山川木花空' + 'あ'.repeat(300) });
  const six = story({ body: '山川木花空月' + 'あ'.repeat(300) });
  expect(validateStories([five])).toEqual([]);
  expect(validateStories([six]).some((p) => p.includes('漢字'))).toBe(true);
});

test('本文に使えない文字（英字・？など）があれば問題', () => {
  const latin = story({ body: okBody + 'abc' });
  expect(validateStories([latin]).some((p) => p.includes('使えない文字'))).toBe(true);
});

test('本文に「？」があれば問題', () => {
  const q = story({ body: okBody + 'ほんとう？' });
  expect(validateStories([q]).some((p) => p.includes('？'))).toBe(true);
});

test('question の「？」はちょうど1つ', () => {
  expect(validateStories([story({ question: 'どう する' })]).some((p) => p.includes('question'))).toBe(true);
  expect(validateStories([story({ question: 'なに？ どう する？' })]).some((p) => p.includes('question'))).toBe(true);
  expect(validateStories([story({ question: 'どう する?' })]).some((p) => p.includes('question'))).toBe(true);
});

test('title はひらがな・カタカナのみ（漢字不可）', () => {
  expect(validateStories([story({ title: '山 の おはなし' })]).some((p) => p.includes('title'))).toBe(true);
});
