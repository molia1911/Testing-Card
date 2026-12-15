import { useEffect, useRef } from 'react';
import { SceneMode, WeatherType } from '../engine/types';

interface StageAtmosphereCanvasProps {
  sceneMode: SceneMode;
  weather: WeatherType;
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

export function StageAtmosphereCanvas({ sceneMode, weather }: StageAtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = width;
      canvas.height = height;
    };
    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const isRain = weather === '细雨';
    const isCrisis = sceneMode === 'crisis';
    const count = isRain ? 46 : isCrisis ? 28 : 22;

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
        size: 1.1 + Math.random() * 1.9,
        alpha: 0.25 + Math.random() * 0.45,
        life: Math.random() * 80,
        maxLife: 130 + Math.random() * 90,
      };
    };

    const particles: Particle[] = Array.from({ length: count }, () => spawn(true));

    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life += 1;

        if (isRain) {
          ctx.strokeStyle = `rgba(182, 198, 214, ${p.alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.4, p.y + p.size);
          ctx.stroke();

          if (p.y > height + 10 || p.x < -20) {
            particles[i] = spawn(false);
          }
        } else {
          const fade = Math.sin(Math.min(1, p.life / p.maxLife) * Math.PI);
          const color = isCrisis
            ? `rgba(224, 108, 92, ${p.alpha * fade})`
            : sceneMode === 'camp'
            ? `rgba(230, 174, 86, ${p.alpha * fade})`
            : `rgba(205, 196, 178, ${p.alpha * 0.45 * fade})`;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();

          if (p.life >= p.maxLife || p.y < -10) {
            particles[i] = spawn(false);
          }
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [sceneMode, weather]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}
