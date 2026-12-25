import { useState } from 'react';
import type { GameState } from '../domain/game';
import { BOX_SIZE, PLACES, getShop, type ToyId } from '../domain/shop';
import { speak } from '../speech/speak';
import { BtnIcon, ICON } from './BtnIcon';
import { ITEM_NAME, ItemArt } from './ItemArt';
import { NO_TAP_GUARD, type TapGuard } from './tapGuard';

interface RoomProps {
  state: GameState;
  onEat: () => void;
  onPlace: (id: ToyId, place: number | null) => void;
  onClose: () => void;
  onOpenShop: () => void;
  tap?: TapGuard;
}

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

/** おへや：お弁当箱と、乗りものを ならべる場所。乗りものを押してから 場所を押すと 移せる */
export function Room({ state, onEat, onPlace, onClose, onOpenShop, tap = NO_TAP_GUARD }: RoomProps) {
  const [picked, setPicked] = useState<ToyId | null>(null);
  const shop = getShop(state);
  const full = shop.box.length >= BOX_SIZE;
  const stored = shop.toys.filter((t) => t.place === null);

  function choose(id: ToyId) {
    if (picked === id) {
      setPicked(null);
      return;
    }
    speak(ITEM_NAME[id].say);
    setPicked(id);
  }

  function pressPlace(place: number) {
    const here = shop.toys.filter((t) => t.place === place)[0];
    if (picked !== null && !(here && here.id === picked)) {
      speak('ここに置いたよ');
      onPlace(picked, place);
      setPicked(null);
    } else if (here) {
      choose(here.id);
    }
  }

  const hint =
    shop.toys.length === 0
      ? 'のりもの は おみせ で かえるよ'
      : picked !== null
        ? 'おきたい ところ を おしてね'
        : 'のりもの を おすと うごかせるよ';

  return (
    <main className="screen room">
      <div className="zukan-scroll">
        <h2 className="zukan-heading">
          おべんとうばこ{shop.bentos > 0 && <span className="bento-count">{'🍱 ' + shop.bentos + 'こ たべたよ'}</span>}
        </h2>
        <div className="bento" role="group" aria-label="おべんとうばこ">
          {range(BOX_SIZE).map((i) => (
            <span key={i} className="bento-cell">
              {shop.box[i] && <ItemArt id={shop.box[i]} />}
            </span>
          ))}
        </div>
        {full ? (
          <button
            type="button"
            className="big-button eat-button"
            onClick={tap.guard(() => {
              speak('いただきます！おいしいね。');
              tap.mark();
              onEat();
            })}
          >
            いただきます！
          </button>
        ) : (
          <p className="zukan-hint">{'あと ' + (BOX_SIZE - shop.box.length) + 'こ で できあがり'}</p>
        )}
        <h2 className="zukan-heading">おへや</h2>
        <p className="zukan-hint">{hint}</p>
        <div className={'places' + (picked !== null ? ' moving' : '')}>
          {range(PLACES).map((i) => {
            const toy = shop.toys.filter((t) => t.place === i)[0];
            return (
              <button
                key={i}
                type="button"
                className={'place' + (toy && toy.id === picked ? ' picked' : '')}
                aria-label={i + 1 + 'ばん' + (toy ? ' ' + ITEM_NAME[toy.id].label : '')}
                onClick={tap.guard(() => pressPlace(i))}
              >
                {toy && <ItemArt id={toy.id} />}
              </button>
            );
          })}
        </div>
        {picked !== null && shop.toys.some((t) => t.id === picked && t.place !== null) && (
          <button
            type="button"
            className="big-button eat-button"
            onClick={tap.guard(() => {
              speak('しまったよ');
              onPlace(picked, null);
              setPicked(null);
            })}
          >
            <BtnIcon symbol="📦" />
            しまう
          </button>
        )}
        {stored.length > 0 && (
          <>
            <h2 className="zukan-heading">しまってある</h2>
            <div className="stored">
              {stored.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={'place' + (t.id === picked ? ' picked' : '')}
                  aria-label={'しまってある ' + ITEM_NAME[t.id].label}
                  onClick={tap.guard(() => choose(t.id))}
                >
                  <ItemArt id={t.id} />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="story-buttons">
        <button
          type="button"
          className="big-button"
          onClick={tap.guard(() => {
            speak('もどる');
            onClose();
          })}
        >
          <BtnIcon symbol={ICON.back} />
          もどる
        </button>
        <button
          type="button"
          className="big-button"
          onClick={tap.guard(() => {
            speak('お店');
            onOpenShop();
          })}
        >
          <BtnIcon symbol={ICON.shop} />
          おみせ
        </button>
      </div>
    </main>
  );
}
