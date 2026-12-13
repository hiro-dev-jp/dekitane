# 子ども向け生活習慣ゲーム「（仮）はすのはな」 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 子どもが「ごはん・おふろ・ねるじゅんび」を自己申告すると蓮が育ち、9回で1輪咲いてお話カードがもらえる、オフライン動作のホーム画面Webアプリを作る。

**Architecture:** ゲームのルール（日付の区切り・成長・カード付与・取り消し）は `src/domain/` に画面から独立した純粋な関数として置き、テストを先に書く。画面はReactで `src/ui/` に置き、状態は1つの `GameState` をlocalStorageに保存する。ビルド時に古いブラウザ向けの変換（plugin-legacy）と、オフライン用の保存設定（Service Worker＋AppCache）を出力する。

**Tech Stack:** React 18 / TypeScript / Vite / @vitejs/plugin-legacy / vite-plugin-pwa / Vitest / @testing-library/react / jsdom / GitHub Pages

**Spec:** `docs/superpowers/specs/2026-12-12-kids-lotus-habit-game-design.md`

## Global Constraints

- iOS 10.3 の Safari で動くこと（最低ライン）。plugin-legacy の targets は `['ios >= 10', 'safari >= 10']`
- 完全オフラインで動くこと。お話の文章・絵・音声を含め全部を端末に保存する
- iOS 11.3以上は Service Worker、iOS 10 は AppCache で保存する
- 記録は端末の中（localStorage）だけ。外部への送信・解析ツール・CDNからの読み込みは一切しない
- 画面は縦向き・最小 320×568pt で崩れない。タップ領域は 1辺 64px 以上
- 文字はひらがな中心。全ボタンは押すと読み上げる（音声だけで操作できること）
- やることは `gohan`（ごはん）・`ofuro`（おふろ）・`neru`（ねるじゅんび）の3つで固定
- 「できた」合計 **9回で1輪** 咲き、お話カード1枚
- 1日の区切りは **午前3時**
- 「できた」はその日のうちなら取り消せる
- 休んでも枯れない・戻らない。罰の表現を入れない
- ミニゲーム、ランキング、親の管理画面は作らない
- お話は最初に **10話**。Hiroさんが承認したものだけを入れる。「正直」をテーマにした話を必ず1話以上含める
- お話は答えを当てさせない。最後の問いかけは1つだけ

## Review Focus

1. 保存データが壊れている・無い・保存できない（プライベートモード等） → 落ちずに初期状態で起動し、保存できなくてもその場では遊べる（Task 3）
2. 時計が過去に戻った／何日も空いた／午前0〜3時に押した → 落ちず、午前3時区切りのその日として扱う（Task 1・2）
3. 同じボタンを素早く2回押した → 1回分しか数えない（Task 2・6）
4. 日本語の読み上げ音声が無い・読み上げ機能が無い → ボタンもお話も無音で使える（Task 5）
5. 10話すべて集めた後に咲いた → お祝いは出て、落ちず、新しいカードは無い旨を出す（Task 2・7）

---

## ファイル構成

```
kids-lotus-app/
  index.html
  package.json / tsconfig.json / vite.config.ts
  scripts/gen-appcache.mjs        … ビルド後に AppCache の一覧を出力
  public/manifest.webmanifest, icons/
  src/
    domain/day.ts                 … 日付キー（午前3時区切り）
    domain/game.ts                … GameState とルール（完了・取り消し・成長・カード）
    domain/stories.ts             … Story 型と検証
    content/stories.ts            … お話10話のデータ
    storage/storage.ts            … localStorage 読み書き
    speech/speak.ts               … 読み上げ
    ui/App.tsx, Setup.tsx, Home.tsx, Lotus.tsx, StoryView.tsx, Zukan.tsx
    main.tsx
  tests/ … 各モジュールに対応
```

---

