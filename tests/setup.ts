import '@testing-library/jest-dom/vitest';

// Node 25 以降は Node 自身の localStorage を持っていて、jsdom のものを上書きしてしまう
// （--localstorage-file が無いと中身の無い入れ物になり、clear() などが使えない）。
// そのときは jsdom の localStorage に差し替える。古い Node では何もしない。
const dom = (globalThis as unknown as { jsdom?: { window: Window } }).jsdom;
if (dom && typeof globalThis.localStorage?.clear !== 'function') {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    writable: true,
    value: dom.window.localStorage,
  });
}
