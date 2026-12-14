import { useEffect, useState } from 'react';
import { TASKS, allDoneToday, awardCard, doneToday, fillYesterday, initialState, markDone, setFlower, undo, yesterdayKey, type FlowerId, type GameState, type TaskId } from '../domain/game';
import { STORIES } from '../content/stories';
import { load, save } from '../storage/storage';
import { speak } from '../speech/speak';
import { BtnIcon, ICON } from './BtnIcon';
import { Home } from './Home';
import { Flower } from './Flower';
import { FlowerPicker } from './FlowerPicker';
import { ParentCheck } from './ParentCheck';
import { ParentMenu } from './ParentMenu';
import { Setup } from './Setup';
import { StoryView } from './StoryView';
import { useTapGuard, type TapGuard } from './tapGuard';
import { Zukan } from './Zukan';

const STORY_IDS = STORIES.map((s) => s.id);

type Screen =
  | { kind: 'home' }
  | { kind: 'bloom' }
  | { kind: 'parent' }
  | { kind: 'story'; id: string; back: 'home' | 'zukan' }
  | { kind: 'pick' }
  | { kind: 'zukan' }
  | { kind: 'zukanParent'; approved: boolean };

const HOME: Screen = { kind: 'home' };
const BLOOM_MESSAGE = 'さいたよ！ おうちのひと に みせてね';

/** 今日の やること が全部できたときのお祝い。お話は おうちの人 の確認のあとで読める */
function Celebration({
  flower,
  onAskParent,
  onLater,
  tap,
}: {
  flower: FlowerId;
  onAskParent: () => void;
  onLater: () => void;
  tap: TapGuard;
}) {
  useEffect(() => {
    speak(BLOOM_MESSAGE);
  }, []);

  return (
    <div className="overlay" role="dialog" aria-label="さいたよ！">
      <div className="dialog celebration">
        <Flower kind={flower} growth={TASKS.length} total={TASKS.length} blooming={true} />
        <p className="dialog-text">さいたよ！</p>
        <p className="dialog-note">おうちのひと に みせてね</p>
        <button
          type="button"
          className="big-button"
          onClick={tap.guard(() => {
            speak('おうちのひと に みせる');
            onAskParent();
          })}
        >
          <BtnIcon symbol={ICON.parent} />
          おうちのひと に みせる
        </button>
        <button
          type="button"
          className="big-button"
          onClick={tap.guard(() => {
            speak('あとで');
            onLater();
          })}
        >
          <BtnIcon symbol={ICON.close} />
          あとで
        </button>
      </div>
    </div>
  );
}

export function App() {
  const [state, setState] = useState<GameState | null>(() => load());
  const [screen, setScreenRaw] = useState<Screen>(HOME);
  const tap = useTapGuard();

  // 画面を変えるときは必ずここを通し、直後の重なったタップを無視する
  function setScreen(next: Screen) {
    tap.mark();
    setScreenRaw(next);
  }

  function update(next: GameState) {
    setState(next);
    save(next); // 保存できなくても、その場では遊べる
  }

  if (state === null) {
    return <Setup onStart={(name, flower) => update(initialState(name, flower))} />;
  }

  if (screen.kind === 'story') {
    const story = STORIES.filter((s) => s.id === screen.id)[0];
    if (story) {
      // 花は ホームの花を押せば いつでも かえられるので、お話のあとは ホームに戻る
      const back: Screen = screen.back === 'zukan' ? { kind: 'zukan' } : HOME;
      return <StoryView story={story} onClose={() => setScreen(back)} tap={tap} />;
    }
  }

  if (screen.kind === 'zukan' || screen.kind === 'zukanParent') {
    const current = state;
    return (
      <>
        <Zukan
          owned={current.cards.map((c) => c.id)}
          onOpen={(id) => setScreen({ kind: 'story', id, back: 'zukan' })}
          onClose={() => setScreen(HOME)}
          onParent={() => setScreen({ kind: 'zukanParent', approved: false })}
          tap={tap}
        />
        {screen.kind === 'zukanParent' && !screen.approved && (
          <ParentCheck
            tap={tap}
            note="おうちの方のメニューを ひらくには、計算の答えを入れてください。"
            onCancel={() => setScreen({ kind: 'zukan' })}
            onApprove={() => setScreen({ kind: 'zukanParent', approved: true })}
          />
        )}
        {screen.kind === 'zukanParent' && screen.approved && (
          <ParentMenu
            tap={tap}
            yesterday={yesterdayKey(new Date())}
            onFillYesterday={() => {
              const r = fillYesterday(current, new Date(), STORY_IDS);
              update(r.state);
              return r.cardId !== null;
            }}
            onClose={() => setScreen({ kind: 'zukan' })}
          />
        )}
      </>
    );
  }

  return (
    <>
      <Home
        state={state}
        blooming={false}
        tap={tap}
        onDone={(task: TaskId) => {
          const r = markDone(state, task, new Date());
          update(r.state);
          if (r.bloomed) setScreen({ kind: 'bloom' });
        }}
        onUndo={(task: TaskId) => update(undo(state, task, new Date()))}
        onOpenZukan={() => setScreen({ kind: 'zukan' })}
        onAskParent={() => setScreen({ kind: 'parent' })}
        onChangeFlower={() => setScreen({ kind: 'pick' })}
      />
      {screen.kind === 'bloom' && (
        <Celebration
          flower={state.flower}
          onAskParent={() => setScreen({ kind: 'parent' })}
          onLater={() => setScreen(HOME)}
          tap={tap}
        />
      )}
      {screen.kind === 'parent' && (
        <ParentCheck
          tap={tap}
          onCancel={() => setScreen(HOME)}
          onApprove={() => {
            const r = awardCard(state, new Date(), STORY_IDS);
            update(r.state);
            speak('おはなし が とどいたよ');
            setScreen(r.cardId === null ? HOME : { kind: 'story', id: r.cardId, back: 'home' });
          }}
        />
      )}
      {screen.kind === 'pick' && (
        <FlowerPicker
          title="どの はな に する？"
          current={state.flower}
          growth={{
            done: doneToday(state, new Date()).length,
            total: TASKS.length,
            blooming: allDoneToday(state, new Date()),
          }}
          onCancel={() => setScreen(HOME)}
          tap={tap}
          onPick={(f) => {
            update(setFlower(state, f));
            setScreen(HOME);
          }}
        />
      )}
    </>
  );
}
