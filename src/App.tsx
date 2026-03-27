import { useState, useEffect, useCallback } from 'react';
import { socketManager } from './networking/socket';
import { Lobby } from './components/Lobby';
import { GameCanvas } from './components/GameCanvas';
import { GameOver } from './components/GameOver';

type GamePhase = 'lobby' | 'waiting' | 'playing' | 'gameOver';

export interface PlayerData {
  x: number; y: number; hp: number;
}

export interface GameData {
  level: number;
  levelData: any;
  players: { [key: number]: PlayerData };
  playerNumber: number;
  destructibles: any[];
}

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('lobby');
  const [roomId, setRoomId] = useState('');
  const [gameData, setGameData] = useState<GameData | null>(null);
  const [winner, setWinner] = useState<number | null>(null);
  const [playerNumber, setPlayerNumber] = useState(0);

  useEffect(() => {
    const socket = socketManager.connect();

    socket.on('gameStart', (data: any) => {
      setPlayerNumber(data.playerNumber);
      setGameData({
        level: data.level,
        levelData: data.levelData,
        players: data.players,
        playerNumber: data.playerNumber,
        destructibles: data.destructibles,
      });
      setPhase('playing');
    });

    socket.on('gameOver', (data: any) => {
      setWinner(data.winner);
      setPhase('gameOver');
    });

    socket.on('playerDisconnected', () => {
      setPhase('lobby');
      setRoomId('');
      setGameData(null);
    });

    return () => { socketManager.disconnect(); };
  }, []);

  const handleCreateRoom = useCallback(() => {
    const socket = socketManager.getSocket();
    if (!socket) return;
    socket.emit('createRoom', (response: { roomId: string }) => {
      setRoomId(response.roomId);
      setPlayerNumber(1);
      setPhase('waiting');
    });
  }, []);

  const handleJoinRoom = useCallback((code: string) => {
    const socket = socketManager.getSocket();
    if (!socket) return;
    socket.emit('joinRoom', { roomId: code }, (response: { success?: boolean; error?: string }) => {
      if (response.error) { alert(response.error); return; }
      setRoomId(code);
      setPlayerNumber(2);
    });
  }, []);

  const handlePlayAgain = useCallback(() => {
    setPhase('lobby');
    setRoomId('');
    setGameData(null);
    setWinner(null);
    setPlayerNumber(0);
  }, []);

  return (
    <div className="app">
      {phase === 'lobby' && <Lobby onCreateRoom={handleCreateRoom} onJoinRoom={handleJoinRoom} />}
      {phase === 'waiting' && (
        <div className="waiting-screen">
          <div className="waiting-card">
            <div className="waiting-spinner" />
            <h2>Waiting for opponent...</h2>
            <div className="room-code-display">
              <span className="label">Room Code</span>
              <span className="code">{roomId}</span>
            </div>
            <p className="share-text">Share this code with your friend to start the battle!</p>
          </div>
        </div>
      )}
      {phase === 'playing' && gameData && (
        <GameCanvas gameData={gameData} playerNumber={playerNumber} />
      )}
      {phase === 'gameOver' && (
        <GameOver winner={winner!} playerNumber={playerNumber} onPlayAgain={handlePlayAgain} />
      )}
    </div>
  );
}
