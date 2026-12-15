import { useEffect, useRef, useState } from 'react';
import { WORLD_NODES } from '../engine/world';
import { getTravelHours } from '../engine/reducer';
import { Contract } from '../engine/types';
import { BrassCornerFiligree, EngravedDivider } from './OrnamentFrames';
import { ItemArtPlate, StatGaugeBar } from './GameVisuals';
import {
  Castle,
  Compass,
  Flag,
  MapPin,
  Maximize2,
  ScrollText,
  Skull,
  Store,
  Swords,
  X,
} from 'lucide-react';

const ATLAS_MAP_IMAGE = '/src/assets/images/atlas_illuminated_map_1797323208355.jpg';

const ITEM_NAMES: Record<string, string> = {
  iron_scrap: '粗炼铁锭',
  ancient_relic: '裂纹旧银徽',
  ashen_salt: '禁忌灰烬盐',
};

// Coordinates calibrated directly to the painted landmarks on atlas_illuminated_map_1797323208355.jpg
const PAINTED_NODE_ANCHORS: Record<string, [number, number]> = {
  ash_crossroads: [27, 42],
  moss_watch: [49, 22],
  mist_ferry: [18, 79],
  slaughter_mine: [80, 23],
  crow_chapel: [59, 71],
  broken_halberd: [87, 54],
};

interface AtlasMapProps {
  currentNodeId: string;
  selectedNodeId: string;
  canTravel: boolean;
  fuelAvailable: number;
  hasForcedMarch: boolean;
  activeContractNodeIds?: string[];
  bossNodeIds?: string[];
  onSelectNode: (nodeId: string) => void;
  onTravelNode: (nodeId: string) => void;
  onExpand?: () => void;
}

/**
 * Soft glowing golden ink-wash trail drawn on HTML5 canvas between current camp and selected destination.
 * Leaves the underlying painted parchment roads completely uncluttered when resting, and guides the eye smoothly when planning travel.
 */
function RouteInkCanvas({
  from,
  to,
}: {
  from: [number, number];
  to: [number, number];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    let raf = 0;
    let progress = 0;
    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const x1 = (from[0] / 100) * w;
      const y1 = (from[1] / 100) * h;
      const x2 = (to[0] / 100) * w;
      const y2 = (to[1] / 100) * h;

      // Gentle cartographic arc control point
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2 - Math.min(28, Math.hypot(x2 - x1, y2 - y1) * 0.14);

      // Soft warm glow under-stroke
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(mx, my, x2, y2);
      ctx.strokeStyle = 'rgba(232, 190, 108, 0.28)';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Delicate inner gilded ink arc
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(mx, my, x2, y2);
      ctx.strokeStyle = 'rgba(248, 224, 166, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Traveling compass ember along the Bezier curve
      const dt = Math.min(48, now - lastTime) / 1000;
      lastTime = now;
      if (!reduced) {
        progress = (progress + dt * 0.45) % 1;
        const t = progress;
        const inv = 1 - t;
        const px = inv * inv * x1 + 2 * inv * t * mx + t * t * x2;
        const py = inv * inv * y1 + 2 * inv * t * my + t * t * y2;

        const glow = ctx.createRadialGradient(px, py, 0.5, px, py, 9);
        glow.addColorStop(0, 'rgba(255, 240, 196, 0.95)');
        glow.addColorStop(0.45, 'rgba(230, 180, 92, 0.5)');
        glow.addColorStop(1, 'rgba(230, 180, 92, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (!reduced && !document.hidden) {
        raf = requestAnimationFrame(drawFrame);
      }
    };

    raf = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(raf);
  }, [from, to]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full"
    />
  );
}

function getLandmarkIcon(nodeId: string, hasMarket: boolean, danger: number) {
  if (hasMarket) return Store;
  if (nodeId === 'broken_halberd') return Swords;
  if (danger >= 3) return Skull;
  return Castle;
}

