import { AssignmentType, Companion, InventoryItem } from '../engine/types';
import {
  CompanionPortrait,
  ItemArtPlate,
  RadialVitalDial,
  StatGaugeBar,
} from './GameVisuals';
import { BrassCornerFiligree, EngravedDivider } from './OrnamentFrames';
import {
  Coins,
  HeartPulse,
  Lock,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  Swords,
  Unlock,
  X,
} from 'lucide-react';

interface CompanionDossierModalProps {
  companion: Companion;
  isPresent: boolean;
  day: number;
  inventory: InventoryItem[];
  onClose: () => void;
  onAssign: (assignment: AssignmentType) => void;
  onUseItem: (itemId: string) => void;
  onFocusChat: () => void;
}

const ASSIGNMENTS: Array<{ id: AssignmentType; label: string; desc: string }> = [
  { id: 'escort', label: '随行', desc: '参与对话与战斗' },
  { id: 'guard', label: '守备', desc: '留守大篷车哨戒' },
  { id: 'forage', label: '踩点', desc: '外出搜集口粮' },
  { id: 'forge', label: '修车', desc: '过夜修复车体' },
  { id: 'rest', label: '养伤', desc: '篷内静养回血' },
];

const IDEAL_META: Record<
  Companion['idealTag'],
  { label: string; hint: string }
> = {
  order: { label: '秩序誓言', hint: '坚守律法与战地底线，厌恶滥杀与脏活' },
  pragmatic: { label: '实用黑脉', hint: '重契约与酬金效率，轻视空洞荣誉' },
  outcast: { label: '荒野游侠', hint: '信赖矢囊与生存直觉，少言务实' },
  craft: { label: '工匠炉火', hint: '视三驾马车为家园，精于锻铁护轴' },
};

const SIGNATURE_SKILL: Record<string, { name: string; desc: string }> = {
  aldric: {
    name: '重盾护阵',
    desc: '战时举起塔盾承担减伤，大幅压制敌方阵线扑击。',
  },
  vespera: {
    name: '灰烬神术',
    desc: '凭 1 环法术位施展曳光圣击或疗伤真言，克制灵体。',
  },
  kael: {
    name: '冷箭狙杀',
    desc: '消耗镀银弩矢高精度穿透射击，专破畸变与灵体弱点。',
  },
  mira: {
    name: '铁锤破甲',
    desc: '重锻锤震碎重甲并强制压制敌军，过夜高效修缮车体。',
  },
  seraphina: {
    name: '圣光祷言',
    desc: '重装钉锤与战地治愈祷言兼备，挽救濒死同伴。',
  },
  baron: {
    name: '铁锹破防',
    desc: '掘墓铁锹专攻不死关节要害，且极度抗压镇定。',
  },
};

