import { useEffect } from 'react';
import type { Story } from '../domain/stories';
import { speak, stopSpeaking } from '../speech/speak';

interface StoryViewProps {
  story: Story;
  onClose: () => void;
}

export function StoryView({ story, onClose }: StoryViewProps) {
  // 閉じる・画面が変わるときは読み上げを止める
  useEffect(() => () => stopSpeaking(), []);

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
          onClick={() => speak(story.body + ' ' + story.question, story.audio)}
        >
          きく
        </button>
        <button
          type="button"
          className="big-button"
          onClick={() => {
            stopSpeaking();
            onClose();
            speak('とじる');
          }}
        >
          とじる
        </button>
      </div>
    </main>
  );
}
