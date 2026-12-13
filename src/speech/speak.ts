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
  const utterance = new SpeechSynthesisUtterance(text);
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
