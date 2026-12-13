import { useEffect, useRef, useState } from 'react';
import { PER_BLOOM, TASKS, doneToday, growth, type GameState, type TaskId } from '../domain/game';
import { speak } from '../speech/speak';
import { Lotus } from './Lotus';

/** 押した直後にボタンを無効にしておく時間（連打防止） */
export const TAP_LOCK_MS = 800;

const TASK_VIEW: Record<TaskId, { icon: string; label: string }> = {
  gohan: { icon: '🍚', label: 'ごはん' },
  ofuro: { icon: '🛁', label: 'おふろ' },
  neru: { icon: '🛏', label: 'ねるじゅんび' },
};

interface HomeProps {
  state: GameState;
  blooming: boolean;
  onDone: (task: TaskId) => void;
  onUndo: (task: TaskId) => void;
  onOpenZukan: () => void;
}

export function Home({ state, blooming, onDone, onUndo, onOpenZukan }: HomeProps) {
  const [locked, setLocked] = useState<TaskId | null>(null);
  const [confirming, setConfirming] = useState<TaskId | null>(null);
  const lockRef = useRef<TaskId | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  const g = growth(state);
  const done = doneToday(state, new Date());

  function lock(task: TaskId) {
    lockRef.current = task;
    setLocked(task);
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      lockRef.current = null;
      setLocked(null);
    }, TAP_LOCK_MS);
  }

  function tapTask(task: TaskId) {
    if (lockRef.current === task) return;
    lock(task);
    speak(TASK_VIEW[task].label);
    if (done.indexOf(task) !== -1) {
      setConfirming(task);
      speak('とりけす？');
    } else {
      onDone(task);
    }
  }

  function answer(yes: boolean) {
    const task = confirming;
    speak(yes ? 'はい' : 'いいえ');
    setConfirming(null);
    if (yes && task !== null) onUndo(task);
  }

  return (
    <main className="screen home">
      <section className="lotus-area">
        <Lotus growth={g} blooming={blooming} />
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
              disabled={locked === task || confirming !== null}
              onClick={() => tapTask(task)}
            >
              <span className="icon" aria-hidden="true">{v.icon}</span>
              <span className="label">{v.label}</span>
              {isDone && <span className="check">✅</span>}
            </button>
          );
        })}
      </section>
      <button
        type="button"
        className="big-button zukan-button"
        onClick={() => {
          speak('ずかん');
          onOpenZukan();
        }}
      >
        {'ずかん ' + state.cards.length + 'まい'}
      </button>
      {confirming !== null && (
        <div className="overlay" role="dialog" aria-label="とりけす？">
          <div className="dialog">
            <p className="dialog-text">とりけす？</p>
            <button type="button" className="big-button" onClick={() => answer(true)}>
              はい
            </button>
            <button type="button" className="big-button" onClick={() => answer(false)}>
              いいえ
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
