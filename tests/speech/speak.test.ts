import { speak, stopSpeaking } from '../../src/speech/speak';

class FakeUtterance {
  text: string;
  lang = '';
  rate = 1;
  voice: unknown = null;
  constructor(text: string) {
    this.text = text;
  }
}

function stubSynth(voices: Array<{ lang: string }>) {
  const synth = {
    speak: vi.fn(),
    cancel: vi.fn(),
    getVoices: vi.fn(() => voices),
  };
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  return synth;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('speechSynthesis が無い環境でも例外を投げない', () => {
  vi.stubGlobal('speechSynthesis', undefined);
  vi.stubGlobal('SpeechSynthesisUtterance', undefined);
  expect(() => speak('こんにちは')).not.toThrow();
  expect(() => stopSpeaking()).not.toThrow();
});

test('日本語の声が無くても例外を投げず、声を指定せずに読む', () => {
  const synth = stubSynth([{ lang: 'en-US' }]);
  expect(() => speak('こんにちは')).not.toThrow();
  const u = synth.speak.mock.calls[0][0] as FakeUtterance;
  expect(u.voice).toBeNull();
  expect(u.lang).toBe('ja-JP');
});

test('声の一覧が空でも読む', () => {
  const synth = stubSynth([]);
  speak('こんにちは');
  expect(synth.speak).toHaveBeenCalledTimes(1);
});

test('lang が ja-JP の utterance を渡し、ゆっくりめの速さにする', () => {
  const synth = stubSynth([]);
  speak('こんにちは');
  const u = synth.speak.mock.calls[0][0] as FakeUtterance;
  expect(u.text).toBe('こんにちは');
  expect(u.lang).toBe('ja-JP');
  expect(u.rate).toBeLessThan(1);
});

test('日本語の声があれば選ぶ（ja_JP も可）', () => {
  const ja = { lang: 'ja_JP' };
  const synth = stubSynth([{ lang: 'en-US' }, ja]);
  speak('こんにちは');
  const u = synth.speak.mock.calls[0][0] as FakeUtterance;
  expect(u.voice).toBe(ja);
});

test('platform API が例外を投げても外に出さない', () => {
  const synth = stubSynth([]);
  synth.speak.mockImplementation(() => {
    throw new Error('boom');
  });
  synth.cancel.mockImplementation(() => {
    throw new Error('boom');
  });
  synth.getVoices.mockImplementation(() => {
    throw new Error('boom');
  });
  expect(() => speak('こんにちは')).not.toThrow();
  expect(() => stopSpeaking()).not.toThrow();
});

test('audioSrc があれば Audio を再生し、speechSynthesis は呼ばない', () => {
  const synth = stubSynth([]);
  const play = vi.fn(() => Promise.resolve());
  const srcs: string[] = [];
  vi.stubGlobal(
    'Audio',
    function (this: unknown, src: string) {
      srcs.push(src);
      return { play, pause: vi.fn() };
    },
  );
  speak('こんにちは', 'audio/a.mp3');
  expect(srcs).toEqual(['audio/a.mp3']);
  expect(play).toHaveBeenCalledTimes(1);
  expect(synth.speak).not.toHaveBeenCalled();
});

test('play が reject / undefined を返しても例外にも未処理にもならない', () => {
  stubSynth([]);
  const catcher = vi.fn();
  let ret: unknown = { catch: catcher };
  vi.stubGlobal('Audio', function () {
    return { play: () => ret, pause: vi.fn() };
  });
  expect(() => speak('a', 'x.mp3')).not.toThrow();
  expect(catcher).toHaveBeenCalledTimes(1);
  ret = undefined;
  expect(() => speak('a', 'x.mp3')).not.toThrow();
});

test('Audio の生成が失敗しても例外を投げない', () => {
  stubSynth([]);
  vi.stubGlobal('Audio', function () {
    throw new Error('no audio');
  });
  expect(() => speak('a', 'x.mp3')).not.toThrow();
});

test('新しく speak すると前の読み上げを cancel する', () => {
  const synth = stubSynth([]);
  speak('いち');
  expect(synth.cancel).toHaveBeenCalledTimes(1);
  speak('に');
  expect(synth.cancel).toHaveBeenCalledTimes(2);
  expect(synth.cancel.mock.invocationCallOrder[1]).toBeLessThan(
    synth.speak.mock.invocationCallOrder[1],
  );
});

test('stopSpeaking は読み上げと再生中の音声を止める', () => {
  const synth = stubSynth([]);
  const pause = vi.fn();
  vi.stubGlobal('Audio', function () {
    return { play: () => undefined, pause };
  });
  speak('a', 'x.mp3');
  stopSpeaking();
  expect(synth.cancel).toHaveBeenCalled();
  expect(pause).toHaveBeenCalledTimes(1);
});

test('次の speak は前の音声を pause する', () => {
  stubSynth([]);
  const pause = vi.fn();
  vi.stubGlobal('Audio', function () {
    return { play: () => undefined, pause };
  });
  speak('a', 'x.mp3');
  speak('b', 'y.mp3');
  expect(pause).toHaveBeenCalledTimes(1);
});

test('声は 名前で選ばず、最初の日本語の声を使う（高音質版などを選ぶと iPhone で無音になったため）', () => {
  const first = { lang: 'ja-JP', name: 'Kyoko' };
  const premium = { lang: 'ja-JP', name: 'O-ren (プレミアム)' };
  const enhanced = { lang: 'ja-JP', name: 'Kyoko (Enhanced)' };
  const synth = stubSynth([{ lang: 'en-US' }, first, premium, enhanced]);
  speak('こんにちは');
  const u = synth.speak.mock.calls[0][0] as FakeUtterance;
  expect(u.voice).toBe(first);
});

test('読み上げる文は 漢字まじりの台本 か 空白を取った文 になる', () => {
  const synth = stubSynth([{ lang: 'ja-JP' }]);
  speak('とじる');
  speak('ミミ は いい こ');
  const texts = synth.speak.mock.calls.map((c) => (c[0] as FakeUtterance).text);
  expect(texts).toEqual(['閉じる', 'ミミはいいこ']);
});
