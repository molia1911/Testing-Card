import { AssignmentType, Companion, InventoryItem } from '../engine/types';
import { CompanionPortrait } from './GameVisuals';
import {
  HeartPulse,
  Lock,
  MessageSquare,
  ShieldAlert,
  Sparkles,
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
  { id: 'forage', label: '踩点', desc: '外出搜集口粮（不在场）' },
  { id: 'forge', label: '修车', desc: '过夜修复车体耐久' },
  { id: 'rest', label: '养伤', desc: '篷内静养加速回血' },
];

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

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-lg bg-[#151318] border border-[#4a3e30] shadow-2xl overflow-hidden animate-modal-pop max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="p-5 border-b border-[#2a252d] bg-[#110f14] flex items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <CompanionPortrait
              src={companion.portrait}
              name={companion.name}
              className="w-20 h-20"
              grayscale={deadOrGone}
            />
            <div className="min-w-0">
              <div className="text-[11px] font-data text-[#c89b54]">
                {companion.factionTag} · 日薪 {companion.dailyWage}G ·{' '}
                {deadOrGone
                  ? companion.alive
                    ? '已决裂离队'
                    : '已阵亡'
                  : isPresent
                  ? '当前在场'
                  : '不在现场'}
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-[#f4ecda] truncate">
                {companion.name}
              </h2>
              <div className="text-xs text-[#a59b8b]">
                {companion.title} · {companion.role}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭档案"
            className="p-1.5 rounded border border-[#342d37] text-[#a59b8b] hover:text-[#f4ecda] hover:border-[#c89b54] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          <p className="text-xs text-[#cfc5b0] leading-relaxed">{companion.personaPrompt}</p>

          {deadOrGone && companion.deathNote && (
            <div className="p-3 rounded bg-[#211316] border border-[#6b3438] text-xs text-[#eab8b5]">
              {companion.deathNote}
            </div>
          )}

          {!deadOrGone && (
            <>
              {/* Metrics */}
              <div className="grid grid-cols-3 gap-3 text-xs font-data">
                <div className="p-3 rounded bg-[#100e13] border border-[#262129]">
                  <div className="text-[#8e8475]">生命值</div>
                  <div className="mt-1 text-sm font-semibold text-[#e6dec8]">
                    {companion.hp}/{companion.maxHp}
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-[#241f27] overflow-hidden">
                    <div
                      className="h-full bg-[#7db388] origin-left transition-transform duration-200"
                      style={{
                        transform: `scaleX(${Math.max(0, Math.min(1, companion.hp / companion.maxHp))})`,
                      }}
                    />
                  </div>
                </div>

                <div className="p-3 rounded bg-[#100e13] border border-[#262129]">
                  <div className="text-[#8e8475]">精神压力</div>
                  <div
                    className={`mt-1 text-sm font-semibold ${
                      companion.stress >= 70 ? 'text-[#cf6863]' : 'text-[#e6dec8]'
                    }`}
                  >
                    {companion.stress}/100
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-[#241f27] overflow-hidden">
                    <div
                      className="h-full bg-[#cf6863] origin-left transition-transform duration-200"
                      style={{
                        transform: `scaleX(${Math.max(0, Math.min(1, companion.stress / 100))})`,
                      }}
                    />
                  </div>
                </div>

                <div className="p-3 rounded bg-[#100e13] border border-[#262129]">
                  <div className="text-[#8e8475]">行会信任</div>
                  <div className="mt-1 text-sm font-semibold text-[#c89b54]">
                    {companion.trust}/100
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-[#241f27] overflow-hidden">
                    <div
                      className="h-full bg-[#c89b54] origin-left transition-transform duration-200"
                      style={{
                        transform: `scaleX(${Math.max(0, Math.min(1, companion.trust / 100))})`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {(companion.maxSpellSlots > 0 ||
                companion.maxAmmo > 0 ||
                companion.injuries.length > 0 ||
                companion.quirks.length > 0) && (
                <div className="space-y-1.5 text-xs">
                  {companion.maxSpellSlots > 0 && (
                    <div className="font-data text-[#8ab2d4] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        1 环法术位：{companion.spellSlots}/{companion.maxSpellSlots}（另掌握 0 环戏法）
                      </span>
                    </div>
                  )}
                  {companion.maxAmmo > 0 && (
                    <div className="font-data text-[#c89b54]">
                      弩矢存量：{companion.ammo}/{companion.maxAmmo}
                    </div>
                  )}
                  {companion.injuries.length > 0 && (
                    <div className="text-[#cf6863] flex items-center gap-1.5">
                      <HeartPulse className="w-3.5 h-3.5 shrink-0" />
                      <span>伤势：{companion.injuries.join(' / ')}</span>
                    </div>
                  )}
                  {companion.quirks.length > 0 && (
                    <div className="text-[#d69a5c] flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>怪癖：{companion.quirks.join(' / ')}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Quick Field Care */}
              <div className="space-y-2 pt-2 border-t border-[#262129]">
                <div className="text-xs font-semibold text-[#d7ccb8]">快速照料（0 Token）</div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={bandageQty <= 0 || companion.hp >= companion.maxHp}
                    onClick={() => onUseItem('bandage')}
                    className="py-1.5 px-3 rounded border border-[#493e32] bg-[#221d18] hover:border-[#c89b54] disabled:opacity-40 text-xs text-[#f0e7d5] cursor-pointer whitespace-nowrap"
                  >
                    包扎绷带（×{bandageQty}）
                  </button>
                  <button
                    type="button"
                    disabled={herbQty <= 0}
                    onClick={() => onUseItem('herb_poultice')}
                    className="py-1.5 px-3 rounded border border-[#493e32] bg-[#221d18] hover:border-[#c89b54] disabled:opacity-40 text-xs text-[#f0e7d5] cursor-pointer whitespace-nowrap"
                  >
                    敷苦艾膏（×{herbQty}）
                  </button>
                  {companion.maxSpellSlots > 0 && (
                    <button
                      type="button"
                      disabled={
                        incenseQty <= 0 || companion.spellSlots >= companion.maxSpellSlots
                      }
                      onClick={() => onUseItem('incense')}
                      className="py-1.5 px-3 rounded border border-[#455c78] bg-[#17212e] hover:border-[#8ab2d4] disabled:opacity-40 text-xs text-[#d7e6f5] cursor-pointer whitespace-nowrap"
                    >
                      点祈祷熏香（×{incenseQty}）
                    </button>
                  )}
                  {companion.id === 'kael' && (
                    <button
                      type="button"
                      disabled={boltsQty <= 0 || companion.ammo >= companion.maxAmmo}
                      onClick={() => onUseItem('silver_bolts')}
                      className="py-1.5 px-3 rounded border border-[#4a6350] bg-[#162119] hover:border-[#7db388] disabled:opacity-40 text-xs text-[#d6ebd9] cursor-pointer whitespace-nowrap"
                    >
                      补镀银弩矢（×{boltsQty}）
                    </button>
                  )}
                </div>
              </div>

              {/* Assignment */}
              <div className="space-y-2 pt-2 border-t border-[#262129]">
                <div className="text-xs font-semibold text-[#d7ccb8]">排班分工</div>
                <div className="grid grid-cols-5 gap-1.5">
                  {ASSIGNMENTS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      title={a.desc}
                      onClick={() => onAssign(a.id)}
                      className={`py-2 px-1 rounded text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                        companion.assignment === a.id
                          ? 'bg-[#c89b54]/20 border-[#c89b54] text-[#f4ecda]'
                          : 'bg-[#100e13] border-[#2c272f] text-[#8e8475] hover:text-[#e6dec8]'
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* 3-Tier Secrets */}
          <div className="space-y-2 pt-2 border-t border-[#262129]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#d7ccb8]">人物秘密档案</span>
              <span className="font-data text-[#c89b54]">
                已解锁 {companion.secretTier}/3
              </span>
            </div>
            <div className="space-y-2">
              {companion.secrets.map((sec) => {
                const unlocked = sec.tier <= companion.secretTier;
                return (
                  <div
                    key={sec.tier}
                    className={`p-3 rounded border text-xs ${
                      unlocked
                        ? 'bg-[#18151b] border-[#3d342c] text-[#e6dec8]'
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
                          第 {sec.tier} 阶 · {unlocked ? sec.title : '未揭露往事'}
                        </span>
                      </span>
                      {!unlocked && (
                        <span className="font-data text-[11px]">
                          第 {sec.minDay} 天 · 信任 ≥ {sec.minTrust}
                          {day >= sec.minDay && companion.trust >= sec.minTrust
                            ? '（即将触发）'
                            : ''}
                        </span>
                      )}
                    </div>
                    {unlocked && (
                      <p className="mt-1.5 text-[#cfc5b0] leading-relaxed">{sec.text}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        {!deadOrGone && isPresent && (
          <div className="p-4 border-t border-[#2a252d] bg-[#110f14] flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-4 rounded border border-[#342d37] text-xs text-[#b8ae9c] hover:text-[#f4ecda] cursor-pointer"
            >
              关闭
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onFocusChat();
              }}
              className="py-2 px-4 rounded bg-[#c89b54] hover:bg-[#d8ab62] text-[#110f12] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>当面试探 / 私聊</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
