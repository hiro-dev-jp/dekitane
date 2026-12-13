import { useEffect } from 'react';
import { FLOWERS, type FlowerId } from '../domain/game';
import { speak } from '../speech/speak';
import { Flower } from './Flower';
import { NO_TAP_GUARD, type TapGuard } from './tapGuard';

const FLOWER_NAME: Record<FlowerId, string> = {
  sakura: 'さくら',
  himawari: 'ひまわり',
};

interface FlowerPickerProps {
  title: string;
  onPick: (f: FlowerId) => void;
  tap?: TapGuard;
}

/** はなを えらぶ。出たときに title を読み、ボタンは名前を1つだけ読む */
export function FlowerPicker({ title, onPick, tap = NO_TAP_GUARD }: FlowerPickerProps) {
  useEffect(() => {
    speak(title);
  }, [title]);

  return (
    <div className="overlay" role="dialog" aria-label={title}>
      <div className="dialog picker">
        <p className="dialog-text">{title}</p>
        {FLOWERS.map((f) => (
          <button
            key={f}
            type="button"
            className="big-button picker-button"
            onClick={tap.guard(() => {
              speak(FLOWER_NAME[f]);
              onPick(f);
            })}
          >
            <span className="picker-art" aria-hidden="true">
              <Flower kind={f} growth={0} total={1} blooming={true} />
            </span>
            <span className="picker-name">{FLOWER_NAME[f]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
