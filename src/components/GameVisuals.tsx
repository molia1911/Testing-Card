import { useState } from 'react';

const PIP_COORDS: Record<number, Array<[number, number]>> = {
  1: [[12, 12]],
  2: [
    [7, 7],
    [17, 17],
  ],
  3: [
    [7, 7],
    [12, 12],
    [17, 17],
  ],
  4: [
    [7, 7],
    [17, 7],
    [7, 17],
    [17, 17],
  ],
  5: [
    [7, 7],
    [17, 7],
    [12, 12],
    [7, 17],
    [17, 17],
  ],
  6: [
    [7, 6.5],
    [17, 6.5],
    [7, 12],
    [17, 12],
    [7, 17.5],
    [17, 17.5],
  ],
};

export function DieFaceSvg({
  value,
  dimmed = false,
  accent = false,
  animate = false,
}: {
  value: number;
  dimmed?: boolean;
  accent?: boolean;
  animate?: boolean;
}) {
  const pips = PIP_COORDS[Math.max(1, Math.min(6, value))] || PIP_COORDS[1];
  return (
    <svg
      viewBox="0 0 24 24"
      className={`w-6 h-6 shrink-0 ${dimmed ? 'opacity-35' : ''} ${
        animate ? 'animate-die-tumble' : ''
      }`}
      aria-label={`骰面 ${value}`}
    >
      <rect
        x="1.5"
        y="1.5"
        width="21"
        height="21"
        rx="4"
        fill={dimmed ? '#19161b' : '#231e18'}
        stroke={dimmed ? '#4b434f' : accent ? '#e6c27a' : '#9c7840'}
        strokeWidth="1.2"
      />
      {pips.map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r={value === 1 ? 2.2 : 1.75}
          fill={dimmed ? '#7a7064' : value === 1 ? '#cf6863' : '#f4ecda'}
        />
      ))}
    </svg>
  );
}

export function EnemyEmblemSvg({
  templateId,
  isBoss = false,
}: {
  templateId: string;
  isBoss?: boolean;
}) {
  return (
    <div
      className={`w-11 h-11 rounded-md border flex items-center justify-center shrink-0 ${
        isBoss ? 'bg-[#2a1216] border-[#c85a54]' : 'bg-[#231417] border-[#663438]'
      }`}
    >
      <svg viewBox="0 0 36 36" className="w-8 h-8" aria-hidden="true">
        {templateId === 'goblin_pack' && (
          <>
            <path d="M7 22 L13 13 L18 16 L23 13 L29 22 L18 28 Z" fill="#46573b" stroke="#8fa679" strokeWidth="1.2" />
            <circle cx="14" cy="19" r="1.5" fill="#e6c27a" />
            <circle cx="22" cy="19" r="1.5" fill="#e6c27a" />
            <line x1="6" y1="30" x2="30" y2="6" stroke="#b5a898" strokeWidth="1.4" />
          </>
        )}
        {templateId === 'mine_ghouls' && (
          <>
            <path d="M10 26 C10 12, 26 12, 26 26 L22 30 L14 30 Z" fill="#3a2f32" stroke="#c48f8b" strokeWidth="1.2" />
            <path d="M13 21 L16 25 M23 21 L20 25 M18 18 L18 27" stroke="#e07670" strokeWidth="1.5" />
          </>
        )}
        {templateId === 'chapel_wraiths' && (
          <>
            <path d="M18 6 C11 12, 10 23, 12 30 L18 26 L24 30 C26 23, 25 12, 18 6 Z" fill="#232c3b" stroke="#8ab2d4" strokeWidth="1.3" />
            <circle cx="15.5" cy="16" r="1.3" fill="#cfe7fa" />
            <circle cx="20.5" cy="16" r="1.3" fill="#cfe7fa" />
          </>
        )}
        {(templateId === 'corrupt_taxmen' || templateId === 'iron_warlord') && (
          <>
            <path d="M9 10 L27 10 L25 24 L18 30 L11 24 Z" fill="#2c2930" stroke={isBoss ? '#e6c27a' : '#9c93a3'} strokeWidth="1.4" />
            <path d="M12 16 L24 16 M18 11 L18 27" stroke="#cf6863" strokeWidth="1.4" />
          </>
        )}
        {templateId === 'mire_scavengers' && (
          <>
            <path d="M9 26 L18 9 L27 26 Z" fill="#2b2623" stroke="#b8986b" strokeWidth="1.3" />
            <line x1="8" y1="16" x2="28" y2="23" stroke="#e07670" strokeWidth="1.4" />
          </>
        )}
        {templateId === 'renegade_deserters' && (
          <>
            <path d="M10 28 L12 11 L18 8 L24 11 L26 28 Z" fill="#332325" stroke="#c89b54" strokeWidth="1.3" />
            <line x1="12" y1="17" x2="24" y2="17" stroke="#f0b9b6" strokeWidth="1.8" />
          </>
        )}
        {templateId === 'blood_altar_fiend' && (
          <>
            <circle cx="18" cy="18" r="11" fill="#361418" stroke="#e07670" strokeWidth="1.5" />
            <circle cx="14" cy="15" r="1.6" fill="#f5d08a" />
            <circle cx="22" cy="15" r="1.6" fill="#f5d08a" />
            <circle cx="18" cy="21" r="2.2" fill="#cf5c57" />
            <path d="M8 10 L13 13 M28 10 L23 13 M8 26 L13 23 M28 26 L23 23" stroke="#c89b54" strokeWidth="1.4" />
          </>
        )}
      </svg>
    </div>
  );
}

