import { useEffect, useState } from 'react';
import { TASKS, allDoneToday, awardCard, doneToday, fillDay, gardenFlowers, initialState, markDone, newlyUnlocked, setFlower, undo, type FlowerId, type GameState, type TaskId } from '../domain/game';
import { dayKey, jpDate } from '../domain/day';
import { buy, dayPoints, earned, eatBento, placeToy } from '../domain/shop';
import { SPECIAL_IDS, STORY_IDS, findStory } from '../content/stories';
import { load, save } from '../storage/storage';
import { speak } from '../speech/speak';
import { BtnIcon, ICON } from './BtnIcon';
import { CardReveal } from './CardReveal';
import { Home } from './Home';
import { Flower } from './Flower';
import { FLOWER_NAME, FlowerPicker } from './FlowerPicker';
import { ParentCheck } from './ParentCheck';
import { ParentMenu } from './ParentMenu';
import { Room } from './Room';
import { Setup } from './Setup';
import { Shop } from './Shop';
import { StoryView } from './StoryView';
import { useTapGuard, type TapGuard } from './tapGuard';
import { Zukan } from './Zukan';

type Screen =
  | { kind: 'home' }
  | { kind: 'bloom' }
  | { kind: 'parent' }
  | { kind: 'story'; id: string; back: 'home' | 'zukan' }
  | { kind: 'reveal'; id: string; unlocked: FlowerId[]; points: number }
  | { kind: 'pick' }
  | { kind: 'shop' }
  | { kind: 'room' }
  | { kind: 'zukan' }
  | { kind: 'zukanParent'; approved: boolean };

const HOME: Screen = { kind: 'home' };
/** 名前で ほめる 読み上げ（名前が無ければ 名前なし） */
export function bloomMessage(name: string): string {
  const n = name.replace(/^[ \u3000]+|[ \u3000]+$/g, '');
  return (n ? n + '、' : '') + '咲いたね！ がんばったね。おうちの人に見せてね。';
}

/** 記録なおし の結果の文（おうちの方向け） */
function fillMessage(key: string, cardId: string | null, unlocked: FlowerId[], points: number): string {
  let text = jpDate(key) + 'を なおしました。';
  if (cardId !== null) {
    text += (SPECIAL_IDS.indexOf(cardId) !== -1 ? 'とくべつな お話' : 'お話') + 'が1つ ずかんに入りました。';
  }
  if (unlocked.length > 0) {
    text += '「' + unlocked.map((f) => FLOWER_NAME[f]).join('」「') + '」が えらべるように なりました。';
  }
  if (points > 0) text += 'つかえる ポイントが ' + points + ' ふえました。';
  return text;
}

/** 今日の やること が全部できたときのお祝い。お話は おうちの人 の確認のあとで読める */
function Celebration({
  name,
  flower,
  onAskParent,
  onLater,
  tap,
}: {
  name: string;
  flower: FlowerId;
  onAskParent: () => void;
  onLater: () => void;
  tap: TapGuard;
}) {
  useEffect(() => {
    speak(bloomMessage(name));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="overlay" role="dialog" aria-label="さいたよ！">
      <div className="dialog celebration">
        <Flower kind={flower} growth={TASKS.length} total={TASKS.length} blooming={true} />
        <p className="dialog-text">さいたよ！</p>
        {name && <p className="dialog-note praise">{name}、がんばったね！</p>}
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
    const story = findStory(screen.id);
    if (story) {
      // 花は ホームの花を押せば いつでも かえられるので、お話のあとは ホームに戻る
      const back: Screen = screen.back === 'zukan' ? { kind: 'zukan' } : HOME;
      return <StoryView story={story} onClose={() => setScreen(back)} tap={tap} />;
    }
  }

  if (screen.kind === 'reveal') {
    const story = findStory(screen.id);
    if (story) {
      return (
        <CardReveal
          story={story}
          unlocked={screen.unlocked}
          special={SPECIAL_IDS.indexOf(story.id) !== -1}
          points={screen.points}
          tap={tap}
          onRead={() => setScreen({ kind: 'story', id: story.id, back: 'home' })}
        />
      );
    }
  }

  if (screen.kind === 'shop') {
    return (
      <Shop
        state={state}
        tap={tap}
        onBuy={(id) => update(buy(state, id, new Date()))}
        onClose={() => setScreen(HOME)}
        onOpenRoom={() => setScreen({ kind: 'room' })}
      />
    );
  }

  if (screen.kind === 'room') {
    return (
      <Room
        state={state}
        tap={tap}
        onEat={() => update(eatBento(state))}
        onPlace={(id, place) => update(placeToy(state, id, place))}
        onClose={() => setScreen(HOME)}
        onOpenShop={() => setScreen({ kind: 'shop' })}
      />
    );
  }

  if (screen.kind === 'zukan' || screen.kind === 'zukanParent') {
    const current = state;
    return (
      <>
        <Zukan
          owned={current.cards.map((c) => c.id)}
          garden={gardenFlowers(current)}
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
            state={current}
            now={new Date()}
            onFill={(key, tasks) => {
              const at = new Date();
              const r = fillDay(current, key, tasks, at, STORY_IDS, SPECIAL_IDS);
              update(r.state);
              return fillMessage(key, r.cardId, newlyUnlocked(current, r.state), earned(r.state, at) - earned(current, at));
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
        onOpenShop={() => setScreen({ kind: 'shop' })}
        onOpenRoom={() => setScreen({ kind: 'room' })}
        onAskParent={() => setScreen({ kind: 'parent' })}
        onChangeFlower={() => setScreen({ kind: 'pick' })}
      />
      {screen.kind === 'bloom' && (
        <Celebration
          name={state.name}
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
            const at = new Date();
            const r = awardCard(state, at, STORY_IDS, SPECIAL_IDS);
            update(r.state);
            setScreen(
              r.cardId === null
                ? HOME
                : { kind: 'reveal', id: r.cardId, unlocked: newlyUnlocked(state, r.state), points: dayPoints(r.state, dayKey(at)) },
            );
          }}
        />
      )}
      {screen.kind === 'pick' && (
        <FlowerPicker
          title="どの はな に する？"
          current={state.flower}
          record={state}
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
