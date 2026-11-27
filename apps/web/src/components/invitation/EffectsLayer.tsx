'use client';

import React, { useEffect, useRef } from 'react';
import type { EffectsConfig } from '@re/shared';

interface EffectsLayerProps {
  effectsConfig: EffectsConfig;
  canShowRoses: boolean;
  canShowConfetti: boolean;
  isOpened: boolean;
  openBurstNonce: number;
  previewMode?: boolean;
}

const DEFAULT_CRIMSON_ROSES = ['#9b111e', '#c41e3a', '#d92b4b', '#7a0c17'];
const DEFAULT_CONFETTI_GOLD_CRIMSON = [
  '#d4af37',
  '#f1d78a',
  '#c41e3a',
  '#9b111e',
  '#c5a37b',
];

interface RosePetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  swayPhase: number;
  swaySpeed: number;
  tumblePhase: number;
  tumbleSpeed: number;
  color: string;
  alpha: number;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vRot: number;
  tiltPhase: number;
  tiltSpeed: number;
  color: string;
  alpha: number;
  decay: number;
  isPetal: boolean;
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

function drawRealisticRosePetal(
  ctx: CanvasRenderingContext2D,
  p: RosePetal,
): void {
  const scaleY = 0.45 + 0.55 * Math.abs(Math.cos(p.tumblePhase));
  const s = p.size;

  ctx.save();
  ctx.globalAlpha = p.alpha;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.scale(1, scaleY);

  const grad = ctx.createRadialGradient(-s * 0.15, -s * 0.25, s * 0.1, 0, 0, s * 1.15);
  grad.addColorStop(0, shadeHex(p.color, 1.16));
  grad.addColorStop(0.58, p.color);
  grad.addColorStop(1, shadeHex(p.color, 0.55));

  ctx.fillStyle = grad;
  ctx.beginPath();
  // Velvety heart-cupped rose petal silhouette with multi-bezier lobes
  ctx.moveTo(0, s * 0.85);
  ctx.bezierCurveTo(
    s * 0.92,
    s * 0.48,
    s * 1.05,
    -s * 0.48,
    s * 0.22,
    -s * 0.78,
  );
  ctx.bezierCurveTo(
    s * 0.08,
    -s * 0.84,
    0,
    -s * 0.65,
    0,
    -s * 0.55,
  );
  ctx.bezierCurveTo(
    0,
    -s * 0.65,
    -s * 0.08,
    -s * 0.84,
    -s * 0.22,
    -s * 0.78,
  );
  ctx.bezierCurveTo(
    -s * 1.05,
    -s * 0.48,
    -s * 0.92,
    s * 0.48,
    0,
    s * 0.85,
  );
  ctx.closePath();
  ctx.fill();

  // Subtle velvety inner sheen vein
  ctx.strokeStyle = 'rgba(255, 225, 230, 0.18)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.65);
  ctx.quadraticCurveTo(s * 0.12, 0, 0, -s * 0.45);
  ctx.stroke();

  ctx.restore();
}