function InteractiveParchmentMap({
  currentNodeId,
  selectedNodeId,
  activeContractNodeIds = [],
  bossNodeIds = [],
  onSelectNode,
  large = false,
}: {
  currentNodeId: string;
  selectedNodeId: string;
  activeContractNodeIds?: string[];
  bossNodeIds?: string[];
  onSelectNode: (nodeId: string) => void;
  large?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const nodeMap = Object.fromEntries(WORLD_NODES.map((n) => [n.id, n]));
  const current = nodeMap[currentNodeId] || WORLD_NODES[0];
  const selected = nodeMap[selectedNodeId] || current;
  const activeSet = new Set(activeContractNodeIds);
  const bossSet = new Set(bossNodeIds);

  const currentAnchor = PAINTED_NODE_ANCHORS[current.id] || current.pos;
  const selectedAnchor = PAINTED_NODE_ANCHORS[selected.id] || selected.pos;

  return (
    <div className="relative w-full aspect-[4/3] bg-[#1d1822] overflow-hidden select-none">
      {!imgFailed ? (
        <img
          src={ATLAS_MAP_IMAGE}
          alt="碎疆走廊手绘羊皮纸大舆图"
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center brightness-[1.1] contrast-[1.06] saturate-[1.05]"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, #2a231e 0%, #1a1620 70%, #121016 100%)',
          }}
        />
      )}

      {/* Subtle warm sepia edge vignette so painted terrain shines */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#100e14]/12 via-transparent to-[#100e14]/32" />
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(9,7,10,0.42)]" />

      {/* Animated gilded ink path ONLY between current and selected destination */}
      {selected.id !== current.id && (
        <RouteInkCanvas from={currentAnchor} to={selectedAnchor} />
      )}

      {/* Hand-crafted brass/parchment landmark medallions directly over the painted illustrations */}
      {WORLD_NODES.map((node) => {
        const [ax, ay] = PAINTED_NODE_ANCHORS[node.id] || node.pos;
        const isCurrent = node.id === currentNodeId;
        const isSelected = node.id === selectedNodeId;
        const hasBoss = bossSet.has(node.id);
        const hasContract = activeSet.has(node.id);
        const distHours = getTravelHours(currentNodeId, node.id);
        const LandmarkIcon = getLandmarkIcon(node.id, node.hasMarket, node.danger);

        return (
          <button
            key={node.id}
            type="button"
            onClick={() => onSelectNode(node.id)}
            style={{ left: `${ax}%`, top: `${ay}%` }}
            aria-label={`${node.name}（${isCurrent ? '当前驻扎' : `行军 ${distHours} 小时`}）`}
            className="group -translate-x-1/2 -translate-y-1/2 absolute flex flex-col items-center cursor-pointer focus:outline-none z-10"
          >
            {/* Warm illumination bloom behind current or selected painted landmark */}
            {(isCurrent || isSelected) && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-3 w-12 h-12 rounded-full"
                style={{
                  background: isCurrent
                    ? 'radial-gradient(circle, rgba(232,190,108,0.42) 0%, transparent 70%)'
                    : 'radial-gradient(circle, rgba(244,236,218,0.3) 0%, transparent 70%)',
                }}
              />
            )}

            {/* Etched diamond crest medallion (replaces plain SVG circles) */}
            <div className="relative flex items-center justify-center">
              <div
                className={`rotate-45 flex items-center justify-center transition-transform duration-150 group-hover:scale-110 shadow-lg ${
                  large ? 'w-7 h-7' : 'w-6 h-6'
                } ${
                  isCurrent
                    ? 'bg-[#2b2012] border border-[#f5d284]'
                    : isSelected
                    ? 'bg-[#241d16] border border-[#f4ecda]'
                    : node.danger >= 3
                    ? 'bg-[#261215]/95 border border-[#a84a46]'
                    : node.hasMarket
                    ? 'bg-[#132118]/95 border border-[#6ca17a]'
                    : 'bg-[#17141b]/95 border border-[#7c6a53]'
                }`}
              >
                <div className="-rotate-45 flex items-center justify-center">
                  {isCurrent ? (
                    <Flag className={large ? 'w-3.5 h-3.5 text-[#f7d88c]' : 'w-3 h-3 text-[#f7d88c]'} />
                  ) : (
                    <LandmarkIcon
                      className={`${large ? 'w-3.5 h-3.5' : 'w-3 h-3'} ${
                        isSelected
                          ? 'text-[#f4ecda]'
                          : node.danger >= 3
                          ? 'text-[#e07670]'
                          : node.hasMarket
                          ? 'text-[#84ba92]'
                          : 'text-[#d8cbb4]'
                      }`}
                    />
                  )}
                </div>
              </div>

              {/* Boss / Contract wax-seal corner pip */}
              {(hasBoss || hasContract) && (
                <span
                  title={hasBoss ? '终局首领盘踞' : '委托目标地'}
                  className={`-top-1.5 -right-2.5 absolute w-2.5 h-2.5 rotate-45 border border-[#0d0b0e] shadow ${
                    hasBoss ? 'bg-[#e0605a]' : 'bg-[#e6c27a]'
                  }`}
                />
              )}
            </div>

            {/* Engraved parchment nameplate */}
            <div
              className={`mt-1.5 px-2 py-0.5 rounded border text-center shadow-md transition-colors whitespace-nowrap ${
                isCurrent
                  ? 'bg-[#1b150e]/94 border-[#d6ab5c] text-[#ffe8b3]'
                  : isSelected
                  ? 'bg-[#1c181d]/94 border-[#e6dec8] text-[#ffffff]'
                  : 'bg-[#110f14]/88 border-[#3b3332] text-[#ede3ce] group-hover:border-[#c89b54]'
              }`}
            >
              <div className={`${large ? 'text-xs' : 'text-xs'} font-semibold leading-tight`}>
                {node.name}
              </div>
              <div
                className={`${
                  large ? 'text-xs' : 'text-[11px]'
                } font-data leading-tight mt-0.5 ${
                  isCurrent
                    ? 'text-[#e6c27a]'
                    : isSelected
                    ? 'text-[#f4d799]'
                    : 'text-[#b4a996]'
                }`}
              >
                {isCurrent ? '驻扎中' : `${distHours}h${node.hasMarket ? ' · 商市' : ''}`}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function AtlasMap({
  currentNodeId,
  selectedNodeId,
  canTravel,
  fuelAvailable,
  hasForcedMarch,
  activeContractNodeIds = [],
  bossNodeIds = [],
  onSelectNode,
  onTravelNode,
  onExpand,
}: AtlasMapProps) {
  const nodeMap = Object.fromEntries(WORLD_NODES.map((n) => [n.id, n]));
  const current = nodeMap[currentNodeId] || WORLD_NODES[0];
  const selected = nodeMap[selectedNodeId] || current;
  const hours = getTravelHours(current.id, selected.id);
  const fuelCost =
    selected.id === current.id ? 0 : hasForcedMarch ? 1 : Math.max(1, Math.ceil(hours / 3));

  return (
    <div className="rounded-lg border border-[#4c403c] bg-[#1a1622] overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-[#342c3b] bg-[#201b29] flex items-center justify-between gap-2 text-xs text-[#cfc5b0]">
        <span className="truncate font-medium">碎疆走廊手绘舆图</span>
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="font-data text-[#e0b86b] whitespace-nowrap">{current.name}</span>
          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              className="flex items-center gap-1 py-1 px-2 rounded border border-[#5e4d3a] bg-[#261f1a] text-[13px] text-[#f0cb7f] hover:text-[#faf3e2] hover:border-[#e0b86b] cursor-pointer whitespace-nowrap transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>放大舆图</span>
            </button>
          )}
        </div>
      </div>

      <InteractiveParchmentMap
        currentNodeId={currentNodeId}
        selectedNodeId={selectedNodeId}
        activeContractNodeIds={activeContractNodeIds}
        bossNodeIds={bossNodeIds}
        onSelectNode={onSelectNode}
      />

      {/* Quick selected node action strip */}
      <div className="px-3.5 py-3 border-t border-[#342c3b] bg-[#201b29] flex items-center justify-between gap-2 text-[13px]">
        <div className="min-w-0">
          <div className="font-semibold text-[#f8f1e0] truncate">{selected.name}</div>
          <div className="text-xs text-[#b5aa98] truncate font-data">
            {selected.id === current.id
              ? '车队当前驻扎于此'
              : `行军约 ${hours} 小时 · 需燃料 ×${fuelCost}`}
          </div>
        </div>
        {selected.id !== current.id && (
          <button
            type="button"
            disabled={!canTravel || fuelAvailable < fuelCost}
            onClick={() => onTravelNode(selected.id)}
            className="py-2 px-3.5 rounded border border-[#e0b86b]/70 bg-[#c89b54]/22 hover:bg-[#c89b54]/35 disabled:opacity-40 text-[13px] font-medium text-[#faf3e2] cursor-pointer whitespace-nowrap shrink-0"
          >
            拔营前往
          </button>
        )}
      </div>
    </div>
  );
}

export function WarTableMapModal({
  currentNodeId,
  initialSelectedNodeId,
  canTravel,
  fuelAvailable,
  hasForcedMarch,
  contracts,
  onTravelNode,
  onClose,
}: {
  currentNodeId: string;
  initialSelectedNodeId?: string;
  canTravel: boolean;
  fuelAvailable: number;
  hasForcedMarch: boolean;
  contracts: Contract[];
  onTravelNode: (nodeId: string) => void;
  onClose: () => void;
}) {
  const [selectedNodeId, setSelectedNodeId] = useState(initialSelectedNodeId || currentNodeId);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const nodeMap = Object.fromEntries(WORLD_NODES.map((n) => [n.id, n]));
  const current = nodeMap[currentNodeId] || WORLD_NODES[0];
  const selected = nodeMap[selectedNodeId] || current;

  const hours = getTravelHours(current.id, selected.id);
  const fuelCost =
    selected.id === current.id ? 0 : hasForcedMarch ? 1 : Math.max(1, Math.ceil(hours / 3));

  const activeContracts = contracts.filter((c) => c.status === 'active');
  const activeContractNodeIds = activeContracts.map((c) => c.targetNodeId);
  const bossNodeIds = activeContracts.filter((c) => c.spawnsBossId).map((c) => c.targetNodeId);
  const selectedContracts = contracts.filter(
    (c) => c.targetNodeId === selected.id && (c.status === 'active' || c.status === 'available')
  );

  const marketEntries = selected.marketMultiplier
    ? Object.entries(selected.marketMultiplier)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="碎疆走廊战略大舆图"
    >
      <div className="relative max-w-5xl w-full max-h-[92vh] rounded-lg bg-[#1a1622] border border-[#68533b] shadow-2xl overflow-hidden flex flex-col animate-modal-pop">
        <BrassCornerFiligree />

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#382f3f] bg-[#15121c] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Compass className="w-5 h-5 text-[#e0b86b] shrink-0" />
            <div className="min-w-0">
              <div className="font-display text-lg font-bold text-[#faf3e2] truncate">
                碎疆走廊战略沙盘舆图
              </div>
              <div className="text-xs font-data text-[#b8ae9c] truncate">
                当前驻扎：{current.name} · 车队燃料余量 ×{fuelAvailable}
                {hasForcedMarch ? ' · 已掌握夜行急行军（省燃料）' : ''}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="py-2 px-3.5 rounded border border-[#4a3f4f] bg-[#231d2c] hover:border-[#e0b86b] text-[13px] text-[#f0e7d5] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4" />
            <span>收起舆图</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Map Canvas */}
          <div className="lg:col-span-7 p-4 md:p-5 bg-[#15121c] flex flex-col justify-between gap-3 border-b lg:border-b-0 lg:border-r border-[#362e3e]">
            <div className="rounded-md overflow-hidden border border-[#614d36] shadow-inner">
              <InteractiveParchmentMap
                currentNodeId={currentNodeId}
                selectedNodeId={selected.id}
                activeContractNodeIds={activeContractNodeIds}
                bossNodeIds={bossNodeIds}
                onSelectNode={(nid) => {
                  setImgFailed(false);
                  setSelectedNodeId(nid);
                }}
                large
              />
            </div>

            {/* Cartographic Legend with engraved diamond & icon badges (no flat circles) */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#bfb4a2] px-1">
              <div className="flex flex-wrap items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <Flag className="w-3.5 h-3.5 text-[#f7d88c]" />
                  <span>车队驻地</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-[#84ba92]" />
                  <span>商路集镇</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Skull className="w-3.5 h-3.5 text-[#e07670]" />
                  <span>高危禁区</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rotate-45 bg-[#e6c27a] inline-block" />
                  <span>进行中委托</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rotate-45 bg-[#e0605a] inline-block" />
                  <span>终局首领</span>
                </span>
              </div>
              <span className="font-data text-[#a89d8b]">点选据点铭牌规划路线</span>
            </div>
          </div>

          {/* Right Inspector Pane */}
          <div className="lg:col-span-5 p-4 md:p-5 space-y-4 bg-[#1c1824]">
            {/* Node Painted Illustration */}
            <div className="relative aspect-[16/9] rounded-md overflow-hidden border border-[#52453b] bg-[#14111a]">
              {!imgFailed ? (
                <img
                  src={selected.backdrop}
                  alt={selected.name}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover object-center brightness-[1.12] contrast-[1.05]"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm text-[#9c9282]">
                  {selected.name}
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#1c1824] via-transparent to-black/15" />
              <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                <div>
                  <div className="font-display text-lg font-bold text-[#faf3e2] leading-tight">
                    {selected.name}
                  </div>
                  <div className="text-xs text-[#e3d9c3]">{selected.subtitle}</div>
                </div>
                <span
                  className={`text-xs font-data whitespace-nowrap ${
                    selected.danger >= 3
                      ? 'text-[#eb837d]'
                      : selected.danger === 2
                      ? 'text-[#f0cb7f]'
                      : 'text-[#89c996]'
                  }`}
                >
                  {selected.danger === 1 ? '低危' : selected.danger === 2 ? '中危' : '高危巢穴'}
                </span>
              </div>
            </div>

            <StatGaugeBar
              label="据点危险评级"
              value={selected.danger}
              max={3}
              segments={3}
              tone={selected.danger >= 3 ? 'crimson' : selected.danger === 2 ? 'brass' : 'emerald'}
              statusText={selected.danger === 1 ? '相对安稳' : selected.danger === 2 ? '戒备行军' : '凶险死地'}
            />

            <p className="text-[13.5px] text-[#cfc5b0] leading-[1.65]">{selected.desc}</p>

            {/* Expected Loot / Market Arbitrage Intel with Item Thumbnails */}
            {selected.lootPool.length > 0 && (
              <div className="p-3 rounded-md bg-[#18141c] border border-[#2c2530] space-y-2">
                <div className="text-xs font-semibold text-[#d7ccb8]">
                  当地常见产出与探索物资
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {selected.lootPool.map((lootId) => (
                    <div
                      key={lootId}
                      className="flex items-center gap-1.5 pr-2.5 py-0.5 pl-0.5 rounded bg-[#110f14] border border-[#2a242d]"
                    >
                      <ItemArtPlate itemId={lootId} name={lootId} size="sm" />
                      <span className="text-xs text-[#d8ceb8]">
                        {ITEM_NAMES[lootId] ||
                          (lootId === 'rations'
                            ? '行军口粮'
                            : lootId === 'torch'
                            ? '松脂火把'
                            : lootId === 'herb_poultice'
                            ? '安神苦艾膏'
                            : lootId === 'fire_oil'
                            ? '封蜡火油'
                            : lootId === 'smoke_powder'
                            ? '致盲石灰粉'
                            : lootId === 'silver_bolts'
                            ? '镀银弩矢'
                            : lootId === 'incense'
                            ? '祈祷熏香'
                            : lootId === 'bandage'
                            ? '止血绷带'
                            : lootId === 'scroll_fireball'
                            ? '火球残卷'
                            : lootId === 'repair_kit'
                            ? '车轴修补包'
                            : lootId)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selected.hasMarket && (
              <div className="p-3 rounded-md bg-[#19151c] border border-[#322c35] space-y-1.5">
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#7db388]">
                  <Store className="w-3.5 h-3.5" />
                  <span>行商物价与套利风声</span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-data">
                  {marketEntries.map(([itemId, mult]) => {
                    const pct = Math.round((mult - 1) * 100);
                    return (
                      <span
                        key={itemId}
                        className={pct >= 0 ? 'text-[#e6c27a]' : 'text-[#9b9181]'}
                      >
                        {ITEM_NAMES[itemId] || itemId} {pct >= 0 ? `+${pct}%` : `${pct}%`}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Contracts linked to this node */}
            {selectedContracts.length > 0 && (
              <div className="space-y-2">
                <EngravedDivider label="当地密约悬赏" />
                {selectedContracts.map((ct) => (
                  <div
                    key={ct.id}
                    className={`p-3 rounded-md border text-[13px] space-y-1 ${
                      ct.spawnsBossId
                        ? 'bg-[#211316] border-[#78393e]'
                        : 'bg-[#18151b] border-[#2d2730]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#f4ecda] flex items-center gap-1.5">
                        {ct.spawnsBossId ? (
                          <Skull className="w-3.5 h-3.5 text-[#e07670] shrink-0" />
                        ) : (
                          <ScrollText className="w-3.5 h-3.5 text-[#c89b54] shrink-0" />
                        )}
                        <span>{ct.title}</span>
                      </span>
                      <span className="font-data text-[#e6c27a] shrink-0">{ct.rewardGold}G</span>
                    </div>
                    <div className="text-xs text-[#9b9181]">
                      {ct.factionName} · {ct.status === 'active' ? '进行中' : '可在委托板接取'} · 限第{' '}
                      {ct.deadlineDay} 天
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Quick Travel Bar */}
            <div className="pt-2 border-t border-[#29232a] flex items-center justify-between gap-3">
              <div className="text-[13px] text-[#b8ae9c]">
                {selected.id === current.id ? (
                  <span className="flex items-center gap-1.5 text-[#c89b54]">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>车队当前驻扎于此</span>
                  </span>
                ) : (
                  <span className="font-data">
                    迁徙耗时 {hours}h · 消耗燃料 ×{fuelCost}
                  </span>
                )}
              </div>

              {selected.id !== current.id && (
                <button
                  type="button"
                  disabled={!canTravel || fuelAvailable < fuelCost}
                  onClick={() => {
                    onTravelNode(selected.id);
                    onClose();
                  }}
                  className="py-2 px-4 rounded-md bg-[#c89b54] hover:bg-[#d8ab62] disabled:opacity-40 text-[#110f12] text-[13px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  {fuelAvailable < fuelCost
                    ? '燃料不足'
                    : !canTravel
                    ? '危机/抉择中无法迁徙'
                    : '拔营前往'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
