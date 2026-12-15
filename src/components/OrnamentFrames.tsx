import { FactionId, OriginPreset } from '../engine/types';

/**
 * Etched brass corner filigree for editorial dark-fantasy frames.
 * Pure decorative hairline ornament with pointer-events-none.
 */
export function BrassCornerFiligree({ tone = 'brass' }: { tone?: 'brass' | 'crimson' }) {
  const stroke = tone === 'crimson' ? '#b8544f' : '#c89b54';
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Top Left */}
      <svg className="absolute top-1.5 left-1.5 w-3.5 h-3.5 opacity-60" viewBox="0 0 16 16">
        <path d="M1 12 L1 1 L12 1" fill="none" stroke={stroke} strokeWidth="1.1" />
        <rect x="2.5" y="2.5" width="2" height="2" fill={stroke} opacity="0.7" />
      </svg>
      {/* Top Right */}
      <svg className="absolute top-1.5 right-1.5 w-3.5 h-3.5 opacity-60" viewBox="0 0 16 16">
        <path d="M4 1 L15 1 L15 12" fill="none" stroke={stroke} strokeWidth="1.1" />
        <rect x="11.5" y="2.5" width="2" height="2" fill={stroke} opacity="0.7" />
      </svg>
      {/* Bottom Left */}
      <svg className="absolute bottom-1.5 left-1.5 w-3.5 h-3.5 opacity-60" viewBox="0 0 16 16">
        <path d="M1 4 L1 15 L12 15" fill="none" stroke={stroke} strokeWidth="1.1" />
      </svg>
      {/* Bottom Right */}
      <svg className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 opacity-60" viewBox="0 0 16 16">
        <path d="M4 15 L15 15 L15 4" fill="none" stroke={stroke} strokeWidth="1.1" />
      </svg>
    </div>
  );
}

/**
 * Engraved editorial diamond divider between major chronicle or setup bands.
 */
export function EngravedDivider({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 select-none" aria-hidden={!label}>
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[#4b3e2e] to-[#7a6342]" />
      {label ? (
        <span className="text-[11px] font-display tracking-widest text-[#c89b54] whitespace-nowrap">
          {label}
        </span>
      ) : (
        <svg viewBox="0 0 14 14" className="w-3 h-3 shrink-0 opacity-75">
          <path d="M7 1 L13 7 L7 13 L1 7 Z" fill="none" stroke="#c89b54" strokeWidth="1.2" />
          <circle cx="7" cy="7" r="1.6" fill="#c89b54" />
        </svg>
      )}
      <div className="flex-1 h-px bg-gradient-to-l from-transparent via-[#4b3e2e] to-[#7a6342]" />
    </div>
  );
}

/**
 * Engraved medallion crests for the 3 Guild Origins on TitleOriginScreen.
 */
export function OriginCrestSvg({ originId }: { originId: OriginPreset['id'] }) {
  return (
    <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#121015" stroke="#5e4b30" strokeWidth="1.2" />
      <circle cx="20" cy="20" r="15" fill="none" stroke="#c89b54" strokeWidth="0.6" opacity="0.45" />
      {originId === 'liquidator' && (
        <>
          <path d="M12 24 L28 24 M20 10 L20 28" stroke="#c89b54" strokeWidth="1.4" />
          <path d="M12 16 L20 12 L28 16" fill="none" stroke="#e6dec8" strokeWidth="1.2" />
          <circle cx="12" cy="20" r="2.2" fill="#8f7854" />
          <circle cx="28" cy="20" r="2.2" fill="#8f7854" />
        </>
      )}
      {originId === 'quartermaster' && (
        <>
          <circle cx="20" cy="20" r="7.5" fill="none" stroke="#c89b54" strokeWidth="1.5" />
          <circle cx="20" cy="20" r="2.2" fill="#e6dec8" />
          <path d="M20 12.5 L20 27.5 M12.5 20 L27.5 20 M14.7 14.7 L25.3 25.3 M25.3 14.7 L14.7 25.3" stroke="#9e7f4c" strokeWidth="1.1" />
        </>
      )}
      {originId === 'apostate' && (
        <>
          <path d="M20 9 L28 20 L20 31 L12 20 Z" fill="none" stroke="#8ab2d4" strokeWidth="1.3" />
          <circle cx="20" cy="20" r="3" fill="#c89b54" />
          <path d="M10 12 L30 28" stroke="#cf5c57" strokeWidth="1.3" />
        </>
      )}
    </svg>
  );
}

/**
 * Engraved faction sigil for the Four Frontier Factions.
 */
export function FactionSigilSvg({ factionId }: { factionId: FactionId }) {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="3" fill="#141217" stroke="#362f38" strokeWidth="1" />
      {factionId === 'iron_crown' && (
        <path d="M6 16 L8 9 L12 13 L16 9 L18 16 Z" fill="none" stroke="#cf6863" strokeWidth="1.4" />
      )}
      {factionId === 'silver_guild' && (
        <path d="M12 6 L17 12 L12 18 L7 12 Z" fill="none" stroke="#e6c27a" strokeWidth="1.4" />
      )}
      {factionId === 'ashen_see' && (
        <path d="M12 5 L12 19 M8 10 L16 10" stroke="#8ab2d4" strokeWidth="1.5" />
      )}
      {factionId === 'night_crows' && (
        <path d="M6 15 Q12 7 18 15 L12 12 Z" fill="#9b9181" stroke="#dcd2bd" strokeWidth="0.9" />
      )}
    </svg>
  );
}
