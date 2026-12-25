import { useEffect, useRef, useState } from 'react';
import { TASKS, allDoneToday, doneToday, needsApproval, type GameState, type TaskId } from '../domain/game';
import { ALL_STORIES } from '../content/stories';
import { speak } from '../speech/speak';
import { BtnIcon, ICON } from './BtnIcon';
import { Flower } from './Flower';
import { Points } from './Points';
import { NO_TAP_GUARD, type TapGuard } from './tapGuard';

/** 押した直後にボタンを無効にしておく時間（連打防止） */
export const TAP_LOCK_MS = 800;

/**
 * icon・label は画面用（ひらがな）。say は読み上げ用の短い言い方、done は「できた」のときの読み上げ。
 * 機械の声は漢字まじりのほうが自然に読むので、読み上げは別に持つ。
 */
export const TASK_VIEW: Record<TaskId, { icon: string; label: string; say: string; done: string }> = {
  gohan: { icon: '🍚', label: 'ごはん', say: 'ご飯', done: 'ご飯を食べたね！' },
  yasai: { icon: '🥕', label: 'やさい を たべる', say: '野菜', done: '野菜も食べられたね！' },
  hamigaki: { icon: '😁', label: 'はみがき', say: '歯みがき', done: '歯みがきできたね！' },
  ofuro: { icon: '🛁', label: 'おふろ', say: 'お風呂', done: 'お風呂に入れたね！' },
  // ぬりぬり＝おふろ あがり の ほしつ（家での呼び方）
  nurinuri: { icon: '👐', label: 'ぬりぬり', say: 'ぬりぬり', done: 'ぬりぬりできたね！' },
  pajama: { icon: '👕', label: 'パジャマ に きがえ', say: 'パジャマ', done: 'パジャマに着がえられたね！' },
  okatazuke: { icon: '📦', label: 'おかたづけ', say: 'お片づけ', done: 'お片づけできたね！' },
  shitaku: { icon: '🎒', label: 'あした の したく', say: '明日の支度', done: '明日の支度できたね！' },
  nakayoku: { icon: '🤝', label: 'なかよく できた', say: '仲良く', done: '仲良くできたね！' },
  sunao: { icon: '💗', label: 'すなお で いる', say: '素直', done: '素直にできたね！' },
};

interface HomeProps {
  state: GameState;
  blooming: boolean;
  onDone: (task: TaskId) => void;
  onUndo: (task: TaskId) => void;
  onOpenZukan: () => void;
  onOpenShop: () => void;
  onOpenRoom: () => void;
  /** 全部できたあと「おうちのひと に みせる」を押したとき */
  onAskParent: () => void;
  /** 花を押したとき（花えらび を開く） */
  onChangeFlower: () => void;
  tap?: TapGuard;
}

export function Home({ state, blooming, onDone, onUndo, onOpenZukan, onOpenShop, onOpenRoom, onAskParent, onChangeFlower, tap = NO_TAP_GUARD }: HomeProps) {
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

  const now = new Date();
  // お話が無いカードは数えない（ずかんの枠と数を合わせる）。同じお話を2回もらっても1まい
  const collected = ALL_STORIES.filter((s) => state.cards.some((c) => c.id === s.id)).length;
  const done = doneToday(state, now);
  const bloomedToday = allDoneToday(state, now);
  const waiting = needsApproval(state, now);
  const left = TASKS.length - done.length;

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
    const view = TASK_VIEW[task];
    if (doneToday(state, new Date()).indexOf(task) !== -1) {
      tap.mark();
      setConfirming(task);
      speak(view.say + '、取り消す？');
    } else {
      speak(view.done); // 咲くときは、お祝いの読み上げに置き換わる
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
        <button
          type="button"
          className="flower-button"
          aria-label="はな を かえる"
          onClick={tap.guard(() => {
            onChangeFlower(); // 花えらび が出たときに読み上げる
          })}
        >
          <Flower kind={state.flower} growth={done.length} total={TASKS.length} blooming={blooming || bloomedToday} />
          <span className="flower-change" aria-hidden="true">
            はな を かえる
          </span>
        </button>
        <p className="remaining">{bloomedToday ? 'きょう の はな が さいたよ！' : 'あと ' + left + ' つで さくよ！'}</p>
        <Points state={state} now={now} />
      </section>
      {waiting && (
        <button
          type="button"
          className="big-button parent-button"
          onClick={tap.guard(() => {
            speak('おうちのひと に みせてね');
            onAskParent();
          })}
        >
          <BtnIcon symbol={ICON.parent} />
          おうちのひと に みせる
        </button>
      )}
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
      <nav className="home-nav">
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
        <button
          type="button"
          className="big-button shop-button"
          onClick={tap.guard(() => {
            speak('お店');
            onOpenShop();
          })}
        >
          <BtnIcon symbol={ICON.shop} />
          <span>おみせ</span>
        </button>
        <button
          type="button"
          className="big-button room-button"
          onClick={tap.guard(() => {
            speak('お部屋');
            onOpenRoom();
          })}
        >
          <BtnIcon symbol={ICON.room} />
          <span>おへや</span>
        </button>
      </nav>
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
