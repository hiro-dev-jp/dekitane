import { useState } from 'react';
import type { GameState } from '../domain/game';
import { BOX_SIZE, FOODS, PRICE, TOYS, buyBlock, getShop, isFood, usable, type ItemId } from '../domain/shop';
import { speak } from '../speech/speak';
import { BtnIcon, ICON } from './BtnIcon';
import { ITEM_NAME, ItemArt } from './ItemArt';
import { Points } from './Points';
import { NO_TAP_GUARD, type TapGuard } from './tapGuard';

interface ShopProps {
  state: GameState;
  onBuy: (id: ItemId) => void;
  onClose: () => void;
  onOpenRoom: () => void;
  tap?: TapGuard;
}

type Dialog = { kind: 'ask' | 'bought'; id: ItemId } | { kind: 'full' };

/** おみせ：つかえる ポイントで 品物を買う。いつでも入れる */
export function Shop({ state, onBuy, onClose, onOpenRoom, tap = NO_TAP_GUARD }: ShopProps) {
  const [dialog, setDialogRaw] = useState<Dialog | null>(null);
  const now = new Date();
  const boxCount = getShop(state).box.length;

  function setDialog(next: Dialog | null) {
    tap.mark();
    setDialogRaw(next);
  }

  const pick = tap.guard((id: ItemId) => {
    const at = new Date();
    const block = buyBlock(state, id, at);
    const name = ITEM_NAME[id].say;
    if (block === 'owned') {
      speak(name + 'は、もう持ってるよ。');
    } else if (block === 'full') {
      speak('お弁当箱がいっぱいだよ。いただきますしてね。');
      setDialog({ kind: 'full' });
    } else if (block === 'short') {
      speak(name + 'は、あと' + (PRICE[id] - usable(state, at)) + 'ポイントで買えるよ。');
    } else {
      speak(name + '、' + PRICE[id] + 'ポイント。買う？');
      setDialog({ kind: 'ask', id });
    }
  });

  const answer = tap.guard((id: ItemId, yes: boolean) => {
    // 聞いている間に 状態が変わって買えなくなっていたら 買ったことにしない
    if (!yes || buyBlock(state, id, new Date()) !== null) {
      speak('いいえ');
      setDialog(null);
      return;
    }
    onBuy(id);
    speak(ITEM_NAME[id].say + (isFood(id) ? 'が、お弁当箱に入ったよ！' : 'が、お部屋に来たよ！'));
    setDialog({ kind: 'bought', id });
  });

  const close = tap.guard(() => {
    speak('とじる');
    setDialog(null);
  });

  const goRoom = tap.guard(() => {
    speak('お部屋');
    onOpenRoom();
  });

  function goods(ids: ItemId[]) {
    return (
      <div className="goods">
        {ids.map((id) => {
          const block = buyBlock(state, id, now);
          const note =
            block === 'owned' ? 'もってるよ' : block === 'short' ? 'あと ' + (PRICE[id] - usable(state, now)) : '';
          return (
            <button key={id} type="button" className={'goods-item' + (block ? ' ' + block : '')} onClick={() => pick(id)}>
              <ItemArt id={id} />
              <span className="goods-name">{ITEM_NAME[id].label}</span>
              <span className="goods-price">{'⭐' + PRICE[id]}</span>
              <span className="goods-note">{note}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <main className="screen shop">
      <h1 className="shop-title">おみせ</h1>
      <Points state={state} now={now} />
      <div className="zukan-scroll">
        <h2 className="zukan-heading">{'おべんとう（' + boxCount + '/' + BOX_SIZE + '）'}</h2>
        {goods(FOODS)}
        <h2 className="zukan-heading">のりもの</h2>
        {goods(TOYS)}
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
        <button type="button" className="big-button" onClick={goRoom}>
          <BtnIcon symbol={ICON.room} />
          おへや
        </button>
      </div>
      {dialog && dialog.kind === 'ask' && (
        <div className="overlay" role="dialog" aria-label="かう？">
          <div className="dialog shop-dialog">
            <ItemArt id={dialog.id} />
            <p className="dialog-note">{ITEM_NAME[dialog.id].label + '　⭐' + PRICE[dialog.id]}</p>
            <p className="dialog-text">かう？</p>
            <button type="button" className="big-button" onClick={() => answer(dialog.id, true)}>
              <BtnIcon symbol={ICON.yes} />
              はい
            </button>
            <button type="button" className="big-button" onClick={() => answer(dialog.id, false)}>
              <BtnIcon symbol={ICON.no} />
              いいえ
            </button>
          </div>
        </div>
      )}
      {dialog && dialog.kind !== 'ask' && (
        <div className="overlay" role="dialog" aria-label={dialog.kind === 'full' ? 'いっぱい' : 'かったよ'}>
          <div className="dialog shop-dialog">
            {dialog.kind === 'bought' && <ItemArt id={dialog.id} />}
            <p className="dialog-note">
              {dialog.kind === 'full'
                ? 'おべんとうばこ が いっぱい！ いただきます してね'
                : isFood(dialog.id)
                  ? 'おべんとうばこ に はいったよ！'
                  : 'おへや に きたよ！'}
            </p>
            <button type="button" className="big-button" onClick={goRoom}>
              <BtnIcon symbol={ICON.room} />
              みにいく
            </button>
            <button type="button" className="big-button" onClick={close}>
              <BtnIcon symbol={ICON.close} />
              とじる
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
