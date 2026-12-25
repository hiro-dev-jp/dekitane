import { useEffect, useState } from 'react';
import type { FlowerId } from '../domain/game';
import type { Story } from '../domain/stories';
import { STORY_SPEECH } from '../content/storySpeech';
import { speak } from '../speech/speak';
import { BtnIcon, ICON } from './BtnIcon';
import { Flower } from './Flower';
import { FLOWER_NAME } from './FlowerPicker';
import { NO_TAP_GUARD, type TapGuard } from './tapGuard';

interface CardRevealProps {
  story: Story;
  /** このカードで あたらしく えらべるように なった花 */
  unlocked: FlowerId[];
  /** 10回ごとに とどく とくべつな おはなし（金色のカード） */
  special?: boolean;
  /** この日の分として つかえるように なった ポイント（0なら出さない） */
  points?: number;
  onRead: () => void;
  tap?: TapGuard;
}

/** とどいた お話カード を めくって見る。めくると 絵と題が出て、「よむ」で お話へ */
export function CardReveal({ story, unlocked, special = false, points = 0, onRead, tap = NO_TAP_GUARD }: CardRevealProps) {
  const [open, setOpen] = useState(false);

  const arrived = (special ? 'とくべつな ' : '') + 'おはなし が とどいたよ';

  useEffect(() => {
    speak(arrived);
  }, [arrived]);

  const title = STORY_SPEECH[story.id] ? STORY_SPEECH[story.id].title : story.title;
  const newNames = unlocked.map((f) => FLOWER_NAME[f]).join(' と ');

  return (
    <main className={'screen card-reveal' + (special ? ' special' : '')}>
      {!open ? (
        <>
          <p className="reveal-text">{arrived}</p>
          <div className="reveal-card reveal-back" aria-hidden="true">
            {special ? '★' : '？'}
          </div>
          <button
            type="button"
            className="big-button reveal-button"
            onClick={tap.guard(() => {
              speak(newNames ? title + '。' + newNames + ' が えらべるように なったよ' : title);
              setOpen(true);
            })}
          >
            めくる
          </button>
        </>
      ) : (
        <>
          <div className="reveal-card reveal-front">
            <img className="reveal-image" src={story.image} alt="" />
            <p className="reveal-title">{story.title}</p>
          </div>
          {points > 0 && <p className="reveal-points">{'⭐ ' + points + 'ポイント つかえるよ！'}</p>}
          {unlocked.length > 0 && (
            <div className="reveal-unlock">
              <span className="reveal-unlock-art" aria-hidden="true">
                {unlocked.map((f) => (
                  <Flower key={f} kind={f} growth={1} total={1} blooming={true} />
                ))}
              </span>
              <p className="reveal-unlock-text">あたらしい はな：{newNames} が えらべるよ</p>
            </div>
          )}
          <button
            type="button"
            className="big-button reveal-button"
            onClick={tap.guard(() => {
              speak('よむ');
              onRead();
            })}
          >
            <BtnIcon symbol={ICON.read} />
            よむ
          </button>
        </>
      )}
    </main>
  );
}
