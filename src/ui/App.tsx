import { useEffect, useState } from 'react';
import { initialState, markDone, setFlower, undo, type FlowerId, type GameState, type TaskId } from '../domain/game';
import { STORIES } from '../content/stories';
import { load, save } from '../storage/storage';
import { speak } from '../speech/speak';
import { BtnIcon, ICON } from './BtnIcon';
import { Home } from './Home';
import { Flower } from './Flower';
import { FlowerPicker } from './FlowerPicker';
import { Setup } from './Setup';
import { StoryView } from './StoryView';
import { useTapGuard, type TapGuard } from './tapGuard';
import { Zukan } from './Zukan';

const STORY_IDS = STORIES.map((s) => s.id);

type Screen =
  | { kind: 'home' }
  | { kind: 'bloom'; cardId: string | null }
  | { kind: 'story'; id: string; back: 'pick' | 'zukan' }
  | { kind: 'pick' }
  | { kind: 'zukan' };

const HOME: Screen = { kind: 'home' };
const ALL_COLLECTED = 'ぜんぶ あつめたね！ ずかんで よみかえせるよ';

/** 咲いたときのお祝い。新しいカードがあれば「おはなし を よむ」、無ければ全部集め済みの案内 */
function Celebration({
  cardId,
  flower,
  onRead,
  onClose,
  tap,
}: {
  cardId: string | null;
  flower: FlowerId;
  onRead: (id: string) => void;
  onClose: () => void;
  tap: TapGuard;
}) {
  const message = cardId === null ? 'さいたよ！ ' + ALL_COLLECTED : 'さいたよ！';
  useEffect(() => {
    speak(message);
  }, [message]);

  return (
    <div className="overlay" role="dialog" aria-label="さいたよ！">
      <div className="dialog celebration">
        <Flower kind={flower} growth={0} blooming={true} />
        <p className="dialog-text">さいたよ！</p>
        {cardId === null ? (
          <p className="dialog-note">{ALL_COLLECTED}</p>
        ) : null}
        {cardId !== null ? (
          <button
            type="button"
            className="big-button"
            onClick={tap.guard(() => {
              speak('おはなし を よむ');
              onRead(cardId);
            })}
          >
            <BtnIcon symbol={ICON.read} />
            おはなし を よむ
          </button>
        ) : (
          <button
            type="button"
            className="big-button"
            onClick={tap.guard(() => {
              speak('とじる');
              onClose();
            })}
          >
            <BtnIcon symbol={ICON.close} />
            とじる
          </button>
        )}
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
      // 咲いたあとの流れで読んだお話は、閉じたら つぎの はな えらび
      const back: Screen = screen.back === 'zukan' ? { kind: 'zukan' } : { kind: 'pick' };
      return <StoryView story={story} onClose={() => setScreen(back)} tap={tap} />;
    }
  }

  if (screen.kind === 'zukan') {
    return (
      <Zukan
        owned={state.cards.map((c) => c.id)}
        onOpen={(id) => setScreen({ kind: 'story', id, back: 'zukan' })}
        onClose={() => setScreen(HOME)}
        tap={tap}
      />
    );
  }

  return (
    <>
      <Home
        state={state}
        blooming={false}
        tap={tap}
        onDone={(task: TaskId) => {
          const r = markDone(state, task, new Date(), STORY_IDS);
          update(r.state);
          if (r.bloomed) setScreen({ kind: 'bloom', cardId: r.newCardId });
        }}
        onUndo={(task: TaskId) => update(undo(state, task, new Date()))}
        onOpenZukan={() => setScreen({ kind: 'zukan' })}
      />
      {screen.kind === 'bloom' && (
        <Celebration
          cardId={screen.cardId}
          flower={state.flower}
          onRead={(id) => setScreen({ kind: 'story', id, back: 'pick' })}
          onClose={() => setScreen({ kind: 'pick' })}
          tap={tap}
        />
      )}
      {screen.kind === 'pick' && (
        <FlowerPicker
          title="つぎ は どの はな に する？"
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
