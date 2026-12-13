import { useState } from 'react';
import { initialState, markDone, undo, type GameState, type TaskId } from '../domain/game';
import { STORIES } from '../content/stories';
import { load, save } from '../storage/storage';
import { Home } from './Home';
import { Setup } from './Setup';

const STORY_IDS = STORIES.map((s) => s.id);
/** 咲いた演出を出しておく時間（Task 7 で お祝い画面に置き換える） */
const BLOOM_SHOW_MS = 2500;

export function App() {
  const [state, setState] = useState<GameState | null>(() => load());
  // Task 7: ここに お祝い・StoryView の表示状態を足す
  const [bloom, setBloom] = useState<{ cardId: string | null } | null>(null);

  function update(next: GameState) {
    setState(next);
    save(next); // 保存できなくても、その場では遊べる
  }

  function onBloom(cardId: string | null) {
    setBloom({ cardId });
    setTimeout(() => setBloom(null), BLOOM_SHOW_MS);
  }

  if (state === null) {
    return <Setup onStart={(name) => update(initialState(name))} />;
  }

  return (
    <Home
      state={state}
      blooming={bloom !== null}
      onDone={(task: TaskId) => {
        const r = markDone(state, task, new Date(), STORY_IDS);
        update(r.state);
        if (r.bloomed) onBloom(r.newCardId);
      }}
      onUndo={(task: TaskId) => update(undo(state, task, new Date()))}
      onOpenZukan={() => {
        // Task 7 で ずかん を開く
      }}
    />
  );
}
