import type { FireType } from '../game/constants';
import { FIRE_CONFIG } from '../game/constants';

interface Props {
  power: number;
  visible: boolean;
  fireType: FireType;
}

export function PowerBar({ power, visible, fireType }: Props) {
  if (!visible) return null;

  const percentage = Math.round(power * 100);
  const cfg = FIRE_CONFIG[fireType];

  let gradient: string;
  let shadow: string;
  if (fireType === 'fire') {
    gradient = `linear-gradient(90deg, #FF6B00, #FFAA00)`;
    shadow = `0 0 20px rgba(255,107,0,0.6)`;
  } else if (fireType === 'blue') {
    gradient = `linear-gradient(90deg, #0066FF, #00CCFF)`;
    shadow = `0 0 25px rgba(0,170,255,0.7)`;
  } else if (fireType === 'green') {
    gradient = `linear-gradient(90deg, #00CC55, #66FF99)`;
    shadow = `0 0 30px rgba(0,255,102,0.7)`;
  } else {
    const hue = 120 - power * 120;
    gradient = `linear-gradient(90deg, hsl(${hue}, 80%, 50%), hsl(${hue - 20}, 90%, 45%))`;
    shadow = `0 0 15px hsla(${hue}, 80%, 50%, 0.6)`;
  }

  return (
    <div className="power-bar-container">
      <div className="power-bar-label">
        {fireType !== 'none' ? cfg.name : 'POWER'}
      </div>
      <div className="power-bar-track">
        <div
          className="power-bar-fill"
          style={{
            width: `${percentage}%`,
            background: gradient,
            boxShadow: shadow,
          }}
        />
      </div>
      <div className="power-bar-value">{percentage}%</div>
    </div>
  );
}
