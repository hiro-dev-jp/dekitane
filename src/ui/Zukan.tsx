import { SPECIAL_STORIES, STORIES } from '../content/stories';
import { speak } from '../speech/speak';
import { STORY_SPEECH } from '../content/storySpeech';
import type { FlowerId } from '../domain/game';
import type { Story } from '../domain/stories';
import { BtnIcon, ICON } from './BtnIcon';
import { Garden } from './Garden';
import { NO_TAP_GUARD, type TapGuard } from './tapGuard';

interface ZukanProps {
  owned: string[];
  /** はなばたけ に ならべる花（さいた順）。省くと はなばたけ を出さない */
  garden?: FlowerId[];
  onOpen: (id: string) => void;
  onClose: () => void;
  /** おうちの方のメニューを開く（省くと ボタンを出さない） */
  onParent?: () => void;
  tap?: TapGuard;
}

/** お話の枠を ならべる。持っていない お話は「？」（とくべつは ★） */
function StoryGrid({
  stories,
  owned,
  onOpen,
  tap,
  special = false,
}: {
  stories: Story[];
  owned: string[];
  onOpen: (id: string) => void;
  tap: TapGuard;
  special?: boolean;
}) {
  return (
    <ul className={'zukan-grid' + (special ? ' special' : '')}>
      {stories.map((s) => (
        <li key={s.id} className="zukan-cell">
          {owned.indexOf(s.id) !== -1 ? (
            <button
              type="button"
              className="big-button zukan-slot"
              onClick={tap.guard(() => {
                speak(STORY_SPEECH[s.id] ? STORY_SPEECH[s.id].title : s.title);
                onOpen(s.id);
              })}
            >
              <img className="zukan-thumb" src={s.image} alt="" />
              <span className="zukan-name">{s.title}</span>
            </button>
          ) : (
            <button
              type="button"
              className="big-button zukan-slot zukan-empty"
              aria-label="まだ"
              onClick={() => speak('まだ')}
            >
              {special ? '★' : '？'}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Zukan({ owned, garden, onOpen, onClose, onParent, tap = NO_TAP_GUARD }: ZukanProps) {
  return (
    <main className="screen zukan">
      <div className="zukan-scroll">
        {garden && <Garden flowers={garden} />}
        <h2 className="zukan-heading">とくべつな おはなし</h2>
        <p className="zukan-hint">10かい さくごとに とどくよ</p>
        <StoryGrid stories={SPECIAL_STORIES} owned={owned} onOpen={onOpen} tap={tap} special={true} />
        <h2 className="zukan-heading">おはなし</h2>
        <StoryGrid stories={STORIES} owned={owned} onOpen={onOpen} tap={tap} />
      </div>
      <button
        type="button"
        className="big-button zukan-back"
        onClick={tap.guard(() => {
          speak('もどる');
          onClose();
        })}
      >
        <BtnIcon symbol={ICON.back} />
        もどる
      </button>
      <p className="app-version">
        {'ばん ' + __APP_VERSION__}
        {onParent && (
          <button type="button" className="parent-link" onClick={tap.guard(onParent)}>
            おうちの方
          </button>
        )}
      </p>
    </main>
  );
}
