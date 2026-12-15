import { useEffect, useRef, useState } from 'react';
import {
  AssignmentType,
  FactionId,
  GameState,
  PerkId,
  RelicId,
} from '../engine/types';
import {
  ENEMY_TEMPLATES,
  FACTION_META,
  PERK_CATALOG,
  RELIC_CATALOG,
  WORLD_NODES,
} from '../engine/world';
import {
  getAliveCompanions,
  getItemBuyPrice,
  getItemSellPrice,
  getNode,
  getPresentCompanions,
  getRecruitableCompanions,
  getTravelHours,
} from '../engine/reducer';
import { AtlasMap } from './AtlasMap';
import {
  AttributePipSeal,
  CompanionPortrait,
  EnemyArtPlate,
  ItemArtPlate,
  StatGaugeBar,
} from './GameVisuals';
import { CaravanCompact25DCard, WagonFocus } from './CaravanDiorama25D';
import { BrassCornerFiligree, FactionSigilSvg } from './OrnamentFrames';
import {
  Award,
  Backpack,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Feather,
  HeartPulse,
  Lock,
  MapPin,
  MessageSquare,
  ScrollText,
  Send,
  ShieldAlert,
  UserPlus,
  Users,
  Wrench,
} from 'lucide-react';

export type DrawerTab = 'caravan' | 'satchel' | 'roster' | 'atlas';

interface TacticalDrawerProps {
  state: GameState;
  activeTab: DrawerTab;
  onTabChange: (tab: DrawerTab) => void;
  controlledAtlasNodeId?: string | null;
  relicFocusNonce?: number;
  onUseItem: (itemId: string, companionId?: string) => void;
  onBuySupply: (kind: string) => void;
  onSellItem: (itemId: string) => void;
  onRefreshRumors: () => void;
  onUpgradeFacility: (facility: 'wagonsLevel' | 'forgeLevel' | 'infirmaryLevel') => void;
  onUnlockPerk: (perkId: PerkId) => void;
  onToggleRelic: (relicId: RelicId) => void;
  onRecruitCompanion: (companionId: string) => void;
  onAssignCompanion: (companionId: string, assignment: AssignmentType) => void;
  onFocusCompanion: (companionName: string) => void;
  onTravelNode: (nodeId: string) => void;
  onAcceptContract: (contractId: string) => void;
  onSendRaven: (companionId: string, text: string) => void;
  onInspectCompanion?: (companionId: string) => void;
  onOpenCaravanShowcase?: (focus?: WagonFocus) => void;
  onOpenWarTable?: (nodeId?: string) => void;
}

const ASSIGNMENTS: Array<{ id: AssignmentType; label: string }> = [
  { id: 'escort', label: '随行' },
  { id: 'guard', label: '守备' },
  { id: 'forage', label: '踩点' },
  { id: 'forge', label: '修车' },
  { id: 'rest', label: '养伤' },
];

const IDEAL_LABELS: Record<'order' | 'pragmatic' | 'outcast' | 'craft', string> = {
  order: '秩序誓言',
  pragmatic: '实用黑脉',
  outcast: '荒野游侠',
  craft: '工匠炉火',
};

