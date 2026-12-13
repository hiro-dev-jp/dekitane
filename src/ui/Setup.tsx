import { useRef, useState } from 'react';
import type { FlowerId } from '../domain/game';
import { speak } from '../speech/speak';
import { FlowerPicker } from './FlowerPicker';
import { useTapGuard } from './tapGuard';

interface SetupProps {
  onStart: (name: string, flower: FlowerId) => void;
}

export function Setup({ onStart }: SetupProps) {
  const [name, setName] = useState('');
  const [choosing, setChoosing] = useState(false);
  const tap = useTapGuard();
  const inputRef = useRef<HTMLInputElement>(null);
  const trimmed = name.trim();
  return (
    <main className="screen setup">
      <h1 className="title">はすのはな</h1>
      <label className="setup-label" htmlFor="name">
        おなまえを いれてね
      </label>
      <input
        id="name"
        ref={inputRef}
        className="name-input"
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <button
        type="button"
        className="big-button start-button"
        disabled={trimmed === ''}
        onClick={() => {
          speak('はじめる');
          tap.mark();
          if (inputRef.current) inputRef.current.blur(); // キーボードを閉じる
          setChoosing(true);
        }}
      >
        はじめる
      </button>
      {choosing && (
        <FlowerPicker
          title="どの はな を そだてる？"
          tap={tap}
          onPick={(f) => onStart(trimmed, f)}
        />
      )}
    </main>
  );
}
