import { memo } from 'react';
import { ChronicleEntry } from '../engine/types';
import { CompanionPortrait, DieFaceSvg } from './GameVisuals';
import { EngravedDivider } from './OrnamentFrames';
import { AlertTriangle, BookOpen, Compass, Flame, Receipt } from 'lucide-react';

const OUTCOME_META: Record<
  'CRITICAL' | 'SUCCESS' | 'COSTLY' | 'FAILURE',
  { label: string; colorClass: string; borderClass: string }
> = {
  CRITICAL: {
    label: '大成功',
    colorClass: 'text-[#f0cb7f]',
    borderClass: 'border-[#d6a95e]/70 bg-[#241e16]',
  },
  SUCCESS: {
    label: '成功',
    colorClass: 'text-[#8bc897]',
    borderClass: 'border-[#4a7054] bg-[#17211a]',
  },
  COSTLY: {
    label: '代价成功',
    colorClass: 'text-[#e5b066]',
    borderClass: 'border-[#785c35] bg-[#211b15]',
  },
  FAILURE: {
    label: '失利',
    colorClass: 'text-[#e07670]',
    borderClass: 'border-[#7a3c40] bg-[#24171a]',
  },
};

const ChronicleItem = memo(function ChronicleItem({ entry }: { entry: ChronicleEntry }) {
  const timeStamp = `第 ${entry.day} 天 ${String(entry.hour).padStart(2, '0')}:00`;

  if (entry.kind === 'player') {
    return (
      <div className="chronicle-entry-opt animate-chronicle-enter flex justify-end">
        <div className="max-w-[85%] rounded-lg rounded-tr-sm border border-[#635036] bg-[#241e18] px-4 py-2.5 text-sm text-[#faf3e2] leading-relaxed shadow-sm">
          <div className="flex items-center justify-end gap-2 text-[10px] font-data text-[#c4b49a] mb-1">
            <span>团长令谕</span>
            <span>·</span>
            <span>{timeStamp}</span>
          </div>
          <p className="whitespace-pre-wrap">{entry.text}</p>
        </div>
      </div>
    );
  }

  if (entry.kind === 'speech') {
    return (
      <div className="chronicle-entry-opt animate-chronicle-enter rounded-lg border border-[#42394c] bg-[#1e1a26] px-4 py-3 flex items-start gap-3">
        {entry.speakerPortrait ? (
          <CompanionPortrait
            src={entry.speakerPortrait}
            name={entry.speakerName || '同伴'}
            className="w-10 h-10 mt-0.5"
          />
        ) : (
          <div className="w-10 h-10 rounded-md border border-[#4a4152] bg-[#241f2c] flex items-center justify-center text-xs font-display text-[#e0b86b] shrink-0">
            {(entry.speakerName || '?').slice(0, 1)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-[#faf3e2] truncate">
                {entry.speakerName || '同行者'}
              </span>
              {entry.tone && (
                <span className="text-[11px] text-[#e0b86b] truncate">· {entry.tone}</span>
              )}
            </div>
            <span className="font-data text-[10px] text-[#a89d8b] shrink-0">{timeStamp}</span>
          </div>
          <p className="mt-1.5 font-chronicle text-sm text-[#efe7d6] leading-relaxed whitespace-pre-wrap">
            “{entry.text}”
          </p>
        </div>
      </div>
    );
  }

  if (entry.kind === 'dice_check' && entry.roll) {
    const roll = entry.roll;
    const meta = OUTCOME_META[roll.outcome];
    return (
      <div
        className={`chronicle-entry-opt animate-chronicle-enter rounded-lg border px-4 py-3 space-y-2 ${meta.borderClass}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <DieFaceSvg value={roll.dice[0]} accent={roll.outcome === 'CRITICAL'} animate />
              <DieFaceSvg value={roll.dice[1]} accent={roll.outcome === 'CRITICAL'} animate />
              {typeof roll.droppedDie === 'number' && (
                <DieFaceSvg value={roll.droppedDie} dimmed />
              )}
            </div>
            <div className="text-xs">
              <span className="font-semibold text-[#faf3e2]">{roll.statLabel}检定</span>
              <span className="ml-2 font-data text-[#dfd5be]">
                ({roll.dice[0]}+{roll.dice[1]}
                {roll.modifier >= 0 ? `+${roll.modifier}` : roll.modifier} = {roll.total} / 难度{' '}
                {roll.dc})
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-data">
            <span className={`font-semibold ${meta.colorClass}`}>{meta.label}</span>
            <span className="text-[#a89d8b] text-[10px]">{timeStamp}</span>
          </div>
        </div>
        {roll.consumedItemName && (
          <div className="text-[11px] font-data text-[#e0b86b]">
            战术加成物品消耗：{roll.consumedItemName}
          </div>
        )}
        {entry.text && (
          <p className="text-xs text-[#e6dec8] leading-relaxed whitespace-pre-wrap">{entry.text}</p>
        )}
      </div>
    );
  }

  if (entry.kind === 'rejection') {
    return (
      <div className="chronicle-entry-opt animate-chronicle-enter rounded-lg border border-[#8c454a] bg-[#28161a] px-4 py-3 flex items-start gap-2.5 text-xs text-[#f6d3d0]">
        <AlertTriangle className="w-4 h-4 text-[#eb837d] shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2 font-data text-[11px] text-[#eb837d]">
            <span>规则裁判驳回</span>
            <span>{timeStamp}</span>
          </div>
          <p className="leading-relaxed whitespace-pre-wrap">{entry.text}</p>
        </div>
      </div>
    );
  }

  if (entry.kind === 'camp_drift') {
    return (
      <div className="chronicle-entry-opt animate-chronicle-enter rounded-lg border border-[#614f38] bg-[#211b17] px-4 py-3 flex items-start gap-2.5 text-xs text-[#f0e7d5]">
        <Flame className="w-4 h-4 text-[#e3a867] shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2 font-data text-[11px] text-[#e0b86b]">
            <span>营地暗流与过夜演化</span>
            <span>{timeStamp}</span>
          </div>
          <p className="leading-relaxed whitespace-pre-wrap text-[#e6dec8]">{entry.text}</p>
        </div>
      </div>
    );
  }

  if (entry.kind === 'system_receipt') {
    return (
      <div className="chronicle-entry-opt animate-chronicle-enter rounded-md border border-[#3a3242] bg-[#1a1722] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#cfc5b0]">
        <Receipt className="w-3.5 h-3.5 text-[#e0b86b] shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1 flex flex-wrap items-baseline justify-between gap-2">
          <span className="leading-relaxed whitespace-pre-wrap text-[#e3dac6]">{entry.text}</span>
          <span className="font-data text-[10px] text-[#a39887] shrink-0">{timeStamp}</span>
        </div>
      </div>
    );
  }

  // Default: 'narration'
  return (
    <article className="chronicle-entry-opt animate-chronicle-enter rounded-lg border border-[#3d3447] bg-[#1d1925] px-4 py-3.5 space-y-2 shadow-sm">
      <div className="flex items-center justify-between text-[11px] font-data text-[#b5aa98]">
        <span className="flex items-center gap-1.5 text-[#e0b86b]">
          <BookOpen className="w-3.5 h-3.5" />
          <span>走廊纪事</span>
        </span>
        <span>{timeStamp}</span>
      </div>
      <p className="font-chronicle text-[15px] text-[#f5eddb] leading-relaxed whitespace-pre-wrap">
        {entry.text}
      </p>
    </article>
  );
});

export function ChronicleStream({
  entries,
  isSending,
}: {
  entries: ChronicleEntry[];
  isSending: boolean;
}) {
  if (entries.length === 0 && !isSending) {
    return (
      <div className="py-12 text-center space-y-2 text-xs text-[#afa492]">
        <Compass className="w-6 h-6 mx-auto text-[#9e8253]" />
        <p>当前筛选条件下暂无编年史记录。</p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {entries.map((entry, idx) => {
        const prev = entries[idx - 1];
        const showDayBreak = prev && prev.day !== entry.day;
        return (
          <div key={entry.id} className="space-y-3.5">
            {showDayBreak && <EngravedDivider label={`第 ${entry.day} 天 · 新的晨昏`} />}
            <ChronicleItem entry={entry} />
          </div>
        );
      })}

      {isSending && (
        <div className="rounded-lg border border-[#61503b] bg-[#1e1a26] px-4 py-3 flex items-center gap-3 text-xs text-[#e0b86b]">
          <Compass className="w-4 h-4 animate-spin shrink-0" />
          <span>灰轮书记官正在记录行动后果与同伴回应……</span>
        </div>
      )}
    </div>
  );
}