export function TacticalDrawer({
  state,
  activeTab,
  onTabChange,
  controlledAtlasNodeId,
  relicFocusNonce = 0,
  onUseItem,
  onBuySupply,
  onSellItem,
  onRefreshRumors,
  onUpgradeFacility,
  onUnlockPerk,
  onToggleRelic,
  onRecruitCompanion,
  onAssignCompanion,
  onFocusCompanion,
  onTravelNode,
  onAcceptContract,
  onSendRaven,
  onInspectCompanion,
  onOpenCaravanShowcase,
  onOpenWarTable,
}: TacticalDrawerProps) {
  const [healTargetId, setHealTargetId] = useState<string>('self');
  const [ravenTargetId, setRavenTargetId] = useState<string>('kael');
  const [ravenDraft, setRavenDraft] = useState<string>('');
  const [selectedAtlasNodeId, setSelectedAtlasNodeId] = useState<string>(state.nodeId);
  const [atlasSubView, setAtlasSubView] = useState<'map' | 'bestiary'>('map');
  const [showLockedRelics, setShowLockedRelics] = useState<boolean>(false);
  const [relicHighlighted, setRelicHighlighted] = useState<boolean>(false);

  const relicShrineRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (controlledAtlasNodeId) {
      setAtlasSubView('map');
      setSelectedAtlasNodeId(controlledAtlasNodeId);
    }
  }, [controlledAtlasNodeId]);

  useEffect(() => {
    if (!relicFocusNonce || activeTab !== 'caravan') return;
    const raf = requestAnimationFrame(() => {
      try {
        relicShrineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch {
        relicShrineRef.current?.scrollIntoView();
      }
      setRelicHighlighted(true);
    });
    const timer = window.setTimeout(() => setRelicHighlighted(false), 950);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [relicFocusNonce, activeTab]);

  const currentNode = getNode(state.nodeId);
  const alive = getAliveCompanions(state);
  const activeHealTargetId =
    healTargetId === 'self' || alive.some((c) => c.id === healTargetId) ? healTargetId : 'self';
  const activeRavenTargetId = alive.some((c) => c.id === ravenTargetId)
    ? ravenTargetId
    : alive[0]?.id || '';
  const recruitable = getRecruitableCompanions(state);
  const presentIds = new Set(getPresentCompanions(state).map((c) => c.id));
  const dailyRationsNeed = alive.length + 1;
  const dailyWageNeed = alive.reduce((sum, c) => sum + c.dailyWage, 0);
  const rationRunwayDays = Math.floor(state.caravan.rations / Math.max(1, dailyRationsNeed));
  const wageRunwayDays = dailyWageNeed > 0 ? Math.floor(state.caravan.gold / dailyWageNeed) : 99;
  const moraleTier =
    state.caravan.morale >= 75
      ? '高昂'
      : state.caravan.morale >= 45
      ? '稳妥'
      : state.caravan.morale >= 25
      ? '动摇'
      : '溃散';
  const tensionTier =
    state.worldTension >= 70 ? '血潮迫近' : state.worldTension >= 35 ? '躁动' : '潜流';

  const tabs: Array<{ id: DrawerTab; label: string; icon: typeof Compass }> = [
    { id: 'caravan', label: '车队', icon: Wrench },
    { id: 'satchel', label: '行囊', icon: Backpack },
    { id: 'roster', label: '群像', icon: Users },
    { id: 'atlas', label: '舆图', icon: MapPin },
  ];

  const sortedNodes = [...WORLD_NODES].sort((a, b) =>
    a.id === selectedAtlasNodeId ? -1 : b.id === selectedAtlasNodeId ? 1 : 0
  );

  const enemyEntries = Object.values(ENEMY_TEMPLATES);
  const activeContracts = state.contracts.filter((c) => c.status === 'active');
  const activeContractNodeIds = activeContracts.map((c) => c.targetNodeId);
  const bossNodeIds = activeContracts.filter((c) => c.spawnsBossId).map((c) => c.targetNodeId);

  return (
    <aside className="flex flex-col h-full bg-[#1b1723] border-l border-[#43394a]">
      <div className="grid grid-cols-4 gap-1 p-2 border-b border-[#3a3142] bg-[#17131e]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`py-2.5 px-2 rounded-md text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#2f2838] text-[#faf3e2] border border-[#e0b86b]/70'
                  : 'text-[#bfb4a2] hover:text-[#f4ecda] border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === 'caravan' && (
          <>
            <CaravanCompact25DCard
              hull={state.caravan.hull}
              maxHull={state.caravan.maxHull}
              wagonsLevel={state.caravan.wagonsLevel}
              forgeLevel={state.caravan.forgeLevel}
              infirmaryLevel={state.caravan.infirmaryLevel}
              hour={state.hour}
              weather={state.weather}
              nodeName={currentNode.name}
              nodeBackdrop={currentNode.backdrop}
              onExpand={onOpenCaravanShowcase}
            />

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#b5aa98]">
                <span>每日硬消耗账本</span>
                <span className="font-data text-[#c89b54]">
                  口粮 {dailyRationsNeed}/日 · 薪水 {dailyWageNeed}/日
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-[13px]">
                <div className="p-3 rounded-md bg-[#211c26] border border-[#3a313e]">
                  <div className="flex items-center justify-between text-xs text-[#afa492]">
                    <span>第纳尔钱袋</span>
                    <span className="font-data text-xs text-[#e0b86b]">
                      {wageRunwayDays >= 99 ? '充裕' : `${wageRunwayDays} 日`}
                    </span>
                  </div>
                  <div className="mt-1 font-data text-base font-semibold text-[#f0cb7f]">
                    {state.caravan.gold}
                  </div>
                </div>
                <div className="p-3 rounded-md bg-[#211c26] border border-[#3a313e]">
                  <div className="flex items-center justify-between text-xs text-[#afa492]">
                    <span>口粮 · 燃料</span>
                    <span
                      className={`font-data text-xs ${
                        rationRunwayDays <= 1 ? 'text-[#e07670]' : 'text-[#89c996]'
                      }`}
                    >
                      续航 {rationRunwayDays} 日
                    </span>
                  </div>
                  <div className="mt-1 font-data text-base font-semibold text-[#f4ecda] flex items-center gap-2">
                    <span>{state.caravan.rations}</span>
                    <span className="text-[#82796c]">·</span>
                    <span>{state.caravan.fuel}</span>
                  </div>
                </div>
                <div className="p-3 rounded-md bg-[#211c26] border border-[#3a313e]">
                  <StatGaugeBar
                    label="队伍士气"
                    value={state.caravan.morale}
                    max={100}
                    segments={4}
                    tone={state.caravan.morale < 30 ? 'crimson' : 'emerald'}
                    statusText={moraleTier}
                    compact
                  />
                </div>
                <div className="p-3 rounded-md bg-[#211c26] border border-[#3a313e]">
                  <StatGaugeBar
                    label="灰月动荡"
                    value={state.worldTension}
                    max={100}
                    segments={5}
                    tone={state.worldTension >= 65 ? 'crimson' : 'brass'}
                    statusText={tensionTier}
                    compact
                  />
                </div>
              </div>

              {/* Captain Stat Showcase */}
              <div className="p-3 rounded-md bg-[#1f1a24] border border-[#3e3443] space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#e6dec8]">
                    队长 {state.playerName} · {state.originTitle}
                  </span>
                  <span className="font-data text-[#c89b54]">
                    {state.unlockedPerks.length} 专精
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <StatGaugeBar
                    label="生命状态"
                    value={state.playerStats.hp}
                    max={state.playerStats.maxHp}
                    segments={4}
                    tone={state.playerStats.hp <= state.playerStats.maxHp * 0.35 ? 'crimson' : 'emerald'}
                    statusText={
                      state.playerStats.hp <= state.playerStats.maxHp * 0.35 ? '危急' : '稳健'
                    }
                    compact
                  />
                  <StatGaugeBar
                    label="精神压力"
                    value={state.playerStats.stress}
                    max={100}
                    segments={4}
                    tone={state.playerStats.stress >= 70 ? 'crimson' : 'brass'}
                    statusText={
                      state.playerStats.stress >= 75
                        ? '濒溃'
                        : state.playerStats.stress >= 45
                        ? '紧绷'
                        : '清醒'
                    }
                    compact
                  />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <AttributePipSeal label="武力" value={state.playerStats.might} />
                  <AttributePipSeal label="机巧" value={state.playerStats.guile} />
                  <AttributePipSeal label="学识" value={state.playerStats.lore} />
                </div>
              </div>

              {state.chapterVictoryClaimed && (
                <div className="p-3 rounded-md bg-[#1e1a12] border border-[#785e32] text-xs text-[#e6c27a]">
                  已斩断灰月血潮核心威胁 · 讨伐战绩 {state.killsCount} 场（无尽沙盒继续中）
                </div>
              )}
            </div>

            {/* Caravan Facilities */}
            <div className="space-y-2.5 pt-2 border-t border-[#322b36]">
              <div className="text-[13px] font-semibold text-[#e6dec8]">移动据点设施（随时改装）</div>

              <div className="p-3 rounded-md bg-[#211c26] border border-[#3a313e] flex items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-semibold text-[#f5eddb]">
                    重型厢车 · Lv.{state.caravan.wagonsLevel}/3
                  </div>
                  <div className="text-xs text-[#afa492]">提升车体上限 +20</div>
                </div>
                <button
                  type="button"
                  disabled={state.caravan.wagonsLevel >= 3 || state.caravan.gold < 75}
                  onClick={() => onUpgradeFacility('wagonsLevel')}
                  className="py-2 px-3 rounded border border-[#4b4050] bg-[#2a2430] hover:border-[#d8aa60] disabled:opacity-40 text-[13px] font-data text-[#f4ecda] cursor-pointer whitespace-nowrap shrink-0"
                >
                  {state.caravan.wagonsLevel >= 3 ? '已满级' : '升级 75G'}
                </button>
              </div>

              <div className="p-3 rounded-md bg-[#211c26] border border-[#3a313e] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ItemArtPlate itemId="iron_scrap" name="粗炼铁锭" size="sm" category="trade" />
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[#f5eddb]">
                      随车铁匠炉 · Lv.{state.caravan.forgeLevel}/2
                    </div>
                    <div className="text-xs text-[#afa492]">每日修车恢复量提升（需铁锭×1）</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={
                    state.caravan.forgeLevel >= 2 ||
                    state.caravan.gold < 60 ||
                    (state.inventory.find((i) => i.id === 'iron_scrap')?.qty ?? 0) < 1
                  }
                  onClick={() => onUpgradeFacility('forgeLevel')}
                  className="py-2 px-3 rounded border border-[#4b4050] bg-[#2a2430] hover:border-[#d8aa60] disabled:opacity-40 text-[13px] font-data text-[#f4ecda] cursor-pointer whitespace-nowrap shrink-0"
                >
                  {state.caravan.forgeLevel >= 2 ? '已满级' : '升级 60G'}
                </button>
              </div>

              <div className="p-3 rounded-md bg-[#211c26] border border-[#3a313e] flex items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-semibold text-[#f5eddb]">
                    医疗篷车 · Lv.{state.caravan.infirmaryLevel}/2
                  </div>
                  <div className="text-xs text-[#afa492]">提高养伤同伴的过夜回血</div>
                </div>
                <button
                  type="button"
                  disabled={state.caravan.infirmaryLevel >= 2 || state.caravan.gold < 60}
                  onClick={() => onUpgradeFacility('infirmaryLevel')}
                  className="py-2 px-3 rounded border border-[#4b4050] bg-[#2a2430] hover:border-[#d8aa60] disabled:opacity-40 text-[13px] font-data text-[#f4ecda] cursor-pointer whitespace-nowrap shrink-0"
                >
                  {state.caravan.infirmaryLevel >= 2 ? '已满级' : '升级 60G'}
                </button>
              </div>
            </div>

            {/* Caravan Relic Shrine (anchor for Left Rail jump + collapse undiscovered) */}
            <div
              ref={relicShrineRef}
              id="caravan-relic-shrine"
              className={`space-y-2.5 p-3 rounded-lg border transition-colors ${
                relicHighlighted
                  ? 'animate-anchor-focus border-[#f0cb7f] bg-[#272019]'
                  : 'border-[#322b36] bg-[#18141f]'
              }`}
            >
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-semibold text-[#e6dec8]">车厢遗物匣（最多激活 2 件）</span>
                <span className="font-data text-xs text-[#e0b86b]">
                  已激活 {state.equippedRelics.length}/2 · 收录 {state.unlockedRelics.length}/
                  {RELIC_CATALOG.length}
                </span>
              </div>
              {RELIC_CATALOG.filter(
                (relic) => showLockedRelics || state.unlockedRelics.includes(relic.id)
              ).map((relic) => {
                const unlocked = state.unlockedRelics.includes(relic.id);
                const equipped = state.equippedRelics.includes(relic.id);
                const blocked = state.sceneMode === 'crisis' || Boolean(state.activeDilemma);
                return (
                  <div
                    key={relic.id}
                    className={`p-3 rounded-md border flex items-start justify-between gap-3 ${
                      equipped
                        ? 'bg-[#28211b] border-[#d8aa60]'
                        : unlocked
                        ? 'bg-[#211c26] border-[#3d3442]'
                        : 'bg-[#1a171f] border-[#2e2833] opacity-75'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[13px] font-semibold text-[#f5eddb]">
                        <span>{relic.name}</span>
                        {equipped && (
                          <span className="font-data text-xs text-[#89c996]">· 已镶嵌</span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-[#cbbd9f]">{relic.subtitle}</div>
                      <p className="mt-1 text-xs text-[#cfc5b0] leading-relaxed">
                        {unlocked ? relic.effectSummary : `线索：${relic.originHint}`}
                      </p>
                    </div>
                    {unlocked ? (
                      <button
                        type="button"
                        disabled={blocked}
                        onClick={() => onToggleRelic(relic.id)}
                        className={`py-1.5 px-3 rounded border text-xs font-data cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-40 ${
                          equipped
                            ? 'border-[#d8aa60] bg-[#c89b54]/20 text-[#f8e7c2]'
                            : 'border-[#4b4050] bg-[#2a2430] hover:border-[#d8aa60] text-[#f0e7d5]'
                        }`}
                      >
                        {equipped ? '卸下' : '镶嵌'}
                      </button>
                    ) : (
                      <span className="py-1 px-2 rounded border border-[#342d38] bg-[#16131a] text-xs font-data text-[#968c7d] whitespace-nowrap shrink-0">
                        未发掘
                      </span>
                    )}
                  </div>
                );
              })}

              {RELIC_CATALOG.some((r) => !state.unlockedRelics.includes(r.id)) && (
                <button
                  type="button"
                  onClick={() => setShowLockedRelics((v) => !v)}
                  className="w-full py-1.5 px-3 rounded border border-[#332c3a] bg-[#14111a] hover:border-[#c89b54] text-xs text-[#b8ae9c] hover:text-[#f0e7d5] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {showLockedRelics ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>收起未发掘遗物线索</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      <span>
                        查看未发掘遗物线索 ({RELIC_CATALOG.length - state.unlockedRelics.length} 件)
                      </span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Perks */}
            <div className="space-y-2.5 pt-2 border-t border-[#322b36]">
              <div className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-1.5 font-semibold text-[#e6dec8]">
                  <Award className="w-4 h-4 text-[#e0b86b]" />
                  <span>行会历练专精</span>
                </span>
                <span className="font-data text-xs text-[#f0cb7f]">历练点 {state.renownPoints}</span>
              </div>
              {PERK_CATALOG.map((pk) => {
                const unlocked = state.unlockedPerks.includes(pk.id);
                return (
                  <div
                    key={pk.id}
                    className="p-3 rounded-md bg-[#211c26] border border-[#3a313e] flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="text-[13px] font-semibold text-[#f5eddb]">{pk.name}</div>
                      <p className="mt-0.5 text-xs text-[#afa492] leading-relaxed">{pk.desc}</p>
                    </div>
                    <button
                      type="button"
                      disabled={unlocked || state.renownPoints < pk.cost}
                      onClick={() => onUnlockPerk(pk.id)}
                      className="py-1.5 px-3 rounded border border-[#4b4050] bg-[#2a2430] hover:border-[#d8aa60] disabled:opacity-40 text-xs font-data text-[#f4ecda] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {unlocked ? '已掌握' : `${pk.cost} 点解锁`}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Factions */}
            <div className="space-y-2.5 pt-2 border-t border-[#262128]">
              <div className="text-[13px] font-semibold text-[#d7ccb8]">碎疆四方势力声望</div>
              <div className="space-y-2">
                {(Object.keys(FACTION_META) as FactionId[]).map((fid) => {
                  const val = state.factions[fid] ?? 0;
                  const meta = FACTION_META[fid];
                  const stance = val >= 20 ? '友善' : val <= -15 ? '敌对' : '观望';
                  return (
                    <div key={fid} className="flex items-center justify-between text-[13px] py-1 gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FactionSigilSvg factionId={fid} />
                        <div className="min-w-0 truncate">
                          <span className="text-[#e6dec8]">{meta.name}</span>
                          <span className="text-xs text-[#8a8072] ml-2">{meta.desc}</span>
                        </div>
                      </div>
                      <span
                        className={`font-data text-xs whitespace-nowrap shrink-0 ${
                          val >= 20
                            ? 'text-[#7db388]'
                            : val <= -15
                            ? 'text-[#cf6863]'
                            : 'text-[#c89b54]'
                        }`}
                      >
                        {val > 0 ? `+${val}` : val} · {stance}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {activeTab === 'satchel' && (
          <>
            <div className="p-3 rounded-md bg-[#221d2a] border border-[#3d3447] space-y-2">
              <label htmlFor="heal-target" className="block text-[13px] text-[#cfc5b0]">
                药物 / 熏香施用对象（使用后直接生效）
              </label>
              <select
                id="heal-target"
                value={activeHealTargetId}
                onChange={(e) => setHealTargetId(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[#14111a] border border-[#453c4d] text-[13px] text-[#f4ecda]"
              >
                <option value="self">
                  {state.playerName}（HP {state.playerStats.hp}/{state.playerStats.maxHp} · 压力{' '}
                  {state.playerStats.stress}）
                </option>
                {alive.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}（HP {c.hp}/{c.maxHp} · 压力 {c.stress}）
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <div className="text-[13px] font-semibold text-[#e6dec8]">行囊物资与战利品</div>
              {state.inventory.map((item) => {
                const canUse =
                  item.qty > 0 &&
                  ['bandage', 'herb_poultice', 'incense', 'silver_bolts', 'repair_kit'].includes(
                    item.id
                  );
                const canSell = currentNode.hasMarket && item.category === 'trade' && item.qty > 0;
                const sellVal = getItemSellPrice(state, item.id);
                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-md border flex items-start justify-between gap-3 ${
                      item.qty > 0
                        ? 'bg-[#221d2a] border-[#3d3447]'
                        : 'bg-[#1a1621] border-[#302938] opacity-65'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <ItemArtPlate
                        itemId={item.id}
                        name={item.name}
                        size="md"
                        category={item.category}
                      />
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[#f8f1e0]">
                          {item.name}
                          <span className="ml-2 font-data text-[#e0b86b]">×{item.qty}</span>
                          {item.contraband && (
                            <span className="ml-2 text-xs text-[#eb837d]">· 违禁品</span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[#afa492] leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5 shrink-0">
                      {canUse && (
                        <button
                          type="button"
                          onClick={() =>
                            onUseItem(
                              item.id,
                              activeHealTargetId === 'self' ? undefined : activeHealTargetId
                            )
                          }
                          className="py-1.5 px-3 rounded border border-[#493e32] bg-[#221d18] hover:border-[#c89b54] text-[13px] text-[#f0e7d5] cursor-pointer whitespace-nowrap"
                        >
                          使用
                        </button>
                      )}
                      {canSell && (
                        <button
                          type="button"
                          onClick={() => onSellItem(item.id)}
                          className="py-1.5 px-3 rounded border border-[#3a333c] bg-[#1e1b22] hover:border-[#c89b54] text-[13px] font-data text-[#e6c27a] cursor-pointer whitespace-nowrap"
                        >
                          出售 +{sellVal}G
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#262128] space-y-2.5">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-semibold text-[#d7ccb8]">黑市与行商补给</span>
                <span className="text-xs text-[#968c7d]">
                  {currentNode.hasMarket ? `${currentNode.name}开市` : '需迁徙至集镇/黑市码头'}
                </span>
              </div>
              {currentNode.hasMarket && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={state.caravan.gold < 18}
                      onClick={() => onBuySupply('rations')}
                      className="p-2.5 rounded border border-[#363038] bg-[#18151b] hover:border-[#c89b54] disabled:opacity-40 text-[13px] text-left cursor-pointer flex items-center gap-2"
                    >
                      <ItemArtPlate itemId="rations" name="口粮" size="sm" category="supply" />
                      <div className="min-w-0">
                        <div className="text-[#f0e7d5] truncate">口粮 ×4</div>
                        <div className="font-data text-xs text-[#e6c27a]">18 第纳尔</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      disabled={state.caravan.gold < 16}
                      onClick={() => onBuySupply('fuel')}
                      className="p-2.5 rounded border border-[#363038] bg-[#18151b] hover:border-[#c89b54] disabled:opacity-40 text-[13px] text-left cursor-pointer flex items-center gap-2"
                    >
                      <ItemArtPlate itemId="fuel" name="燃料与草料" size="sm" category="supply" />
                      <div className="min-w-0">
                        <div className="text-[#f0e7d5] truncate">燃料草料 ×3</div>
                        <div className="font-data text-xs text-[#e6c27a]">16 第纳尔</div>
                      </div>
                    </button>
                    {[
                      'torch',
                      'bandage',
                      'herb_poultice',
                      'fire_oil',
                      'smoke_powder',
                      'incense',
                      'scroll_fireball',
                      'ashen_salt',
                    ].map((id) => {
                      const item = state.inventory.find((i) => i.id === id);
                      if (!item) return null;
                      if (id === 'ashen_salt' && currentNode.id !== 'mist_ferry') return null;
                      if (id === 'scroll_fireball' && state.chapter < 2 && currentNode.id !== 'mist_ferry') {
                        return null;
                      }
                      const buyPrice = getItemBuyPrice(state, id, item.price);
                      return (
                        <button
                          key={id}
                          type="button"
                          disabled={state.caravan.gold < buyPrice}
                          onClick={() => onBuySupply(id)}
                          className="p-2.5 rounded border border-[#363038] bg-[#18151b] hover:border-[#c89b54] disabled:opacity-40 text-[13px] text-left cursor-pointer flex items-center gap-2"
                        >
                          <ItemArtPlate
                            itemId={item.id}
                            name={item.name}
                            size="sm"
                            category={item.category}
                          />
                          <div className="min-w-0">
                            <div className="text-[#f0e7d5] truncate">{item.name}</div>
                            <div className="font-data text-xs text-[#e6c27a]">{buyPrice} 第纳尔</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    disabled={state.lastMarketRefreshDay >= state.day || state.caravan.gold < 10}
                    onClick={onRefreshRumors}
                    className="w-full py-2 px-3 rounded border border-[#3c342b] bg-[#1b1714] hover:border-[#c89b54] disabled:opacity-40 text-[13px] text-[#e6dec8] cursor-pointer"
                  >
                    {state.lastMarketRefreshDay >= state.day
                      ? '今日已打探过酒馆风声'
                      : '酒馆买酒套情报（-10G · 2h · 获线索/物资）'}
                  </button>
                </>
              )}
            </div>
          </>
        )}

        {activeTab === 'roster' && (
          <>
            <div className="space-y-3">
              {state.companions
                .filter((c) => c.recruited)
                .map((c) => {
                  const deadOrGone = !c.alive || c.departed;
                  const isPresent = presentIds.has(c.id);
                  return (
                    <div
                      key={c.id}
                      className={`p-3.5 rounded-lg border space-y-3 ${
                        deadOrGone
                          ? 'bg-[#1a1620] border-[#452c32] opacity-70'
                          : 'bg-[#221d2a] border-[#3d3447]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onInspectCompanion?.(c.id)}
                        className="group w-full text-left flex items-start gap-3 cursor-pointer"
                        title="点击查看完整档案"
                      >
                        <CompanionPortrait
                          src={c.portrait}
                          name={c.name}
                          className="w-14 h-14"
                          grayscale={deadOrGone}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[15px] font-semibold text-[#faf3e2] truncate group-hover:text-[#f0cb7f] transition-colors">
                              {c.name}
                            </span>
                            <span className="text-xs font-data text-[#e0b86b] shrink-0">
                              {deadOrGone
                                ? c.alive
                                  ? '已决裂离队'
                                  : '已阵亡'
                                : isPresent
                                ? '当前在场'
                                : '不在现场'}
                            </span>
                          </div>
                          <div className="text-xs text-[#cfc5b0] mt-0.5 truncate">
                            {c.title} · {c.factionTag} · {IDEAL_LABELS[c.idealTag]}
                          </div>
                          <div className="text-xs text-[#afa492] mt-0.5 truncate">
                            {c.role} · 日薪 {c.dailyWage}G
                          </div>
                          {deadOrGone && c.deathNote && (
                            <div className="mt-1.5 text-xs text-[#eb837d]">{c.deathNote}</div>
                          )}
                        </div>
                      </button>

                      {!deadOrGone && (
                        <>
                          <div className="p-2.5 rounded-md bg-[#191520] border border-[#342c3c] space-y-2">
                            <StatGaugeBar
                              label="生命"
                              value={c.hp}
                              max={c.maxHp}
                              segments={4}
                              tone={c.hp <= c.maxHp * 0.35 ? 'crimson' : 'emerald'}
                              statusText={c.hp <= c.maxHp * 0.35 ? '重伤' : '稳健'}
                              compact
                            />
                            <div className="grid grid-cols-2 gap-2.5">
                              <StatGaugeBar
                                label="压力"
                                value={c.stress}
                                max={100}
                                segments={4}
                                tone={c.stress >= 70 ? 'crimson' : 'brass'}
                                statusText={c.stress >= 75 ? '紧绷' : '安定'}
                                compact
                              />
                              <StatGaugeBar
                                label="信任"
                                value={c.trust}
                                max={100}
                                segments={4}
                                tone="azure"
                                statusText={c.trust >= 70 ? '死忠' : c.trust >= 45 ? '可靠' : '戒备'}
                                compact
                              />
                            </div>
                          </div>

                          {(c.maxSpellSlots > 0 ||
                            c.maxAmmo > 0 ||
                            c.injuries.length > 0 ||
                            c.quirks.length > 0) && (
                            <div className="text-xs text-[#b9ae9c] space-y-1">
                              {c.maxSpellSlots > 0 && (
                                <div className="font-data text-[#8ab2d4]">
                                  每日 1 环法术位：{c.spellSlots}/{c.maxSpellSlots}（含 0 环戏法）
                                </div>
                              )}
                              {c.maxAmmo > 0 && (
                                <div className="font-data text-[#c89b54]">
                                  剩余弩矢：{c.ammo}/{c.maxAmmo}
                                </div>
                              )}
                              {c.injuries.length > 0 && (
                                <div className="text-[#cf6863] flex items-center gap-1">
                                  <HeartPulse className="w-3.5 h-3.5 shrink-0" />
                                  <span>伤势：{c.injuries.join(' / ')}</span>
                                </div>
                              )}
                              {c.quirks.length > 0 && (
                                <div className="text-[#d69a5c] flex items-center gap-1">
                                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                                  <span>怪癖：{c.quirks.join(' / ')}</span>
                                </div>
                              )}
                            </div>
                          )}

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs text-[#9b9181]">
                              <span>排班分工（切换在场状态）</span>
                              {isPresent && (
                                <button
                                  type="button"
                                  onClick={() => onFocusCompanion(c.name)}
                                  className="text-[#c89b54] hover:underline flex items-center gap-1 cursor-pointer"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  <span>当面交谈</span>
                                </button>
                              )}
                            </div>
                            <div className="grid grid-cols-5 gap-1">
                              {ASSIGNMENTS.map((a) => (
                                <button
                                  key={a.id}
                                  type="button"
                                  onClick={() => onAssignCompanion(c.id, a.id)}
                                  className={`py-2 px-1 rounded text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                                    c.assignment === a.id
                                      ? 'bg-[#c89b54]/20 border-[#c89b54] text-[#f4ecda]'
                                      : 'bg-[#121014] border-[#2c272f] text-[#8d8374] hover:text-[#e6dec8]'
                                  }`}
                                >
                                  {a.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="pt-2 border-t border-[#262128] space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-[#9b9181]">个人秘密阶梯</span>
                              <span className="font-data text-[#c89b54]">
                                已揭露 {c.secretTier}/3
                              </span>
                            </div>
                            {c.secretTier === 0 ? (
                              <div className="text-xs text-[#7d7468] flex items-center gap-1">
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                                <span>秘密尚未对行会敞开（需存活天数与信任达标）</span>
                              </div>
                            ) : (
                              c.secrets
                                .filter((s) => s.tier <= c.secretTier)
                                .map((s) => (
                                  <div
                                    key={s.tier}
                                    className="text-xs text-[#d9cfb9] leading-relaxed"
                                  >
                                    <span className="text-[#c89b54]">[{s.title}]</span> {s.text}
                                  </div>
                                ))
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
            </div>

            {currentNode.hasMarket && alive.length < 4 && recruitable.length > 0 && (
              <div className="p-3.5 rounded-lg bg-[#16141a] border border-[#4a3e2e] space-y-2.5">
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#e6c27a]">
                  <UserPlus className="w-4 h-4" />
                  <span>酒馆替补招募（车队空出 {4 - alive.length} 席）</span>
                </div>
                {recruitable.map((rc) => {
                  const cost = rc.recruitCost ?? 60;
                  return (
                    <div
                      key={rc.id}
                      className="p-2.5 rounded bg-[#100e12] border border-[#2a242d] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CompanionPortrait src={rc.portrait} name={rc.name} className="w-10 h-10" />
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#f0e7d5] truncate">
                            {rc.name} · {rc.title}
                          </div>
                          <div className="text-xs text-[#968c7d]">
                            {rc.role} · 日薪 {rc.dailyWage}G
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={state.caravan.gold < cost}
                        onClick={() => onRecruitCompanion(rc.id)}
                        className="py-1.5 px-3 rounded border border-[#c89b54]/60 bg-[#c89b54]/15 hover:bg-[#c89b54]/25 disabled:opacity-40 text-[13px] font-data text-[#f4ecda] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        招募 {cost}G
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="p-3.5 rounded-lg bg-[#161419] border border-[#2c272f] space-y-2.5">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#d7ccb8]">
                <Feather className="w-3.5 h-3.5 text-[#c89b54]" />
                <span>渡鸦传讯（外出踩点或危机期自动暂存）</span>
              </div>
              <div className="flex gap-2">
                <select
                  aria-label="收信同伴"
                  value={activeRavenTargetId}
                  onChange={(e) => setRavenTargetId(e.target.value)}
                  className="px-2.5 py-2 rounded bg-[#0d0c0e] border border-[#342e35] text-[13px] text-[#f0e7d5]"
                >
                  {alive.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={ravenDraft}
                  onChange={(e) => setRavenDraft(e.target.value)}
                  placeholder="发送简短指令..."
                  className="flex-1 min-w-0 px-2.5 py-2 rounded bg-[#0d0c0e] border border-[#342e35] text-[13px] text-[#f0e7d5]"
                />
                <button
                  type="button"
                  disabled={!activeRavenTargetId || !ravenDraft.trim()}
                  onClick={() => {
                    if (activeRavenTargetId && ravenDraft.trim()) {
                      onSendRaven(activeRavenTargetId, ravenDraft);
                      setRavenDraft('');
                    }
                  }}
                  className="px-3 py-2 rounded bg-[#252028] hover:border-[#c89b54] disabled:opacity-40 border border-[#3b343e] text-[13px] text-[#f0e7d5] cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
              {state.ravens.slice(0, 3).map((r) => (
                <div
                  key={r.id}
                  className="text-xs p-2.5 rounded bg-[#100e12] border border-[#241f27]"
                >
                  <div className="flex justify-between text-[#968c7d]">
                    <span>
                      致 {r.companionName} · {r.sentAt}
                    </span>
                    <span className={r.status === 'held_busy' ? 'text-[#c89b54]' : 'text-[#7db388]'}>
                      {r.status === 'held_busy' ? '暂存待读' : '已送达'}
                    </span>
                  </div>
                  <div className="text-[#dcd2bd] mt-1">{r.text}</div>
                  {r.reply && <div className="text-[#b6ab96] mt-1">{r.reply}</div>}
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'atlas' && (
          <>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-[#0d0c0e] border border-[#2a252c]">
              <button
                type="button"
                onClick={() => setAtlasSubView('map')}
                className={`py-2 px-2 rounded text-[13px] font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  atlasSubView === 'map'
                    ? 'bg-[#221e25] text-[#f4ecda]'
                    : 'text-[#8e8475] hover:text-[#e6dec8]'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>走廊舆图与委托</span>
              </button>
              <button
                type="button"
                onClick={() => setAtlasSubView('bestiary')}
                className={`py-2 px-2 rounded text-[13px] font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  atlasSubView === 'bestiary'
                    ? 'bg-[#221e25] text-[#f4ecda]'
                    : 'text-[#8e8475] hover:text-[#e6dec8]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>怪物图鉴 ({state.discoveredBestiary.length}/{enemyEntries.length})</span>
              </button>
            </div>

            {atlasSubView === 'map' ? (
              <>
                <AtlasMap
                  currentNodeId={state.nodeId}
                  selectedNodeId={selectedAtlasNodeId}
                  canTravel={state.sceneMode !== 'crisis' && !state.activeDilemma}
                  fuelAvailable={state.caravan.fuel}
                  hasForcedMarch={state.unlockedPerks.includes('forced_march')}
                  activeContractNodeIds={activeContractNodeIds}
                  bossNodeIds={bossNodeIds}
                  onSelectNode={(nid) => setSelectedAtlasNodeId(nid)}
                  onTravelNode={onTravelNode}
                  onExpand={onOpenWarTable ? () => onOpenWarTable(selectedAtlasNodeId) : undefined}
                />

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-semibold text-[#d7ccb8]">碎疆走廊节点详单</span>
                    {state.sceneMode === 'crisis' && (
                      <span className="text-[#cf6863]">危机对峙中 · 无法迁徙</span>
                    )}
                  </div>

                  {sortedNodes.map((node) => {
                    const isHere = node.id === state.nodeId;
                    const isSelected = node.id === selectedAtlasNodeId;
                    const hours = getTravelHours(state.nodeId, node.id);
                    const hasForcedMarch = state.unlockedPerks.includes('forced_march');
                    const fuelCost = isHere ? 0 : hasForcedMarch ? 1 : Math.max(1, Math.ceil(hours / 3));
                    const dangerLabel =
                      node.danger === 1 ? '低危' : node.danger === 2 ? '中危' : '高危巢穴';
                    return (
                      <div
                        key={node.id}
                        className={`p-3.5 rounded-lg border space-y-2 ${
                          isHere
                            ? 'bg-[#1c191f] border-[#c89b54]'
                            : isSelected
                            ? 'bg-[#1a171d] border-[#665b4c]'
                            : 'bg-[#17141a] border-[#2a252c]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[15px] font-semibold text-[#f4ecda]">{node.name}</div>
                            <div className="text-xs text-[#9b9181] mt-0.5">
                              {node.subtitle} · {dangerLabel}
                            </div>
                          </div>
                          {isHere ? (
                            <span className="text-xs font-data text-[#c89b54] whitespace-nowrap">
                              当前驻扎
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={
                                state.sceneMode === 'crisis' ||
                                Boolean(state.activeDilemma) ||
                                state.caravan.fuel < fuelCost
                              }
                              onClick={() => onTravelNode(node.id)}
                              className="py-2 px-3 rounded border border-[#3d3640] bg-[#231e26] hover:border-[#c89b54] disabled:opacity-40 text-[13px] text-[#f0e7d5] cursor-pointer whitespace-nowrap shrink-0"
                            >
                              迁徙 · {hours}h / {fuelCost}燃料
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-[#aea493] leading-relaxed">{node.desc}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-[#262128] space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#d7ccb8]">
                    <ScrollText className="w-4 h-4 text-[#c89b54]" />
                    <span>密约委托板</span>
                  </div>
                  {state.contracts.map((ct) => {
                    const lockedByChapter = Boolean(ct.minChapter && state.chapter < ct.minChapter);
                    return (
                      <div
                        key={ct.id}
                        className={`relative p-3.5 rounded-md bg-[#18151b] border space-y-2 ${
                          ct.spawnsBossId ? 'border-[#6b3438]' : 'border-[#2a252c]'
                        }`}
                      >
                        {ct.spawnsBossId && <BrassCornerFiligree tone="crimson" />}
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-[13px] font-semibold text-[#f0e7d5]">{ct.title}</div>
                          <span className="font-data text-[13px] text-[#e6c27a] shrink-0">
                            {ct.rewardGold}G
                          </span>
                        </div>
                        <div className="text-xs text-[#968c7d]">
                          {ct.factionName} · 目标 {ct.targetNodeName} · 限第 {ct.deadlineDay} 天
                        </div>
                        <p className="text-xs text-[#b8ae9c] leading-relaxed">{ct.summary}</p>
                        <div className="flex items-center justify-between pt-1 gap-2">
                          <span className="text-xs font-data text-[#c89b54]">
                            {ct.status === 'active'
                              ? ct.spawnsBossId
                                ? '进行中（前往目标探索将迎战首领）'
                                : '进行中（前往目标探索/破敌完成）'
                              : ct.status === 'completed'
                              ? '已结清赏金'
                              : ct.status === 'failed'
                              ? '已逾期失败'
                              : lockedByChapter
                              ? `需世界推进至第 ${ct.minChapter} 幕解锁`
                              : '可接取'}
                          </span>
                          {ct.status === 'available' && !lockedByChapter && (
                            <button
                              type="button"
                              onClick={() => onAcceptContract(ct.id)}
                              className="py-1.5 px-3 rounded border border-[#c89b54]/60 bg-[#c89b54]/15 hover:bg-[#c89b54]/25 text-[13px] text-[#f4ecda] cursor-pointer whitespace-nowrap"
                            >
                              接取委托
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <div className="text-[13px] text-[#a59b8b] leading-relaxed">
                  行会遭遇或听闻的碎疆异怪与劲敌记录，记载着破防弱点与生态习性。
                </div>
                {enemyEntries.map((en) => {
                  const seen = state.discoveredBestiary.includes(en.id);
                  return (
                    <div
                      key={en.id}
                      className="p-3.5 rounded-lg bg-[#17141a] border border-[#2a252c] flex items-start gap-3"
                    >
                      {seen ? (
                        <EnemyArtPlate
                          templateId={en.id}
                          name={en.name}
                          isBoss={en.isBoss}
                          size="sm"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-md border border-[#2c2730] bg-[#110f13] flex items-center justify-center text-sm font-display text-[#5e5549] shrink-0">
                          ?
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold text-[#f4ecda]">
                            {seen ? en.name : '？？？ · 未遭遇档案'}
                          </span>
                          <span className="text-xs font-data text-[#c89b54] shrink-0">
                            {seen ? `HP ${en.maxHp} · 攻 ${en.attackPower}` : en.isBoss ? '终局首领' : '潜伏未知'}
                          </span>
                        </div>
                        {seen ? (
                          <>
                            <div className="text-xs text-[#9b9181]">{en.subtitle}</div>
                            <p className="text-xs text-[#cf6863] leading-relaxed">{en.trait}</p>
                            <p className="text-xs text-[#7db388] leading-relaxed">
                              克制弱点：{en.weaknessHint}
                            </p>
                          </>
                        ) : (
                          <p className="text-xs text-[#7d7468]">
                            尚未在战斗中正面交锋，遭遇后自动补全弱点与特性笔记。
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
