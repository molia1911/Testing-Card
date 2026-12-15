import { useState } from 'react';
import { AssignmentType, GameState } from '../engine/types';
import { RELIC_CATALOG } from '../engine/world';
import { getActiveBondSynergies, getAliveCompanions, getPresentCompanions } from '../engine/reducer';
import { CompanionPortrait } from './GameVisuals';
import {
  ChevronDown,
  ChevronUp,
  Flame,
  Hammer,
  MessageSquare,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';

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
  const [synergiesExpanded, setSynergiesExpanded] = useState(false);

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
      className="hidden lg:flex w-[280px] xl:w-[292px] shrink-0 h-full flex-col border-r border-[#43394a] bg-[#1a1622]"
    >
      {/* Column Header */}
      <div className="px-3.5 py-2.5 border-b border-[#3a3142] bg-[#201b29] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Users className="w-4 h-4 text-[#e6be72] shrink-0" />
          <span className="font-display text-sm font-bold text-[#faf3e2] tracking-wide truncate">
            行会队伍纵列
          </span>
        </div>
        <span className="font-data text-xs text-[#e0b86b] whitespace-nowrap">
          在场 {presentIds.size} · 存活 {alive.length}/4
        </span>
      </div>

      {/* Vertical Companion Cards (click card to open Dossier + Assignment; single high-value footer action) */}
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
                  ? 'bg-[#1b1620] border-[#452c32] opacity-65'
                  : isPresent
                  ? 'bg-[#241f2d] border-[#5d4f58] hover:border-[#e0b86b]'
                  : 'bg-[#1e1a26] border-[#423a4a] hover:border-[#a88a58]'
              }`}
            >
              <button
                type="button"
                title="点击查看详档与排班分工"
                onClick={() => onInspectCompanion(c.id)}
                className="group w-full p-3 text-left flex items-start gap-2.5 cursor-pointer"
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
                    <span className="text-sm font-semibold text-[#f8f1e0] truncate group-hover:text-[#f0cb7f] transition-colors">
                      {c.name}
                    </span>
                    <span
                      className={`font-data text-xs whitespace-nowrap shrink-0 ${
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

                  <div className="text-xs text-[#c7bba7] truncate">
                    {c.title} · 信 {c.trust}
                    {c.maxSpellSlots > 0 ? ` · 术 ${c.spellSlots}/${c.maxSpellSlots}` : ''}
                    {c.maxAmmo > 0 ? ` · 矢 ${c.ammo}/${c.maxAmmo}` : ''}
                  </div>

                  {!deadOrGone && (
                    <div className="space-y-1 pt-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-data text-xs text-[#b5aa98] w-14 shrink-0">
                          HP {c.hp}/{c.maxHp}
                        </span>
                        <div className="flex-1 h-2 rounded-full bg-[#131016] overflow-hidden border border-[#342d37]">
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
                        <span className="font-data text-xs text-[#b5aa98] w-14 shrink-0">
                          压 {c.stress}
                        </span>
                        <div className="flex-1 h-2 rounded-full bg-[#131016] overflow-hidden border border-[#342d37]">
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
                <div className="px-3 pb-2.5 pt-1.5 border-t border-[#2f2934] flex items-center justify-between gap-2">
                  {canCounselToday && isInCamp ? (
                    <button
                      type="button"
                      onClick={() => onCampCounsel(c.id)}
                      className="flex-1 py-1.5 px-2.5 rounded border border-[#6e5534] bg-[#261e15] hover:border-[#e6c27a] text-[13px] font-medium text-[#f4dfb6] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      title="每日一次篝火夜谈：信任 +5、压力 -6 并获得当日战备增益"
                    >
                      <Flame className="w-3.5 h-3.5 text-[#e8b45a]" />
                      <span>夜谈点验</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!isPresent}
                      onClick={() => onFocusCompanion(c.name)}
                      className="flex-1 py-1.5 px-2.5 rounded border border-[#3e3542] bg-[#18151d] hover:border-[#d8aa60] disabled:opacity-40 text-[13px] text-[#e6dec8] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      title={isPresent ? `在对话栏呼唤 ${c.name}` : '该同伴当前不在身边'}
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#d6b26f]" />
                      <span>{isPresent ? '@对话' : '暂离队'}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Gameplay Modules: Camp Buff, Collapsible Synergies, Relic Shrine Anchor */}
      <div className="p-3 border-t border-[#322b35] bg-[#1b1721] space-y-2.5 shrink-0">
        {/* Camp Readiness Buff + Quick Forge Bolts */}
        <div className="p-2.5 rounded-md bg-[#221d28] border border-[#3d3442] space-y-1.5">
          <div className="flex items-center justify-between text-[13px]">
            <span className="flex items-center gap-1.5 font-semibold text-[#e8c47a]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>战备整备 · {buffMeta.title}</span>
            </span>
          </div>
          <div className="text-xs text-[#c7bba7] leading-snug">{buffMeta.detail}</div>
          {canForgeBolts && (
            <button
              type="button"
              onClick={onCraftBolts}
              className="w-full mt-1 py-2 px-2.5 rounded border border-[#664e31] bg-[#2a2015] hover:border-[#e0b86b] text-[13px] text-[#f5e3bf] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Hammer className="w-3.5 h-3.5 text-[#e0b86b]" />
              <span>随车锻箭 (-1铁锭 → +4弩矢)</span>
            </button>
          )}
        </div>

        {/* Collapsible Bond Synergies */}
        <div className="rounded-md bg-[#201b26] border border-[#38303d] p-2.5 space-y-1.5">
          <button
            type="button"
            onClick={() => setSynergiesExpanded((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-semibold text-[#e6dec8] cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#d6b26f]" />
              <span>战术共鸣 ({combatSynergies.length}/3)</span>
            </span>
            <span className="flex items-center gap-1 font-data text-[#c89b54]">
              <span>{synergiesExpanded ? '收起' : '详情'}</span>
              {synergiesExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </span>
          </button>

          {campSynergies.length > 0 && (
            <div className="space-y-1">
              {campSynergies.map((syn) => {
                const isCombatReady = combatSynergies.some((s) => s.id === syn.id);
                return (
                  <div
                    key={syn.id}
                    className="px-2 py-1 rounded bg-[#18141e] border border-[#322b38] text-xs flex items-center justify-between gap-2"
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

          {synergiesExpanded && (
            <div className="pt-1 border-t border-[#322b38] space-y-1.5 text-xs text-[#b8ae9c]">
              {campSynergies.length === 0 ? (
                <p className="leading-relaxed">
                  搭档同伴同时随行并维持足够信任，即可解锁专属双人合击技与营地被动加成。
                </p>
              ) : (
                campSynergies.map((syn) => (
                  <div key={`${syn.id}_desc`} className="leading-relaxed text-[#cfc5b0]">
                    <span className="text-[#e0b86b]">{syn.name}：</span>
                    {syn.passiveDesc}
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Relic Shrine Anchor Summary */}
        <button
          type="button"
          onClick={onOpenCaravanTab}
          className="w-full p-2.5 rounded-md bg-[#201b25] border border-[#4a3d2e] hover:border-[#d8aa60] text-left cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-[13px] font-semibold text-[#e8c47a]">
            <span>车厢遗物匣 ({state.equippedRelics.length}/2 激活)</span>
            <span className="font-data text-xs text-[#b5aa98]">定位管理 →</span>
          </div>
          <div className="mt-1 text-xs text-[#dfd5bf] truncate">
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
