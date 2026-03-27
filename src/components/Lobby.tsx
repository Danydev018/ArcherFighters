import { useState } from 'react';

interface Props {
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
}

export function Lobby({ onCreateRoom, onJoinRoom }: Props) {
  const [joinCode, setJoinCode] = useState('');
  const [mode, setMode] = useState<'menu' | 'join'>('menu');

  return (
    <div className="lobby">
      <div className="lobby-bg" />
      <div className="lobby-content">
        <div className="lobby-title">
          <span className="title-icon">🏹</span>
          <h1>ARCHER<span className="accent">FIGHTERS</span></h1>
          <p className="subtitle">Draw. Aim. Conquer.</p>
        </div>

        {mode === 'menu' ? (
          <div className="lobby-buttons">
            <button id="btn-create-room" className="btn btn-primary" onClick={onCreateRoom}>
              <span className="btn-icon">⚔️</span>
              Create Room
            </button>
            <button id="btn-show-join" className="btn btn-secondary" onClick={() => setMode('join')}>
              <span className="btn-icon">🎯</span>
              Join Room
            </button>
          </div>
        ) : (
          <div className="join-form">
            <h3>Enter Room Code</h3>
            <input
              id="input-room-code"
              type="text"
              maxLength={4}
              placeholder="ABCD"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              autoFocus
            />
            <div className="join-actions">
              <button
                id="btn-join-room"
                className="btn btn-primary"
                onClick={() => joinCode.length === 4 && onJoinRoom(joinCode)}
                disabled={joinCode.length !== 4}
              >
                Join Battle
              </button>
              <button className="btn btn-ghost" onClick={() => { setMode('menu'); setJoinCode(''); }}>
                Back
              </button>
            </div>
          </div>
        )}

        <div className="lobby-footer">
          <p>Two players · Same network · Turn-based combat</p>
        </div>
      </div>
    </div>
  );
}