const ENEMY_PORTRAITS: Record<string, string> = {
  blood_altar_fiend: '/src/assets/images/enemy_blood_fiend_1797276323829.jpg',
  iron_warlord: '/src/assets/images/enemy_iron_warlord_1797276322031.jpg',
  chapel_wraiths: '/src/assets/images/enemy_chapel_wraith_1797276324557.jpg',
  mine_ghouls: '/src/assets/images/enemy_mine_ghoul_1797276324960.jpg',
};

export function EnemyArtPlate({
  templateId,
  name,
  isBoss = false,
  size = 'md',
}: {
  templateId: string;
  name?: string;
  isBoss?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [failed, setFailed] = useState(false);
  const src = ENEMY_PORTRAITS[templateId];

  if (!src || failed) {
    return <EnemyEmblemSvg templateId={templateId} isBoss={isBoss} />;
  }

  const sizeClass =
    size === 'lg' ? 'w-20 h-20' : size === 'sm' ? 'w-11 h-11' : 'w-14 h-14';

  return (
    <div
      className={`${sizeClass} rounded-md overflow-hidden border shrink-0 bg-[#1e1519] ${
        isBoss
          ? 'border-[#e06d67] shadow-[0_0_16px_rgba(224,109,103,0.3)]'
          : 'border-[#8a5d52]'
      }`}
    >
      <img
        src={src}
        alt={name || templateId}
        referrerPolicy="no-referrer"
        decoding="async"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-center brightness-[1.1] contrast-[1.05]"
      />
    </div>
  );
}

export function CompanionPortrait({
  src,
  name,
  className = 'w-12 h-12',
  grayscale = false,
}: {
  src: string;
  name: string;
  className?: string;
  grayscale?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (src === 'svg:seraphina' || (failed && name.includes('瑟拉'))) {
    return (
      <div
        className={`${className} rounded-md overflow-hidden border border-[#3b343c] bg-[#16131a] shrink-0 flex items-center justify-center ${
          grayscale ? 'grayscale' : ''
        }`}
        aria-label={name}
      >
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect width="48" height="48" fill="#17141c" />
          <circle cx="24" cy="20" r="14" fill="none" stroke="#c89b54" strokeWidth="1" opacity="0.5" />
          <path d="M12 44 C12 31, 36 31, 36 44 Z" fill="#2b2633" />
          <path d="M14 26 Q24 6 34 26 L36 42 L12 42 Z" fill="#211d28" stroke="#4d4459" strokeWidth="1" />
          <ellipse cx="24" cy="21" rx="6" ry="7.5" fill="#d9cbb5" />
          <path d="M18 19 Q24 14 30 19" fill="none" stroke="#1d1821" strokeWidth="1.8" />
          <path d="M24 29 L24 39 M20 33 L28 33" stroke="#c89b54" strokeWidth="1.5" />
        </svg>
      </div>
    );
  }

  if (src === 'svg:baron' || (failed && name.includes('巴隆'))) {
    return (
      <div
        className={`${className} rounded-md overflow-hidden border border-[#3b343c] bg-[#161414] shrink-0 flex items-center justify-center ${
          grayscale ? 'grayscale' : ''
        }`}
        aria-label={name}
      >
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect width="48" height="48" fill="#141315" />
          <path d="M10 44 C10 31, 38 31, 38 44 Z" fill="#292422" />
          <ellipse cx="24" cy="23" rx="6.5" ry="7.5" fill="#c8b79f" />
          <path d="M10 17 Q24 12 38 17 L31 11 L17 11 Z" fill="#221d1a" stroke="#6b5c49" strokeWidth="1" />
          <path d="M19 26 Q24 31 29 26" fill="none" stroke="#473c35" strokeWidth="2.5" />
          <line x1="37" y1="14" x2="37" y2="44" stroke="#8c7d68" strokeWidth="1.6" />
          <path d="M34 12 L40 12 L39 18 L35 18 Z" fill="#9a938b" />
        </svg>
      </div>
    );
  }

  if (failed) {
    return (
      <div
        className={`${className} rounded-md border border-[#3b343c] bg-[#1c1820] shrink-0 flex items-center justify-center text-xs font-display text-[#c89b54] ${
          grayscale ? 'grayscale' : ''
        }`}
        aria-label={name}
      >
        {name.slice(0, 1)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      decoding="async"
      onError={() => setFailed(true)}
      className={`${className} rounded-md object-cover border border-[#6c563a] brightness-[1.1] contrast-[1.05] shrink-0 shadow-sm ${
        grayscale ? 'grayscale' : ''
      }`}
    />
  );
}

export function CaravanSchematicSvg({
  hull,
  maxHull,
  wagonsLevel,
  forgeLevel,
  infirmaryLevel,
}: {
  hull: number;
  maxHull: number;
  wagonsLevel: number;
  forgeLevel: number;
  infirmaryLevel: number;
}) {
  const hullPct = Math.max(0, Math.min(100, Math.round((hull / maxHull) * 100)));
  const hullColor = hullPct <= 35 ? '#cf6863' : hullPct <= 65 ? '#c89b54' : '#7db388';

  return (
    <div className="rounded-lg border border-[#2a252c] bg-[#100e13] p-3">
      <div className="flex items-center justify-between text-[11px] text-[#a59b8b] mb-2">
        <span>三驾武装行会车队纵列</span>
        <span className="font-data" style={{ color: hullColor }}>
          总耐久 {hull}/{maxHull} ({hullPct}%)
        </span>
      </div>
      <svg viewBox="0 0 300 68" className="w-full h-16 block" aria-label="三驾灰轮大篷车编队示意图">
        <line x1="8" y1="56" x2="292" y2="56" stroke="#2d2730" strokeWidth="1.5" />
        <line x1="94" y1="45" x2="112" y2="45" stroke="#75644a" strokeWidth="1.5" strokeDasharray="2 1" />
        <line x1="192" y1="45" x2="210" y2="45" stroke="#75644a" strokeWidth="1.5" strokeDasharray="2 1" />

        <g transform="translate(18, 14)">
          <rect x="0" y="10" width="76" height="26" rx="2" fill="#1c181f" stroke="#4a403a" strokeWidth="1.2" />
          <path d="M6 10 L14 2 L62 2 L70 10" fill="#251d1a" stroke="#634836" strokeWidth="1" />
          {forgeLevel >= 2 && <circle cx="38" cy="22" r="5" fill="#d97441" opacity="0.75" />}
          <text x="38" y="26" textAnchor="middle" fill="#e6dec8" fontSize="8">
            铁匠炉 Lv.{forgeLevel}
          </text>
          <circle cx="16" cy="40" r="6.5" fill="#110f13" stroke={hullColor} strokeWidth="1.4" />
          <circle cx="60" cy="40" r="6.5" fill="#110f13" stroke={hullColor} strokeWidth="1.4" />
        </g>

        <g transform="translate(112, 12)">
          <path d="M2 28 L2 14 Q40 -2 78 14 L78 28 Z" fill="#1d1b22" stroke="#4a4252" strokeWidth="1.2" />
          <rect x="2" y="28" width="76" height="10" rx="1" fill="#17141a" stroke="#413946" strokeWidth="1" />
          <text x="40" y="24" textAnchor="middle" fill="#dcd2bd" fontSize="8">
            医疗篷 Lv.{infirmaryLevel}
          </text>
          <circle cx="18" cy="42" r="6.5" fill="#110f13" stroke={hullColor} strokeWidth="1.4" />
          <circle cx="62" cy="42" r="6.5" fill="#110f13" stroke={hullColor} strokeWidth="1.4" />
        </g>

        <g transform="translate(210, 8)">
          <rect x="0" y="8" width="78" height="32" rx="3" fill="#221d1a" stroke="#c89b54" strokeWidth="1.3" />
          <line x1="0" y1="20" x2="78" y2="20" stroke="#5e4b30" strokeWidth="1" />
          <text x="39" y="30" textAnchor="middle" fill="#f4ecda" fontSize="8.5" fontWeight="600">
            主帅厢车 Lv.{wagonsLevel}
          </text>
          <circle cx="16" cy="44" r="7" fill="#110f13" stroke="#c89b54" strokeWidth="1.6" />
          <circle cx="62" cy="44" r="7" fill="#110f13" stroke="#c89b54" strokeWidth="1.6" />
        </g>
      </svg>
    </div>
  );
}

const ITEM_PAINTED_ART: Record<string, string> = {
  fire_oil: '/src/assets/images/item_fire_oil_1797323207460.jpg',
  herb_poultice: '/src/assets/images/item_herb_poultice_1797323208940.jpg',
  scroll_fireball: '/src/assets/images/item_scroll_fireball_1797323208278.jpg',
  incense: '/src/assets/images/item_incense_1797323208243.jpg',
  ancient_relic: '/src/assets/images/item_ancient_relic_1797323208668.jpg',
};

function ItemFallbackSvg({ itemId }: { itemId: string }) {
  return (
    <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
      <defs>
        <radialGradient id={`bg_${itemId}`} cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#2c2420" />
          <stop offset="100%" stopColor="#121014" />
        </radialGradient>
        <linearGradient id={`metal_${itemId}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ead29a" />
          <stop offset="55%" stopColor="#b08443" />
          <stop offset="100%" stopColor="#5c4220" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" fill={`url(#bg_${itemId})`} />

      {itemId === 'torch' && (
        <>
          <path d="M19 6 C14 11, 16 17, 20 18 C24 17, 26 11, 21 6 C22 10, 20 12, 19 6 Z" fill="#eb8a3e" />
          <path d="M19.5 10 C17.5 13, 18.5 16.5, 20 17.2 C21.5 16.5, 22.5 13, 20.5 10 Z" fill="#f7d883" />
          <rect x="17" y="17" width="6" height="4" rx="1" fill="#4f3524" stroke="#a67c46" strokeWidth="0.9" />
          <path d="M18.2 21 L21.8 21 L20.8 34 L19.2 34 Z" fill="#5e402c" stroke="#302016" strokeWidth="0.8" />
        </>
      )}

      {itemId === 'bandage' && (
        <>
          <ellipse cx="20" cy="21" rx="10" ry="7" fill="#cfc3ab" stroke="#7d715c" strokeWidth="1" />
          <ellipse cx="20" cy="18" rx="9.5" ry="5.2" fill="#e6dcc6" stroke="#998b73" strokeWidth="0.9" />
          <ellipse cx="20" cy="18" rx="3.4" ry="1.8" fill="#53493e" />
          <path d="M26 22 L33 27 L30 30 L21 25 Z" fill="#d9ceb8" stroke="#857864" strokeWidth="0.8" />
          <path d="M17 22 L23 22 M20 19.5 L20 24.5" stroke="#a83b38" strokeWidth="1.5" />
        </>
      )}

      {itemId === 'smoke_powder' && (
        <>
          <path d="M13 18 C10 24, 11 32, 20 32 C29 32, 30 24, 27 18 L23 13 L17 13 Z" fill="#4f4857" stroke="#9d92a8" strokeWidth="1" />
          <path d="M15 13 L25 13 L23 10 L17 10 Z" fill="#706678" />
          <line x1="16" y1="15.5" x2="24" y2="15.5" stroke="#c89b54" strokeWidth="1.4" />
          <circle cx="14" cy="10" r="2.2" fill="#b7b1bf" opacity="0.45" />
          <circle cx="27" cy="9" r="1.8" fill="#b7b1bf" opacity="0.35" />
        </>
      )}

      {itemId === 'silver_bolts' && (
        <>
          <line x1="11" y1="29" x2="27" y2="11" stroke="#b5bec7" strokeWidth="1.8" />
          <polygon points="29,9 23.5,11 27,14.5" fill="#e3ecf5" />
          <line x1="14" y1="31" x2="30" y2="13" stroke="#9ea8b3" strokeWidth="1.6" />
          <polygon points="32,11 26.5,13 30,16.5" fill="#d6e2ed" />
          <path d="M10 26 L13 29 L11 32 L8 29 Z" fill="#8c3b38" />
          <path d="M13 28 L16 31 L14 34 L11 31 Z" fill="#a84844" />
        </>
      )}

      {itemId === 'repair_kit' && (
        <>
          <rect x="8" y="15" width="24" height="15" rx="2" fill="#4a3425" stroke={`url(#metal_${itemId})`} strokeWidth="1.2" />
          <path d="M15 15 L15 11.5 L25 11.5 L25 15" fill="none" stroke={`url(#metal_${itemId})`} strokeWidth="1.4" />
          <line x1="8" y1="21" x2="32" y2="21" stroke="#c89b54" strokeWidth="1" opacity="0.7" />
          <rect x="18" y="19" width="4" height="5" rx="0.6" fill="#e6c27a" />
        </>
      )}

      {itemId === 'iron_scrap' && (
        <>
          <polygon points="9,24 14,15 26,15 31,24 27,29 13,29" fill="#4b525c" stroke="#8e9aa8" strokeWidth="1" />
          <polygon points="14,15 26,15 24,20 16,20" fill="#77828f" />
          <polygon points="12,18 19,11 29,12 24,18" fill="#5e6773" stroke="#a6b2bf" strokeWidth="0.9" />
        </>
      )}

      {itemId === 'ashen_salt' && (
        <>
          <polygon points="15,28 19,11 23,12 21,28" fill="#9da3b5" stroke="#dce2f0" strokeWidth="0.9" />
          <polygon points="21,29 25,15 29,18 25,29" fill="#787d91" stroke="#c4cae0" strokeWidth="0.8" />
          <polygon points="11,29 13,18 17,20 16,29" fill="#686e82" stroke="#b8bfd6" strokeWidth="0.8" />
          <circle cx="20" cy="10" r="1.4" fill="#d98bf0" opacity="0.7" />
        </>
      )}

      {itemId === 'rations' && (
        <>
          <ellipse cx="20" cy="24" rx="11" ry="6.5" fill="#9c6c39" stroke="#d4a366" strokeWidth="1" />
          <path d="M11 22 C13 15, 27 15, 29 22 Z" fill="#b88449" />
          <path d="M15 17 L18 21 M20 16 L22 20 M24 17 L25 21" stroke="#6b4420" strokeWidth="1.2" />
          <path d="M12 28 L28 28" stroke="#52351a" strokeWidth="1.4" />
        </>
      )}

      {itemId === 'fuel' && (
        <>
          <path d="M13 12 L27 12 L29 29 L11 29 Z" fill="#3a291f" stroke={`url(#metal_${itemId})`} strokeWidth="1.1" />
          <line x1="12" y1="18" x2="28" y2="18" stroke="#b08443" strokeWidth="1.2" />
          <line x1="11.5" y1="24" x2="28.5" y2="24" stroke="#b08443" strokeWidth="1.2" />
          <circle cx="20" cy="21" r="2.2" fill="#d97736" />
        </>
      )}

      {![
        'torch',
        'bandage',
        'smoke_powder',
        'silver_bolts',
        'repair_kit',
        'iron_scrap',
        'ashen_salt',
        'rations',
        'fuel',
      ].includes(itemId) && (
        <>
          <circle cx="20" cy="20" r="9" fill="#2c2420" stroke={`url(#metal_${itemId})`} strokeWidth="1.4" />
          <polygon points="20,13 25,20 20,27 15,20" fill="#c89b54" />
        </>
      )}
    </svg>
  );
}

export function ItemArtPlate({
  itemId,
  name,
  size = 'md',
  category,
}: {
  itemId: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  category?: 'supply' | 'medical' | 'tactical' | 'trade';
}) {
  const [failed, setFailed] = useState(false);
  const src = ITEM_PAINTED_ART[itemId];

  const sizeClass =
    size === 'xs'
      ? 'w-5 h-5 rounded'
      : size === 'sm'
      ? 'w-8 h-8 rounded'
      : size === 'lg'
      ? 'w-14 h-14 rounded-md'
      : 'w-10 h-10 rounded-md';

  const ringClass =
    category === 'tactical'
      ? 'border-[#966146]'
      : category === 'medical'
      ? 'border-[#508261]'
      : category === 'trade'
      ? 'border-[#947746]'
      : 'border-[#554a5b]';

  return (
    <div
      className={`${sizeClass} overflow-hidden border ${ringClass} bg-[#1b1721] shrink-0 flex items-center justify-center shadow-inner`}
      title={name}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={name || itemId}
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover object-center brightness-[1.12] contrast-[1.06]"
        />
      ) : (
        <ItemFallbackSvg itemId={itemId} />
      )}
    </div>
  );
}

type GaugeTone = 'emerald' | 'crimson' | 'brass' | 'azure';

const GAUGE_COLORS: Record<GaugeTone, { fill: string; text: string }> = {
  emerald: { fill: '#7db388', text: '#8ec99a' },
  crimson: { fill: '#cf5c57', text: '#e57b76' },
  brass: { fill: '#c89b54', text: '#e6c27a' },
  azure: { fill: '#6e9ec7', text: '#8ab8de' },
};

export function StatGaugeBar({
  label,
  value,
  max,
  segments = 4,
  tone = 'brass',
  statusText,
  compact = false,
}: {
  label: string;
  value: number;
  max: number;
  segments?: number;
  tone?: GaugeTone;
  statusText?: string;
  compact?: boolean;
}) {
  const safeMax = Math.max(1, max);
  const ratio = Math.max(0, Math.min(1, value / safeMax));
  const palette = GAUGE_COLORS[tone];

  return (
    <div className={compact ? 'space-y-1' : 'space-y-1.5'}>
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="text-[#bfb4a2] truncate">{label}</span>
        <span className="font-data whitespace-nowrap" style={{ color: palette.text }}>
          {value}/{max}
          {statusText ? ` · ${statusText}` : ''}
        </span>
      </div>
      <div className="relative h-2 rounded-sm bg-[#292331] border border-[#42394a] overflow-hidden">
        <div
          className="h-full origin-left transition-transform duration-200"
          style={{
            backgroundColor: palette.fill,
            transform: `scaleX(${ratio})`,
          }}
        />
        {segments > 1 && (
          <div className="absolute inset-0 flex pointer-events-none">
            {Array.from({ length: segments }).map((_, i) => (
              <div
                key={i}
                className={`flex-1 ${i < segments - 1 ? 'border-r border-[#14111a]/80' : ''}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function RadialVitalDial({
  value,
  max,
  label,
  sublabel,
  tone = 'brass',
  size = 64,
}: {
  value: number;
  max: number;
  label: string;
  sublabel?: string;
  tone?: GaugeTone;
  size?: number;
}) {
  const safeMax = Math.max(1, max);
  const ratio = Math.max(0, Math.min(1, value / safeMax));
  const palette = GAUGE_COLORS[tone];
  const r = 24;
  const c = 2 * Math.PI * r;
  const dashOffset = c * (1 - ratio);

  return (
    <div className="p-2.5 rounded-lg bg-[#1d1924] border border-[#3a3142] flex flex-col items-center text-center gap-1">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg viewBox="0 0 60 60" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle
            cx="30"
            cy="30"
            r={r}
            fill="none"
            stroke="#2f2838"
            strokeWidth="4.5"
          />
          <circle
            cx="30"
            cy="30"
            r={r}
            fill="none"
            stroke={palette.fill}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-data text-xs font-semibold text-[#f8f1e0] leading-none">
            {value}
          </span>
          <span className="font-data text-[9px] text-[#afa492] leading-none mt-0.5">/{max}</span>
        </div>
      </div>
      <div className="text-[11px] font-medium text-[#e6dcc8] leading-tight">{label}</div>
      {sublabel && (
        <div className="text-[10px] font-data leading-tight" style={{ color: palette.text }}>
          {sublabel}
        </div>
      )}
    </div>
  );
}

export function AttributePipSeal({
  label,
  value,
  max = 5,
}: {
  label: string;
  value: number;
  max?: number;
}) {
  const clamped = Math.max(0, Math.min(max, value));
  return (
    <div className="p-2 rounded bg-[#1a1622] border border-[#393042] flex items-center justify-between gap-2">
      <span className="text-[11px] text-[#cfc5b0]">{label}</span>
      <div className="flex items-center gap-1.5">
        <span className="flex items-center gap-0.5" aria-hidden="true">
          {Array.from({ length: max }).map((_, idx) => (
            <span
              key={idx}
              className={`inline-block w-2 h-2 rotate-45 border ${
                idx < clamped
                  ? 'bg-[#e0b464] border-[#f6d992]'
                  : 'bg-[#26202e] border-[#4b4156]'
              }`}
            />
          ))}
        </span>
        <span className="font-data text-xs font-semibold text-[#f0cb7f]">+{value}</span>
      </div>
    </div>
  );
}
