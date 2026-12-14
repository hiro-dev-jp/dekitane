// 読み上げ。音声ファイルがあればそれを再生し、無ければ speechSynthesis で読む。
// どちらも使えない・失敗した場合は何もしない（例外を投げない）。

const SPEECH_LANG = 'ja-JP';
// 小さい子向けに少しゆっくり読む
const SPEECH_RATE = 0.9;

let currentAudio: HTMLAudioElement | null = null;

function isJapanese(voice: { lang?: string }): boolean {
  const lang = (voice && voice.lang ? String(voice.lang) : '').toLowerCase();
  return lang.indexOf('ja') === 0;
}

/**
 * 日本語の声の よさ。高音質（拡張・プレミアム）版があれば それを使い、
 * 無ければ 自然な声として知られるものを先にする。
 */
export function voiceScore(voice: { name?: string; lang?: string }): number {
  if (!isJapanese(voice)) return -1;
  const name = String(voice.name || '');
  let score = 0;
  if (/premium|プレミアム/i.test(name)) score += 40;
  if (/enhanced|拡張|高品質/i.test(name)) score += 30;
  if (/o-ren|otoya|hattori|kyoko/i.test(name)) score += 10;
  if (/google/i.test(name)) score += 5;
  // おもしろ声・ささやき声などは使わない
  if (/eloquence|bad news|bells|boing|bubbles|cellos|whisper|zarvox|novelty/i.test(name)) score -= 50;
  return score;
}

export function pickVoice<T extends { name?: string; lang?: string }>(voices: T[]): T | null {
  let best: T | null = null;
  let bestScore = -1;
  for (let i = 0; voices && i < voices.length; i++) {
    const sc = voiceScore(voices[i]);
    if (sc > bestScore) {
      best = voices[i];
      bestScore = sc;
    }
  }
  return bestScore >= 0 ? best : null;
}

function findJapaneseVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | null {
  try {
    return pickVoice(synth.getVoices() || []);
  } catch (e) {
    // 声の一覧が取れなくても、声を指定せずに読む
  }
  return null;
}

/**
 * 画面の ひらがな の言葉を、読み上げ用の ふつうの文 にする表。
 * 機械の声は 漢字まじり のほうが 読み方・抑揚が自然になる。
 */
const SPEECH_PHRASES: Record<string, string> = {
  'さいたよ！ おうちのひと に みせてね': '咲いたよ！ おうちの人に、見せてね。',
  'おうちのひと に みせてね': 'おうちの人に、見せてね。',
  'おうちのひと に みせる': 'おうちの人に、見せる。',
  'おはなし が とどいたよ': 'お話が、届いたよ！',
  'つぎ は どの はな に する？': '次は、どの花にする？',
  'どの はな を そだてる？': 'どの花を、育てる？',
  'さくら': '桜',
  'ひまわり': 'ひまわり',
  'ずかん': '図鑑',
  'もどる': '戻る',
  'とじる': '閉じる',
  'はじめる': '始める',
  'あとで': 'あとで',
  'まだ': 'まだだよ',
  'はい': 'はい',
  'いいえ': 'いいえ',
};

/** 読み上げる文を整える。表にあれば その文に、無ければ 分かち書き の空白を取る */
export function toSpeechText(text: string): string {
  const known = SPEECH_PHRASES[text];
  if (known !== undefined) return known;
  // 空白で 声が ぶつ切れ になるので、言葉の間の空白は取る（改行は 文の切れ目 なので そのまま）
  return text.replace(/[ \u3000]+/g, '');
}

export function stopSpeaking(): void {
  try {
    if (typeof speechSynthesis !== 'undefined' && speechSynthesis) {
      speechSynthesis.cancel();
    }
  } catch (e) {
    // 無音で続ける
  }
  try {
    if (currentAudio) currentAudio.pause();
  } catch (e) {
    // 無音で続ける
  }
  currentAudio = null;
}

function playAudio(src: string): void {
  const audio = new Audio(src);
  currentAudio = audio;
  const result = audio.play() as Promise<void> | undefined;
  if (result && typeof result.catch === 'function') {
    result.catch(function () {
      // 自動再生の制限・ファイルなしなどは無音で続ける
    });
  }
}

function speakText(text: string): void {
  if (typeof speechSynthesis === 'undefined' || !speechSynthesis) return;
  if (typeof SpeechSynthesisUtterance === 'undefined' || !SpeechSynthesisUtterance) return;
  const utterance = new SpeechSynthesisUtterance(toSpeechText(text));
  utterance.lang = SPEECH_LANG;
  utterance.rate = SPEECH_RATE;
  const voice = findJapaneseVoice(speechSynthesis);
  if (voice) utterance.voice = voice;
  speechSynthesis.speak(utterance);
}

export function speak(text: string, audioSrc?: string): void {
  stopSpeaking();
  try {
    if (audioSrc) {
      playAudio(audioSrc);
    } else {
      speakText(text);
    }
  } catch (e) {
    // 無音で続ける
  }
}
