// Particle system for condition zone atmospherics, footstep dust, and recruiting glow
import { gridToScreen } from './isometric';

const MAX_PARTICLES = 250;

export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  spawn(p) {
    if (this.particles.length >= MAX_PARTICLES) return;
    this.particles.push({
      x: p.x, y: p.y,
      vx: p.vx || 0, vy: p.vy || 0,
      life: 0, maxLife: p.maxLife || 60,
      size: p.size || 2,
      color: p.color || '#fff',
      alpha: p.alpha || 0.6,
      type: p.type || 'dot', // dot, ring, star, wisp
    });
  }

  update() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      // Slight upward drift for most particles
      if (p.type !== 'dust') p.vy -= 0.01;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }
  }

  draw(ctx) {
    for (const p of this.particles) {
      const progress = p.life / p.maxLife;
      // Fade in then out
      const fade = progress < 0.2 ? progress / 0.2 : 1 - (progress - 0.2) / 0.8;
      const alpha = p.alpha * Math.max(0, fade);
      if (alpha <= 0) continue;

      ctx.globalAlpha = alpha;

      switch (p.type) {
        case 'ring': {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1;
          const r = p.size + progress * 4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'star': {
          ctx.fillStyle = p.color;
          drawStar(ctx, p.x, p.y, p.size * (1 - progress * 0.3));
          break;
        }
        case 'wisp': {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.size * 1.5, p.size * 0.8, progress * Math.PI, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'dust': {
          ctx.fillStyle = p.color;
          const ds = p.size * (1 - progress);
          ctx.beginPath();
          ctx.arc(p.x, p.y, ds, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        default: { // dot
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - progress * 0.3), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
  }
}

function drawStar(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// Condition group → particle style mapping
const ZONE_PARTICLE_STYLES = {
  anxiety_depression: { type: 'dot',  color: '#B39DDB', size: 2.5, maxLife: 90,  vy: -0.3, alpha: 0.4 },
  suicide_selfharm:   { type: 'ring', color: '#EF9A9A', size: 2,   maxLife: 50,  vy: -0.15, alpha: 0.35 },
  trauma_ptsd:        { type: 'wisp', color: '#FFAB91', size: 2,   maxLife: 80,  vy: -0.2, alpha: 0.3 },
  ocd_specific:       { type: 'dot',  color: '#80CBC4', size: 2,   maxLife: 70,  vy: -0.25, alpha: 0.35 },
  child_dev:          { type: 'star', color: '#A5D6A7', size: 2.5, maxLife: 80,  vy: -0.35, alpha: 0.4 },
  substance:          { type: 'wisp', color: '#FFCC80', size: 2,   maxLife: 70,  vy: -0.2, alpha: 0.3 },
  general:            { type: 'dot',  color: '#90CAF9', size: 2,   maxLife: 70,  vy: -0.25, alpha: 0.35 },
};

// Spawn zone atmosphere particles within condition bounding rects
export function spawnZoneParticles(ps, conditionZones, frameCount) {
  // Spawn ~1 particle every 4 frames per zone
  conditionZones.forEach((zone) => {
    if (frameCount % 4 !== 0) return;
    if (Math.random() > 0.6) return; // further throttle

    const style = ZONE_PARTICLE_STYLES[zone.groupId] || ZONE_PARTICLE_STYLES.general;
    // Random position within the zone (in grid coords → screen)
    const gx = zone.startX + Math.random() * (zone.endX - zone.startX);
    const gy = zone.startY + Math.random() * (zone.endY - zone.startY);
    const pos = gridToScreen(gx, gy);

    ps.spawn({
      x: pos.x + (Math.random() - 0.5) * 10,
      y: pos.y - Math.random() * 30, // float above ground
      vx: (Math.random() - 0.5) * 0.3,
      vy: style.vy,
      maxLife: style.maxLife + Math.random() * 20,
      size: style.size + Math.random(),
      color: style.color,
      alpha: style.alpha,
      type: style.type,
    });
  });
}

// Spawn footstep dust behind the walking character
export function spawnFootstepDust(ps, screenX, screenY) {
  for (let i = 0; i < 2; i++) {
    ps.spawn({
      x: screenX + (Math.random() - 0.5) * 6,
      y: screenY + 2 + Math.random() * 3,
      vx: (Math.random() - 0.5) * 0.8,
      vy: -Math.random() * 0.3,
      maxLife: 20 + Math.random() * 10,
      size: 1.5 + Math.random(),
      color: '#A1887F',
      alpha: 0.4,
      type: 'dust',
    });
  }
}

// Spawn upward shimmer on recruiting buildings
export function spawnRecruitingGlow(ps, building, frameCount) {
  if (frameCount % 8 !== 0) return;
  if (building.trial?.status !== 'RECRUITING') return;

  const topPos = gridToScreen(
    building.gridX + Math.random() * building.width,
    building.gridY + Math.random() * building.depth
  );

  ps.spawn({
    x: topPos.x + (Math.random() - 0.5) * 8,
    y: topPos.y - building.height - Math.random() * 5,
    vx: (Math.random() - 0.5) * 0.2,
    vy: -0.4 - Math.random() * 0.3,
    maxLife: 40 + Math.random() * 20,
    size: 1.5 + Math.random(),
    color: '#A5D6A7',
    alpha: 0.3,
    type: 'dot',
  });
}
