import { AssignmentType, GameState } from '../engine/types';
import { RELIC_CATALOG } from '../engine/world';
import { getActiveBondSynergies, getAliveCompanions, getPresentCompanions } from '../engine/reducer';
import { CompanionPortrait } from './GameVisuals';
import { Flame, Hammer, MessageSquare, Shield, Sparkles, Users } from 'lucide-react';

const ASSIGNMENT_BADGE: Record<AssignmentType, string> = {
  escort: '随行出战',
  guard: '营地守备',
  forage: '外出踩点',
  forge: '炉火修车',
  rest: '篷内养伤',
};

const CAMP_BUFF_LABEL: Record<GameState['campBuff'], { title: string; detail: string }> = {
  none: { title: '未整备', detail: '每日可点验 1 位在场同伴获取战备增益' },
  sharpened_blades: { title: '锋锐擦刃', detail: '下场战斗首击伤害 +4' },
  watchful_eyes: { title: '哨戒预警', detail: '下次探索搜刮检定 +2' },
  blessed_wards: { title: '清创祈祝', detail: '今日全队已完成战前清创包扎' },
};

interface LeftPartyRailProps {
  state: GameState;
  onInspectCompanion: (companionId: string) => void;
  onFocusCompanion: (companionName: string) => void;
  onCampCounsel: (companionId: string) => void;
  onCraftBolts: () => void;
  onOpenCaravanTab: () => void;
}

