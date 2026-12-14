import { STORIES } from '../content/stories';
import { speak } from '../speech/speak';
import { STORY_SPEECH } from '../content/storySpeech';
import { BtnIcon, ICON } from './BtnIcon';
import { NO_TAP_GUARD, type TapGuard } from './tapGuard';

interface ZukanProps {
  owned: string[];
  onOpen: (id: string) => void;
  onClose: () => void;
  /** おうちの方のメニューを開く（省くと ボタンを出さない） */
  onParent?: () => void;
  tap?: TapGuard;
}

export function Zukan({ owned, onOpen, onClose, onParent, tap = NO_TAP_GUARD }: ZukanProps) {
  return (
    <main className="screen zukan">
      <div className="zukan-scroll">
        <ul className="zukan-grid">
          {STORIES.map((s) => (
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
                  ？
                </button>
              )}
            </li>
          ))}
        </ul>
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
