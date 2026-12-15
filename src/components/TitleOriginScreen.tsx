import { lazy, Suspense, useState } from 'react';
import {
  CARD_COVER_ART,
  createInitialCompanions,
  ORIGIN_PRESETS,
  STAGE_BACKDROPS,
} from '../engine/world';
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
    <div className="min-h-screen bg-[#16131d] bg-parchment-grain text-[#f4ecda] flex flex-col">
      {/* Hero Banner with luminous painted backdrop, Ken Burns drift & atmospheric embers */}
      <div className="relative w-full h-[300px] md:h-[350px] overflow-hidden border-b border-[#4a3e34] vignette-stage">
        <img
          src={STAGE_BACKDROPS.camp}
          alt="灰轮行会营地"
          referrerPolicy="no-referrer"
          decoding="async"
          fetchPriority="high"
          className="w-full h-full object-cover object-center opacity-95 brightness-[1.15] contrast-[1.05] saturate-[1.06] animate-stage-drift"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#16131d] via-[#16131d]/30 to-[#16131d]/12" />
        <StageAtmosphereCanvas sceneMode="camp" weather="冷雾" paused={showCaravanPreview} />

        <div className="absolute inset-0 max-w-6xl mx-auto px-6 pb-8 pt-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4">
            <span className="px-3 py-1 rounded bg-[#18141f]/75 border border-[#4a3f3a]/70 text-xs text-[#e8c379] tracking-widest">
              碎疆走廊 · 移动地下行会 · 策略与叙事沙盘
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowCardExport(true)}
                className="py-1.5 px-3 rounded-md bg-[#18141f]/75 border border-[#4a3f4a] hover:border-[#c89b54] text-xs text-[#cfc5b0] hover:text-[#f0cb7f] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <FileArchive className="w-3.5 h-3.5" />
                <span>导出卡包</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCaravanPreview(true)}
                className="py-1.5 px-3 rounded-md bg-[#18141f]/75 border border-[#4a3f4a] hover:border-[#c89b54] text-xs text-[#cfc5b0] hover:text-[#f6eedb] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Layers className="w-3.5 h-3.5 text-[#e6c27a]" />
                <span>预览车队绘卷</span>
              </button>
            </div>
          </div>

          <div>
            <h1
              className="font-display text-3xl md:text-5xl font-bold text-[#faf3e2] tracking-wide drop-shadow-[0_2px_12px_rgba(10,8,14,0.75)]"
              style={{ textWrap: 'balance' }}
            >
              灰轮行会 · The Ashen Caravan
            </h1>
            <p className="mt-2.5 max-w-2xl text-[15px] md:text-base text-[#e6dec8] leading-[1.68] drop-shadow-[0_1px_6px_rgba(10,8,14,0.8)]">
              三驾改造马车就是你全部的领地与生路。时钟流转、口粮薪水、行军耗时、2d6 骰子与同伴秘密由程序铁律结算；而在篝火旁的每一句试探与险境里的即兴奇谋，由你亲自推动。
            </p>
          </div>
        </div>
      </div>

      {/* Setup Container */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-6 py-7 space-y-6">
        {/* Concise 3-step beginner orientation strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 rounded-lg bg-[#1d1826] border border-[#4b3e34]">
          <div className="flex items-start gap-2.5">
            <span className="font-data text-xs font-bold px-2 py-0.5 rounded bg-[#2d2419] text-[#f0cb7f] border border-[#6e5638] shrink-0">
              01
            </span>
            <div className="text-[13px] text-[#e6dec8] leading-snug">
              <div className="font-semibold text-[#faf3e2]">选出身直接启程</div>
              <div className="text-xs text-[#b8ae9c] mt-0.5">推荐「被除名的公会清算人」，自带夜鸦灯与均衡家底。</div>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="font-data text-xs font-bold px-2 py-0.5 rounded bg-[#2d2419] text-[#f0cb7f] border border-[#6e5638] shrink-0">
              02
            </span>
            <div className="text-[13px] text-[#e6dec8] leading-snug">
              <div className="font-semibold text-[#faf3e2]">搜刮、接单赚第纳尔</div>
              <div className="text-xs text-[#b8ae9c] mt-0.5">按右下「舆图」挑悬赏委托，用行动按钮就能直接推完一整局。</div>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="font-data text-xs font-bold px-2 py-0.5 rounded bg-[#2d2419] text-[#f0cb7f] border border-[#6e5638] shrink-0">
              03
            </span>
            <div className="text-[13px] text-[#e6dec8] leading-snug">
              <div className="font-semibold text-[#faf3e2]">留神每夜 24:00 结算</div>
              <div className="text-xs text-[#b8ae9c] mt-0.5">每天午夜自动扣全队口粮与日薪，进城别忘了补足粮草。</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 8 cols: Origin Selector & Companion Gallery */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[#3a3242] pb-3">
            <h2 className="font-display text-xl font-semibold text-[#f8f0dc]">
              01. 选择你的行会起源
            </h2>
            <span className="text-[13px] text-[#b8ae9c]">决定初始物资、通缉处境与阵营声望</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ORIGIN_PRESETS.map((origin) => {
              const active = origin.id === selectedOrigin;
              const recommended = origin.id === 'liquidator';
              return (
                <button
                  key={origin.id}
                  type="button"
                  onClick={() => setSelectedOrigin(origin.id)}
                  className={`relative text-left p-5 rounded-lg border transition-all duration-150 cursor-pointer flex flex-col justify-between ${
                    active
                      ? 'bg-[#25202f] border-[#e0b86b] shadow-[0_0_0_1px_rgba(224,184,107,0.34)]'
                      : 'bg-[#1e1a26] border-[#383042] hover:border-[#786346]'
                  }`}
                >
                  {active && <BrassCornerFiligree />}
                  <div>
                    <div className="flex items-start gap-3">
                      <OriginCrestSvg originId={origin.id} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-base font-semibold text-[#f8f1e0] leading-snug">
                            {origin.title}
                          </span>
                          {recommended && (
                            <span className="px-1.5 py-0.5 rounded bg-[#2d2316] border border-[#8e6d3d] text-xs font-data text-[#f0cb7f] whitespace-nowrap">
                              均衡推荐上手
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-xs text-[#e0b86b]">{origin.subtitle}</div>
                      </div>
                    </div>
                    <p className="mt-3 text-[13.5px] text-[#cfc5b0] leading-[1.65]">{origin.desc}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#322b3b] space-y-2 text-xs">
                    <div className="grid grid-cols-1 gap-1.5">
                      <AttributePipSeal label="武力" value={origin.stats.might} />
                      <AttributePipSeal label="机巧" value={origin.stats.guile} />
                      <AttributePipSeal label="学识" value={origin.stats.lore} />
                    </div>
                    <div className="pt-1 font-data text-xs text-[#b8ae9c]">
                      金币 {origin.startGold} · 口粮 {origin.startRations} · 车体 {origin.startHull}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-4 rounded-lg bg-[#1e1a26] border border-[#3a3244] text-[13.5px] text-[#dfd5be] leading-[1.65]">
            <span className="text-[#e0b86b] font-semibold">起始代价：</span>
            {activePreset.burden}
          </div>

          <EngravedDivider label="首发随行成员群像" />

          {/* Companion Showcase Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {PREVIEW_COMPANIONS.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-lg bg-[#1e1a26] border border-[#383042] flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <CompanionPortrait src={c.portrait} name={c.name} className="w-12 h-12" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#f8f1e0] truncate">{c.name}</div>
                    <div className="text-xs text-[#e0b86b] truncate">{c.title}</div>
                    <div className="text-xs text-[#afa492] truncate">{c.factionTag}</div>
                  </div>
                </div>
                <div className="text-xs text-[#c7bba7] leading-snug">{c.role}</div>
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

        {/* Right 4 cols: Illuminated Card Cover + Customizer & Launch */}
        <div className="lg:col-span-4 space-y-5">
          {/* Painted Ensemble Card Cover Showcase */}
          <div className="relative rounded-lg overflow-hidden border border-[#6e5637] bg-[#1e1925] shadow-xl group">
            <BrassCornerFiligree />
            <div className="relative aspect-[3/4] max-h-[260px] w-full overflow-hidden">
              <img
                src={CARD_COVER_ART}
                alt="灰轮行会群像篝火绘卷封面"
                referrerPolicy="no-referrer"
                decoding="async"
                className="w-full h-full object-cover object-[center_22%] brightness-[1.1] contrast-[1.05] saturate-[1.06] transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1a1522] via-transparent to-transparent" />
              <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-end justify-between gap-2">
                <div>
                  <div className="text-xs font-data text-[#e6c27a]">
                    手绘典藏卡面 · 篝火群像
                  </div>
                  <div className="text-[13px] font-semibold text-[#faf3e2]">
                    奥德里克 · 维斯佩拉 · 凯尔 · 米拉
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative p-6 rounded-lg bg-[#1f1b28] border border-[#4c3f36] space-y-5 shadow-lg">
            <BrassCornerFiligree />
            <h2 className="font-display text-xl font-semibold text-[#f8f0dc] border-b border-[#3a3242] pb-3">
              02. 签署行会契约
            </h2>

            <div className="space-y-2">
              <label htmlFor="captain-name" className="block text-[13px] text-[#cfc5b0]">
                队长名讳
              </label>
              <input
                id="captain-name"
                type="text"
                maxLength={16}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="输入你的名字"
                className="w-full px-3.5 py-2.5 rounded-md bg-[#14111a] border border-[#453c4d] text-[15px] text-[#f8f1e0] focus:outline-none focus:border-[#e0b86b]"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-[13px] text-[#cfc5b0]">额外专长倾斜（+1 点）</span>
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
                      className={`py-2.5 px-3 rounded-md border text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-[#c89b54]/22 border-[#e0b86b] text-[#faf3e2]'
                          : 'bg-[#14111a] border-[#383042] text-[#b5aa98] hover:text-[#f0e7d5]'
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
                className="w-full py-3 px-4 rounded-md bg-[#d4a456] hover:bg-[#e4b668] text-[#141118] font-semibold text-[15px] transition-colors cursor-pointer whitespace-nowrap shadow-md"
              >
                开始旅程（第 1 天）
              </button>

              {hasSavedRun && (
                <button
                  type="button"
                  onClick={onResumeSaved}
                  className="w-full py-2.5 px-4 rounded-md bg-[#262130] hover:bg-[#312b3d] border border-[#4b4156] text-[#f0e7d5] text-[13px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>继续上次存档</span>
                </button>
              )}
            </div>
          </div>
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
