import { useEffect, useRef } from 'react';
import { BOARD_COLS, BOARD_ROWS } from '../game/engine';
import type { ParticleBurstRequest } from '../game/types';
import { BLOCK_META } from '../theme/palette';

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

const MAX_ACTIVE_PARTICLES = 140;

export function ParticleCanvas({ burst }: ParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);
  const sizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctxRef.current = ctx;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      sizeRef.current = { width: rect.width, height: rect.height };
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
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
    sizeRef.current = { width: rect.width, height: rect.height };
    const cellW = rect.width / BOARD_COLS;
    const cellH = rect.height / BOARD_ROWS;

    const perCell = burst.cells.length > 10 ? 7 : 10;
    for (const cell of burst.cells) {
      if (particlesRef.current.length >= MAX_ACTIVE_PARTICLES) break;
      const cx = (cell.col + 0.5) * cellW;
      const cy = (cell.row + 0.5) * cellH;
      const palette = BLOCK_META[cell.color].particleColors;

      for (let i = 0; i < perCell; i++) {
        const angle = (Math.PI * 2 * i) / perCell + (Math.random() - 0.5) * 0.45;
        const speed = 1.6 + Math.random() * 4.4;
        particlesRef.current.push({
          x: cx + (Math.random() - 0.5) * cellW * 0.4,
          y: cy + (Math.random() - 0.5) * cellH * 0.4,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          size: 2.5 + Math.random() * 4,
          alpha: 1,
          decay: 0.022 + Math.random() * 0.018,
          color: i % 4 === 0 ? '#FFFFFF' : palette[i % palette.length],
          isStar: i % 3 === 0,
          rotation: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.16,
        });
      }
    }

    if (rafRef.current !== null) return;

    const tick = () => {
      const ctx = ctxRef.current;
      if (!ctx) {
        rafRef.current = null;
        return;
      }
      const { width, height } = sizeRef.current;
      ctx.clearRect(0, 0, width, height);

      const alive: Particle[] = [];
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.vx *= 0.985;
        p.alpha -= p.decay;
        p.rotation += p.vRot;
        if (p.alpha <= 0.03) continue;
        alive.push(p);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.color;

        // Soft outer halo without expensive CPU shadowBlur rasterization
        ctx.globalAlpha = Math.max(0, p.alpha * 0.3);
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 1.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = Math.max(0, p.alpha);
        if (p.isStar) {
          ctx.rotate(p.rotation);
          const r = p.size * 1.35;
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
        ctx.clearRect(0, 0, width, height);
        rafRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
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
