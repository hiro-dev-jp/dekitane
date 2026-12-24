import { useEffect } from 'react';
import { FLOWERS, FLOWER_UNLOCK, daysLeft, initialState, isUnlocked, type FlowerId, type GameState } from '../domain/game';
import { speak } from '../speech/speak';
import { BtnIcon, ICON } from './BtnIcon';
import { Flower } from './Flower';
import { NO_TAP_GUARD, type TapGuard } from './tapGuard';

export const FLOWER_NAME: Record<FlowerId, string> = {
  sakura: 'さくら',
  himawari: 'ひまわり',
  tulip: 'チューリップ',
  asagao: 'あさがお',
  hasu: 'はす',
  niji: 'にじいろの はな',
};

/** はじめて えらぶとき（まだ記録が無い） */
const NO_RECORD = initialState('', 'sakura');

interface FlowerPickerProps {
  title: string;
  onPick: (f: FlowerId) => void;
  /** あると「とじる」ボタンを出す（ホームから開いたとき） */
  onCancel?: () => void;
  /** 今の花の育ち具合。あれば その段階の絵で見せる（無ければ 咲いた絵） */
  growth?: { done: number; total: number; blooming: boolean };
  /** 今 育てている花（しるしを付ける） */
  current?: FlowerId;
  /** いままでの記録。花によっては さいた日の数で えらべるようになる（無ければ 記録なし） */
  record?: GameState;
  tap?: TapGuard;
}

/** はなを えらぶ。出たときに title を読み、ボタンは名前を1つだけ読む */
export function FlowerPicker({ title, onPick, onCancel, growth, current, record = NO_RECORD, tap = NO_TAP_GUARD }: FlowerPickerProps) {
  useEffect(() => {
    speak(title);
  }, [title]);

  const now = new Date();

  return (
    <div className="overlay" role="dialog" aria-label={title}>
      <div className="dialog picker">
        <p className="dialog-text">{title}</p>
        <div className="picker-grid">
          {FLOWERS.map((f) => {
            const open = isUnlocked(record, f);
            const rest = daysLeft(record, f, now);
            const streak = FLOWER_UNLOCK[f].by === 'streak';
            return (
              <button
                key={f}
                type="button"
                className={'big-button picker-button' + (f === current ? ' current' : '') + (open ? '' : ' locked')}
                onClick={tap.guard(() => {
                  if (!open) {
                    // まだ えらべない花は、あと何回で えらべるかを読むだけ
                    speak('あと ' + rest + (streak ? 'にち つづけて さいたら えらべるよ' : 'かい さいたら えらべるよ'));
                    return;
                  }
                  speak(FLOWER_NAME[f]);
                  onPick(f);
                })}
              >
                <span className="picker-art" aria-hidden="true">
                  {growth && open ? (
                    <Flower kind={f} growth={growth.done} total={growth.total} blooming={growth.blooming} />
                  ) : (
                    <Flower kind={f} growth={0} total={1} blooming={true} />
                  )}
                </span>
                <span className="picker-name">{FLOWER_NAME[f]}</span>
                {!open && <span className="picker-lock">{'🔒 あと ' + rest + (streak ? 'にち つづけて' : 'かい')}</span>}
              </button>
            );
          })}
        </div>
        {onCancel && (
          <button
            type="button"
            className="big-button"
            onClick={tap.guard(() => {
              speak('とじる');
              onCancel();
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
