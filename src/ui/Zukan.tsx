import { STORIES } from '../content/stories';
import { speak } from '../speech/speak';

interface ZukanProps {
  owned: string[];
  onOpen: (id: string) => void;
  onClose: () => void;
}

export function Zukan({ owned, onOpen, onClose }: ZukanProps) {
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
                  onClick={() => {
                    speak(s.title);
                    onOpen(s.id);
                  }}
                >
                  <img className="zukan-thumb" src={s.image} alt="" />
                  <span className="zukan-name">{s.title}</span>
                </button>
              ) : (
                <div className="zukan-slot zukan-empty" aria-label="まだ">
                  ？
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        className="big-button zukan-back"
        onClick={() => {
          speak('もどる');
          onClose();
        }}
      >
        もどる
      </button>
    </main>
  );
}
