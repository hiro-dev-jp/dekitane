import { useState } from 'react';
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
  const trimmed = name.trim();
  return (
    <main className="screen setup">
      <h1 className="title">はすのはな</h1>
      <label className="setup-label" htmlFor="name">
        おなまえを いれてね
      </label>
      <input
        id="name"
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
