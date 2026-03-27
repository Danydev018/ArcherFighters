interface Props {
  player1Hp: number;
  player2Hp: number;
  player1Stamina: number;
  player2Stamina: number;
  playerNumber: number;
  levelName: string;
  staminaBlink: boolean;
}

export function HUD({ player1Hp, player2Hp, player1Stamina, player2Stamina, playerNumber, levelName, staminaBlink }: Props) {
  return (
    <div className="hud">
      <div className="hud-bar">
        <div className="hud-player hud-p1">
          <span className="hud-label">P1 {playerNumber === 1 ? '(You)' : ''}</span>
          <div className="hp-bar">
            <div className="hp-fill hp-fill-blue" style={{ width: `${player1Hp}%` }} />
          </div>
          <span className="hp-text">{player1Hp}</span>
          <div className={`stamina-bar ${staminaBlink && playerNumber === 1 ? 'stamina-blink' : ''}`}>
            <div className="stamina-fill" style={{ width: `${player1Stamina}%` }} />
          </div>
        </div>

        <div className="hud-center">
          <div className="level-name">{levelName}</div>
          <div className="turn-indicator my-turn" style={{ background: 'rgba(255,200,0,0.15)', color: '#FFD700' }}>
            ⚔️ REAL-TIME COMBAT
          </div>
        </div>

        <div className="hud-player hud-p2">
          <span className="hud-label">{playerNumber === 2 ? '(You) ' : ''}P2</span>
          <div className="hp-bar">
            <div className="hp-fill hp-fill-red" style={{ width: `${player2Hp}%` }} />
          </div>
          <span className="hp-text">{player2Hp}</span>
          <div className={`stamina-bar ${staminaBlink && playerNumber === 2 ? 'stamina-blink' : ''}`}>
            <div className="stamina-fill" style={{ width: `${player2Stamina}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
