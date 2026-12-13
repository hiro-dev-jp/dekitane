import { useEffect, useRef } from 'react';
import type { Story } from '../domain/stories';
import { speak, stopSpeaking } from '../speech/speak';
import { BtnIcon, ICON } from './BtnIcon';
import { NO_TAP_GUARD, type TapGuard } from './tapGuard';

interface StoryViewProps {
  story: Story;
  onClose: () => void;
  tap?: TapGuard;
}

export function StoryView({ story, onClose, tap = NO_TAP_GUARD }: StoryViewProps) {
  // 「とじる」で閉じるときは、続けて読む「とじる」を止めないよう後片付けで止めない
  const closingRef = useRef(false);
  // 閉じる・画面が変わるときは読み上げを止める
  useEffect(
    () => () => {
      if (!closingRef.current) stopSpeaking();
    },
    [],
  );

  return (
    <main className="screen story-view">
      <div className="story-scroll">
        <img className="story-image" src={story.image} alt="" />
        <h1 className="story-title">{story.title}</h1>
        <p className="story-body">{story.body}</p>
        <p className="story-question">{story.question}</p>
      </div>
      <div className="story-buttons">
        <button
          type="button"
          className="big-button"
          onClick={tap.guard(() => speak(story.body + ' ' + story.question, story.audio))}
        >
          <BtnIcon symbol={ICON.listen} />
          きく
        </button>
        <button
          type="button"
          className="big-button"
          onClick={tap.guard(() => {
            closingRef.current = true;
            speak('とじる'); // speak が先に今の読み上げを止める
            onClose();
          })}
        >
          <BtnIcon symbol={ICON.close} />
          とじる
        </button>
      </div>
    </main>
  );
}
