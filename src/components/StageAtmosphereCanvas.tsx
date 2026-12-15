import { useEffect, useRef } from 'react';
import { SceneMode, WeatherType } from '../engine/types';

interface StageAtmosphereCanvasProps {
  sceneMode: SceneMode;
  weather: WeatherType;
  paused?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
}

function createGlowSprite(r: number, g: number, b: number): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = 16;
  sprite.height = 16;
  const sctx = sprite.getContext('2d');
  if (sctx) {
    const grad = sctx.createRadialGradient(8, 8, 0.5, 8, 8, 8);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 1)`);
    grad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 0.45)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 16, 16);
  }
  return sprite;
}

export function StageAtmosphereCanvas({
  sceneMode,
  weather,
  paused = false,
}: StageAtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || paused) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let width = 0;
    let height = 0;
    let isVisible = true;
    let lastDrawTime = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const resizeObs = new ResizeObserver(resize);
    resizeObs.observe(canvas);

    const interObs =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = Boolean(entries[0]?.isIntersecting);
            },
            { threshold: 0.01 }
          )
        : null;
    interObs?.observe(canvas);

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastDrawTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const isRain = weather === '细雨';
    const isCrisis = sceneMode === 'crisis';
    const count = isRain ? 38 : isCrisis ? 22 : 18;
    const glowSprite = isRain
      ? null
      : isCrisis
      ? createGlowSprite(224, 108, 92)
      : sceneMode === 'camp'
      ? createGlowSprite(230, 174, 86)
      : createGlowSprite(205, 196, 178);

    const spawn = (randomY = false): Particle => {
      if (isRain) {
        return {
          x: Math.random() * (width + 40),
          y: randomY ? Math.random() * height : -10,
          vx: -1.4 - Math.random() * 0.8,
          vy: 5.5 + Math.random() * 3.5,
          size: 7 + Math.random() * 7,
          alpha: 0.16 + Math.random() * 0.2,
          life: 0,
          maxLife: 120,
        };
      }
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : height + 6,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -(0.35 + Math.random() * 0.65),
        size: 1.3 + Math.random() * 2.1,
        alpha: 0.28 + Math.random() * 0.45,
        life: Math.random() * 80,
        maxLife: 130 + Math.random() * 90,
      };
    };

    const particles: Particle[] = Array.from({ length: count }, () => spawn(true));

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden || !isVisible) return;

      // Throttle to ~36fps and scale motion cleanly by delta time
      const elapsed = now - lastDrawTime;
      if (elapsed < 27) return;
      const dt = Math.min(elapsed, 64) / 16.67;
      lastDrawTime = now;

      ctx.clearRect(0, 0, width, height);

      if (isRain) {
        ctx.strokeStyle = 'rgba(182, 198, 214, 0.24)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.4, p.y + p.size);
          if (p.y > height + 10 || p.x < -20) {
            particles[i] = spawn(false);
          }
        }
        ctx.stroke();
      } else if (glowSprite) {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life += dt;

          const fade = Math.sin(Math.min(1, p.life / p.maxLife) * Math.PI);
          const alpha =
            sceneMode === 'camp' || isCrisis ? p.alpha * fade : p.alpha * 0.48 * fade;
          if (alpha > 0.02) {
            ctx.globalAlpha = alpha;
            const r = p.size * 2.6;
            ctx.drawImage(glowSprite, p.x - r, p.y - r, r * 2, r * 2);
          }

          if (p.life >= p.maxLife || p.y < -10) {
            particles[i] = spawn(false);
          }
        }
        ctx.globalAlpha = 1;
      }
    };

    lastDrawTime = performance.now();
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      resizeObs.disconnect();
      interObs?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [sceneMode, weather, paused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}
