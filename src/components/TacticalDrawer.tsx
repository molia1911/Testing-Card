import { useState } from 'react';
import {
  AssignmentType,
  FactionId,
  GameState,
  PerkId,
} from '../engine/types';
import { ENEMY_TEMPLATES, FACTION_META, PERK_CATALOG, WORLD_NODES } from '../engine/world';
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
import { CompanionPortrait, EnemyArtPlate } from './GameVisuals';
import { CaravanCompact3DCard } from './CaravanDiorama3D';
import { BrassCornerFiligree, FactionSigilSvg } from './OrnamentFrames';
import {
  Award,
  Backpack,
  BookOpen,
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
  onUseItem: (itemId: string, companionId?: string) => void;
  onBuySupply: (kind: string) => void;
  onSellItem: (itemId: string) => void;
  onRefreshRumors: () => void;
  onUpgradeFacility: (facility: 'wagonsLevel' | 'forgeLevel' | 'infirmaryLevel') => void;
  onUnlockPerk: (perkId: PerkId) => void;
  onRecruitCompanion: (companionId: string) => void;
  onAssignCompanion: (companionId: string, assignment: AssignmentType) => void;
  onFocusCompanion: (companionName: string) => void;
  onTravelNode: (nodeId: string) => void;
  onAcceptContract: (contractId: string) => void;
  onSendRaven: (companionId: string, text: string) => void;
  onInspectCompanion?: (companionId: string) => void;
  onOpen3dDiorama?: () => void;
  onOpenWarTable?: (nodeId?: string) => void;
  pause3dPreview?: boolean;
}

const ASSIGNMENTS: Array<{ id: AssignmentType; label: string }> = [
  { id: 'escort', label: '随行' },
  { id: 'guard', label: '守备' },
  { id: 'forage', label: '踩点' },
  { id: 'forge', label: '修车' },
  { id: 'rest', label: '养伤' },
];