export function EffectsLayer({
  effectsConfig,
  canShowRoses,
  canShowConfetti,
  isOpened,
  openBurstNonce,
  previewMode = false,
}: EffectsLayerProps): React.JSX.Element | null {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rosesCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const confettiParticlesRef = useRef<ConfettiParticle[]>([]);
  const lastBurstNonceRef = useRef<number>(openBurstNonce);

  const rosesActive =
    canShowRoses &&
    effectsConfig.fallingRosesEnabled &&
    (!isOpened || effectsConfig.fallingRosesContinueInside);

  const confettiActive =
    canShowConfetti && effectsConfig.bottomConfettiEnabled;

  const roseColors =
    effectsConfig.fallingRosesColors.length > 0
      ? effectsConfig.fallingRosesColors
      : DEFAULT_CRIMSON_ROSES;

  const confettiColors =
    effectsConfig.bottomConfettiColors.length > 0
      ? effectsConfig.bottomConfettiColors
      : DEFAULT_CONFETTI_GOLD_CRIMSON;

  // 1. Red Falling Roses 60fps Engine
  useEffect(() => {
    if (!rosesActive) return;
    const canvas = rosesCanvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const baseTarget =
      effectsConfig.fallingRosesDensity === 'high'
        ? 38
        : effectsConfig.fallingRosesDensity === 'low'
        ? 12
        : 24;
    const targetCount = isOpened
      ? Math.max(8, Math.round(baseTarget * 0.55))
      : baseTarget;

    const createPetal = (randomY: boolean): RosePetal => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -18 - Math.random() * (height * 0.35),
      vx: (Math.random() - 0.5) * 0.55,
      vy: 0.75 + Math.random() * 1.15,
      size: previewMode ? 5.5 + Math.random() * 4.5 : 6.5 + Math.random() * 6.5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.025,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.015 + Math.random() * 0.018,
      tumblePhase: Math.random() * Math.PI * 2,
      tumbleSpeed: 0.025 + Math.random() * 0.03,
      color: roseColors[Math.floor(Math.random() * roseColors.length)],
      alpha: isOpened ? 0.5 + Math.random() * 0.3 : 0.72 + Math.random() * 0.24,
    });

    const petals: RosePetal[] = Array.from({ length: targetCount }, () =>
      createPetal(true),
    );

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      while (petals.length < targetCount) {
        petals.push(createPetal(false));
      }

      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];
        p.swayPhase += p.swaySpeed;
        p.tumblePhase += p.tumbleSpeed;
        p.x += p.vx + Math.sin(p.swayPhase) * 0.65;
        p.y += p.vy;
        p.rot += p.vRot;

        if (p.y > height + 24) {
          petals[i] = createPetal(false);
          continue;
        }
        if (p.x < -24) p.x = width + 20;
        if (p.x > width + 24) p.x = -20;

        drawRealisticRosePetal(ctx, p);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [
    effectsConfig.fallingRosesDensity,
    isOpened,
    previewMode,
    roseColors,
    rosesActive,
  ]);

  // Helper to fire twin bottom-left + bottom-right cannons
  const spawnCannonVolley = (intensity: 'gentle' | 'grand') => {
    const container = containerRef.current;
    if (!container) return;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const perSide = intensity === 'grand' ? 38 : 14;
    const palette = [...confettiColors, '#c41e3a', '#d4af37'];

    const emitFromSide = (side: 'left' | 'right') => {
      const originX = side === 'left' ? width * 0.06 : width * 0.94;
      const originY = height - 8;
      const baseAngle = side === 'left' ? -Math.PI * 0.34 : -Math.PI * 0.66;

      for (let i = 0; i < perSide; i++) {
        const spread = (Math.random() - 0.5) * 0.58;
        const angle = baseAngle + spread;
        const speedBase = intensity === 'grand' ? 8.5 : 6.2;
        const speed = speedBase + Math.random() * (intensity === 'grand' ? 7.5 : 4.2);

        confettiParticlesRef.current.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed * (width < 460 ? 0.72 : 1),
          vy: Math.sin(angle) * speed * (height < 720 ? 0.82 : 1),
          w: 6 + Math.random() * 6,
          h: 3.5 + Math.random() * 4.5,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          tiltPhase: Math.random() * Math.PI * 2,
          tiltSpeed: 0.1 + Math.random() * 0.12,
          color: palette[Math.floor(Math.random() * palette.length)],
          alpha: 0.95,
          decay: intensity === 'grand' ? 0.0085 : 0.012,
          isPetal: i % 5 === 0,
        });
      }
    };

    emitFromSide('left');
    emitFromSide('right');
  };

  // Trigger grand burst when openBurstNonce increments
  useEffect(() => {
    if (openBurstNonce === lastBurstNonceRef.current) return;
    lastBurstNonceRef.current = openBurstNonce;
    if (confettiActive && effectsConfig.bottomConfettiOnOpen) {
      spawnCannonVolley('grand');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openBurstNonce, confettiActive, effectsConfig.bottomConfettiOnOpen]);

  // Auto periodic gentle bursts on cover if bottomConfettiAutoOnCover is true
  useEffect(() => {
    if (!confettiActive || isOpened || !effectsConfig.bottomConfettiAutoOnCover) {
      return;
    }

    const initialTimer = window.setTimeout(() => {
      spawnCannonVolley('gentle');
    }, 450);

    const interval = window.setInterval(() => {
      spawnCannonVolley('gentle');
    }, 3800);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confettiActive, isOpened, effectsConfig.bottomConfettiAutoOnCover]);

  // 2. Bottom Confetti Cannon 60fps Renderer
  useEffect(() => {
    if (!confettiActive) return;
    const canvas = confettiCanvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      const list = confettiParticlesRef.current;

      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.19; // gravity
        p.vx *= 0.986; // air drag
        p.rot += p.vRot;
        p.tiltPhase += p.tiltSpeed;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02 || p.y > height + 30) {
          list.splice(i, 1);
          continue;
        }

        const scaleY = Math.cos(p.tiltPhase);
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.abs(scaleY) < 0.2 ? 0.2 : scaleY);
        ctx.fillStyle = p.color;

        if (p.isPetal) {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.w * 0.75, p.h * 0.9, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [confettiActive]);

  if (!rosesActive && !confettiActive) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className={`effects-layer-container ${isOpened ? 'is-inside' : ''}`}
      aria-hidden="true"
    >
      {rosesActive && (
        <canvas ref={rosesCanvasRef} className="effects-canvas" />
      )}
      {confettiActive && (
        <canvas ref={confettiCanvasRef} className="effects-canvas" />
      )}
    </div>
  );
}
