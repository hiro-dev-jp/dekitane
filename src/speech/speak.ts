// 読み上げ。音声ファイルがあればそれを再生し、無ければ speechSynthesis で読む。
// どちらも使えない・失敗した場合は何もしない（例外を投げない）。

const SPEECH_LANG = 'ja-JP';
// 小さい子向けに少しゆっくり読む。0.9 だと 間延びして機械っぽく聞こえたので 0.95 に（2026-12-15）
const SPEECH_RATE = 0.95;

let currentAudio: HTMLAudioElement | null = null;

function isJapanese(voice: { lang?: string }): boolean {
  const lang = (voice && voice.lang ? String(voice.lang) : '').toLowerCase();
  return lang.indexOf('ja') === 0;
}

// 声は「端末にある最初の日本語の声」を使う。
// 2026-12-14：高音質版などを名前で選ぶようにしたら、iPhone で音が出なくなった
// （Safari は ダウンロードしていない声も一覧に出し、それを選ぶと無音になる）。
// そのため 名前で選ばず、前から動いていた選び方に戻した。名前で声を選び直さないこと。
function findJapaneseVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | null {
  try {
    const voices = synth.getVoices();
    for (let i = 0; voices && i < voices.length; i++) {
      if (isJapanese(voices[i])) return voices[i];
    }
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
  'さいたよ！ おうちのひと に みせてね': '咲いたよ！ おうちの人に見せてね。',
  'おうちのひと に みせてね': 'おうちの人に見せてね。',
  'おうちのひと に みせる': 'おうちの人に見せよう。',
  'おはなし が とどいたよ': 'お話が届いたよ！',
  'とくべつな おはなし が とどいたよ': '特別なお話が届いたよ！',
  'にじいろの はな': '虹色の花',
  'どの はな に する？': 'どの花にする？',
  'どの はな を そだてる？': 'どの花を育てる？',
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
