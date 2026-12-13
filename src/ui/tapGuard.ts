import { useRef } from 'react';

/** 画面やダイアログが切り替わった直後に、重なった場所への2回目のタップを無視する時間 */
export const TRANSITION_GUARD_MS = 400;

export interface TapGuard {
  /** 画面・ダイアログが切り替わったことを記録する */
  mark: () => void;
  /** 切り替わり直後なら何もしないハンドラにする */
  guard: <A extends unknown[]>(fn: (...args: A) => void) => (...args: A) => void;
}

export const NO_TAP_GUARD: TapGuard = {
  mark: () => undefined,
  guard: (fn) => fn,
};

export function useTapGuard(): TapGuard {
  const lastRef = useRef(0);
  const ref = useRef<TapGuard | null>(null);
  if (ref.current === null) {
    ref.current = {
      mark: () => {
        lastRef.current = Date.now();
      },
      guard: (fn) =>
        (...args) => {
          const elapsed = Date.now() - lastRef.current;
          // 時計が戻っても固まらないよう、負の値は無視しない
          if (elapsed >= 0 && elapsed < TRANSITION_GUARD_MS) return;
          fn(...args);
        },
    };
  }
  return ref.current;
}
