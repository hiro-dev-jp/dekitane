import type { GameState } from '../domain/game';
import { pending, usable } from '../domain/shop';

/** つかえる（確定）と もうすぐ（予定）の ポイント */
export function Points({ state, now }: { state: GameState; now: Date }) {
  return (
    <p className="points">
      <span className="points-usable">
        ⭐ つかえる <b data-testid="usable">{usable(state, now)}</b>
      </span>
      <span className="points-pending">
        ☆ もうすぐ <b data-testid="pending">{pending(state, now)}</b>
      </span>
    </p>
  );
}
