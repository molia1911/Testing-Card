import { CSSProperties, MouseEvent as ReactMouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import { CaravanSchematicSvg } from './GameVisuals';
import { BrassCornerFiligree } from './OrnamentFrames';
import { WeatherType } from '../engine/types';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Flame,
  HeartPulse,
  Layers,
  Maximize2,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';

export type WagonFocus = 'overview' | 'forge' | 'infirmary' | 'command';
export type LightingMood = 'auto' | 'campfire' | 'dusk' | 'day';

export interface Caravan25DProps {
  hull: number;
  maxHull: number;
  wagonsLevel: number;
  forgeLevel: number;
  infirmaryLevel: number;
  hour?: number;
  weather?: WeatherType;
  nodeName?: string;
  nodeBackdrop?: string;
  initialFocus?: WagonFocus;
  onExpand?: (focus?: WagonFocus) => void;
}

const CARAVAN_PLATES: Record<WagonFocus, string> = {
  overview: '/src/assets/images/caravan_convoy_25d_1797321770729.jpg',
  forge: '/src/assets/images/wagon_forge_25d_1797321772764.jpg',
  infirmary: '/src/assets/images/wagon_infirmary_25d_1797321774158.jpg',
  command: '/src/assets/images/wagon_command_25d_1797321773942.jpg',
};

const WAGON_META: Record<
  WagonFocus,
  {
    label: string;
    shortLabel: string;
    subtitle: string;
    lore: string;
  }
> = {
  overview: {
    label: '全列编队',
    shortLabel: '全列',
    subtitle: '三驾灰轮武装大篷车 · 半俯视营地绘卷',
    lore: '前驱铁匠锻车开路、中段医疗篷车护伤、殿后主帅重装甲厢压阵，篝火三脚铁釜居中守夜。',
  },
  forge: {
    label: '铁匠炉车',
    shortLabel: '铁炉',
    subtitle: '行军随车锻炉 · 铁砧与鼓风风箱',
    lore: '红泥砖炉昼夜留存余烬，行军间歇即可捶打车轴箍铁、修补战损甲片。',
  },
  infirmary: {
    label: '医疗篷车',
    shortLabel: '医疗',
    subtitle: '药草悬架篷车 · 缝合与熏香静养室',
    lore: '帆布穹顶下悬满干燥药草束与黄铜药瓶，为重伤及精神崩溃的同行者保留一线喘息之地。',
  },
  command: {
    label: '主帅厢车',
    shortLabel: '主帅',
    subtitle: '灰轮行会重装甲指挥厢 · 战图与金库',
    lore: '包铜橡木厚板与铁栅窄窗抵御荒野箭矢，车顶行会徽旗标明灰轮车队的行商主权。',
  },
};

const OVERVIEW_PINS: Array<{
  id: Exclude<WagonFocus, 'overview'>;
  label: string;
  x: string;
  y: string;
}> = [
  { id: 'forge', label: '铁炉', x: '22%', y: '56%' },
  { id: 'infirmary', label: '医疗', x: '48%', y: '43%' },
  { id: 'command', label: '主帅', x: '76%', y: '54%' },
];

function resolveMood(lightingMood: LightingMood, hour: number): Exclude<LightingMood, 'auto'> {
  if (lightingMood !== 'auto') return lightingMood;
  if (hour >= 8 && hour < 17) return 'day';
  if ((hour >= 5 && hour < 8) || (hour >= 17 && hour < 20)) return 'dusk';
  return 'campfire';
}

function getMoodOverlayStyle(
  resolvedMood: Exclude<LightingMood, 'auto'>,
  focus: WagonFocus
): {
  filter: string;
  tintClass: string;
  glowGradient: string;
} {
  if (resolvedMood === 'day') {
    return {
      filter: 'brightness(1.16) contrast(1.04) saturate(1.05)',
      tintClass: 'bg-[#1a1c22]/4',
      glowGradient:
        'radial-gradient(circle at 58% 72%, rgba(255, 224, 168, 0.16) 0%, transparent 48%)',
    };
  }
  if (resolvedMood === 'dusk') {
    return {
      filter: 'brightness(1.08) contrast(1.06) saturate(1.08) sepia(0.06)',
      tintClass: 'bg-[#361c22]/12',
      glowGradient:
        focus === 'forge'
          ? 'radial-gradient(circle at 38% 64%, rgba(242, 132, 54, 0.24) 0%, transparent 52%)'
          : 'radial-gradient(circle at 56% 74%, rgba(236, 152, 74, 0.22) 0%, transparent 52%)',
    };
  }
  return {
    filter: 'brightness(1.05) contrast(1.08) saturate(1.06)',
    tintClass: 'bg-[#080a14]/15',
    glowGradient:
      focus === 'forge'
        ? 'radial-gradient(circle at 38% 62%, rgba(245, 138, 52, 0.30) 0%, transparent 55%)'
        : focus === 'infirmary'
        ? 'radial-gradient(circle at 52% 58%, rgba(226, 178, 96, 0.22) 0%, transparent 52%)'
        : focus === 'command'
        ? 'radial-gradient(circle at 60% 56%, rgba(232, 176, 86, 0.24) 0%, transparent 52%)'
        : 'radial-gradient(circle at 59% 76%, rgba(244, 146, 58, 0.28) 0%, transparent 46%)',
  };
}

function createEmberSprite(isDay: boolean): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = 16;
  sprite.height = 16;
  const sctx = sprite.getContext('2d');
  if (sctx) {
    const grad = sctx.createRadialGradient(8, 8, 0.5, 8, 8, 8);
    const rgb = isDay ? '235, 214, 175' : '248, 166, 76';
    grad.addColorStop(0, `rgba(${rgb}, 1)`);
    grad.addColorStop(0.5, `rgba(${rgb}, 0.45)`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 16, 16);
  }
  return sprite;
}

