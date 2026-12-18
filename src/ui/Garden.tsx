import type { FlowerId } from '../domain/game';
import { Flower } from './Flower';

/** はなばたけ：いままでに さいた花を ならべる（ずかん の上に出す） */
export function Garden({ flowers }: { flowers: FlowerId[] }) {
  return (
    <section className="garden" aria-label="はなばたけ">
      <p className="garden-title">
        はなばたけ　さいた ひ <span className="garden-count">{flowers.length}</span>にち
      </p>
      {flowers.length > 0 && (
        <div className="garden-row" aria-hidden="true">
          {flowers.map((f, i) => (
            <span key={i} className="garden-flower">
              <Flower kind={f} growth={1} total={1} blooming={true} />
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