### Task 1: プロジェクトの土台と日付キー

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`
- Create: `src/domain/day.ts`
- Test: `tests/domain/day.test.ts`

**Interfaces:**
- Produces: `dayKey(now: Date): string` — 午前3時より前は前日扱い。形式 `YYYY-MM-DD`（端末のローカル時刻）

- [ ] **Step 1: Vite（React + TypeScript）で土台を作り、Vitest・jsdom・Testing Library を入れる。** `npm test` で Vitest が動くこと。この時点では plugin-legacy / PWA は入れない（Task 8）

- [ ] **Step 2: 失敗するテストを書く**

```ts
import { dayKey } from '../../src/domain/day';
test('3時以降はその日', () => {
  expect(dayKey(new Date(2026, 11, 12, 3, 0))).toBe('2026-12-12');
  expect(dayKey(new Date(2026, 11, 12, 21, 30))).toBe('2026-12-12');
});
test('0時〜2時59分は前日扱い', () => {
  expect(dayKey(new Date(2026, 11, 13, 0, 30))).toBe('2026-12-12');
  expect(dayKey(new Date(2026, 11, 13, 2, 59))).toBe('2026-12-12');
});
test('月・年をまたぐ', () => {
  expect(dayKey(new Date(2027, 0, 1, 1, 0))).toBe('2026-12-31');
});
```

- [ ] **Step 3: `npm test` で失敗を確認**（`dayKey` が無い）
- [ ] **Step 4: `dayKey` を実装**（3時間引いてからローカル日付を0埋めで整形）
- [ ] **Step 5: `npm test` で成功を確認**
- [ ] **Step 6: コミット** `feat: project scaffold and 3am day key`

---

### Task 2: ゲームのルール

**Files:**
- Create: `src/domain/game.ts`
- Test: `tests/domain/game.test.ts`

**Interfaces:**
- Consumes: `dayKey`（Task 1）
- Produces:
  - `type TaskId = 'gohan' | 'ofuro' | 'neru'`、`TASKS: TaskId[]`（この順）
  - `const PER_BLOOM = 9`
  - `interface GameState { version: 1; name: string; totalDone: number; days: Record<string, TaskId[]>; cards: { id: string; atTotal: number }[] }`
  - `initialState(name: string): GameState`
  - `markDone(s: GameState, task: TaskId, now: Date, storyIds: string[]): { state: GameState; bloomed: boolean; newCardId: string | null }`
  - `undo(s: GameState, task: TaskId, now: Date): GameState`
  - `doneToday(s: GameState, now: Date): TaskId[]`
  - `growth(s: GameState): number` — 次に咲くまでの進み具合 0〜8

**ルール（仕様からの決定）:**
- 同じ日に同じタスクは1回だけ数える
- `totalDone` が 9 の倍数になったら咲く。`storyIds` の順で、まだ持っていない最初のIDをカードとして渡す（`atTotal` に咲いた時点の `totalDone` を記録）。全部持っていれば `newCardId: null`、`bloomed: true`
- 取り消しは「今日完了済み」のタスクだけ。`totalDone` を1減らし、`atTotal === 取り消し前のtotalDone` のカードがあれば一緒に外す
- 引数の state は変更しない（新しいオブジェクトを返す）

- [ ] **Step 1: 失敗するテストを書く**（`now` は固定日付、`ids = ['s01'..'s10']`）

```ts
test('1回押すと totalDone が1増え、今日の完了に入る');
test('同じ日に同じタスクを2回押しても1回分');               // Review Focus 3
test('午前2時に押すと前日分として記録される');              // Review Focus 2
test('9回目で咲いて s01 がもらえる、8回目では咲かない');
test('18回目で s02、既に持っているIDは飛ばす');
test('10話すべて持っていると bloomed:true, newCardId:null'); // Review Focus 5
test('今日の完了を取り消すと totalDone が戻る');
test('咲いた直後に取り消すとそのカードも外れる');
test('今日完了していないタスクの取り消しは何も変えない');
test('時計が過去に戻っても例外にならず、その日として記録');  // Review Focus 2
test('growth は totalDone % 9');
test('引数の state を変更しない');
```

各テストは上の名前どおりの値を `expect` で確認する。

- [ ] **Step 2: `npm test` で失敗を確認**
- [ ] **Step 3: `game.ts` に上の Interfaces を実装**
- [ ] **Step 4: `npm test` で成功を確認**
- [ ] **Step 5: コミット** `feat: game rules (done, undo, bloom, cards)`

---

### Task 3: 保存と読み込み

**Files:**
- Create: `src/storage/storage.ts`
- Test: `tests/storage/storage.test.ts`

**Interfaces:**
- Consumes: `GameState`（Task 2）
- Produces:
  - `const STORAGE_KEY = 'hasunohana:v1'`
  - `load(): GameState | null` — 無い・JSONでない・`version !== 1`・型が合わない → `null`
  - `save(s: GameState): boolean` — 例外が出たら `false` を返す（投げない）

- [ ] **Step 1: 失敗するテストを書く**

```ts
test('save したものを load で取り出せる');
test('何も無ければ null');
test('壊れたJSONなら null で、例外を投げない');           // Review Focus 1
test('version が違えば null');
test('localStorage.setItem が例外を投げても save は false'); // Review Focus 1
```

- [ ] **Step 2: 失敗を確認** → **Step 3: 実装** → **Step 4: 成功を確認**
- [ ] **Step 5: コミット** `feat: local storage with safe fallback`

---

### Task 4: お話データ（10話）

**Files:**
- Create: `src/domain/stories.ts`, `src/content/stories.ts`, `public/stories/*.svg`
- Test: `tests/domain/stories.test.ts`

**Interfaces:**
- Produces:
  - `interface Story { id: string; title: string; source: 'hokkukyo' | 'jataka' | 'talmud' | 'other'; theme: string; body: string; question: string; image: string; audio?: string }`
  - `STORIES: Story[]`（並び順＝もらえる順）
  - `validateStories(list: Story[]): string[]` — 問題の一覧（空なら OK）

- [ ] **Step 1: 失敗するテストを書く**

```ts
test('STORIES は10話で、validateStories のエラーが0件');
test('id が重複していない');
test('theme が「しょうじき」の話が1話以上ある');
test('body はひらがな・カタカナ・記号と、ごく少数の漢字のみ'); // 小1で読める範囲：漢字は1話5字以内
test('question は1つだけ（「？」が1つ）');
```

- [ ] **Step 2: 失敗を確認**
- [ ] **Step 3: お話10話の下書きを作る。** 題材は法句経・ジャータカ・タルムードから。現代の翻訳本の文章は使わず、新しく書き起こす。1話は読み上げて約1分（ひらがなで300〜400字）。最後に問いかけを1つだけ付け、答えは書かない。テーマ例：しょうじき・おもいやり・かんしゃ・いのちをたいせつに・がまん・わけあう。絵は単純なSVGを1枚ずつ
- [ ] **Step 4: 【Hiroさんの承認待ち】** 10話を一覧で渡し、OK／修正をもらう。承認された話だけを `STORIES` に入れる。不承認の話は差し替える
- [ ] **Step 5: `npm test` で成功を確認**
- [ ] **Step 6: コミット** `content: first 10 approved stories`

---

### Task 5: 読み上げ

**Files:**
- Create: `src/speech/speak.ts`
- Test: `tests/speech/speak.test.ts`

**Interfaces:**
- Produces: `speak(text: string, audioSrc?: string): void`、`stopSpeaking(): void`
  - `audioSrc` があれば音声ファイルを再生。無ければ `speechSynthesis` で `lang: 'ja-JP'`、日本語の声があればそれを使う
  - どちらも使えない・失敗した場合は何もしない（例外を投げない）
  - 新しく読む前に前の読み上げを止める

- [ ] **Step 1: 失敗するテストを書く**

```ts
test('speechSynthesis が無い環境でも例外を投げない');     // Review Focus 4
test('日本語の声が無くても例外を投げない');               // Review Focus 4
test('lang が ja-JP の utterance を渡す');
test('audioSrc があれば Audio を再生し、speechSynthesis は呼ばない');
test('新しく speak すると前の読み上げを cancel する');
```

- [ ] **Step 2: 失敗を確認** → **Step 3: 実装** → **Step 4: 成功を確認**
- [ ] **Step 5: コミット** `feat: speech with silent fallback`

---

### Task 6: 初回設定とホーム画面（蓮）

**Files:**
- Create: `src/ui/App.tsx`, `src/ui/Setup.tsx`, `src/ui/Home.tsx`, `src/ui/Lotus.tsx`, `src/ui/styles.css`
- Test: `tests/ui/home.test.tsx`

**Interfaces:**
- Consumes: Task 1〜5 のすべて
- Produces: `App` — `load()` が `null` なら `Setup`、あれば `Home`。状態が変わるたびに `save()`。咲いたら `StoryView`（Task 7）を開くための `onBloom(cardId: string | null)` を持つ
- `Lotus` の props: `{ growth: number; blooming: boolean }`。段階は 0–2 芽、3–5 葉、6–8 つぼみ。`blooming` のとき花の演出

**画面の決まりごと:**
- Setup：名前（ひらがな）入力と「はじめる」ボタンだけ
- Home：上に蓮と「あと ○ つで さくよ！」（`9 - growth`）、中央に3つのタスクボタン（絵＋ひらがな、完了で ✅）、下に「ずかん ○まい」
- 完了済みのボタンを押すと「とりけす？」の確認を出し、はいで `undo`
- 押した直後はボタンを一時的に無効にし、連打を防ぐ
- どのボタンも押すと `speak` で名前を読み上げる

- [ ] **Step 1: 失敗するテストを書く**

```tsx
test('保存データが無ければ名前入力が出て、入れると Home になる');
test('保存データが壊れていても名前入力が出る（落ちない）');     // Review Focus 1
test('ごはんを押すと ✅ になり「あと 8 つで さくよ！」');
test('ごはんを素早く2回押しても「あと 8 つ」のまま');        // Review Focus 3
test('完了済みを押して「はい」で取り消すと「あと 9 つ」に戻る');
test('再読み込み（再マウント）しても状態が残る');
```

- [ ] **Step 2: 失敗を確認** → **Step 3: 実装** → **Step 4: 成功を確認**
- [ ] **Step 5: `npm run dev` で、Chromeの開発者ツールを 320×568 にして崩れないことを目視確認**
- [ ] **Step 6: コミット** `feat: setup and home screen with lotus`

---

### Task 7: お話カードとずかん

**Files:**
- Create: `src/ui/StoryView.tsx`, `src/ui/Zukan.tsx`
- Modify: `src/ui/App.tsx`
- Test: `tests/ui/story.test.tsx`

**Interfaces:**
- Consumes: `STORIES`, `speak`, `GameState.cards`, `App` の `onBloom`
- Produces: `StoryView` props `{ story: Story; onClose(): void }`、`Zukan` props `{ owned: string[]; onOpen(id: string): void; onClose(): void }`

**画面の決まりごと:**
- 咲いたとき：お祝いの演出 → 新しいカードがあれば StoryView を開く。全部集め済みなら「ぜんぶ あつめたね！ ずかんで よみかえせるよ」
- StoryView：絵、タイトル、本文、最後に問いかけ。「きく」ボタンで本文＋問いかけを読み上げ。正解・不正解の表示はしない
- Zukan：10枠。持っているカードは絵とタイトル、持っていないカードは「？」のシルエット

- [ ] **Step 1: 失敗するテストを書く**

```tsx
test('9回目の完了でお祝いが出て、1話目のタイトルが表示される');
test('10話すべて持っている状態で咲くと「ぜんぶ あつめたね」が出て落ちない'); // Review Focus 5
test('ずかんに持っている話はタイトル、持っていない枠は「？」');
test('ずかんから開いた話で「きく」を押すと speak が呼ばれる');
```

- [ ] **Step 2: 失敗を確認** → **Step 3: 実装** → **Step 4: 成功を確認**
- [ ] **Step 5: コミット** `feat: story card and zukan`

---

### Task 8: 古いiPhone向けビルド・オフライン化・公開

**Files:**
- Modify: `vite.config.ts`, `index.html`, `package.json`
- Create: `scripts/gen-appcache.mjs`, `public/manifest.webmanifest`, `public/icons/*`, `.github/workflows/deploy.yml`
- Test: `tests/build/appcache.test.ts`

**Interfaces:**
- Produces: `npm run build` で `dist/` に、legacy バンドル・Service Worker・`dist/hasunohana.appcache` が出る

**決定事項:**
- `@vitejs/plugin-legacy` の targets は Global Constraints の値。`modernPolyfills: true`
- `vite-plugin-pwa` は `registerType: 'autoUpdate'`、`globPatterns` に js/css/html/svg/png/mp3/json をすべて含める
- `base` は GitHub Pages のリポジトリ名（例 `/hasunohana/`）
- `index.html` の `<html>` に `manifest="hasunohana.appcache"` を付ける
- `gen-appcache.mjs`：`dist/` の全ファイル（appcache 自身を除く）を CACHE 節に列挙し、先頭コメントにビルド日時を入れて更新を検知させる。`NETWORK: *` を付ける
- `apple-mobile-web-app-capable` と縦向き固定の指定を入れる

- [ ] **Step 1: 失敗するテストを書く**（ビルド後の `dist/` を読む）

```ts
test('appcache が存在し CACHE MANIFEST で始まる');
test('dist の全 js/css/svg が appcache に列挙されている');
test('legacy バンドル（-legacy- を含むファイル名）が出力されている');
test('index.html に manifest 属性がある');
```

- [ ] **Step 2: `npm run build && npm test` で失敗を確認** → **Step 3: 実装** → **Step 4: 成功を確認**
- [ ] **Step 5: GitHub Pages に公開し、Mac の Safari で開けることを確認**
- [ ] **Step 6: コミット** `build: legacy bundle, offline cache, pages deploy`

---

### Task 9: 実機確認と、お子さんに使ってもらう

**Files:**
- Create: `docs/device-check.md`（確認結果の記録）

- [ ] **Step 1: 2台目は iOS 10.3.4（14G61）と確認済み（iPhone 5／5c）。** AppCache 経由でオフライン起動できることを重点的に確認する
- [ ] **Step 2: 各iPhoneで Wi-Fi をつなぎ、公開URLを Safari で開いて「ホーム画面に追加」→ 一度起動**
- [ ] **Step 3: Wi-Fi を切り、ホーム画面から起動。** 次を確認して記録する：起動する／3つのボタンが押せる／読み上げが鳴る（鳴らなければ録音音声への切り替えを検討）／9回で咲く／お話の絵と音声が出る／ずかんが開く／再起動しても記録が残る／4インチで崩れない
- [ ] **Step 4: お子さんに説明なしで渡し、迷ったところ・楽しそうだったところを記録**（＝お客さんからのフィードバック）
- [ ] **Step 5: 1週間使ってもらい、気づいたことを次の改善リストにまとめる**
- [ ] **Step 6: コミット** `docs: device check and first feedback`