interface EmberMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

function EmberOverlayCanvas({
  mood,
  weather,
  density = 'normal',
}: {
  mood: Exclude<LightingMood, 'auto'>;
  weather: WeatherType;
  density?: 'compact' | 'normal';
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isVisible = true;
    let width = 1;
    let height = 1;
    let lastDrawTime = 0;
    let phaseClock = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const resizeObs =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObs?.observe(canvas);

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

    const emberCount =
      mood === 'day'
        ? density === 'compact'
          ? 6
          : 10
        : density === 'compact'
        ? 12
        : 22;

    const sprite = createEmberSprite(mood === 'day');

    const motes: EmberMote[] = Array.from({ length: emberCount }, () => ({
      x: 0.2 + Math.random() * 0.65,
      y: 0.5 + Math.random() * 0.5,
      vx: (Math.random() - 0.5) * 0.00045,
      vy: -(0.00045 + Math.random() * 0.00075),
      size: 1.2 + Math.random() * 1.9,
      alpha: 0.38 + Math.random() * 0.52,
      phase: Math.random() * Math.PI * 2,
    }));

    const isRain = weather === '细雨';
    const rainDrops = isRain
      ? Array.from({ length: density === 'compact' ? 12 : 24 }, () => ({
          x: Math.random(),
          y: Math.random(),
          speed: 0.007 + Math.random() * 0.006,
          len: 6 + Math.random() * 8,
        }))
      : [];

    let rafId = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden || !isVisible) return;

      const elapsed = now - lastDrawTime;
      if (elapsed < 27) return;
      const dt = Math.min(elapsed, 64) / 16.67;
      lastDrawTime = now;
      phaseClock += dt;

      ctx.clearRect(0, 0, width, height);

      for (const m of motes) {
        m.x += (m.vx + Math.sin(phaseClock * 0.03 + m.phase) * 0.00025) * dt;
        m.y += m.vy * dt;
        if (m.y < 0.08 || m.x < 0.05 || m.x > 0.95) {
          m.x = 0.24 + Math.random() * 0.58;
          m.y = 0.85 + Math.random() * 0.14;
        }
        const flicker = 0.65 + 0.35 * Math.sin(phaseClock * 0.09 + m.phase);
        const px = m.x * width;
        const py = m.y * height;
        const r = m.size * 2.5;
        ctx.globalAlpha = mood === 'day' ? m.alpha * flicker * 0.45 : m.alpha * flicker;
        ctx.drawImage(sprite, px - r, py - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;

      if (rainDrops.length > 0) {
        ctx.strokeStyle = 'rgba(186, 206, 224, 0.24)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const r of rainDrops) {
          r.y += r.speed * dt;
          r.x -= r.speed * 0.16 * dt;
          if (r.y > 1.05 || r.x < -0.05) {
            r.y = -0.05;
            r.x = Math.random() * 1.1;
          }
          const rx = r.x * width;
          const ry = r.y * height;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 2, ry + r.len);
        }
        ctx.stroke();
      }
    };

    lastDrawTime = performance.now();
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      resizeObs?.disconnect();
      interObs?.disconnect();
    };
  }, [mood, weather, density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full"
    />
  );
}

