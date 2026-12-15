import { useEffect, useState } from 'react';
import { WORLD_NODES } from '../engine/world';
import { getTravelHours } from '../engine/reducer';
import { Contract } from '../engine/types';
import { BrassCornerFiligree, EngravedDivider } from './OrnamentFrames';
import { Compass, MapPin, Maximize2, ScrollText, Skull, Store, X } from 'lucide-react';

const ATLAS_MAP_IMAGE = '/src/assets/images/atlas_frontier_map_1797276322403.jpg';

const ITEM_NAMES: Record<string, string> = {
  iron_scrap: '粗炼铁锭',
  ancient_relic: '裂纹旧银徽',
  ashen_salt: '禁忌灰烬盐',
};

const ROUTES: Array<[string, string]> = [
  ['ash_crossroads', 'moss_watch'],
  ['ash_crossroads', 'mist_ferry'],
  ['moss_watch', 'slaughter_mine'],
  ['moss_watch', 'crow_chapel'],
  ['mist_ferry', 'crow_chapel'],
  ['crow_chapel', 'broken_halberd'],
  ['slaughter_mine', 'broken_halberd'],
];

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

  // Convert 0..100 coordinates into 4:3 viewBox (100 x 75)
  const mapY = (y: number) => Number((y * 0.75).toFixed(2));

  return (
    <div className="relative w-full aspect-[4/3] bg-[#161318] overflow-hidden select-none">
      {!imgFailed && (
        <img
          src={ATLAS_MAP_IMAGE}
          alt="碎疆走廊手绘羊皮纸大舆图"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-88"
        />
      )}

      {/* Atmospheric vignette & warm sepia grading for high-contrast cartographic pins */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0d0c0e]/35 via-transparent to-[#0d0c0e]/65" />
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_48px_rgba(9,7,10,0.8)]" />

      <svg viewBox="0 0 100 75" className="relative w-full h-full block">
        {/* Subtle fallback parchment glow if image fails */}
        {imgFailed && (
          <>
            <rect x="0" y="0" width="100" height="75" fill="#171318" />
            {[20, 40, 60, 80].map((v) => (
              <line key={`vx-${v}`} x1={v} y1="0" x2={v} y2="75" stroke="#28222c" strokeWidth="0.25" />
            ))}
            {[15, 30, 45, 60].map((v) => (
              <line key={`hy-${v}`} x1="0" y1={v} x2="100" y2={v} stroke="#28222c" strokeWidth="0.25" />
            ))}
          </>
        )}

        {/* Brass border hairline */}
        <rect
          x="1.2"
          y="1.2"
          width="97.6"
          height="72.6"
          fill="none"
          stroke="#c89b54"
          strokeWidth="0.3"
          opacity="0.45"
        />

        {/* Caravan supply routes with dark ink under-stroke for crisp legibility over painted terrain */}
        {ROUTES.map(([fromId, toId]) => {
          const a = nodeMap[fromId];
          const b = nodeMap[toId];
          if (!a || !b) return null;
          const touchesCurrent = fromId === currentNodeId || toId === currentNodeId;
          const x1 = a.pos[0];
          const y1 = mapY(a.pos[1]);
          const x2 = b.pos[0];
          const y2 = mapY(b.pos[1]);
          return (
            <g key={`${fromId}-${toId}`}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#0d0b0e"
                strokeWidth={touchesCurrent ? '1.35' : '0.95'}
                opacity="0.6"
              />
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={touchesCurrent ? '#d9ab62' : '#968162'}
                strokeWidth={touchesCurrent ? '0.6' : '0.42'}
                strokeDasharray="1.8 1.3"
                opacity={touchesCurrent ? 0.92 : 0.65}
              />
            </g>
          );
        })}

        {/* Animated projected march vector to selected node */}
        {selected.id !== current.id && (
          <g>
            <line
              x1={current.pos[0]}
              y1={mapY(current.pos[1])}
              x2={selected.pos[0]}
              y2={mapY(selected.pos[1])}
              stroke="#0d0b0e"
              strokeWidth="1.5"
              opacity="0.65"
            />
            <line
              x1={current.pos[0]}
              y1={mapY(current.pos[1])}
              x2={selected.pos[0]}
              y2={mapY(selected.pos[1])}
              stroke="#ffe099"
              strokeWidth="0.8"
              strokeDasharray="2.4 1.4"
              className="animate-route-march"
            />
          </g>
        )}

        {/* Frontier Nodes */}
        {WORLD_NODES.map((node) => {
          const cx = node.pos[0];
          const cy = mapY(node.pos[1]);
          const isCurrent = node.id === currentNodeId;
          const isSelected = node.id === selectedNodeId;
          const hasBoss = bossSet.has(node.id);
          const hasContract = activeSet.has(node.id);
          const distHours = getTravelHours(currentNodeId, node.id);

          const pinFill = isCurrent
            ? '#e6c27a'
            : hasBoss
            ? '#cf5c57'
            : node.danger >= 3
            ? '#a64340'
            : node.hasMarket
            ? '#6c9c78'
            : '#7c7187';

          const labelSize = large ? 3.0 : 3.35;
          const subSize = large ? 2.35 : 2.6;

          return (
            <g
              key={node.id}
              onClick={() => onSelectNode(node.id)}
              className="cursor-pointer"
            >
              {/* Invisible hit target for easy touch/click */}
              <circle cx={cx} cy={cy} r="6.2" fill="transparent" />

              {/* Current caravan outer compass halo */}
              {isCurrent && (
                <>
                  <circle
                    cx={cx}
                    cy={cy}
                    r="5.3"
                    fill="rgba(230, 194, 122, 0.14)"
                    stroke="#e6c27a"
                    strokeWidth="0.55"
                  />
                  <path
                    d={`M${cx} ${cy - 6.6} L${cx + 1.1} ${cy - 5.1} L${cx - 1.1} ${cy - 5.1} Z`}
                    fill="#e6c27a"
                  />
                </>
              )}

              {/* Selected node reticle */}
              {isSelected && !isCurrent && (
                <circle
                  cx={cx}
                  cy={cy}
                  r="4.8"
                  fill="rgba(244, 236, 218, 0.08)"
                  stroke="#f4ecda"
                  strokeWidth="0.55"
                  strokeDasharray="1.3 0.9"
                />
              )}

              {/* Boss or active contract crest */}
              {hasBoss && (
                <path
                  d={`M${cx + 3.6} ${cy - 3.6} L${cx + 5.1} ${cy - 2.1} L${cx + 3.6} ${cy - 0.6} L${cx + 2.1} ${cy - 2.1} Z`}
                  fill="#e0605a"
                  stroke="#0d0b0e"
                  strokeWidth="0.4"
                />
              )}
              {!hasBoss && hasContract && (
                <path
                  d={`M${cx + 3.5} ${cy - 3.4} L${cx + 4.8} ${cy - 2.1} L${cx + 3.5} ${cy - 0.8} L${cx + 2.2} ${cy - 2.1} Z`}
                  fill="#e6c27a"
                  stroke="#0d0b0e"
                  strokeWidth="0.4"
                />
              )}

              {/* Wax / Brass Medallion Pin */}
              <circle
                cx={cx}
                cy={cy}
                r="2.9"
                fill="#0d0b0e"
                opacity="0.8"
              />
              <circle
                cx={cx}
                cy={cy}
                r="2.35"
                fill={pinFill}
                stroke="#f4ecda"
                strokeWidth={isCurrent || isSelected ? '0.65' : '0.4'}
              />

              {/* Crisp dark-haloed node title */}
              <text
                x={cx}
                y={cy - (isCurrent ? 7.2 : 4.6)}
                textAnchor="middle"
                fill={isCurrent ? '#ffe7ad' : isSelected ? '#ffffff' : '#f4ecda'}
                fontSize={labelSize}
                fontWeight={isCurrent || isSelected ? '700' : '600'}
                style={{ paintOrder: 'stroke' }}
                stroke="#0d0b0e"
                strokeWidth="1.55"
                strokeLinejoin="round"
              >
                {node.name}
              </text>

              {/* Travel hours / Market sublabel */}
              <text
                x={cx}
                y={cy + 5.8}
                textAnchor="middle"
                fill={isCurrent ? '#e6c27a' : isSelected ? '#ffe099' : '#d2c7b2'}
                fontSize={subSize}
                fontWeight="600"
                style={{ paintOrder: 'stroke' }}
                stroke="#0d0b0e"
                strokeWidth="1.25"
                strokeLinejoin="round"
              >
                {isCurrent ? '驻扎中' : `${distHours}h${node.hasMarket ? ' · 商市' : ''}`}
              </text>
            </g>
          );
        })}
      </svg>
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
    <div className="rounded-lg border border-[#3a312c] bg-[#100e13] overflow-hidden">
      <div className="px-3 py-2 border-b border-[#252028] flex items-center justify-between gap-2 text-[11px] text-[#a59b8b]">
        <span className="truncate">碎疆走廊手绘舆图</span>
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="font-data text-[#c89b54] whitespace-nowrap">{current.name}</span>
          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              className="flex items-center gap-1 text-[#e6c27a] hover:text-[#f4ecda] cursor-pointer whitespace-nowrap"
            >
              <Maximize2 className="w-3 h-3" />
              <span>展开舆图</span>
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
      <div className="px-3 py-2.5 border-t border-[#252028] bg-[#141117] flex items-center justify-between gap-2 text-xs">
        <div className="min-w-0">
          <div className="font-semibold text-[#f0e7d5] truncate">{selected.name}</div>
          <div className="text-[11px] text-[#9b9181] truncate">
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
            className="py-1.5 px-3 rounded border border-[#c89b54]/60 bg-[#c89b54]/15 hover:bg-[#c89b54]/25 disabled:opacity-40 text-xs text-[#f4ecda] cursor-pointer whitespace-nowrap shrink-0"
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
      <div className="relative max-w-5xl w-full max-h-[92vh] rounded-lg bg-[#131015] border border-[#4a3c2d] shadow-2xl overflow-hidden flex flex-col animate-modal-pop">
        <BrassCornerFiligree />

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#2b242c] bg-[#0f0d11] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Compass className="w-5 h-5 text-[#c89b54] shrink-0" />
            <div className="min-w-0">
              <div className="font-display text-base md:text-lg font-bold text-[#f4ecda] truncate">
                碎疆走廊战略沙盘舆图
              </div>
              <div className="text-[11px] font-data text-[#9e9484] truncate">
                当前驻扎：{current.name} · 车队燃料余量 ×{fuelAvailable}
                {hasForcedMarch ? ' · 已掌握夜行急行军（省燃料）' : ''}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="py-1.5 px-3 rounded border border-[#3c323a] bg-[#1a161c] hover:border-[#c89b54] text-xs text-[#e6dec8] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>收起舆图</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Map Canvas */}
          <div className="lg:col-span-7 p-4 md:p-5 bg-[#0e0c10] flex flex-col justify-between gap-3 border-b lg:border-b-0 lg:border-r border-[#29232a]">
            <div className="rounded-md overflow-hidden border border-[#4a3c2b] shadow-inner">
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

            {/* Cartographic Legend */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#a59b8b] px-1">
              <div className="flex flex-wrap items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#e6c27a] border border-[#f4ecda]" />
                  <span>车队驻地</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#6c9c78] border border-[#f4ecda]" />
                  <span>商路集镇</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#a64340] border border-[#f4ecda]" />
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
              <span className="font-data text-[#8e8475]">点击地图圆标检视据点</span>
            </div>
          </div>

          {/* Right Inspector Pane */}
          <div className="lg:col-span-5 p-4 md:p-5 space-y-4 bg-[#141117]">
            {/* Node Painted Illustration */}
            <div className="relative aspect-[16/9] rounded-md overflow-hidden border border-[#3a312c] bg-[#0e0c10]">
              {!imgFailed ? (
                <img
                  src={selected.backdrop}
                  alt={selected.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-[#7c7365]">
                  {selected.name}
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#141117] via-transparent to-black/25" />
              <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                <div>
                  <div className="font-display text-lg font-bold text-[#f4ecda] leading-tight">
                    {selected.name}
                  </div>
                  <div className="text-[11px] text-[#d6cbb6]">{selected.subtitle}</div>
                </div>
                <span
                  className={`text-[11px] font-data whitespace-nowrap ${
                    selected.danger >= 3
                      ? 'text-[#e07670]'
                      : selected.danger === 2
                      ? 'text-[#e6c27a]'
                      : 'text-[#7db388]'
                  }`}
                >
                  {selected.danger === 1 ? '低危' : selected.danger === 2 ? '中危' : '高危巢穴'}
                </span>
              </div>
            </div>

            <p className="text-xs text-[#cfc5b0] leading-relaxed">{selected.desc}</p>

            {/* Market Arbitrage Intel */}
            {selected.hasMarket && (
              <div className="p-3 rounded-md bg-[#19151c] border border-[#322c35] space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7db388]">
                  <Store className="w-3.5 h-3.5" />
                  <span>行商物价与套利风声</span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-data">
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
                    className={`p-2.5 rounded-md border text-xs space-y-1 ${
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
                    <div className="text-[11px] text-[#9b9181]">
                      {ct.factionName} · {ct.status === 'active' ? '进行中' : '可在委托板接取'} · 限第{' '}
                      {ct.deadlineDay} 天
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Quick Travel Bar */}
            <div className="pt-2 border-t border-[#29232a] flex items-center justify-between gap-3">
              <div className="text-xs text-[#b8ae9c]">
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
                  className="py-2 px-4 rounded-md bg-[#c89b54] hover:bg-[#d8ab62] disabled:opacity-40 text-[#110f12] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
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
