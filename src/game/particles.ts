export interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  life: number; maxLife: number;
  color: string; size: number;
  type: 'square' | 'circle' | 'shard' | 'glow';
}

export class ParticleSystem {
  particles: Particle[] = [];

  emit(x: number, y: number, type: 'wood' | 'glass' | 'balloon' | 'impact' | 'potion' | 'fire_hit' | 'blue_hit' | 'green_hit' | 'powerup' | 'debuff', count: number = 12) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 200;
      const life = 0.5 + Math.random() * 0.8;
      let color: string, pType: Particle['type'], size: number;

      switch (type) {
        case 'wood':
          color = ['#A07830', '#8B6820', '#6B4810', '#C49040'][Math.floor(Math.random() * 4)];
          pType = 'square'; size = 2 + Math.random() * 4; break;
        case 'glass':
          color = ['rgba(180,220,255,0.8)', 'rgba(200,240,255,0.6)', 'rgba(150,200,255,0.7)'][Math.floor(Math.random() * 3)];
          pType = 'shard'; size = 2 + Math.random() * 5; break;
        case 'balloon':
          color = ['#FF6B6B', '#E74C3C', '#C0392B', '#FF4444'][Math.floor(Math.random() * 4)];
          pType = 'circle'; size = 1 + Math.random() * 3; break;
        case 'potion':
          color = ['#00FFB0', '#00FF66', '#80FFD0', '#AAFFDD'][Math.floor(Math.random() * 4)];
          pType = 'glow'; size = 2 + Math.random() * 4; break;
        case 'fire_hit':
          color = ['#FF6B00', '#FF9900', '#FFCC00', '#FF4400'][Math.floor(Math.random() * 4)];
          pType = 'glow'; size = 3 + Math.random() * 5; break;
        case 'blue_hit':
          color = ['#00AAFF', '#0088FF', '#66CCFF', '#AADDFF'][Math.floor(Math.random() * 4)];
          pType = 'glow'; size = 3 + Math.random() * 6; break;
        case 'green_hit':
          color = ['#00FF66', '#00CC55', '#66FF99', '#00FF99'][Math.floor(Math.random() * 4)];
          pType = 'glow'; size = 4 + Math.random() * 7; break;
        case 'powerup':
          color = ['#FFD700', '#FFA500', '#00FFFF', '#FF69B4', '#00FF66'][Math.floor(Math.random() * 5)];
          pType = 'glow'; size = 3 + Math.random() * 6; break;
        case 'debuff':
          color = ['#9B30FF', '#8B0000', '#555555', '#FF0040', '#660066'][Math.floor(Math.random() * 5)];
          pType = 'glow'; size = 3 + Math.random() * 5; break;
        default:
          color = 'rgba(255,200,100,0.8)';
          pType = 'circle'; size = 1 + Math.random() * 2; break;
      }

      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (type.includes('hit') || type === 'potion' || type === 'powerup' || type === 'debuff' ? 100 : 50),
        life, maxLife: life,
        color, size, type: pType,
      });
    }
  }

  update(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.vy += 300 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;

      if (p.type === 'glow') {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.size * 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (p.type === 'square') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.vx * 0.01);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      } else if (p.type === 'shard') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.vx * 0.02);
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.4, p.size * 0.5);
        ctx.lineTo(-p.size * 0.4, p.size * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}
