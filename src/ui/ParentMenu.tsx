import { useState } from 'react';
import { addDays, dayKey, jpDate } from '../domain/day';
import { TASKS, type GameState, type TaskId } from '../domain/game';
import { BtnIcon, ICON } from './BtnIcon';
import { TASK_VIEW } from './Home';
import { NO_TAP_GUARD, type TapGuard } from './tapGuard';

interface ParentMenuProps {
  state: GameState;
  now: Date;
  /** その日の記録に「できた」を足す。結果の文を返す */
  onFill: (key: string, tasks: TaskId[]) => string;
  onClose: () => void;
  tap?: TapGuard;
}

const WEEK = ['日', '月', '火', '水', '木', '金', '土'];

type Mark = 'bloom' | 'part' | 'none';
const MARK_TEXT: Record<Mark, string> = { bloom: '✿', part: '△', none: '・' };
const MARK_NAME: Record<Mark, string> = { bloom: 'さいた日', part: 'とちゅう', none: 'まだ' };

function markOf(s: GameState, key: string): Mark {
  if (s.cards.some((c) => c.day === key)) return 'bloom';
  return (s.days[key] || []).length > 0 ? 'part' : 'none';
}

const monthName = (month: string): string => Number(month.slice(5)) + '月';

/** month（YYYY-MM）の日付キーを ならべる */
function daysOf(month: string): string[] {
  const list: string[] = [];
  for (let key = month + '-01'; key.slice(0, 7) === month; key = addDays(key, 1)) list.push(key);
  return list;
}

function weekdayOf(key: string): number {
  const p = key.split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2], 12).getDay();
}

/** 1か月分のカレンダー。きのうまでの日を えらべる */
function Calendar({
  state,
  month,
  today,
  onPick,
}: {
  state: GameState;
  month: string;
  today: string;
  onPick: (key: string) => void;
}) {
  const days = daysOf(month);
  const blanks = WEEK.slice(0, weekdayOf(days[0]));
  return (
    <div className="cal">
      {WEEK.map((w) => (
        <span key={w} className="cal-cell cal-week" aria-hidden="true">
          {w}
        </span>
      ))}
      {blanks.map((w) => (
        <span key={'blank' + w} className="cal-cell" />
      ))}
      {days.map((key) => {
        const mark = markOf(state, key);
        const past = key < today;
        return (
          <button
            key={key}
            type="button"
            className={'cal-cell cal-day ' + mark + (key === today ? ' today' : '')}
            disabled={!past}
            aria-label={jpDate(key) + (past ? '（' + MARK_NAME[mark] + '）' : '')}
            onClick={() => onPick(key)}
          >
            {Number(key.slice(8))}
            <span className="cal-mark">{past ? MARK_TEXT[mark] : ' '}</span>
          </button>
        );
      })}
    </div>
  );
}

/** えらんだ日の やること10こ。「できた」を足すだけで、すでに できた分は 外せない */
function DayEditor({
  state,
  day,
  tap,
  onSave,
  onBack,
}: {
  state: GameState;
  day: string;
  tap: TapGuard;
  onSave: (tasks: TaskId[]) => void;
  onBack: () => void;
}) {
  const [picked, setPicked] = useState<TaskId[]>([]);
  const done = state.days[day] || [];
  const isDone = (t: TaskId) => done.indexOf(t) !== -1;
  const isPicked = (t: TaskId) => picked.indexOf(t) !== -1;
  const rest = TASKS.filter((t) => !isDone(t));
  const hasCard = state.cards.some((c) => c.day === day);
  const willBloom = !hasCard && rest.every(isPicked);

  return (
    <>
      <p className="parent-lead">{jpDate(day)}</p>
      <p className="parent-note">
        {willBloom
          ? '10こ そろっています。ほぞんすると、お話が1つ ずかんに入ります。'
          : 'できたことを えらんで ほぞんしてください。'}
      </p>
      <div className="day-tasks">
        {TASKS.map((t) => {
          const on = isDone(t) || isPicked(t);
          return (
            <button
              key={t}
              type="button"
              role="checkbox"
              aria-checked={on}
              className={'day-task' + (on ? ' on' : '')}
              disabled={isDone(t)}
              onClick={() => setPicked(isPicked(t) ? picked.filter((p) => p !== t) : picked.concat(t))}
            >
              <span className="day-check" aria-hidden="true">
                {on ? '✓' : ''}
              </span>
              {TASK_VIEW[t].label}
            </button>
          );
        })}
      </div>
      {rest.length > 0 && (
        <button type="button" className="big-button parent-small" onClick={() => setPicked(rest)}>
          ぜんぶ えらぶ
        </button>
      )}
      <button
        type="button"
        className="big-button parent-small parent-save"
        disabled={picked.length === 0 && !willBloom}
        onClick={tap.guard(() => onSave(picked))}
      >
        ほぞん
      </button>
      <button type="button" className="big-button parent-small" onClick={tap.guard(onBack)}>
        <BtnIcon symbol={ICON.back} />
        カレンダーに もどる
      </button>
    </>
  );
}

/**
 * おうちの方のメニュー（かけ算の確認のあとに出る）。
 * 記録が消えた・つけ忘れたときに、日を えらんで「できた」を足せる。読み上げはしない。
 */
export function ParentMenu({ state, now, onFill, onClose, tap = NO_TAP_GUARD }: ParentMenuProps) {
  const today = dayKey(now);
  const thisMonth = today.slice(0, 7);
  const lastMonth = addDays(thisMonth + '-01', -1).slice(0, 7);
  // 1日は 今月に えらべる日が無いので、きのうの月を開く
  const [month, setMonth] = useState(addDays(today, -1).slice(0, 7));
  const [day, setDay] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  function open(next: string | null) {
    tap.mark();
    setDay(next);
  }

  return (
    <div className="overlay" role="dialog" aria-label="おうちの方のメニュー">
      <div className="dialog parent-check parent-menu">
        {day !== null ? (
          <DayEditor
            state={state}
            day={day}
            tap={tap}
            onSave={(tasks) => {
              setResult(onFill(day, tasks));
              open(null);
            }}
            onBack={() => {
              setResult(null);
              open(null);
            }}
          />
        ) : (
          <>
            <p className="parent-lead">記録なおし</p>
            {result === null ? (
              <p className="parent-note">つけ忘れた日を えらんでください。</p>
            ) : (
              <p className="parent-note parent-result" role="status">
                {result}
              </p>
            )}
            <div className="cal-head">
              <button
                type="button"
                className="cal-move"
                disabled={month === lastMonth}
                onClick={() => setMonth(lastMonth)}
              >
                {'‹ ' + monthName(lastMonth)}
              </button>
              <span className="cal-title">{monthName(month)}</span>
              <button
                type="button"
                className="cal-move"
                disabled={month === thisMonth}
                onClick={() => setMonth(thisMonth)}
              >
                {monthName(thisMonth) + ' ›'}
              </button>
            </div>
            <Calendar state={state} month={month} today={today} onPick={tap.guard((key: string) => open(key))} />
            <p className="cal-legend">✿ さいた日　△ とちゅう　・ まだ</p>
            <button type="button" className="big-button parent-small" onClick={tap.guard(onClose)}>
              <BtnIcon symbol={ICON.close} />
              とじる
            </button>
          </>
        )}
      </div>
    </div>
  );
}
