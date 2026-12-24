# 節目のごほうび・記録なおし 実装計画

> **進め方:** superpowers:executing-plans（このセッションで順に実装）。

**Goal:** 7日連続の「にじいろの はな」、10回ごとの「とくべつな おはなし」、日を選ぶ記録なおしを足す。

**Architecture:** 連続日数・特別なお話の権利は `cards` から毎回計算する（保存の形は変えない）。計算は `src/domain/`、画面は `src/ui/`。

**Tech Stack:** React 18 / TypeScript / Vite 7 / Vitest

**Spec:** `docs/superpowers/specs/2026-12-25-milestones-and-record-fix-design.md`

## Global Constraints

- iOS 10.3 Safari・幅320px。CSS grid・flex の gap は使わない。flex には `-webkit-` を付ける。
- 保存の形 version 1 を変えない。`day` の無い古いカードでも落ちない。
- お話は200〜280字、漢字0、本文に「？」なし、問いかけは「？」1つ。
- push しない。

## Review Focus

- 月・年またぎの連続（12/28〜1/3）→ 7日と数える（Task 1）
- 10こ できたのに「あとで」のまま日をまたいだ日 → 記録なおしで ほぞんすると お話が入る（Task 1・3）
- 今日・先の日を渡された → 何も変えない（Task 1）
- 記録なおしで11回目以降になった・すでに12回咲いている → 次の1回で特別なお話（Task 1）
- 特別なお話を持っていても、普通のお話の くり返しの順がずれない（Task 1）

### Task 1: 計算（`src/domain/day.ts`・`game.ts`、`tests/domain/`）

**Produces:**
- `addDays(key: string, n: number): string`、`jpDate(key: string): string`（day.ts）
- `STREAK_DAYS = 7`、`SPECIAL_EVERY = 10`、`FlowerId` に `'niji'`
- `FLOWER_UNLOCK: Record<FlowerId, { by: 'total' | 'streak'; days: number }>`
- `longestStreak(s): number`、`currentStreak(s, now): number`
- `isUnlocked(s: GameState, f: FlowerId): boolean`、`daysLeft(s, f, now): number`、`newlyUnlocked(before: GameState, after: GameState): FlowerId[]`
- `pickStoryId(s, storyIds, specialIds): string | null`
- `awardCard(s, now, storyIds, specialIds = [])`
- `fillDay(s, key, tasks, now, storyIds, specialIds = []): { state; cardId }`（`fillYesterday`・`yesterdayKey` は削除）
- `gardenFlowers` は日付順（日付の無いカードが先）

- [ ] 上の Review Focus と各関数のテストを書き、失敗を見る → 実装 → 通す

### Task 2: 花とお話（`Flower.tsx`・`stories.ts`・`storySpeech.ts`・`public/stories/s31〜s33.svg`・`docs/stories-review.md`）

**Produces:** `SPECIAL_STORIES: Story[]`（s31〜s33）、`ALL_STORIES`、`SPECIAL_IDS: string[]`、`Niji` の絵

- [ ] `validateStories(ALL_STORIES)` が0件、絵と台本が33話分あるテスト → 作る → 通す

### Task 3: 画面（`App.tsx`・`FlowerPicker.tsx`・`CardReveal.tsx`・`Zukan.tsx`・`Home.tsx`・`ParentMenu.tsx`・`styles.css`）

- `FlowerPicker` は `bloomed` の代わりに `record?: GameState` を受け取る
- `CardReveal` は `special?: boolean`（金色のカード）
- `ParentMenu` は `state`・`now`・`onFill(key, tasks): string`（結果の文）を受け取る
- [ ] 流れのテスト：日を選ぶ→1こだけ足す／全部選ぶ→お話が入る／今日は押せない／7日目に にじいろ が出る／10回目に特別なお話 → 実装 → 通す

### Task 4: 確認

- [ ] `npm test`・`npm run typecheck`・`npm run test:build`
- [ ] 320×568 で 花えらび・カレンダー・日の画面・金色のカード・ずかん を見る
- [ ] 引き継ぎメモを更新
