import { useEffect, useRef } from 'react';
import { BLOCK_META } from '../theme/palette';
import type { ParticleBurstRequest } from '../game/types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  color: string;
  isStar: boolean;
  rotation: number;
  vRot: number;
}

interface ParticleCanvasProps {
  burst: ParticleBurstRequest | null;
}

export function ParticleCanvas({ burst }: ParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  useEffect(() => {
    if (!burst || burst.cells.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cellW = rect.width / 8;
    const cellH = rect.height / 8;

    for (const cell of burst.cells) {
      const cx = (cell.col + 0.5) * cellW;
      const cy = (cell.row + 0.5) * cellH;
      const palette = BLOCK_META[cell.color].particleColors;
      const count = 16;

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const speed = 1.4 + Math.random() * 4.8;
        particlesRef.current.push({
          x: cx + (Math.random() - 0.5) * cellW * 0.45,
          y: cy + (Math.random() - 0.5) * cellH * 0.45,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          size: 2.5 + Math.random() * 4.5,
          alpha: 1,
          decay: 0.018 + Math.random() * 0.018,
          color: i % 4 === 0 ? '#FFFFFF' : palette[i % palette.length],
          isStar: i % 3 === 0,
          rotation: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.16,
        });
      }
    }

    const startLoop = () => {
      if (rafRef.current !== null) return;
      const tick = () => {
        const c = canvasRef.current;
        if (!c) return;
        const ctx = c.getContext('2d');
        if (!ctx) return;
        const box = c.getBoundingClientRect();
        ctx.clearRect(0, 0, box.width, box.height);

        const alive: Particle[] = [];
        for (const p of particlesRef.current) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.07; // subtle gravity
          p.vx *= 0.985;
          p.alpha -= p.decay;
          p.rotation += p.vRot;
          if (p.alpha <= 0.02) continue;
          alive.push(p);

          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;

          if (p.isStar) {
            const r = p.size * 1.4;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.lineTo(r * 0.28, -r * 0.28);
            ctx.lineTo(r, 0);
            ctx.lineTo(r * 0.28, r * 0.28);
            ctx.lineTo(0, r);
            ctx.lineTo(-r * 0.28, r * 0.28);
            ctx.lineTo(-r, 0);
            ctx.lineTo(-r * 0.28, -r * 0.28);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        particlesRef.current = alive;
        if (alive.length > 0) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, box.width, box.height);
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    };

    startLoop();
  }, [burst]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-30"
    />
  );
}