export function TacticalDrawer({
  state,
  activeTab,
  onTabChange,
  onUseItem,
  onBuySupply,
  onSellItem,
  onRefreshRumors,
  onUpgradeFacility,
  onUnlockPerk,
  onRecruitCompanion,
  onAssignCompanion,
  onFocusCompanion,
  onTravelNode,
  onAcceptContract,
  onSendRaven,
  onInspectCompanion,
  onOpen3dDiorama,
  onOpenWarTable,
  pause3dPreview = false,
}: TacticalDrawerProps) {
  const [healTargetId, setHealTargetId] = useState<string>('self');
  const [ravenTargetId, setRavenTargetId] = useState<string>('kael');
  const [ravenDraft, setRavenDraft] = useState<string>('');
  const [selectedAtlasNodeId, setSelectedAtlasNodeId] = useState<string>(state.nodeId);
  const [atlasSubView, setAtlasSubView] = useState<'map' | 'bestiary'>('map');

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
    <aside className="flex flex-col h-full bg-[#121014] border-l border-[#2a252c]">
      <div className="grid grid-cols-4 gap-1 p-2 border-b border-[#2a252c] bg-[#0f0d11]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`py-2 px-2 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#241f26] text-[#f4ecda] border border-[#c89b54]/50'
                  : 'text-[#9a9080] hover:text-[#e6dec8] border border-transparent'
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
            <CaravanCompact3DCard
              hull={state.caravan.hull}
              maxHull={state.caravan.maxHull}
              wagonsLevel={state.caravan.wagonsLevel}
              forgeLevel={state.caravan.forgeLevel}
              infirmaryLevel={state.caravan.infirmaryLevel}
              hour={state.hour}
              weather={state.weather}
              nodeName={currentNode.name}
              nodeBackdrop={currentNode.backdrop}
              paused={pause3dPreview}
              onExpand={onOpen3dDiorama}
            />

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#a59b8b]">
                <span>每日硬消耗账本</span>
                <span className="font-data text-[#c89b54]">
                  口粮 {dailyRationsNeed}/日 · 薪水 {dailyWageNeed}/日
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-md bg-[#18151b] border border-[#2a252c]">
                  <div className="text-[#968c7d]">第纳尔钱袋</div>
                  <div className="mt-1 font-data text-base font-semibold text-[#e6c27a]">
                    {state.caravan.gold}
                  </div>
                </div>
                <div className="p-3 rounded-md bg-[#18151b] border border-[#2a252c]">
                  <div className="text-[#968c7d]">口粮 · 燃料</div>
                  <div className="mt-1 font-data text-base font-semibold text-[#e6dec8]">
                    {state.caravan.rations} · {state.caravan.fuel}
                  </div>
                </div>
                <div className="p-3 rounded-md bg-[#18151b] border border-[#2a252c]">
                  <div className="flex justify-between text-[#968c7d]">
                    <span>队伍士气</span>
                    <span className="font-data text-[#e6dec8]">{state.caravan.morale}/100</span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-[#27222a] overflow-hidden">
                    <div
                      className="h-full bg-[#6f9a78] origin-left transition-transform duration-200"
                      style={{
                        transform: `scaleX(${Math.max(0, Math.min(1, state.caravan.morale / 100))})`,
                      }}
                    />
                  </div>
                </div>
                <div className="p-3 rounded-md bg-[#18151b] border border-[#2a252c]">
                  <div className="flex justify-between text-[#968c7d]">
                    <span>灰月动荡度</span>
                    <span className="font-data text-[#e07670]">{state.worldTension}/100</span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-[#27222a] overflow-hidden">
                    <div
                      className="h-full bg-[#cf5c57] origin-left transition-transform duration-200"
                      style={{
                        transform: `scaleX(${Math.max(0, Math.min(1, state.worldTension / 100))})`,
                      }}
                    />
                  </div>
                </div>
              </div>
              {state.chapterVictoryClaimed && (
                <div className="p-2.5 rounded-md bg-[#1e1a12] border border-[#785e32] text-[11px] text-[#e6c27a]">
                  已斩断灰月血潮核心威胁 · 讨伐战绩 {state.killsCount} 场（无尽沙盒继续中）
                </div>
              )}
            </div>

            {/* Caravan Facilities */}
            <div className="space-y-2.5 pt-2 border-t border-[#262128]">
              <div className="text-xs font-semibold text-[#d7ccb8]">移动据点设施（0 Token 改装）</div>

              <div className="p-3 rounded-md bg-[#18151b] border border-[#2a252c] flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#f0e7d5]">
                    重型厢车 · Lv.{state.caravan.wagonsLevel}/3
                  </div>
                  <div className="text-[11px] text-[#968c7d]">提升车体上限 +20</div>
                </div>
                <button
                  type="button"
                  disabled={state.caravan.wagonsLevel >= 3 || state.caravan.gold < 75}
                  onClick={() => onUpgradeFacility('wagonsLevel')}
                  className="py-1.5 px-3 rounded border border-[#3a333c] bg-[#211d24] hover:border-[#c89b54] disabled:opacity-40 text-xs font-data text-[#e6dec8] cursor-pointer whitespace-nowrap shrink-0"
                >
                  {state.caravan.wagonsLevel >= 3 ? '已满级' : '升级 75G'}
                </button>
              </div>

              <div className="p-3 rounded-md bg-[#18151b] border border-[#2a252c] flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#f0e7d5]">
                    随车铁匠炉 · Lv.{state.caravan.forgeLevel}/2
                  </div>
                  <div className="text-[11px] text-[#968c7d]">每日修车恢复量提升（需铁锭×1）</div>
                </div>
                <button
                  type="button"
                  disabled={
                    state.caravan.forgeLevel >= 2 ||
                    state.caravan.gold < 60 ||
                    (state.inventory.find((i) => i.id === 'iron_scrap')?.qty ?? 0) < 1
                  }
                  onClick={() => onUpgradeFacility('forgeLevel')}
                  className="py-1.5 px-3 rounded border border-[#3a333c] bg-[#211d24] hover:border-[#c89b54] disabled:opacity-40 text-xs font-data text-[#e6dec8] cursor-pointer whitespace-nowrap shrink-0"
                >
                  {state.caravan.forgeLevel >= 2 ? '已满级' : '升级 60G'}
                </button>
              </div>

              <div className="p-3 rounded-md bg-[#18151b] border border-[#2a252c] flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#f0e7d5]">
                    医疗篷车 · Lv.{state.caravan.infirmaryLevel}/2
                  </div>
                  <div className="text-[11px] text-[#968c7d]">提高养伤同伴的过夜回血</div>
                </div>
                <button
                  type="button"
                  disabled={state.caravan.infirmaryLevel >= 2 || state.caravan.gold < 60}
                  onClick={() => onUpgradeFacility('infirmaryLevel')}
                  className="py-1.5 px-3 rounded border border-[#3a333c] bg-[#211d24] hover:border-[#c89b54] disabled:opacity-40 text-xs font-data text-[#e6dec8] cursor-pointer whitespace-nowrap shrink-0"
                >
                  {state.caravan.infirmaryLevel >= 2 ? '已满级' : '升级 60G'}
                </button>
              </div>
            </div>

            {/* Perks */}
            <div className="space-y-2.5 pt-2 border-t border-[#262128]">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-[#d7ccb8]">
                  <Award className="w-3.5 h-3.5 text-[#c89b54]" />
                  <span>行会历练专精</span>
                </span>
                <span className="font-data text-[#e6c27a]">历练点 {state.renownPoints}</span>
              </div>
              {PERK_CATALOG.map((pk) => {
                const unlocked = state.unlockedPerks.includes(pk.id);
                return (
                  <div
                    key={pk.id}
                    className="p-3 rounded-md bg-[#18151b] border border-[#2a252c] flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#f0e7d5]">{pk.name}</div>
                      <p className="mt-0.5 text-[11px] text-[#968c7d] leading-relaxed">{pk.desc}</p>
                    </div>
                    <button
                      type="button"
                      disabled={unlocked || state.renownPoints < pk.cost}
                      onClick={() => onUnlockPerk(pk.id)}
                      className="py-1.5 px-2.5 rounded border border-[#3a333c] bg-[#211d24] hover:border-[#c89b54] disabled:opacity-40 text-[11px] font-data text-[#e6dec8] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {unlocked ? '已掌握' : `${pk.cost} 点解锁`}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Factions */}
            <div className="space-y-2.5 pt-2 border-t border-[#262128]">
              <div className="text-xs font-semibold text-[#d7ccb8]">碎疆四方势力声望</div>
              <div className="space-y-2">
                {(Object.keys(FACTION_META) as FactionId[]).map((fid) => {
                  const val = state.factions[fid] ?? 0;
                  const meta = FACTION_META[fid];
                  const stance = val >= 20 ? '友善' : val <= -15 ? '敌对' : '观望';
                  return (
                    <div key={fid} className="flex items-center justify-between text-xs py-1 gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FactionSigilSvg factionId={fid} />
                        <div className="min-w-0 truncate">
                          <span className="text-[#e6dec8]">{meta.name}</span>
                          <span className="text-[#7c7365] ml-2">{meta.desc}</span>
                        </div>
                      </div>
                      <span
                        className={`font-data whitespace-nowrap shrink-0 ${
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
            <div className="p-3 rounded-md bg-[#18151b] border border-[#2a252c] space-y-2">
              <label htmlFor="heal-target" className="block text-xs text-[#b8ae9c]">
                药物 / 熏香施用对象（0 Token 结算）
              </label>
              <select
                id="heal-target"
                value={activeHealTargetId}
                onChange={(e) => setHealTargetId(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[#0d0c0e] border border-[#342e35] text-xs text-[#f0e7d5]"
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
              <div className="text-xs font-semibold text-[#d7ccb8]">行囊物资与战利品</div>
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
                    className="p-3 rounded-md bg-[#18151b] border border-[#2a252c] flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#f0e7d5]">
                        {item.name}
                        <span className="ml-2 font-data text-[#c89b54]">×{item.qty}</span>
                        {item.contraband && (
                          <span className="ml-2 text-[11px] text-[#cf6863]">· 违禁品</span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-[#968c7d] leading-relaxed">{item.desc}</p>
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
                          className="py-1.5 px-2.5 rounded border border-[#493e32] bg-[#221d18] hover:border-[#c89b54] text-xs text-[#f0e7d5] cursor-pointer whitespace-nowrap"
                        >
                          使用
                        </button>
                      )}
                      {canSell && (
                        <button
                          type="button"
                          onClick={() => onSellItem(item.id)}
                          className="py-1.5 px-2.5 rounded border border-[#3a333c] bg-[#1e1b22] hover:border-[#c89b54] text-xs font-data text-[#e6c27a] cursor-pointer whitespace-nowrap"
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
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#d7ccb8]">黑市与行商补给</span>
                <span className="text-[#968c7d]">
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
                      className="py-2 px-3 rounded border border-[#363038] bg-[#18151b] hover:border-[#c89b54] disabled:opacity-40 text-xs text-left cursor-pointer"
                    >
                      <div className="text-[#f0e7d5]">购买口粮 ×4</div>
                      <div className="font-data text-[#e6c27a]">18 第纳尔</div>
                    </button>
                    <button
                      type="button"
                      disabled={state.caravan.gold < 16}
                      onClick={() => onBuySupply('fuel')}
                      className="py-2 px-3 rounded border border-[#363038] bg-[#18151b] hover:border-[#c89b54] disabled:opacity-40 text-xs text-left cursor-pointer"
                    >
                      <div className="text-[#f0e7d5]">燃料与草料 ×3</div>
                      <div className="font-data text-[#e6c27a]">16 第纳尔</div>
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
                          className="py-2 px-3 rounded border border-[#363038] bg-[#18151b] hover:border-[#c89b54] disabled:opacity-40 text-xs text-left cursor-pointer"
                        >
                          <div className="text-[#f0e7d5] truncate">{item.name}</div>
                          <div className="font-data text-[#e6c27a]">{buyPrice} 第纳尔</div>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    disabled={state.lastMarketRefreshDay >= state.day || state.caravan.gold < 10}
                    onClick={onRefreshRumors}
                    className="w-full py-2 px-3 rounded border border-[#3c342b] bg-[#1b1714] hover:border-[#c89b54] disabled:opacity-40 text-xs text-[#e6dec8] cursor-pointer"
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
                          ? 'bg-[#121013] border-[#332124] opacity-70'
                          : 'bg-[#18151b] border-[#2c272f]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <CompanionPortrait
                          src={c.portrait}
                          name={c.name}
                          className="w-12 h-12"
                          grayscale={deadOrGone}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#f4ecda] truncate">
                              {c.name}
                            </span>
                            <span className="text-[11px] font-data text-[#c89b54] shrink-0">
                              {deadOrGone
                                ? c.alive
                                  ? '已决裂离队'
                                  : '已阵亡'
                                : isPresent
                                ? '当前在场'
                                : '不在现场'}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#9b9181] mt-0.5">
                            {c.title} · {c.role} · 薪水 {c.dailyWage}G/日
                          </div>
                          {deadOrGone && c.deathNote && (
                            <div className="mt-1.5 text-xs text-[#cf6863]">{c.deathNote}</div>
                          )}
                        </div>
                      </div>

                      {!deadOrGone && (
                        <>
                          <div className="grid grid-cols-3 gap-2 text-[11px] font-data">
                            <div className="p-2 rounded bg-[#110f13]">
                              <div className="text-[#8d8374]">生命</div>
                              <div className="text-[#e6dec8] mt-0.5">
                                {c.hp}/{c.maxHp}
                              </div>
                            </div>
                            <div className="p-2 rounded bg-[#110f13]">
                              <div className="text-[#8d8374]">压力</div>
                              <div
                                className={`mt-0.5 ${
                                  c.stress >= 70 ? 'text-[#cf6863]' : 'text-[#e6dec8]'
                                }`}
                              >
                                {c.stress}/100
                              </div>
                            </div>
                            <div className="p-2 rounded bg-[#110f13]">
                              <div className="text-[#8d8374]">信任</div>
                              <div className="text-[#c89b54] mt-0.5">{c.trust}/100</div>
                            </div>
                          </div>

                          {(c.maxSpellSlots > 0 ||
                            c.maxAmmo > 0 ||
                            c.injuries.length > 0 ||
                            c.quirks.length > 0) && (
                            <div className="text-[11px] text-[#b9ae9c] space-y-1">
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
                                  <HeartPulse className="w-3 h-3 shrink-0" />
                                  <span>伤势：{c.injuries.join(' / ')}</span>
                                </div>
                              )}
                              {c.quirks.length > 0 && (
                                <div className="text-[#d69a5c] flex items-center gap-1">
                                  <ShieldAlert className="w-3 h-3 shrink-0" />
                                  <span>怪癖：{c.quirks.join(' / ')}</span>
                                </div>
                              )}
                            </div>
                          )}

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] text-[#9b9181]">
                              <span>排班分工（切换在场状态）</span>
                              <div className="flex items-center gap-3">
                                {onInspectCompanion && (
                                  <button
                                    type="button"
                                    onClick={() => onInspectCompanion(c.id)}
                                    className="text-[#d7ccb8] hover:text-[#f4ecda] hover:underline cursor-pointer"
                                  >
                                    详档
                                  </button>
                                )}
                                {isPresent && (
                                  <button
                                    type="button"
                                    onClick={() => onFocusCompanion(c.name)}
                                    className="text-[#c89b54] hover:underline flex items-center gap-1 cursor-pointer"
                                  >
                                    <MessageSquare className="w-3 h-3" />
                                    <span>当面交谈</span>
                                  </button>
                                )}
                              </div>
                            </div>
                            <div className="grid grid-cols-5 gap-1">
                              {ASSIGNMENTS.map((a) => (
                                <button
                                  key={a.id}
                                  type="button"
                                  onClick={() => onAssignCompanion(c.id, a.id)}
                                  className={`py-1.5 px-1 rounded text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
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
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-[#9b9181]">个人秘密阶梯</span>
                              <span className="font-data text-[#c89b54]">
                                已揭露 {c.secretTier}/3
                              </span>
                            </div>
                            {c.secretTier === 0 ? (
                              <div className="text-[11px] text-[#6d655a] flex items-center gap-1">
                                <Lock className="w-3 h-3 shrink-0" />
                                <span>秘密尚未对行会敞开（需存活天数与信任达标）</span>
                              </div>
                            ) : (
                              c.secrets
                                .filter((s) => s.tier <= c.secretTier)
                                .map((s) => (
                                  <div
                                    key={s.tier}
                                    className="text-[11px] text-[#d9cfb9] leading-relaxed"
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
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#e6c27a]">
                  <UserPlus className="w-3.5 h-3.5" />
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
                          <div className="text-xs font-semibold text-[#f0e7d5] truncate">
                            {rc.name} · {rc.title}
                          </div>
                          <div className="text-[11px] text-[#968c7d]">
                            {rc.role} · 日薪 {rc.dailyWage}G
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={state.caravan.gold < cost}
                        onClick={() => onRecruitCompanion(rc.id)}
                        className="py-1.5 px-3 rounded border border-[#c89b54]/60 bg-[#c89b54]/15 hover:bg-[#c89b54]/25 disabled:opacity-40 text-xs font-data text-[#f4ecda] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        招募 {cost}G
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="p-3.5 rounded-lg bg-[#161419] border border-[#2c272f] space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#d7ccb8]">
                <Feather className="w-3.5 h-3.5 text-[#c89b54]" />
                <span>渡鸦传讯（外出踩点或危机期自动 0 Token 扣押）</span>
              </div>
              <div className="flex gap-2">
                <select
                  aria-label="收信同伴"
                  value={activeRavenTargetId}
                  onChange={(e) => setRavenTargetId(e.target.value)}
                  className="px-2.5 py-1.5 rounded bg-[#0d0c0e] border border-[#342e35] text-xs text-[#f0e7d5]"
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
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded bg-[#0d0c0e] border border-[#342e35] text-xs text-[#f0e7d5]"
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
                  className="px-3 py-1.5 rounded bg-[#252028] hover:border-[#c89b54] disabled:opacity-40 border border-[#3b343e] text-xs text-[#f0e7d5] cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
              {state.ravens.slice(0, 3).map((r) => (
                <div
                  key={r.id}
                  className="text-[11px] p-2 rounded bg-[#100e12] border border-[#241f27]"
                >
                  <div className="flex justify-between text-[#968c7d]">
                    <span>
                      致 {r.companionName} · {r.sentAt}
                    </span>
                    <span className={r.status === 'held_busy' ? 'text-[#c89b54]' : 'text-[#7db388]'}>
                      {r.status === 'held_busy' ? '未读扣押中' : '已送达'}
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
                className={`py-1.5 px-2 rounded text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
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
                className={`py-1.5 px-2 rounded text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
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
                  <div className="flex items-center justify-between text-xs">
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
                            <div className="text-sm font-semibold text-[#f4ecda]">{node.name}</div>
                            <div className="text-[11px] text-[#9b9181] mt-0.5">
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
                              className="py-1.5 px-3 rounded border border-[#3d3640] bg-[#231e26] hover:border-[#c89b54] disabled:opacity-40 text-xs text-[#f0e7d5] cursor-pointer whitespace-nowrap shrink-0"
                            >
                              迁徙 · {hours}h / {fuelCost}燃料
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-[#aea493] leading-relaxed">{node.desc}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-[#262128] space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#d7ccb8]">
                    <ScrollText className="w-3.5 h-3.5 text-[#c89b54]" />
                    <span>密约委托板</span>
                  </div>
                  {state.contracts.map((ct) => {
                    const lockedByChapter = Boolean(ct.minChapter && state.chapter < ct.minChapter);
                    return (
                      <div
                        key={ct.id}
                        className={`relative p-3 rounded-md bg-[#18151b] border space-y-2 ${
                          ct.spawnsBossId ? 'border-[#6b3438]' : 'border-[#2a252c]'
                        }`}
                      >
                        {ct.spawnsBossId && <BrassCornerFiligree tone="crimson" />}
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-xs font-semibold text-[#f0e7d5]">{ct.title}</div>
                          <span className="font-data text-xs text-[#e6c27a] shrink-0">
                            {ct.rewardGold}G
                          </span>
                        </div>
                        <div className="text-[11px] text-[#968c7d]">
                          {ct.factionName} · 目标 {ct.targetNodeName} · 限第 {ct.deadlineDay} 天
                        </div>
                        <p className="text-[11px] text-[#b8ae9c] leading-relaxed">{ct.summary}</p>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] font-data text-[#c89b54]">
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
                              className="py-1 px-3 rounded border border-[#c89b54]/60 bg-[#c89b54]/15 hover:bg-[#c89b54]/25 text-xs text-[#f4ecda] cursor-pointer whitespace-nowrap"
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
                <div className="text-xs text-[#a59b8b] leading-relaxed">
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
                        <div className="w-11 h-11 rounded-md border border-[#2c2730] bg-[#110f13] flex items-center justify-center text-xs font-display text-[#5e5549] shrink-0">
                          ?
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#f4ecda]">
                            {seen ? en.name : '？？？ · 未遭遇档案'}
                          </span>
                          <span className="text-[11px] font-data text-[#c89b54] shrink-0">
                            {seen ? `HP ${en.maxHp} · 攻 ${en.attackPower}` : en.isBoss ? '终局首领' : '潜伏未知'}
                          </span>
                        </div>
                        {seen ? (
                          <>
                            <div className="text-[11px] text-[#9b9181]">{en.subtitle}</div>
                            <p className="text-[11px] text-[#cf6863] leading-relaxed">{en.trait}</p>
                            <p className="text-[11px] text-[#7db388] leading-relaxed">
                              克制弱点：{en.weaknessHint}
                            </p>
                          </>
                        ) : (
                          <p className="text-[11px] text-[#6d655a]">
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
