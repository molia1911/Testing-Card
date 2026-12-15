import { lazy, Suspense, useState } from 'react';
import { createInitialCompanions, ORIGIN_PRESETS, STAGE_BACKDROPS } from '../engine/world';
import { OriginPreset, StatKey } from '../engine/types';
import { AttributePipSeal, CompanionPortrait, StatGaugeBar } from './GameVisuals';
import { StageAtmosphereCanvas } from './StageAtmosphereCanvas';
import { BrassCornerFiligree, EngravedDivider, OriginCrestSvg } from './OrnamentFrames';
import { Compass, FileArchive, Layers, RotateCcw, Shield, Sparkles } from 'lucide-react';

const CaravanDiorama25DModal = lazy(() =>
  import('./CaravanDiorama25D').then((m) => ({ default: m.CaravanDiorama25DModal }))
);
const CardExportModal = lazy(() =>
  import('./CardExportModal').then((m) => ({ default: m.CardExportModal }))
);

interface TitleOriginScreenProps {
  hasSavedRun: boolean;
  onResumeSaved: () => void;
  onStartNew: (originId: OriginPreset['id'], playerName: string, bonusStat: StatKey) => void;
}

const PREVIEW_COMPANIONS = createInitialCompanions().slice(0, 4);

export function TitleOriginScreen({
  hasSavedRun,
  onResumeSaved,
  onStartNew,
}: TitleOriginScreenProps) {
  const [selectedOrigin, setSelectedOrigin] = useState<OriginPreset['id']>('liquidator');
  const [playerName, setPlayerName] = useState('格雷文');
  const [bonusStat, setBonusStat] = useState<StatKey>('guile');
  const [showCaravanPreview, setShowCaravanPreview] = useState(false);
  const [showCardExport, setShowCardExport] = useState(false);

  const activePreset = ORIGIN_PRESETS.find((o) => o.id === selectedOrigin) || ORIGIN_PRESETS[0];

  return (
    <div className="min-h-screen bg-[#0d0c0e] bg-parchment-grain text-[#e6dec8] flex flex-col">
      {/* Hero Banner with measured dark scrim, Ken Burns drift & atmospheric embers */}
      <div className="relative w-full h-[290px] md:h-[340px] overflow-hidden border-b border-[#342c24] vignette-stage">
        <img
          src={STAGE_BACKDROPS.camp}
          alt="灰轮行会营地"
          referrerPolicy="no-referrer"
          decoding="async"
          fetchPriority="high"
          className="w-full h-full object-cover object-center opacity-75 animate-stage-drift"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d0c0e] via-[#0d0c0e]/60 to-[#0d0c0e]/30" />
        <StageAtmosphereCanvas sceneMode="camp" weather="冷雾" paused={showCaravanPreview} />

        <div className="absolute inset-0 max-w-6xl mx-auto px-6 pb-8 pt-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-[#c89b54] tracking-widest">
              碎疆走廊 · 移动地下行会 · 叙事与沙盘原型
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowCardExport(true)}
                className="py-1.5 px-3 rounded-md bg-[#141218]/90 border border-[#5e4b30] hover:border-[#c89b54] text-xs text-[#e6c27a] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <FileArchive className="w-3.5 h-3.5" />
                <span>世界书 / .dshcard</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCaravanPreview(true)}
                className="py-1.5 px-3.5 rounded-md bg-[#141218]/90 border border-[#5e4b30] hover:border-[#c89b54] text-xs text-[#f4ecda] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Layers className="w-3.5 h-3.5 text-[#c89b54]" />
                <span>检视 2.5D 车队绘卷</span>
              </button>
            </div>
          </div>

          <div>
            <h1
              className="font-display text-3xl md:text-5xl font-bold text-[#f6eedb] tracking-wide"
              style={{ textWrap: 'balance' }}
            >
              灰轮行会 · The Ashen Caravan
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm md:text-base text-[#d5cbb6] leading-relaxed">
              三驾改造马车就是你全部的领地与生路。时钟流转、口粮薪水、行军耗时、2d6 骰子与同伴秘密由程序铁律结算；而在篝火旁的每一句试探与险境里的即兴奇谋，由你亲自推动。
            </p>
          </div>
        </div>
      </div>

      {/* Setup Container */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 8 cols: Origin Selector & Companion Gallery */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[#2e2930] pb-3">
            <h2 className="font-display text-lg font-semibold text-[#f0e7d5]">
              01. 选择你的行会起源
            </h2>
            <span className="text-xs text-[#9c9282]">决定初始物资、通缉处境与阵营声望</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ORIGIN_PRESETS.map((origin) => {
              const active = origin.id === selectedOrigin;
              return (
                <button
                  key={origin.id}
                  type="button"
                  onClick={() => setSelectedOrigin(origin.id)}
                  className={`relative text-left p-5 rounded-lg border transition-all duration-150 cursor-pointer flex flex-col justify-between ${
                    active
                      ? 'bg-[#1a171c] border-[#c89b54] shadow-[0_0_0_1px_rgba(200,155,84,0.28)]'
                      : 'bg-[#141216] border-[#2b262d] hover:border-[#534942]'
                  }`}
                >
                  {active && <BrassCornerFiligree />}
                  <div>
                    <div className="flex items-start gap-3">
                      <OriginCrestSvg originId={origin.id} />
                      <div className="min-w-0">
                        <div className="text-base font-semibold text-[#f4ecda] leading-snug">
                          {origin.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#c89b54]">{origin.subtitle}</div>
                      </div>
                    </div>
                    <p className="mt-3 text-xs text-[#b8ae9c] leading-relaxed">{origin.desc}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#262128] space-y-1.5 text-xs">
                    <div className="grid grid-cols-1 gap-1">
                      <AttributePipSeal label="武力" value={origin.stats.might} />
                      <AttributePipSeal label="机巧" value={origin.stats.guile} />
                      <AttributePipSeal label="学识" value={origin.stats.lore} />
                    </div>
                    <div className="pt-1 font-data text-[11px] text-[#9e9484]">
                      金币 {origin.startGold} · 口粮 {origin.startRations} · 车体 {origin.startHull}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-4 rounded-lg bg-[#141216] border border-[#2b262d] text-xs text-[#cbbda4] leading-relaxed">
            <span className="text-[#c89b54] font-semibold">起始代价：</span>
            {activePreset.burden}
          </div>

          <EngravedDivider label="首发随行成员群像" />

          {/* Companion Showcase Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {PREVIEW_COMPANIONS.map((c) => (
              <div
                key={c.id}
                className="p-3 rounded-lg bg-[#131116] border border-[#28232b] flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <CompanionPortrait src={c.portrait} name={c.name} className="w-12 h-12" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#f4ecda] truncate">{c.name}</div>
                    <div className="text-[11px] text-[#c89b54] truncate">{c.title}</div>
                    <div className="text-[10px] text-[#8e8475] truncate">{c.factionTag}</div>
                  </div>
                </div>
                <div className="text-[11px] text-[#a59b8b] leading-snug">{c.role}</div>
                <StatGaugeBar
                  label="初始生命"
                  value={c.hp}
                  max={c.maxHp}
                  segments={4}
                  tone="emerald"
                  compact
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right 4 cols: Customizer & Launch */}
        <div className="relative lg:col-span-4 p-6 rounded-lg bg-[#151317] border border-[#3a3129] space-y-5">
          <BrassCornerFiligree />
          <h2 className="font-display text-lg font-semibold text-[#f0e7d5] border-b border-[#2e2930] pb-3">
            02. 签署行会契约
          </h2>

          <div className="space-y-2">
            <label htmlFor="captain-name" className="block text-xs text-[#b8ae9c]">
              队长名讳
            </label>
            <input
              id="captain-name"
              type="text"
              maxLength={16}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="输入你的名字"
              className="w-full px-3.5 py-2.5 rounded-md bg-[#0d0c0e] border border-[#342e35] text-sm text-[#f4ecda] focus:outline-none focus:border-[#c89b54]"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs text-[#b8ae9c]">额外专长倾斜（+1 点）</span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'might' as StatKey, label: '武力', icon: Shield },
                { key: 'guile' as StatKey, label: '机巧', icon: Compass },
                { key: 'lore' as StatKey, label: '学识', icon: Sparkles },
              ].map((item) => {
                const Icon = item.icon;
                const selected = bonusStat === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setBonusStat(item.key)}
                    className={`py-2 px-3 rounded-md border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-[#c89b54]/15 border-[#c89b54] text-[#f4ecda]'
                        : 'bg-[#0d0c0e] border-[#2e2930] text-[#9e9484] hover:text-[#e6dec8]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 space-y-3">
            <button
              type="button"
              onClick={() => onStartNew(selectedOrigin, playerName, bonusStat)}
              className="w-full py-3 px-4 rounded-md bg-[#c89b54] hover:bg-[#d8ab62] text-[#110f12] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              开始旅程
            </button>

            {hasSavedRun && (
              <button
                type="button"
                onClick={onResumeSaved}
                className="w-full py-2.5 px-4 rounded-md bg-[#1d1a20] hover:bg-[#27222b] border border-[#3a333c] text-[#e6dec8] text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>继续上次存档</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {showCaravanPreview && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 bg-[#08070a]/90 flex items-center justify-center text-xs font-data text-[#c89b54]">
              正在展开 2.5D 车队绘卷……
            </div>
          }
        >
          <CaravanDiorama25DModal
            hull={activePreset.startHull}
            maxHull={100}
            wagonsLevel={1}
            forgeLevel={1}
            infirmaryLevel={1}
            hour={20}
            weather="冷雾"
            nodeName="苔石古堡暗桩（车队绘卷）"
            nodeBackdrop={STAGE_BACKDROPS.camp}
            onClose={() => setShowCaravanPreview(false)}
          />
        </Suspense>
      )}

      {showCardExport && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 bg-[#08070a]/90 flex items-center justify-center text-xs font-data text-[#c89b54]">
              正在编排世界书与角色卡工坊……
            </div>
          }
        >
          <CardExportModal state={null} onClose={() => setShowCardExport(false)} />
        </Suspense>
      )}
    </div>
  );
}
