import { useEffect, useRef, useState } from 'react';
import { PER_BLOOM, TASKS, doneToday, growth, type GameState, type TaskId } from '../domain/game';
import { STORIES } from '../content/stories';
import { speak } from '../speech/speak';
import { BtnIcon, ICON } from './BtnIcon';
import { Flower } from './Flower';
import { NO_TAP_GUARD, type TapGuard } from './tapGuard';

const STORY_IDS = STORIES.map((s) => s.id);

/** 押した直後にボタンを無効にしておく時間（連打防止） */
export const TAP_LOCK_MS = 800;

const TASK_VIEW: Record<TaskId, { icon: string; label: string }> = {
  gohan: { icon: '🍚', label: 'ごはん' },
  ofuro: { icon: '🛁', label: 'おふろ' },
  neru: { icon: '🛏️', label: 'ねるじゅんび' },
};

interface HomeProps {
  state: GameState;
  blooming: boolean;
  onDone: (task: TaskId) => void;
  onUndo: (task: TaskId) => void;
  onOpenZukan: () => void;
  tap?: TapGuard;
}

export function Home({ state, blooming, onDone, onUndo, onOpenZukan, tap = NO_TAP_GUARD }: HomeProps) {
  const [locked, setLocked] = useState<TaskId[]>([]);
  const [confirming, setConfirming] = useState<TaskId | null>(null);
  const [, setTick] = useState(0);
  // ボタンごとの連打ロック（別ボタンを押しても解除されない）
  const lockRef = useRef<Set<TaskId>>(new Set());
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    // 日付をまたいだ（午前3時など）あと戻ってきたときに表示を更新する
    const refresh = () => setTick((n) => n + 1);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    const timers = timersRef.current;
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  const g = growth(state);
  // お話が無いカードは数えない（ずかんの枠と数を合わせる）
  const collected = state.cards.filter((c) => STORY_IDS.indexOf(c.id) !== -1).length;
  const done = doneToday(state, new Date());

  function lock(task: TaskId) {
    lockRef.current.add(task);
    setLocked(Array.from(lockRef.current));
    timersRef.current.push(
      setTimeout(() => {
        lockRef.current.delete(task);
        setLocked(Array.from(lockRef.current));
      }, TAP_LOCK_MS),
    );
  }

  // 1回のタップで読み上げは1つだけ（続けて speak すると前の分が切れる）
  const tapTask = tap.guard((task: TaskId) => {
    if (lockRef.current.has(task)) return;
    lock(task);
    const label = TASK_VIEW[task].label;
    if (doneToday(state, new Date()).indexOf(task) !== -1) {
      tap.mark();
      setConfirming(task);
      speak(label + ' とりけす？');
    } else {
      speak(label + ' できた！'); // 咲くときは、お祝いの読み上げに置き換わる
      onDone(task);
    }
  });

  const answer = tap.guard((yes: boolean) => {
    const task = confirming;
    speak(yes ? 'はい' : 'いいえ');
    tap.mark();
    setConfirming(null);
    if (yes && task !== null) onUndo(task);
  });

  return (
    <main className="screen home">
      <section className="flower-area">
        <Flower kind={state.flower} growth={g} blooming={blooming} />
        <p className="remaining">{'あと ' + (PER_BLOOM - g) + ' つで さくよ！'}</p>
      </section>
      <section className="tasks">
        {TASKS.map((task) => {
          const v = TASK_VIEW[task];
          const isDone = done.indexOf(task) !== -1;
          return (
            <button
              key={task}
              type="button"
              className={'big-button task' + (isDone ? ' done' : '')}
              disabled={locked.indexOf(task) !== -1 || confirming !== null}
              onClick={() => tapTask(task)}
            >
              <span className="task-inner">
                <span className="icon" aria-hidden="true">{v.icon}</span>
                <span className="label">{v.label}</span>
                {isDone && (
                  <span className="check" aria-hidden="true">
                    ✅
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </section>
      <button
        type="button"
        className="big-button zukan-button"
        onClick={tap.guard(() => {
          speak('ずかん');
          onOpenZukan();
        })}
      >
        <BtnIcon symbol={ICON.zukan} />
        <span>{'ずかん ' + collected + 'まい'}</span>
      </button>
      {confirming !== null && (
        <div className="overlay" role="dialog" aria-label="とりけす？">
          <div className="dialog">
            <p className="dialog-text">とりけす？</p>
            <button type="button" className="big-button" onClick={() => answer(true)}>
              <BtnIcon symbol={ICON.yes} />
              はい
            </button>
            <button type="button" className="big-button" onClick={() => answer(false)}>
              <BtnIcon symbol={ICON.no} />
              いいえ
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
