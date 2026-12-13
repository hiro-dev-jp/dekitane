export interface Story {
  id: string;
  title: string;
  source: 'hokkukyo' | 'jataka' | 'talmud' | 'other';
  theme: string;
  body: string;
  question: string;
  image: string;
  audio?: string;
}

const SOURCES: Story['source'][] = ['hokkukyo', 'jataka', 'talmud', 'other'];
const REQUIRED = ['id', 'title', 'theme', 'body', 'question', 'image'] as const;

export const BODY_MIN = 200;
export const BODY_MAX = 280;
export const KANJI_MAX = 5;

// ひらがな U+3041–309F ／ カタカナ U+30A0–30FF（・ ー を含む）
const KANA = '\\u3041-\\u309F\\u30A0-\\u30FF';
// 記号：、。！「」〜 と 空白（半角・全角）・改行
const MARKS = '、。！「」\\u301C \\u3000\\n';
// 漢字（CJK統合漢字）U+4E00–9FFF
const KANJI_RE = /[一-鿿]/g;
const SPACE_RE = /[ 　\n]/g;

const BAD_IN_BODY = new RegExp(`[^${KANA}${MARKS}\\u4E00-\\u9FFF]`, 'g');
const BAD_IN_TITLE = new RegExp(`[^${KANA}${MARKS}]`, 'g');
const BAD_IN_QUESTION = new RegExp(`[^${KANA}${MARKS}？]`, 'g');

/** 本文の文字数（空白と改行は数えない） */
export function countBodyChars(text: string): number {
  return text.replace(SPACE_RE, '').length;
}

export function countKanji(text: string): number {
  return (text.match(KANJI_RE) || []).length;
}

function badChars(text: string, re: RegExp): string {
  const found: string[] = text.match(re) || [];
  return found.filter((c, i) => found.indexOf(c) === i).join('');
}

function countQ(text: string): number {
  return text.split('？').length - 1;
}

/** お話の一覧を検査し、問題の説明を返す（空なら OK） */
export function validateStories(list: Story[]): string[] {
  const problems: string[] = [];
  const seen: string[] = [];
  list.forEach((s, i) => {
    const who = `${s.id || `#${i + 1}`}:`;
    if (s.id) {
      if (seen.indexOf(s.id) !== -1) problems.push(`${who} id が重複しています`);
      seen.push(s.id);
    }
    for (const key of REQUIRED) {
      if (typeof s[key] !== 'string' || s[key].trim() === '') problems.push(`${who} ${key} がありません`);
    }
    if (SOURCES.indexOf(s.source) === -1) problems.push(`${who} source「${s.source}」は使えません`);

    const body = s.body || '';
    const len = countBodyChars(body);
    if (len < BODY_MIN || len > BODY_MAX) {
      problems.push(`${who} 本文が ${len} 字です（${BODY_MIN}〜${BODY_MAX} 字）`);
    }
    const kanji = countKanji(body);
    if (kanji > KANJI_MAX) problems.push(`${who} 漢字が ${kanji} 字あります（${KANJI_MAX} 字まで）`);
    if (countQ(body) > 0) problems.push(`${who} 本文に「？」があります（問いかけは question だけ）`);
    const badBody = badChars(body, BAD_IN_BODY).replace(/？/g, '');
    if (badBody) problems.push(`${who} 本文に使えない文字があります: ${badBody}`);

    const title = s.title || '';
    const badTitle = badChars(title, BAD_IN_TITLE);
    if (badTitle) problems.push(`${who} title に使えない文字があります: ${badTitle}`);

    const question = s.question || '';
    if (countQ(question) !== 1) problems.push(`${who} question の「？」が ${countQ(question)} 個です（1個だけ）`);
    const badQuestion = badChars(question, BAD_IN_QUESTION);
    if (badQuestion) problems.push(`${who} question に使えない文字があります: ${badQuestion}`);
  });
  return problems;
}
