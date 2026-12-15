import { useEffect, useState } from 'react';
import { CARD_COVER_ART, ENEMY_TEMPLATES, FACTION_META, WORLD_NODES } from '../engine/world';
import { FactionId, GameState } from '../engine/types';
import { CompanionPortrait, EnemyArtPlate, StatGaugeBar } from './GameVisuals';
import { BrassCornerFiligree, EngravedDivider, FactionSigilSvg } from './OrnamentFrames';
import { BookOpen, Compass, Lock, MapPin, Shield, Skull, Users, X } from 'lucide-react';

const IDEAL_TAG_LABEL: Record<'order' | 'pragmatic' | 'outcast' | 'craft', string> = {
  order: '秩序誓言',
  pragmatic: '实用黑脉',
  outcast: '荒野游侠',
  craft: '工匠炉火',
};

type CodexTab = 'atlas' | 'companions' | 'bestiary';

const ASSIGNMENT_LABEL: Record<string, string> = {
  escort: '随行护卫',
  guard: '营地守备',
  forage: '外出踩点',
  forge: '工坊修车',
  rest: '卧床养伤',
};

export function GuildCodexModal({
  state,
  onSelectMapNode,
  onClose,
}: {
  state: GameState;
  onSelectMapNode?: (nodeId: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<CodexTab>('atlas');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const enemyEntries = Object.values(ENEMY_TEMPLATES);
  const completedContracts = state.contracts.filter((c) => c.status === 'completed').length;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="碎疆行会见闻录"
    >
      <div className="relative max-w-5xl w-full max-h-[90vh] rounded-lg bg-[#1a1622] border border-[#68533b] shadow-2xl overflow-hidden flex flex-col animate-modal-pop">
        <BrassCornerFiligree />

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#382f3f] bg-[#15121c] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-[#e0b86b] shrink-0" />
            <div className="min-w-0">
              <div className="font-display text-base md:text-lg font-bold text-[#faf3e2] truncate">
                碎疆行会见闻录
              </div>
              <div className="text-[11px] font-data text-[#b8ae9c] truncate">
                {state.playerName} · {state.originTitle} · 第 {state.day} 天 · 已清剿{' '}
                {state.killsCount} 批强敌
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 rounded-md bg-[#201b29] border border-[#3c3345]">
              {(
                [
                  { id: 'atlas', label: '风物志', icon: Compass },
                  { id: 'companions', label: '群像录', icon: Users },
                  { id: 'bestiary', label: '图鉴与战绩', icon: Skull },
                ] as Array<{ id: CodexTab; label: string; icon: typeof Compass }>
              ).map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`py-1 px-2.5 rounded text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#c89b54]/24 text-[#faf3e2] border border-[#e0b86b]/60'
                        : 'text-[#b5aa98] hover:text-[#f4ecda] border border-transparent'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="关闭见闻录"
              className="py-1.5 px-3 rounded border border-[#4a3f4f] bg-[#231d2c] hover:border-[#e0b86b] text-xs text-[#f0e7d5] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              <span>关闭</span>
            </button>
          </div>
        </div>

        {/* Scrollable Gallery Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 md:p-6 bg-parchment-grain space-y-5">
          {tab === 'atlas' && (
            <>
              <div className="text-xs text-[#c4b8a4] leading-relaxed">
                灰轮行会穿行碎疆走廊所绘的六处核心据点手记。点击任意据点画幅可展开战略大舆图并规划行军路线。
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {WORLD_NODES.map((n) => {
                  const isHere = n.id === state.nodeId;
                  return (
                    <div
                      key={n.id}
                      className={`rounded-lg overflow-hidden border bg-[#201c28] flex flex-col transition-colors ${
                        isHere ? 'border-[#e0b86b]' : 'border-[#3d3446] hover:border-[#786145]'
                      }`}
                    >
                      <div className="relative aspect-[16/9] bg-[#14111a] overflow-hidden">
                        <img
                          src={n.backdrop}
                          alt={n.name}
                          referrerPolicy="no-referrer"
                          decoding="async"
                          className="w-full h-full object-cover object-center brightness-[1.12] contrast-[1.05]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#201c28] via-transparent to-black/15" />
                        <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-end justify-between gap-2">
                          <div>
                            <div className="font-display text-base font-bold text-[#faf3e2]">
                              {n.name}
                            </div>
                            <div className="text-[11px] text-[#e3d9c3]">{n.subtitle}</div>
                          </div>
                          <span
                            className={`text-[11px] font-data whitespace-nowrap ${
                              isHere
                                ? 'text-[#f0cb7f]'
                                : n.danger >= 3
                                ? 'text-[#eb837d]'
                                : 'text-[#c4b8a4]'
                            }`}
                          >
                            {isHere ? '当前驻扎' : `危险度 ${'★'.repeat(n.danger)}`}
                          </span>
                        </div>
                      </div>
                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                        <p className="text-xs text-[#cfc5b0] leading-relaxed">{n.desc}</p>
                        <div className="flex items-center justify-between text-[11px] pt-2 border-t border-[#252028]">
                          <span className="font-data text-[#968c7d]">
                            {n.hasMarket ? '设行商市集 · 可交易补给' : '野外危险地段'}
                          </span>
                          {onSelectMapNode && (
                            <button
                              type="button"
                              onClick={() => onSelectMapNode(n.id)}
                              className="text-[#c89b54] hover:text-[#f4ecda] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <MapPin className="w-3 h-3" />
                              <span>在舆图检视</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'companions' && (
            <>
              <div className="rounded-lg border border-[#5c4832] bg-[#201b28] overflow-hidden grid grid-cols-1 md:grid-cols-[200px_1fr] items-center">
                <div className="aspect-[4/3] md:aspect-auto md:h-full overflow-hidden">
                  <img
                    src={CARD_COVER_ART}
                    alt="灰轮行会群像画卷"
                    referrerPolicy="no-referrer"
                    decoding="async"
                    className="w-full h-full object-cover object-[center_22%] brightness-[1.1] contrast-[1.05]"
                  />
                </div>
                <div className="p-4 space-y-1.5">
                  <div className="font-display text-sm font-bold text-[#f0cb7f]">
                    灰轮行会 · 篝火边的一夜
                  </div>
                  <p className="text-xs text-[#dfd5be] leading-relaxed">
                    六位随行或潜伏于碎疆酒馆的同行者档案。随着同行天数与信任度提升，各自深埋的隐秘将逐层解锁。
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {state.companions.map((c) => {
                  const deadOrGone = !c.alive || c.departed;
                  return (
                    <div
                      key={c.id}
                      className={`p-4 rounded-lg border bg-[#201c28] space-y-3 ${
                        deadOrGone
                          ? 'border-[#543236] opacity-75'
                          : c.recruited
                          ? 'border-[#453b4d]'
                          : 'border-[#362f3d]'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <CompanionPortrait
                          src={c.portrait}
                          name={c.name}
                          className="w-20 h-20"
                          grayscale={deadOrGone || !c.recruited}
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-base font-bold text-[#f4ecda] truncate">
                              {c.name}
                            </span>
                            <span
                              className={`text-[11px] font-data whitespace-nowrap shrink-0 ${
                                deadOrGone
                                  ? 'text-[#cf6863]'
                                  : c.recruited
                                  ? 'text-[#c89b54]'
                                  : 'text-[#8d8374]'
                              }`}
                            >
                              {deadOrGone
                                ? c.alive
                                  ? '已离队'
                                  : '已阵亡'
                                : c.recruited
                                ? ASSIGNMENT_LABEL[c.assignment] || '在队'
                                : `待招募 (${c.recruitCost ?? 60}G)`}
                            </span>
                          </div>
                          <div className="text-xs text-[#b8ae9c]">
                            {c.title} · {c.factionTag} · {IDEAL_TAG_LABEL[c.idealTag]}
                          </div>
                          <div className="text-[11px] text-[#8e8475]">{c.role} · 日薪 {c.dailyWage}G</div>
                          <div className="grid grid-cols-2 gap-2 pt-0.5">
                            <StatGaugeBar
                              label="体魄"
                              value={c.hp}
                              max={c.maxHp}
                              segments={4}
                              tone={c.hp <= c.maxHp * 0.35 ? 'crimson' : 'emerald'}
                              compact
                            />
                            <StatGaugeBar
                              label="信任"
                              value={c.trust}
                              max={100}
                              segments={4}
                              tone="azure"
                              compact
                            />
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-[#cfc5b0] leading-relaxed">{c.personaPrompt}</p>

                      <div className="pt-2 border-t border-[#262129] space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#968c7d]">人物隐秘阶梯</span>
                          <span className="font-data text-[#c89b54]">
                            已揭露 {c.secretTier}/3
                          </span>
                        </div>
                        {c.secretTier === 0 ? (
                          <div className="text-[11px] text-[#6d655a] flex items-center gap-1.5">
                            <Lock className="w-3 h-3 shrink-0" />
                            <span>同行日久并建立信任后，方肯吐露过往真相</span>
                          </div>
                        ) : (
                          c.secrets
                            .filter((s) => s.tier <= c.secretTier)
                            .map((s) => (
                              <div key={s.tier} className="text-[11px] text-[#e6dec8] leading-relaxed">
                                <span className="text-[#c89b54]">[{s.title}]</span> {s.text}
                              </div>
                            ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'bestiary' && (
            <>
              {/* Expedition Tally Banner */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-md bg-[#17141a] border border-[#2d2730]">
                  <div className="text-[11px] text-[#8e8475]">远征章回</div>
                  <div className="mt-1 font-data text-base font-semibold text-[#f4ecda]">
                    第 {state.chapter} 幕 · 第 {state.day} 天
                  </div>
                </div>
                <div className="p-3 rounded-md bg-[#17141a] border border-[#2d2730]">
                  <div className="text-[11px] text-[#8e8475]">清剿强敌</div>
                  <div className="mt-1 font-data text-base font-semibold text-[#e6c27a]">
                    {state.killsCount} 批
                  </div>
                </div>
                <div className="p-3 rounded-md bg-[#17141a] border border-[#2d2730]">
                  <div className="text-[11px] text-[#8e8475]">已结清悬赏</div>
                  <div className="mt-1 font-data text-base font-semibold text-[#7db388]">
                    {completedContracts} 份
                  </div>
                </div>
                <div className="p-3 rounded-md bg-[#17141a] border border-[#2d2730]">
                  <div className="text-[11px] text-[#8e8475]">异怪收录</div>
                  <div className="mt-1 font-data text-base font-semibold text-[#c89b54]">
                    {state.discoveredBestiary.length}/{enemyEntries.length}
                  </div>
                </div>
              </div>

              <EngravedDivider label="异怪与终局首领画鉴" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {enemyEntries.map((en) => {
                  const seen = state.discoveredBestiary.includes(en.id);
                  return (
                    <div
                      key={en.id}
                      className={`p-3.5 rounded-lg border flex items-start gap-3.5 ${
                        en.isBoss && seen
                          ? 'bg-[#1c1114] border-[#78393e]'
                          : 'bg-[#17141a] border-[#2c2730]'
                      }`}
                    >
                      {seen ? (
                        <EnemyArtPlate
                          templateId={en.id}
                          name={en.name}
                          isBoss={en.isBoss}
                          size="lg"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-md border border-[#2c2730] bg-[#100e12] flex items-center justify-center text-lg font-display text-[#554d42] shrink-0">
                          ?
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold text-[#f4ecda]">
                            {seen ? en.name : '？？？ · 未遭遇目标'}
                          </span>
                          <span className="text-[11px] font-data text-[#c89b54] shrink-0">
                            {seen
                              ? `HP ${en.maxHp} · 攻 ${en.attackPower}`
                              : en.isBoss
                              ? '终局首领'
                              : '潜伏中'}
                          </span>
                        </div>
                        {seen ? (
                          <>
                            <div className="text-[11px] text-[#9b9181]">{en.subtitle}</div>
                            <p className="text-[11px] text-[#cf6863] leading-relaxed">{en.trait}</p>
                            <p className="text-[11px] text-[#7db388] leading-relaxed">
                              弱点策略：{en.weaknessHint}
                            </p>
                          </>
                        ) : (
                          <p className="text-xs text-[#6d655a] leading-relaxed">
                            尚未在战斗中正面交锋。遭遇后将自动收录画鉴与破防弱点。
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <EngravedDivider label="碎疆四方势力态势" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(Object.keys(FACTION_META) as FactionId[]).map((fid) => {
                  const val = state.factions[fid] ?? 0;
                  const meta = FACTION_META[fid];
                  return (
                    <div
                      key={fid}
                      className="p-3 rounded-md bg-[#17141a] border border-[#2a252c] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FactionSigilSvg factionId={fid} />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f0e7d5]">{meta.name}</div>
                          <div className="text-[11px] text-[#8e8475] truncate">{meta.desc}</div>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-data shrink-0 flex items-center gap-1 ${
                          val >= 20
                            ? 'text-[#7db388]'
                            : val <= -15
                            ? 'text-[#cf6863]'
                            : 'text-[#c89b54]'
                        }`}
                      >
                        <Shield className="w-3 h-3" />
                        <span>{val > 0 ? `+${val}` : val}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