export function CompanionDossierModal({
  companion,
  isPresent,
  day,
  inventory,
  onClose,
  onAssign,
  onUseItem,
  onFocusChat,
}: CompanionDossierModalProps) {
  const deadOrGone = !companion.alive || companion.departed;
  const bandageQty = inventory.find((i) => i.id === 'bandage')?.qty ?? 0;
  const herbQty = inventory.find((i) => i.id === 'herb_poultice')?.qty ?? 0;
  const incenseQty = inventory.find((i) => i.id === 'incense')?.qty ?? 0;
  const boltsQty = inventory.find((i) => i.id === 'silver_bolts')?.qty ?? 0;

  const ideal = IDEAL_META[companion.idealTag];
  const sigSkill = SIGNATURE_SKILL[companion.id] || {
    name: '行会协同技',
    desc: '根据排班与在场编队，在战斗与营地夜巡中提供协同支援。',
  };

  const hpStatus =
    companion.hp <= companion.maxHp * 0.35
      ? '重伤垂危'
      : companion.hp <= companion.maxHp * 0.7
      ? '轻伤未愈'
      : '体魄稳健';
  const stressStatus =
    companion.stress >= 75 ? '濒临崩溃' : companion.stress >= 45 ? '神经紧绷' : '神智清醒';
  const trustStatus =
    companion.trust >= 75 ? '生死相托' : companion.trust >= 50 ? '信赖可靠' : '保持戒心';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 md:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${companion.name} 人物详档`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl rounded-lg bg-[#1b1724] border border-[#68533b] shadow-2xl overflow-hidden animate-modal-pop max-h-[90vh] flex flex-col"
      >
        <BrassCornerFiligree />

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#382f3f] bg-[#15121c] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="text-xs font-data text-[#e0b86b] truncate">
              人物档案 · {companion.factionTag} · {ideal.label}
            </div>
            <h2 className="font-display text-lg md:text-xl font-bold text-[#faf3e2] truncate">
              {companion.name} · {companion.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭档案"
            className="p-2 rounded border border-[#4a3f4f] bg-[#231d2c] text-[#cfc5b0] hover:text-[#faf3e2] hover:border-[#e0b86b] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Two-column Dossier Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 md:p-6 bg-parchment-grain">
          <div className="grid grid-cols-1 md:grid-cols-[230px_1fr] gap-5 items-start">
            {/* Left Column: Portrait Showcase, Crests & Signature Skill */}
            <div className="space-y-3.5">
              <div className="relative mx-auto w-full max-w-[230px] aspect-square rounded-lg overflow-hidden border border-[#7c613d] bg-[#17131e] shadow-xl">
                <CompanionPortrait
                  src={companion.portrait}
                  name={companion.name}
                  className="w-full h-full border-0 rounded-none"
                  grayscale={deadOrGone}
                />
                <BrassCornerFiligree />
                <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-[#120f17]/90 via-[#120f17]/60 to-transparent">
                  <div className="flex items-center justify-between text-xs font-data">
                    <span className="text-[#f0cb7f]">{companion.role}</span>
                    <span
                      className={
                        deadOrGone
                          ? 'text-[#eb837d]'
                          : isPresent
                          ? 'text-[#89c996]'
                          : 'text-[#c4b8a4]'
                      }
                    >
                      {deadOrGone
                        ? companion.alive
                          ? '已离队'
                          : '已阵亡'
                        : isPresent
                        ? '当前在场'
                        : '留守/外派'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-md bg-[#211c2a] border border-[#3d3447] space-y-2 text-xs">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#b5aa98]">行会日薪</span>
                  <span className="font-data text-[#f0cb7f] flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5" />
                    <span>{companion.dailyWage} 第纳尔/日</span>
                  </span>
                </div>
                <div className="pt-2 border-t border-[#322b3b]">
                  <div className="text-xs font-semibold text-[#e6dcc8]">{ideal.label}</div>
                  <p className="mt-1 text-xs text-[#afa492] leading-relaxed">{ideal.hint}</p>
                </div>
              </div>

              <div className="p-3 rounded-md bg-[#231e2c] border border-[#524334] space-y-1.5">
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#f0cb7f]">
                  <Swords className="w-3.5 h-3.5" />
                  <span>拿手战技 · {sigSkill.name}</span>
                </div>
                <p className="text-xs text-[#dfd5be] leading-relaxed">{sigSkill.desc}</p>
              </div>

              {!deadOrGone && isPresent && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onFocusChat();
                  }}
                  className="w-full py-2.5 px-4 rounded-md bg-[#d4a456] hover:bg-[#e4b668] text-[#141118] text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>当面试探 / 私聊</span>
                </button>
              )}
            </div>

            {/* Right Column: Telemetry Dials, Care, Assignment & Secret Dossier */}
            <div className="space-y-4 min-w-0">
              <div className="p-4 rounded-md bg-[#211c2a] border border-[#3d3447]">
                <p className="font-chronicle text-[15px] text-[#ebe2ce] leading-[1.68]">
                  {companion.personaPrompt}
                </p>
              </div>

              {deadOrGone && companion.deathNote && (
                <div className="p-3 rounded bg-[#28161a] border border-[#7c3e43] text-xs text-[#f6d3d0]">
                  {companion.deathNote}
                </div>
              )}

              {!deadOrGone && (
                <>
                  {/* Radial Vital Dials */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <RadialVitalDial
                      value={companion.hp}
                      max={companion.maxHp}
                      label="生命体魄"
                      sublabel={hpStatus}
                      tone={companion.hp <= companion.maxHp * 0.35 ? 'crimson' : 'emerald'}
                    />
                    <RadialVitalDial
                      value={companion.stress}
                      max={100}
                      label="精神压力"
                      sublabel={stressStatus}
                      tone={companion.stress >= 70 ? 'crimson' : 'brass'}
                    />
                    <RadialVitalDial
                      value={companion.trust}
                      max={100}
                      label="行会信任"
                      sublabel={trustStatus}
                      tone="azure"
                    />
                  </div>

                  {/* Tactical Resources / Injuries / Quirks */}
                  {(companion.maxSpellSlots > 0 ||
                    companion.maxAmmo > 0 ||
                    companion.injuries.length > 0 ||
                    companion.quirks.length > 0) && (
                    <div className="p-3 rounded-md bg-[#121015] border border-[#28222c] space-y-2 text-xs">
                      {companion.maxSpellSlots > 0 && (
                        <StatGaugeBar
                          label="1 环法术位（另含 0 环戏法）"
                          value={companion.spellSlots}
                          max={companion.maxSpellSlots}
                          segments={companion.maxSpellSlots}
                          tone="azure"
                          statusText={companion.spellSlots > 0 ? '可施法' : '已耗尽'}
                          compact
                        />
                      )}
                      {companion.maxAmmo > 0 && (
                        <StatGaugeBar
                          label="镀银弩矢存量"
                          value={companion.ammo}
                          max={companion.maxAmmo}
                          segments={5}
                          tone="brass"
                          statusText={companion.ammo <= 2 ? '告急' : '充足'}
                          compact
                        />
                      )}
                      {companion.injuries.length > 0 && (
                        <div className="text-[#cf6863] flex items-center gap-1.5">
                          <HeartPulse className="w-3.5 h-3.5 shrink-0" />
                          <span>伤势记录：{companion.injuries.join(' / ')}</span>
                        </div>
                      )}
                      {companion.quirks.length > 0 && (
                        <div className="text-[#d69a5c] flex items-center gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                          <span>行为怪癖：{companion.quirks.join(' / ')}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Quick Field Care with Item Art */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-semibold text-[#d7ccb8]">营地战地照料</span>
                      <span className="text-xs font-data text-[#8e8475]">直接调拨行囊物资</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={bandageQty <= 0 || companion.hp >= companion.maxHp}
                        onClick={() => onUseItem('bandage')}
                        className="p-2.5 rounded border border-[#493e32] bg-[#1b1715] hover:border-[#c89b54] disabled:opacity-40 text-left flex items-center gap-2.5 cursor-pointer"
                      >
                        <ItemArtPlate itemId="bandage" name="止血亚麻绷带" size="sm" category="medical" />
                        <div className="min-w-0">
                          <div className="text-[13px] text-[#f0e7d5] truncate">包扎绷带 · 余 {bandageQty}</div>
                          <div className="text-xs font-data text-[#7db388]">+14 HP · 清轻伤</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={herbQty <= 0}
                        onClick={() => onUseItem('herb_poultice')}
                        className="p-2.5 rounded border border-[#493e32] bg-[#1b1715] hover:border-[#c89b54] disabled:opacity-40 text-left flex items-center gap-2.5 cursor-pointer"
                      >
                        <ItemArtPlate
                          itemId="herb_poultice"
                          name="安神苦艾膏"
                          size="sm"
                          category="medical"
                        />
                        <div className="min-w-0">
                          <div className="text-[13px] text-[#f0e7d5] truncate">敷苦艾膏 · 余 {herbQty}</div>
                          <div className="text-xs font-data text-[#c89b54]">-18 压力 · 治感染</div>
                        </div>
                      </button>

                      {companion.maxSpellSlots > 0 && (
                        <button
                          type="button"
                          disabled={
                            incenseQty <= 0 || companion.spellSlots >= companion.maxSpellSlots
                          }
                          onClick={() => onUseItem('incense')}
                          className="p-2.5 rounded border border-[#455c78] bg-[#141c26] hover:border-[#8ab2d4] disabled:opacity-40 text-left flex items-center gap-2.5 cursor-pointer"
                        >
                          <ItemArtPlate
                            itemId="incense"
                            name="灰烬祈祷熏香"
                            size="sm"
                            category="tactical"
                          />
                          <div className="min-w-0">
                            <div className="text-[13px] text-[#d7e6f5] truncate">
                              祈祷熏香 · 余 {incenseQty}
                            </div>
                            <div className="text-xs font-data text-[#8ab2d4]">恢复 +1 环法术位</div>
                          </div>
                        </button>
                      )}

                      {companion.id === 'kael' && (
                        <button
                          type="button"
                          disabled={boltsQty <= 0 || companion.ammo >= companion.maxAmmo}
                          onClick={() => onUseItem('silver_bolts')}
                          className="p-2.5 rounded border border-[#4a6350] bg-[#131d16] hover:border-[#7db388] disabled:opacity-40 text-left flex items-center gap-2.5 cursor-pointer"
                        >
                          <ItemArtPlate
                            itemId="silver_bolts"
                            name="镀银弩矢束"
                            size="sm"
                            category="tactical"
                          />
                          <div className="min-w-0">
                            <div className="text-[13px] text-[#d6ebd9] truncate">
                              补镀银矢 · 余 {boltsQty}
                            </div>
                            <div className="text-xs font-data text-[#7db388]">+4 枚银弩矢</div>
                          </div>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Assignment */}
                  <div className="space-y-2">
                    <div className="text-[13px] font-semibold text-[#d7ccb8]">排班分工</div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {ASSIGNMENTS.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          title={a.desc}
                          onClick={() => onAssign(a.id)}
                          className={`py-2 px-1.5 rounded border transition-colors cursor-pointer text-center ${
                            companion.assignment === a.id
                              ? 'bg-[#c89b54]/20 border-[#c89b54] text-[#f4ecda]'
                              : 'bg-[#100e13] border-[#2c272f] text-[#8e8475] hover:text-[#e6dec8]'
                          }`}
                        >
                          <div className="text-[13px] font-medium">{a.label}</div>
                          <div className="text-[11px] text-[#9b9181] truncate mt-0.5 hidden sm:block">
                            {a.desc}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <EngravedDivider label={`秘密卷宗 (${companion.secretTier}/3)`} />

              {/* 3-Tier Secrets */}
              <div className="space-y-2">
                {companion.secrets.map((sec) => {
                  const unlocked = sec.tier <= companion.secretTier;
                  return (
                    <div
                      key={sec.tier}
                      className={`p-3.5 rounded border text-[13px] ${
                        unlocked
                          ? 'bg-[#18151b] border-[#4d3f2e] text-[#e6dec8]'
                          : 'bg-[#100e13] border-[#221e26] text-[#73695c]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 font-semibold">
                          {unlocked ? (
                            <Unlock className="w-3.5 h-3.5 text-[#c89b54]" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                          <span>
                            第 {sec.tier} 阶 · {unlocked ? sec.title : '封缄往事'}
                          </span>
                        </span>
                        {!unlocked ? (
                          <span className="font-data text-xs">
                            第 {sec.minDay} 天 · 信任 ≥ {sec.minTrust}
                            {day >= sec.minDay && companion.trust >= sec.minTrust
                              ? '（即将揭晓）'
                              : ''}
                          </span>
                        ) : (
                          <span className="font-data text-xs text-[#c89b54] flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>已解封</span>
                          </span>
                        )}
                      </div>
                      {unlocked && (
                        <p className="mt-1.5 text-[13.5px] text-[#cfc5b0] leading-[1.65]">{sec.text}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