export function LeftPartyRail({
  state,
  onInspectCompanion,
  onFocusCompanion,
  onCampCounsel,
  onCraftBolts,
  onOpenCaravanTab,
}: LeftPartyRailProps) {
  const recruited = state.companions.filter((c) => c.recruited);
  const alive = getAliveCompanions(state);
  const presentIds = new Set(getPresentCompanions(state).map((c) => c.id));
  const campSynergies = getActiveBondSynergies(state, 'camp');
  const combatSynergies = getActiveBondSynergies(state, 'combat');

  const canCounselToday =
    state.sceneMode !== 'crisis' &&
    !state.activeDilemma &&
    state.lastCampOrderDay < state.day;

  const miraReady = state.companions.some(
    (c) => c.id === 'mira' && c.recruited && c.alive && !c.departed && c.assignment !== 'forage'
  );
  const kael = state.companions.find(
    (c) => c.id === 'kael' && c.recruited && c.alive && !c.departed && c.assignment !== 'forage'
  );
  const scrapQty = state.inventory.find((i) => i.id === 'iron_scrap')?.qty ?? 0;
  const canForgeBolts =
    state.sceneMode !== 'crisis' &&
    !state.activeDilemma &&
    miraReady &&
    Boolean(kael && kael.ammo < kael.maxAmmo) &&
    scrapQty >= 1;

  const sortedCompanions = [...recruited].sort((a, b) => {
    const aDead = !a.alive || a.departed ? 1 : 0;
    const bDead = !b.alive || b.departed ? 1 : 0;
    if (aDead !== bDead) return aDead - bDead;
    const aPres = presentIds.has(a.id) ? 0 : 1;
    const bPres = presentIds.has(b.id) ? 0 : 1;
    return aPres - bPres;
  });

  const buffMeta = CAMP_BUFF_LABEL[state.campBuff];

  return (
    <aside
      aria-label="左侧竖向队伍纵列"
      className="hidden lg:flex w-[256px] xl:w-[276px] shrink-0 h-full flex-col border-r border-[#3b333e] bg-[#16131a]"
    >
      {/* Column Header */}
      <div className="px-3.5 py-2.5 border-b border-[#322b35] bg-[#1b1721] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Users className="w-4 h-4 text-[#e0b86b] shrink-0" />
          <span className="font-display text-xs font-bold text-[#f7f0df] tracking-wide truncate">
            行会队伍纵列
          </span>
        </div>
        <span className="font-data text-[11px] text-[#d6b26f] whitespace-nowrap">
          在场 {presentIds.size} · 存活 {alive.length}/4
        </span>
      </div>

      {/* Vertical Companion Cards */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
        {sortedCompanions.map((c) => {
          const deadOrGone = !c.alive || c.departed;
          const isPresent = !deadOrGone && presentIds.has(c.id);
          const isInCamp = !deadOrGone && c.assignment !== 'forage';
          const hpRatio = Math.max(0, Math.min(1, c.hp / Math.max(1, c.maxHp)));
          const stressRatio = Math.max(0, Math.min(1, c.stress / 100));
          const hpColor = hpRatio <= 0.35 ? '#e06b65' : '#85c492';
          const stressColor = stressRatio >= 0.72 ? '#e06b65' : '#ddb061';

          return (
            <div
              key={c.id}
              className={`rounded-lg border transition-colors ${
                deadOrGone
                  ? 'bg-[#171419] border-[#3a262a] opacity-65'
                  : isPresent
                  ? 'bg-[#211d27] border-[#52454e] hover:border-[#d8aa60]'
                  : 'bg-[#1b1820] border-[#38313d] hover:border-[#9e8253]'
              }`}
            >
              <button
                type="button"
                onClick={() => onInspectCompanion(c.id)}
                className="w-full p-2.5 text-left flex items-start gap-2.5 cursor-pointer"
              >
                <div className="relative shrink-0">
                  <CompanionPortrait
                    src={c.portrait}
                    name={c.name}
                    className={`w-12 h-12 brightness-[1.06] ${
                      isPresent ? 'border-[#a88248]' : 'border-[#4a414e]'
                    }`}
                    grayscale={deadOrGone}
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-semibold text-[#f8f1e0] truncate">
                      {c.name}
                    </span>
                    <span
                      className={`font-data text-[10px] whitespace-nowrap shrink-0 ${
                        deadOrGone
                          ? 'text-[#e07670]'
                          : isPresent
                          ? 'text-[#89c996]'
                          : 'text-[#b5aa98]'
                      }`}
                    >
                      {deadOrGone
                        ? c.alive
                          ? '已离队'
                          : '已阵亡'
                        : ASSIGNMENT_BADGE[c.assignment]}
                    </span>
                  </div>

                  <div className="text-[10px] text-[#c7bba7] truncate">
                    {c.title} · 信 {c.trust}
                    {c.maxSpellSlots > 0 ? ` · 术 ${c.spellSlots}/${c.maxSpellSlots}` : ''}
                    {c.maxAmmo > 0 ? ` · 矢 ${c.ammo}/${c.maxAmmo}` : ''}
                  </div>

                  {!deadOrGone && (
                    <div className="space-y-1 pt-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-data text-[10px] text-[#b5aa98] w-11 shrink-0">
                          HP {c.hp}/{c.maxHp}
                        </span>
                        <div className="flex-1 h-1.5 rounded-full bg-[#131016] overflow-hidden border border-[#342d37]">
                          <div
                            className="h-full origin-left transition-transform duration-200"
                            style={{
                              backgroundColor: hpColor,
                              transform: `scaleX(${hpRatio})`,
                            }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-data text-[10px] text-[#b5aa98] w-11 shrink-0">
                          压 {c.stress}
                        </span>
                        <div className="flex-1 h-1.5 rounded-full bg-[#131016] overflow-hidden border border-[#342d37]">
                          <div
                            className="h-full origin-left transition-transform duration-200"
                            style={{
                              backgroundColor: stressColor,
                              transform: `scaleX(${stressRatio})`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </button>

              {!deadOrGone && (
                <div className="px-2.5 pb-2 pt-1 border-t border-[#2f2934] flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    disabled={!isPresent}
                    onClick={() => onFocusCompanion(c.name)}
                    className="py-1 px-2 rounded border border-[#3e3542] bg-[#18151d] hover:border-[#d8aa60] disabled:opacity-40 text-[10px] text-[#e6dec8] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    title={isPresent ? `在对话栏呼唤 ${c.name}` : '该同伴当前不在身边'}
                  >
                    <MessageSquare className="w-3 h-3 text-[#d6b26f]" />
                    <span>@对话</span>
                  </button>

                  {canCounselToday && isInCamp ? (
                    <button
                      type="button"
                      onClick={() => onCampCounsel(c.id)}
                      className="py-1 px-2 rounded border border-[#6e5534] bg-[#261e15] hover:border-[#e6c27a] text-[10px] text-[#f4dfb6] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      title="每日一次篝火夜谈：信任 +5、压力 -6 并获得当日战备增益"
                    >
                      <Flame className="w-3 h-3 text-[#e8b45a]" />
                      <span>夜谈点验</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onInspectCompanion(c.id)}
                      className="py-1 px-2 rounded border border-[#362f3a] bg-[#18151d] hover:border-[#9e8253] text-[10px] text-[#b8ae9c] cursor-pointer whitespace-nowrap"
                    >
                      详档 / 排班
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Gameplay Modules: Camp Buff, Synergies, Relic Shrine */}
      <div className="p-3 border-t border-[#322b35] bg-[#1b1721] space-y-2.5 shrink-0">
        {/* Camp Readiness Buff + Quick Forge Bolts */}
        <div className="p-2.5 rounded-md bg-[#221d28] border border-[#3d3442] space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 font-semibold text-[#e8c47a]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>战备整备 · {buffMeta.title}</span>
            </span>
          </div>
          <div className="text-[10px] text-[#c7bba7] leading-snug">{buffMeta.detail}</div>
          {canForgeBolts && (
            <button
              type="button"
              onClick={onCraftBolts}
              className="w-full mt-1 py-1.5 px-2 rounded border border-[#664e31] bg-[#2a2015] hover:border-[#e0b86b] text-[10px] text-[#f5e3bf] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Hammer className="w-3 h-3 text-[#e0b86b]" />
              <span>米拉随车锻箭 (-1铁锭 → +4弩矢)</span>
            </button>
          )}
        </div>

        {/* Active Bond Synergies */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] font-semibold text-[#d6ccb8]">
            <span className="flex items-center gap-1">
              <Shield className="w-3 h-3 text-[#d6b26f]" />
              <span>战术共鸣 ({combatSynergies.length}/3)</span>
            </span>
            <span className="font-data text-[#9e9484]">双人随行解锁合击</span>
          </div>
          {campSynergies.length === 0 ? (
            <div className="text-[10px] text-[#9b9181]">
              暂无成对共鸣（安排搭档随行并保持信任）
            </div>
          ) : (
            <div className="space-y-1">
              {campSynergies.map((syn) => {
                const isCombatReady = combatSynergies.some((s) => s.id === syn.id);
                return (
                  <div
                    key={syn.id}
                    className="px-2 py-1.5 rounded bg-[#211c26] border border-[#38303d] text-[10px] flex items-center justify-between gap-2"
                    title={syn.comboDesc}
                  >
                    <span className="text-[#f4ecda] font-medium truncate">{syn.name}</span>
                    <span
                      className={`font-data shrink-0 ${
                        isCombatReady ? 'text-[#89c996]' : 'text-[#d6b26f]'
                      }`}
                    >
                      {isCombatReady ? '合击就绪' : '营地生效'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Relic Shrine Summary */}
        <button
          type="button"
          onClick={onOpenCaravanTab}
          className="w-full p-2 rounded-md bg-[#201b25] border border-[#4a3d2e] hover:border-[#d8aa60] text-left cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-[10px] font-semibold text-[#e8c47a]">
            <span>车厢遗物匣 ({state.equippedRelics.length}/2 激活)</span>
            <span className="font-data text-[#b5aa98]">管理 →</span>
          </div>
          <div className="mt-1 text-[10px] text-[#dfd5bf] truncate">
            {state.equippedRelics.length === 0
              ? '尚未镶嵌遗物'
              : state.equippedRelics
                  .map((id) => RELIC_CATALOG.find((r) => r.id === id)?.name || id)
                  .join(' · ')}
          </div>
        </button>
      </div>
    </aside>
  );
}
