interface Props {
  winner: number;
  playerNumber: number;
  onPlayAgain: () => void;
}

export function GameOver({ winner, playerNumber, onPlayAgain }: Props) {
  const isWinner = winner === playerNumber;

  return (
    <div className="game-over-screen">
      <div className="game-over-card">
        <div className="game-over-icon">{isWinner ? '🏆' : '💀'}</div>
        <h1 className={isWinner ? 'victory-text' : 'defeat-text'}>
          {isWinner ? 'VICTORY!' : 'DEFEAT'}
        </h1>
        <p className="game-over-sub">
          {isWinner
            ? 'Your arrows struck true! The battlefield is yours.'
            : 'Your opponent\'s aim was superior this time.'}
        </p>
        <button id="btn-play-again" className="btn btn-primary" onClick={onPlayAgain}>
          <span className="btn-icon">🔄</span>
          Play Again
        </button>
      </div>
    </div>
  );
}
