import { useState } from 'react';
import { speak } from '../speech/speak';

interface SetupProps {
  onStart: (name: string) => void;
}

export function Setup({ onStart }: SetupProps) {
  const [name, setName] = useState('');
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
          onStart(trimmed);
        }}
      >
        はじめる
      </button>
    </main>
  );
}
