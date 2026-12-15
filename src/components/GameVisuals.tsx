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
      className={`${sizeClass} rounded-md overflow-hidden border shrink-0 bg-[#170f12] ${
        isBoss
          ? 'border-[#c85a54] shadow-[0_0_16px_rgba(200,90,84,0.22)]'
          : 'border-[#6b463d]'
      }`}
    >
      <img
        src={src}
        alt={name || templateId}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-center"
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
      onError={() => setFailed(true)}
      className={`${className} rounded-md object-cover border border-[#3b343c] shrink-0 ${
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
