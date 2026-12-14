import { useState } from 'react';
import { BtnIcon, ICON } from './BtnIcon';
import { NO_TAP_GUARD, type TapGuard } from './tapGuard';

interface ParentMenuProps {
  /** きのうの日付キー（YYYY-MM-DD） */
  yesterday: string;
  /** きのうを 全部できた にする。わたした お話があれば true */
  onFillYesterday: () => boolean;
  onClose: () => void;
  tap?: TapGuard;
}

/** YYYY-MM-DD → 12月13日 */
function jpDate(key: string): string {
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(key);
  return m ? Number(m[1]) + '月' + Number(m[2]) + '日' : key;
}

/**
 * おうちの方のメニュー（かけ算の確認のあとに出る）。
 * 記録が消えた・つけ忘れたときに、きのうの分を 全部できた にできる。読み上げはしない。
 */
export function ParentMenu({ yesterday, onFillYesterday, onClose, tap = NO_TAP_GUARD }: ParentMenuProps) {
  const [result, setResult] = useState<string | null>(null);
  const day = jpDate(yesterday);

  return (
    <div className="overlay" role="dialog" aria-label="おうちの方のメニュー">
      <div className="dialog parent-check">
        <p className="parent-lead">おうちの方のメニュー</p>
        {result === null ? (
          <>
            <p className="parent-note">
              記録が消えたときや、つけ忘れたときに使います。{day}の やること を全部できたにして、まだなら お話を1つ ずかんに入れます。
            </p>
            <button
              type="button"
              className="big-button parent-menu-fill"
              aria-label={'きのう（' + day + '）を できたにする'}
              onClick={tap.guard(() => {
                const gave = onFillYesterday();
                setResult(day + 'を 全部できたに しました。' + (gave ? 'お話が1つ ずかんに 入りました。' : ''));
              })}
            >
              <span className="parent-menu-label">
                {'きのう（' + day + '）を'}
                <br />
                できたにする
              </span>
            </button>
          </>
        ) : (
          <p className="parent-note" role="status">
            {result}
          </p>
        )}
        <button type="button" className="big-button" onClick={tap.guard(onClose)}>
          <BtnIcon symbol={ICON.close} />
          とじる
        </button>
      </div>
    </div>
  );
}