/**
 * Zero-re-render pointer parallax hook: updates CSS custom properties --px and --py via rAF.
 */
function useCssParallaxRef(enabled: boolean) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);

  const flush = () => {
    rafRef.current = null;
    const el = hostRef.current;
    if (!el) return;
    el.style.setProperty('--px', targetRef.current.x.toFixed(3));
    el.style.setProperty('--py', targetRef.current.y.toFixed(3));
  };

  const schedule = (x: number, y: number) => {
    targetRef.current.x = x;
    targetRef.current.y = y;
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(flush);
    }
  };

  useEffect(() => {
    if (!enabled) {
      targetRef.current = { x: 0, y: 0 };
      if (hostRef.current) {
        hostRef.current.style.setProperty('--px', '0');
        hostRef.current.style.setProperty('--py', '0');
      }
    }
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [enabled]);

  const handleMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!enabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    schedule(nx, ny);
  };

  const handleMouseLeave = () => {
    schedule(0, 0);
  };

  return { hostRef, handleMouseMove, handleMouseLeave };
}

export function CaravanCompact25DCard({
  hull,
  maxHull,
  wagonsLevel,
  forgeLevel,
  infirmaryLevel,
  hour = 20,
  weather = '阴霾',
  nodeName = '驻扎营地',
  nodeBackdrop,
  onExpand,
}: Caravan25DProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setReducedMotion(Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
  }, []);

  const { hostRef, handleMouseMove, handleMouseLeave } = useCssParallaxRef(!reducedMotion);

  const hullPct = Math.max(0, Math.min(100, Math.round((hull / maxHull) * 100)));
  const hullColor = hullPct <= 35 ? '#cf6863' : hullPct <= 65 ? '#c89b54' : '#7db388';
  const resolvedMood = resolveMood('auto', hour);
  const moodStyle = getMoodOverlayStyle(resolvedMood, 'overview');

  const levelsByPin: Record<Exclude<WagonFocus, 'overview'>, number> = {
    forge: forgeLevel,
    infirmary: infirmaryLevel,
    command: wagonsLevel,
  };

  if (imgFailed) {
    return (
      <div className="space-y-2">
        <CaravanSchematicSvg
          hull={hull}
          maxHull={maxHull}
          wagonsLevel={wagonsLevel}
          forgeLevel={forgeLevel}
          infirmaryLevel={infirmaryLevel}
        />
        {onExpand && (
          <button
            type="button"
            onClick={() => onExpand('overview')}
            className="w-full py-1.5 px-3 rounded border border-[#3a323c] bg-[#18151b] hover:border-[#c89b54] text-xs text-[#e6c27a] cursor-pointer whitespace-nowrap"
          >
            打开车队绘卷检视
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative rounded-lg border border-[#59493a] bg-[#1a1622] overflow-hidden shadow-md">
      <BrassCornerFiligree />

      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#342c3b] bg-[#201b29]">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-[#f4ecda] truncate">
            2.5D 车队绘卷 · {nodeName}
          </div>
          <div className="text-[10px] font-data mt-0.5" style={{ color: hullColor }}>
            总耐久 {hull}/{maxHull} ({hullPct}%)
          </div>
        </div>
        {onExpand && (
          <button
            type="button"
            onClick={() => onExpand('overview')}
            className="flex items-center gap-1 py-1 px-2 rounded border border-[#6e5638] bg-[#29211a] hover:border-[#f0cb7f] text-[11px] text-[#f0cb7f] cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Maximize2 className="w-3 h-3" />
            <span>全屏检视</span>
          </button>
        )}
      </div>

      <div
        ref={hostRef}
        style={{ '--px': 0, '--py': 0 } as CSSProperties}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="relative aspect-[16/9] w-full overflow-hidden bg-[#14111a] select-none"
      >
        {/* Distant horizon ambient backdrop layer (pure transform, zero costly live blur filter) */}
        {nodeBackdrop && (
          <img
            src={nodeBackdrop}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            decoding="async"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-22"
            style={{
              transform:
                'scale(1.08) translate3d(calc(var(--px) * -3px), calc(var(--py) * -2px), 0)',
              transition: 'transform 160ms ease-out',
            }}
          />
        )}

        {/* Primary 2.5D painted convoy canvas */}
        <img
          src={CARAVAN_PLATES.overview}
          alt={`灰轮行会三驾大篷车驻扎于${nodeName}`}
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
          style={{
            filter: moodStyle.filter,
            transform:
              'perspective(900px) rotateX(calc(var(--py) * -1.4deg)) rotateY(calc(var(--px) * 1.8deg)) scale(1.055) translate3d(calc(var(--px) * 4px), calc(var(--py) * 3px), 0)',
            transition: 'transform 160ms ease-out, filter 400ms ease',
            willChange: 'transform',
          }}
        />

        {/* Atmospheric grading & hearth glow */}
        <div
          className={`pointer-events-none absolute inset-0 transition-colors duration-500 ${moodStyle.tintClass}`}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: moodStyle.glowGradient }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#131018]/65 via-transparent to-[#131018]/18" />

        <EmberOverlayCanvas mood={resolvedMood} weather={weather} density="compact" />

        {/* Interactive 2.5D depth markers over the three wagons */}
        <div
          className="absolute inset-0"
          style={{
            transform: 'translate3d(calc(var(--px) * 7px), calc(var(--py) * 5px), 0)',
            transition: 'transform 160ms ease-out',
          }}
        >
          {OVERVIEW_PINS.map((pin) => {
            const lvl = levelsByPin[pin.id];
            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => onExpand?.(pin.id)}
                title={`检视${pin.label}细节 · Lv.${lvl}`}
                style={{ left: pin.x, top: pin.y }}
                className="group -translate-x-1/2 -translate-y-1/2 absolute flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#1b1620]/90 border border-[#8a6d43] hover:border-[#f4d68c] hover:bg-[#2a211a] text-[10px] font-data text-[#f8f0dc] cursor-pointer shadow-md transition-colors whitespace-nowrap"
              >
                <span className="w-1.5 h-1.5 rotate-45 bg-[#f0cb7f] shrink-0" />
                <span>
                  {pin.label} Lv.{lvl}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-3 py-1.5 bg-[#1c1824] border-t border-[#322a3a] flex items-center justify-between text-[10px] font-data text-[#b8ae9c]">
        <span>铁炉 Lv.{forgeLevel} · 医疗 Lv.{infirmaryLevel} · 主帅 Lv.{wagonsLevel}</span>
        <span className="text-[#e0b86b]">点击车厢标牌检视特写</span>
      </div>
    </div>
  );
}

export function CaravanDiorama25DModal({
  hull,
  maxHull,
  wagonsLevel,
  forgeLevel,
  infirmaryLevel,
  hour = 20,
  weather = '阴霾',
  nodeName = '驻扎营地',
  nodeBackdrop,
  initialFocus = 'overview',
  onClose,
}: Caravan25DProps & { onClose: () => void }) {
  const [focus, setFocus] = useState<WagonFocus>(initialFocus);
  const [lightingMood, setLightingMood] = useState<LightingMood>('auto');
  const [parallaxEnabled, setParallaxEnabled] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [failedFocusMap, setFailedFocusMap] = useState<Partial<Record<WagonFocus, boolean>>>({});
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setFocus(initialFocus);
  }, [initialFocus]);

  useEffect(() => {
    setReducedMotion(Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'h' || e.key === 'H') setDockCollapsed((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeParallax = parallaxEnabled && !reducedMotion;
  const { hostRef, handleMouseMove, handleMouseLeave } = useCssParallaxRef(activeParallax);

  const hullPct = Math.max(0, Math.min(100, Math.round((hull / maxHull) * 100)));
  const hullColor = hullPct <= 35 ? '#cf6863' : hullPct <= 65 ? '#c89b54' : '#7db388';
  const resolvedMood = resolveMood(lightingMood, hour);
  const moodStyle = getMoodOverlayStyle(resolvedMood, focus);
  const meta = WAGON_META[focus];
  const plateSrc = CARAVAN_PLATES[focus];
  const plateFailed = Boolean(failedFocusMap[focus]);

  const activeSpecs = useMemo(() => {
    if (focus === 'forge') {
      return {
        badge: `随车铁匠炉 · Lv.${forgeLevel}/2`,
        bonus:
          forgeLevel >= 2
            ? '高级鼓风炉已就位 · 驻扎修车回复显著提升'
            : '基础随车炉灶 · 升级至 Lv.2 可大幅提高修车效率',
        icon: Flame,
      };
    }
    if (focus === 'infirmary') {
      return {
        badge: `医疗篷车 · Lv.${infirmaryLevel}/2`,
        bonus:
          infirmaryLevel >= 2
            ? '精致草药悬架与熏香室 · 养伤同伴过夜额外加速回血'
            : '基础包扎篷布 · 升级至 Lv.2 可提高养伤同伴过夜恢复',
        icon: HeartPulse,
      };
    }
    if (focus === 'command') {
      return {
        badge: `主帅装甲厢车 · Lv.${wagonsLevel}/3`,
        bonus: `车队装甲加固等级 ${wagonsLevel} · 当前总车体上限 ${maxHull}（每级 +20 上限）`,
        icon: Shield,
      };
    }
    return {
      badge: `三驾编队 · 总耐久 ${hull}/${maxHull} (${hullPct}%)`,
      bonus: `铁炉 Lv.${forgeLevel} · 医疗 Lv.${infirmaryLevel} · 主帅 Lv.${wagonsLevel} · 点击画中车厢进入特写`,
      icon: Layers,
    };
  }, [focus, forgeLevel, hull, hullPct, infirmaryLevel, maxHull, wagonsLevel]);

  const SpecIcon = activeSpecs.icon;

  return (
    <div
      ref={hostRef}
      style={{ '--px': 0, '--py': 0 } as CSSProperties}
      className="fixed inset-0 z-50 bg-[#08070a]/95 flex flex-col justify-between select-none overflow-hidden animate-modal-pop"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Distant ambient backdrop horizon */}
      {nodeBackdrop && (
        <img
          src={nodeBackdrop}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          decoding="async"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-18"
          style={{
            transform:
              'scale(1.08) translate3d(calc(var(--px) * -10px), calc(var(--py) * -8px), 0)',
            transition: 'transform 180ms ease-out',
          }}
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#09080b]/85 via-[#09080b]/45 to-[#09080b]/95" />

      {/* Top HUD Bar */}
      <header className="relative z-10 px-4 md:px-6 py-3 flex items-center justify-between gap-4 border-b border-[#2c2528]/80 bg-[#0d0b0f]/90">
        <div className="flex items-center gap-3 min-w-0">
          {nodeBackdrop && (
            <img
              src={nodeBackdrop}
              alt={nodeName}
              referrerPolicy="no-referrer"
              decoding="async"
              className="hidden sm:block w-12 h-9 rounded object-cover border border-[#4a3c2a] shrink-0"
            />
          )}
          <div className="min-w-0">
            <div className="font-display text-sm md:text-base font-bold text-[#f4ecda] truncate">
              灰轮行会 · {meta.label} 2.5D 绘卷沙盘
            </div>
            <div className="text-[11px] font-data text-[#9e9484] truncate">
              驻扎于 {nodeName} · {weather} ·{' '}
              <span style={{ color: hullColor }}>
                耐久 {hull}/{maxHull} ({hullPct}%)
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {focus !== 'overview' && (
            <button
              type="button"
              onClick={() => setFocus('overview')}
              className="py-1.5 px-3 rounded-md border border-[#4b3e2e] bg-[#1c1713] hover:border-[#c89b54] text-xs text-[#e6c27a] cursor-pointer whitespace-nowrap transition-colors"
            >
              返回全列编队
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 py-1.5 px-3 rounded-md border border-[#3d343d] bg-[#16131a] hover:border-[#c89b54] text-xs text-[#e6dec8] cursor-pointer whitespace-nowrap transition-colors"
          >
            <X className="w-4 h-4" />
            <span>返回编年史</span>
          </button>
        </div>
      </header>

      {/* Main 2.5D Framed Canvas */}
      <main className="relative z-10 flex-1 min-h-0 flex items-center justify-center p-3 md:p-6">
        <div
          className={`relative w-full ${
            focus === 'overview' ? 'max-w-5xl aspect-[16/9]' : 'max-w-4xl aspect-[4/3]'
          } max-h-full rounded-xl overflow-hidden border border-[#5a4731] bg-[#0e0c10] shadow-2xl`}
        >
          <BrassCornerFiligree />

          {plateFailed ? (
            <div className="w-full h-full flex items-center justify-center p-6">
              <div className="max-w-md w-full">
                <CaravanSchematicSvg
                  hull={hull}
                  maxHull={maxHull}
                  wagonsLevel={wagonsLevel}
                  forgeLevel={forgeLevel}
                  infirmaryLevel={infirmaryLevel}
                />
              </div>
            </div>
          ) : (
            <img
              key={focus}
              src={plateSrc}
              alt={`${meta.label} 2.5D 油画场景`}
              referrerPolicy="no-referrer"
              decoding="async"
              fetchPriority="high"
              onError={() =>
                setFailedFocusMap((prev) => ({
                  ...prev,
                  [focus]: true,
                }))
              }
              className="w-full h-full object-cover object-center"
              style={{
                filter: moodStyle.filter,
                transform:
                  'perspective(1200px) rotateX(calc(var(--py) * -1.6deg)) rotateY(calc(var(--px) * 2.1deg)) scale(1.055) translate3d(calc(var(--px) * 9px), calc(var(--py) * 7px), 0)',
                transition: 'transform 180ms ease-out, filter 450ms ease',
                willChange: 'transform',
              }}
            />
          )}

          {/* Atmospheric mood tint & hearth light bloom */}
          <div
            className={`pointer-events-none absolute inset-0 transition-colors duration-500 ${moodStyle.tintClass}`}
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: moodStyle.glowGradient }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120f17]/80 via-transparent to-[#120f17]/15" />

          <EmberOverlayCanvas mood={resolvedMood} weather={weather} density="normal" />

          {/* Interactive Wagon Hotspots in Overview Panorama */}
          {focus === 'overview' && !plateFailed && (
            <div
              className="absolute inset-0"
              style={{
                transform: 'translate3d(calc(var(--px) * 14px), calc(var(--py) * 10px), 0)',
                transition: 'transform 180ms ease-out',
              }}
            >
              {OVERVIEW_PINS.map((pin) => {
                const lvl =
                  pin.id === 'forge'
                    ? forgeLevel
                    : pin.id === 'infirmary'
                    ? infirmaryLevel
                    : wagonsLevel;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => setFocus(pin.id)}
                    style={{ left: pin.x, top: pin.y }}
                    className="group -translate-x-1/2 -translate-y-1/2 absolute flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#1b1620]/90 border border-[#8e6f45] hover:border-[#f4d68c] hover:bg-[#2b211a] text-xs font-data text-[#f8f0dc] cursor-pointer shadow-lg transition-colors whitespace-nowrap"
                  >
                    <span className="w-2 h-2 rotate-45 bg-[#f0cb7f] shrink-0" />
                    <span>
                      {WAGON_META[pin.id].label} · Lv.{lvl}
                    </span>
                    <Eye className="w-3 h-3 text-[#e0b86b] opacity-85 group-hover:opacity-100" />
                  </button>
                );
              })}
            </div>
          )}

          {/* Editorial Bottom Spec Caption inside frame */}
          <div className="pointer-events-none absolute bottom-0 inset-x-0 px-4 md:px-6 py-3.5 flex flex-col sm:flex-row sm:items-end justify-between gap-2 bg-gradient-to-t from-[#120f17]/92 via-[#120f17]/65 to-transparent">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#f0cb7f]">
                <SpecIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{activeSpecs.badge}</span>
              </div>
              <p className="mt-1 text-xs text-[#ebe2ce] leading-relaxed">{meta.lore}</p>
            </div>
            <div className="text-[11px] font-data text-[#c7bba7] sm:text-right shrink-0">
              {activeSpecs.bonus}
            </div>
          </div>
        </div>
      </main>

      {/* Collapsible Bottom Control Dock */}
      <footer className="relative z-10 px-4 pb-3 pt-1 flex justify-center">
        <div className="w-full max-w-4xl rounded-lg border border-[#3a3130] bg-[#120f14]/95 shadow-2xl overflow-hidden">
          <div className="px-3.5 py-2 flex items-center justify-between gap-3 border-b border-[#252028]">
            <div className="flex items-center gap-2 text-xs text-[#e6c27a] font-medium truncate">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{meta.subtitle}</span>
            </div>
            <button
              type="button"
              onClick={() => setDockCollapsed((v) => !v)}
              className="flex items-center gap-1 py-1 px-2 rounded border border-[#38303a] bg-[#1a161e] hover:border-[#c89b54] text-[11px] text-[#d6cbb7] cursor-pointer whitespace-nowrap shrink-0"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>展开控制栏 (H)</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>收起画栏 (H)</span>
                </>
              )}
            </button>
          </div>

          {!dockCollapsed && (
            <div className="p-3 flex flex-wrap items-center justify-between gap-3">
              {/* View / Plate Selection */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(['overview', 'forge', 'infirmary', 'command'] as WagonFocus[]).map((f) => {
                  const active = focus === f;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFocus(f)}
                      className={`py-1.5 px-2.5 rounded border text-xs cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-[#2a2117] border-[#c89b54] text-[#f4ecda]'
                          : 'bg-[#17141b] border-[#2e2831] text-[#9b9181] hover:text-[#e6dec8]'
                      }`}
                    >
                      {WAGON_META[f].label}
                    </button>
                  );
                })}
              </div>

              {/* Atmosphere Lighting & 2.5D Parallax Controls */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'auto', label: '随游戏时辰' },
                    { id: 'campfire', label: '夜巡篝火' },
                    { id: 'dusk', label: '暮色行军' },
                    { id: 'day', label: '白昼检视' },
                  ] as Array<{ id: LightingMood; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setLightingMood(m.id)}
                    className={`py-1.5 px-2.5 rounded border text-xs cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      lightingMood === m.id
                        ? 'bg-[#251f1a] border-[#c89b54] text-[#e6c27a]'
                        : 'bg-[#17141b] border-[#2e2831] text-[#9b9181] hover:text-[#e6dec8]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setParallaxEnabled((v) => !v)}
                  disabled={reducedMotion}
                  className={`py-1.5 px-2.5 rounded border text-xs cursor-pointer whitespace-nowrap shrink-0 transition-colors disabled:opacity-40 ${
                    activeParallax
                      ? 'bg-[#1f241f] border-[#6f9a78] text-[#cde6d1]'
                      : 'bg-[#17141b] border-[#2e2831] text-[#9b9181]'
                  }`}
                >
                  2.5D 视差 {activeParallax ? '开' : '关'}
                </button>
              </div>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
