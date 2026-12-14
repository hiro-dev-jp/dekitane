import { useRef, useState } from 'react';
import { isCorrect, makeProblem, type Problem } from '../domain/parentCheck';
import { speak } from '../speech/speak';
import { BtnIcon, ICON } from './BtnIcon';
import { NO_TAP_GUARD, type TapGuard } from './tapGuard';

interface ParentCheckProps {
  onApprove: () => void;
  onCancel: () => void;
  tap?: TapGuard;
  /** 説明の文（省くと お話を ひらくとき の文） */
  note?: string;
  /** テスト用：問題を決めて出す */
  makeProblemFn?: () => Problem;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'けす', '0', 'OK'];

/**
 * おうちの人の確認。かけ算に正しく答えたら承認。
 * 子どもに答えが聞こえないよう、問題と数字は読み上げない。
 */
export function ParentCheck({
  onApprove,
  onCancel,
  tap = NO_TAP_GUARD,
  note = 'お話を ひらくには、計算の答えを入れてください。',
  makeProblemFn = makeProblem,
}: ParentCheckProps) {
  const [problem, setProblem] = useState<Problem>(() => makeProblemFn());
  const [answer, setAnswerState] = useState('');
  const [wrong, setWrong] = useState(false);
  // 素早く続けて押しても 最新の入力・問題で答え合わせするよう、ref にも持つ
  const answerRef = useRef('');
  const problemRef = useRef(problem);

  function setAnswer(v: string) {
    answerRef.current = v;
    setAnswerState(v);
  }

  function press(key: string) {
    if (key === 'けす') {
      setAnswer('');
      return;
    }
    if (key === 'OK') {
      if (isCorrect(problemRef.current, answerRef.current)) {
        onApprove();
      } else {
        // まちがえたら 別の問題にする（当てずっぽうで通らないように）
        const next = makeProblemFn();
        problemRef.current = next;
        setWrong(true);
        setAnswer('');
        setProblem(next);
      }
      return;
    }
    setWrong(false);
    if (answerRef.current.length < 4) setAnswer(answerRef.current + key);
  }

  return (
    <div className="overlay" role="dialog" aria-label="おうちの方へ">
      <div className="dialog parent-check">
        <p className="parent-lead">おうちの方へ</p>
        <p className="parent-note">{note}</p>
        <p className="parent-problem" data-testid="problem">
          {problem.a + ' × ' + problem.b + ' ='}
        </p>
        <p className="parent-answer" aria-label="こたえ">
          {answer === '' ? ' ' : answer}
        </p>
        {wrong && <p className="parent-wrong">ちがいます。べつの問題です。</p>}
        <div className="keypad">
          {KEYS.map((k) => (
            <button
              key={k}
              type="button"
              className={'keypad-key' + (k === 'OK' ? ' keypad-ok' : '')}
              onClick={() => press(k)}
            >
              {k}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="big-button"
          onClick={tap.guard(() => {
            speak('あとで');
            onCancel();
          })}
        >
          <BtnIcon symbol={ICON.back} />
          あとで
        </button>
      </div>
    </div>
  );
}
