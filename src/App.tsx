import { ChangeEvent, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  AssignmentType,
  GameState,
  OriginPreset,
  PerkId,
  RelicId,
  StatKey,
} from './engine/types';
import { RELIC_CATALOG } from './engine/world';
import {
  acceptContractDeterministic,
  AiTurnPayload,
  applyAiTurnOutcome,
  buildWorldSnapshot,
  buySupplyDeterministic,
  craftSilverBoltsDeterministic,
  createInitialState,
  getActiveBondSynergies,
  getAliveCompanions,
  getNode,
  getPresentCompanions,
  getTravelHours,
  performCampCounselDeterministic,
  performCampFeastDeterministic,
  performDeterministicExplore,
  performSkirmishAction,
  recruitCompanionDeterministic,
  refreshMarketRumorsDeterministic,
  resolveDilemmaChoice,
  restAtCamp,
  sellTradeItemDeterministic,
  sendRavenDeterministic,
  setCompanionAssignmentDeterministic,
  shortRestDeterministic,
  toggleEquipRelicDeterministic,
  travelToNode,
  unlockPerkDeterministic,
  upgradeFacilityDeterministic,
  useItemDeterministic,
} from './engine/reducer';
import { TitleOriginScreen } from './components/TitleOriginScreen';
import { LeftPartyRail } from './components/LeftPartyRail';
import type { DrawerTab } from './components/TacticalDrawer';
import type { WagonFocus } from './components/CaravanDiorama25D';
import { CompanionPortrait, EnemyArtPlate, ItemArtPlate, StatGaugeBar } from './components/GameVisuals';
import { ChronicleStream } from './components/ChronicleStream';
import { StageAtmosphereCanvas } from './components/StageAtmosphereCanvas';
import { BrassCornerFiligree } from './components/OrnamentFrames';

const TacticalDrawer = lazy(() =>
  import('./components/TacticalDrawer').then((m) => ({ default: m.TacticalDrawer }))
);
const CompanionDossierModal = lazy(() =>
  import('./components/CompanionDossierModal').then((m) => ({
    default: m.CompanionDossierModal,
  }))
);
const CaravanDiorama25DModal = lazy(() =>
  import('./components/CaravanDiorama25D').then((m) => ({
    default: m.CaravanDiorama25DModal,
  }))
);
const WarTableMapModal = lazy(() =>
  import('./components/AtlasMap').then((m) => ({ default: m.WarTableMapModal }))
);
const GuildCodexModal = lazy(() =>
  import('./components/GuildCodexModal').then((m) => ({ default: m.GuildCodexModal }))
);
const CardExportModal = lazy(() =>
  import('./components/CardExportModal').then((m) => ({ default: m.CardExportModal }))
);
import { playTone, SfxKind } from './utils/sfx';
import {
  ArrowDown,
  BookOpen,
  Coffee,
  Compass,
  Download,
  FileArchive,
  Flame,
  Hammer,
  HeartHandshake,
  Layers,
  Map as MapIcon,
  PanelRight,
  RotateCcw,
  Scale,
  Send,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Target,
  Upload,
  Volume2,
  VolumeX,
  Wine,
} from 'lucide-react';

const STORAGE_KEY = 'ashen_caravan_save_v3';
const LEGACY_STORAGE_KEY = 'ashen_caravan_save_v2';

const SCENE_MODE_LABEL: Record<GameState['sceneMode'], string> = {
  camp: '篝火驻扎',
  town: '集镇交涉',
  explore: '荒野潜行',
  crisis: '遭遇危机',
};

function hydrateSavedState(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (parsed?.screen !== 'PLAYING' || !parsed.playerName) return null;
    const companions = Array.isArray(parsed.companions)
      ? parsed.companions.map((c) => {
          if (c.id === 'seraphina' && c.portrait === 'svg:seraphina') {
            return { ...c, portrait: '/src/assets/images/companion_seraphina_1797275190298.jpg' };
          }
          if (c.id === 'baron' && c.portrait === 'svg:baron') {
            return { ...c, portrait: '/src/assets/images/companion_baron_1797275192544.jpg' };
          }
          return c;
        })
      : [];
    const starterRelic: RelicId =
      parsed.originId === 'quartermaster'
        ? 'dwarf_anvil_core'
        : parsed.originId === 'apostate'
        ? 'saint_censer'
        : 'nightcrow_lantern';
    const unlockedRelics: RelicId[] = Array.isArray(parsed.unlockedRelics)
      ? parsed.unlockedRelics
      : [starterRelic];
    const equippedRelics: RelicId[] = Array.isArray(parsed.equippedRelics)
      ? parsed.equippedRelics
      : [starterRelic];
    return {
      ...(parsed as GameState),
      companions,
      chapterVictoryClaimed: Boolean(parsed.chapterVictoryClaimed),
      discoveredBestiary: Array.isArray(parsed.discoveredBestiary) ? parsed.discoveredBestiary : [],
      killsCount: typeof parsed.killsCount === 'number' ? parsed.killsCount : 0,
      lastCampActionDay: typeof parsed.lastCampActionDay === 'number' ? parsed.lastCampActionDay : 0,
      lastMarketRefreshDay:
        typeof parsed.lastMarketRefreshDay === 'number' ? parsed.lastMarketRefreshDay : 0,
      unlockedRelics,
      equippedRelics,
      campBuff: parsed.campBuff ?? 'none',
      lastCampOrderDay: typeof parsed.lastCampOrderDay === 'number' ? parsed.lastCampOrderDay : 0,
    };
  } catch {
    return null;
  }
}

export default function App() {
  const [state, setState] = useState<GameState | null>(() => {
    try {
      return (
        hydrateSavedState(localStorage.getItem(STORAGE_KEY)) ||
        hydrateSavedState(localStorage.getItem(LEGACY_STORAGE_KEY))
      );
    } catch {
      return null;
    }
  });

  const [hasSavedRun, setHasSavedRun] = useState<boolean>(() => {
    try {
      return Boolean(
        localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY)
      );
    } catch {
      return false;
    }
  });

  const [activeTab, setActiveTab] = useState<DrawerTab>('caravan');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [geminiReady, setGeminiReady] = useState<boolean | null>(null);
  const [chronicleFilter, setChronicleFilter] = useState<'all' | 'story' | 'ledger'>('all');
  const [inspectedCompanionId, setInspectedCompanionId] = useState<string | null>(null);
  const [hoverHint, setHoverHint] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [dioramaFocus, setDioramaFocus] = useState<WagonFocus | null>(null);
  const [warTableNodeId, setWarTableNodeId] = useState<string | null>(null);
  const [showCodexModal, setShowCodexModal] = useState(false);
  const [showCardExport, setShowCardExport] = useState(false);
  const [travelTransition, setTravelTransition] = useState<{
    fromName: string;
    toName: string;
    hours: number;
  } | null>(null);

  const chronicleScrollRef = useRef<HTMLDivElement | null>(null);
  const chronicleEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const importFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d: { geminiConfigured?: boolean }) => setGeminiReady(Boolean(d.geminiConfigured)))
      .catch(() => setGeminiReady(false));
  }, []);

  useEffect(() => {
    if (!confirmReset) return;
    const timer = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmReset]);

  useEffect(() => {
    if (!travelTransition) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setTravelTransition(null), reduced ? 400 : 1200);
    return () => window.clearTimeout(timer);
  }, [travelTransition]);

  useEffect(() => {
    if (state) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        setHasSavedRun(true);
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [state]);

  useEffect(() => {
    chronicleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShowScrollBottom(false);
  }, [state?.chronicle.length, state?.activeDilemma?.id, state?.activeEncounter?.round]);

  const handleChronicleScroll = () => {
    const el = chronicleScrollRef.current;
    if (!el) return;
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(dist > 140);
  };

  const scrollChronicleToBottom = () => {
    chronicleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShowScrollBottom(false);
  };

  const handleStartNew = (
    originId: OriginPreset['id'],
    playerName: string,
    bonusStat: StatKey
  ) => {
    playTone('coin', sfxEnabled);
    const fresh = createInitialState(originId, playerName, bonusStat);
    setState(fresh);
    setApiError(null);
  };

  const handleResumeSaved = () => {
    try {
      const loaded =
        hydrateSavedState(localStorage.getItem(STORAGE_KEY)) ||
        hydrateSavedState(localStorage.getItem(LEGACY_STORAGE_KEY));
      if (loaded) setState(loaded);
    } catch {
      // Ignore parse error
    }
  };

  const handleExportSnapshot = () => {
    if (!state) return;
    playTone('click', sfxEnabled);
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ashen-caravan-day${state.day}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSnapshot = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const loaded = hydrateSavedState(String(reader.result || ''));
      if (loaded) {
        playTone('coin', sfxEnabled);
        setState(loaded);
        setApiError(null);
      } else {
        setApiError('存档文件格式无效，无法载入。');
        playTone('warning', sfxEnabled);
      }
    };
    reader.readAsText(file);
  };

  const handleResetToTitle = () => {
    playTone('click', sfxEnabled);
    setConfirmReset(false);
    setInspectedCompanionId(null);
    setHoverHint(null);
    setState(null);
    setApiError(null);
  };

  const handleUseItemWithSfx = (itemId: string, targetId?: string) => {
    const tone: SfxKind =
      itemId === 'incense'
        ? 'spell'
        : itemId === 'bandage' || itemId === 'herb_poultice'
        ? 'heal'
        : 'coin';
    playTone(tone, sfxEnabled);
    setState((prev) => (prev ? useItemDeterministic(prev, itemId, targetId) : prev));
  };

  const handleTravelWithSfx = (nodeId: string, closeDrawer = false) => {
    playTone('travel', sfxEnabled);
    setHoverHint(null);
    if (state && nodeId !== state.nodeId) {
      const next = travelToNode(state, nodeId);
      if (next.nodeId !== state.nodeId) {
        const fromNode = getNode(state.nodeId);
        const toNode = getNode(next.nodeId);
        const hours = getTravelHours(state.nodeId, next.nodeId);
        setTravelTransition({
          fromName: fromNode.name,
          toName: toNode.name,
          hours,
        });
      }
      setState(next);
    } else {
      setState((prev) => (prev ? travelToNode(prev, nodeId) : prev));
    }
    if (closeDrawer) setMobileDrawerOpen(false);
  };

  const handleFocusCompanion = (name: string) => {
    playTone('click', sfxEnabled);
    setInputText((prev) => (prev.startsWith(`@${name}`) ? prev : `@${name} ${prev}`));
    setMobileDrawerOpen(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleSendNarrativeTurn = async (textOverride?: string) => {
    if (!state || isSending || state.activeDilemma) return;
    const text = (textOverride ?? inputText).trim();
    if (!text) return;

    setIsSending(true);
    setApiError(null);
    playTone('click', sfxEnabled);

    try {
      const worldSnapshot = buildWorldSnapshot(state);
      const response = await fetch('/api/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerInput: text, worldSnapshot }),
      });

      const data = (await response.json()) as AiTurnPayload & { error?: string };
      if (!response.ok) {
        setApiError(data.error || '叙事引擎请求失败。');
        playTone('warning', sfxEnabled);
        return;
      }

      if (data.rollRecord) {
        playTone('dice', sfxEnabled);
      } else if (data.verdict === 'REJECTED_GODMODE') {
        playTone('warning', sfxEnabled);
      } else if (data.truceResolved) {
        playTone('coin', sfxEnabled);
      }

      setState((prev) => (prev ? applyAiTurnOutcome(prev, text, data) : prev));
      if (!textOverride) setInputText('');
    } catch {
      setApiError('无法连接后端叙事服务，请稍后重试。');
      playTone('warning', sfxEnabled);
    } finally {
      setIsSending(false);
    }
  };

  const visibleChronicle = useMemo(() => {
    if (!state) return [];
    return state.chronicle.filter((entry) => {
      if (chronicleFilter === 'story') {
        return entry.kind === 'narration' || entry.kind === 'player' || entry.kind === 'speech';
      }
      if (chronicleFilter === 'ledger') {
        return (
          entry.kind === 'dice_check' ||
          entry.kind === 'system_receipt' ||
          entry.kind === 'camp_drift' ||
          entry.kind === 'rejection'
        );
      }
      return true;
    });
  }, [state?.chronicle, chronicleFilter]);

  if (!state) {
    return (
      <TitleOriginScreen
        hasSavedRun={hasSavedRun}
        onResumeSaved={handleResumeSaved}
        onStartNew={handleStartNew}
      />
    );
  }

  const node = getNode(state.nodeId);
  const presentCompanions = getPresentCompanions(state);
  const aliveCompanions = getAliveCompanions(state);
  const fireOilQty = state.inventory.find((i) => i.id === 'fire_oil')?.qty ?? 0;
  const smokeQty = state.inventory.find((i) => i.id === 'smoke_powder')?.qty ?? 0;
  const scrollQty = state.inventory.find((i) => i.id === 'scroll_fireball')?.qty ?? 0;

  const aldricPresent = presentCompanions.find((c) => c.id === 'aldric');
  const kaelPresent = presentCompanions.find((c) => c.id === 'kael' && c.ammo > 0);
  const miraPresent = presentCompanions.find((c) => c.id === 'mira');
  const baronPresent = presentCompanions.find((c) => c.id === 'baron');
  const anyCasterPresent = presentCompanions.find((c) => c.maxSpellSlots > 0);
  const readyCaster = presentCompanions.find((c) => c.spellSlots > 0);
  const vesperaReady = presentCompanions.find((c) => c.id === 'vespera' && c.spellSlots > 0);
  const combatSynergies = getActiveBondSynergies(state, 'combat');
  const hasShieldAlchemist =
    combatSynergies.some((s) => s.id === 'shield_and_alchemist') && Boolean(vesperaReady);
  const hasForgeSilver =
    combatSynergies.some((s) => s.id === 'forge_and_silver') && Boolean(kaelPresent);
  const hasVigilSpade = combatSynergies.some((s) => s.id === 'vigil_and_spade');
  const equippedRelicNames = state.equippedRelics
    .map((id) => RELIC_CATALOG.find((r) => r.id === id)?.name)
    .filter(Boolean);

  const inspectedCompanion = inspectedCompanionId
    ? state.companions.find((c) => c.id === inspectedCompanionId && c.recruited) ?? null
    : null;
  const presentIdSet = new Set(presentCompanions.map((c) => c.id));
  const stageOverlayActive = Boolean(
    dioramaFocus ||
      warTableNodeId ||
      showCodexModal ||
      showCardExport ||
      inspectedCompanion ||
      travelTransition
  );

  const timeTintClass =
    state.hour >= 5 && state.hour < 8
      ? 'bg-[#452b15]/14'
      : state.hour >= 8 && state.hour < 17
      ? 'bg-[#171920]/6'
      : state.hour >= 17 && state.hour < 20
      ? 'bg-[#3d1c16]/12'
      : 'bg-[#101424]/10';

  return (
    <div className="h-screen w-full bg-[#16131d] text-[#f4ecda] flex flex-col overflow-hidden">
      {/* Top Bar Contract: 3 clean zones */}
      <header className="h-14 px-4 md:px-6 border-b border-[#43394a] bg-[#1c1826] flex items-center justify-between gap-4 md:gap-8 shrink-0">
        <div className="flex items-center gap-3 shrink-0">
          <span className="font-display text-base md:text-lg font-bold text-[#f4ecda] tracking-wide whitespace-nowrap">
            灰轮行会
          </span>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => {
                playTone('click', sfxEnabled);
                setConfirmReset(true);
              }}
              className="py-1 px-2 rounded border border-[#2d2730] bg-[#17141a] hover:border-[#c89b54] text-[11px] text-[#a59b8b] hover:text-[#e6dec8] transition-colors cursor-pointer whitespace-nowrap"
            >
              返回开局
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleResetToTitle}
                className="py-1 px-2 rounded border border-[#8e3d3d] bg-[#2a1517] hover:border-[#e07670] text-[11px] text-[#f4cbc8] cursor-pointer whitespace-nowrap"
              >
                确认返回？
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="py-1 px-2 rounded border border-[#2d2730] bg-[#17141a] text-[11px] text-[#968c7d] hover:text-[#e6dec8] cursor-pointer whitespace-nowrap"
              >
                取消
              </button>
            </div>
          )}
        </div>

        <div className="hidden md:flex items-center gap-3 text-xs text-[#b8ae9c] font-data truncate">
          <span className="text-[#f0e7d5]">{state.chapterTitle}</span>
          <span aria-hidden="true">·</span>
          <span>
            第 {state.day} 天 {String(state.hour).padStart(2, '0')}:00
          </span>
          <span aria-hidden="true">·</span>
          <span>{state.weather}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#e6c27a]">钱袋 {state.caravan.gold}G</span>
          <span aria-hidden="true">·</span>
          <span>口粮 {state.caravan.rations}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSfxEnabled((v) => !v)}
            title={sfxEnabled ? '静音' : '开启音效'}
            className="p-2 rounded-md border border-[#2d2730] bg-[#18151b] hover:border-[#c89b54] text-[#cfc5b0] cursor-pointer"
          >
            {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <input
            ref={importFileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportSnapshot}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importFileRef.current?.click()}
            title="导入 JSON 存档"
            className="hidden sm:flex items-center gap-1.5 py-1.5 px-3 rounded-md border border-[#2d2730] bg-[#18151b] hover:border-[#c89b54] text-xs text-[#e6dec8] cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>导入</span>
          </button>
          <button
            type="button"
            onClick={handleExportSnapshot}
            title="导出状态快照 JSON"
            className="hidden sm:flex items-center gap-1.5 py-1.5 px-3 rounded-md border border-[#2d2730] bg-[#18151b] hover:border-[#c89b54] text-xs text-[#e6dec8] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>导出</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playTone('click', sfxEnabled);
              setShowCardExport(true);
            }}
            title="世界书、人物卡与 .dshcard 导出工坊"
            className="flex items-center gap-1.5 py-1.5 px-3 rounded-md border border-[#5a472e] bg-[#1b1713] hover:border-[#c89b54] text-xs text-[#e6c27a] cursor-pointer whitespace-nowrap"
          >
            <FileArchive className="w-3.5 h-3.5" />
            <span>导出卡包</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileDrawerOpen((v) => !v)}
            className="lg:hidden flex items-center gap-1.5 py-1.5 px-3 rounded-md border border-[#c89b54]/50 bg-[#1c181f] text-xs text-[#f4ecda] cursor-pointer whitespace-nowrap"
          >
            <PanelRight className="w-3.5 h-3.5" />
            <span>战术面板</span>
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Desktop Left Vertical Party Column */}
        <LeftPartyRail
          state={state}
          onInspectCompanion={(cid) => {
            playTone('click', sfxEnabled);
            setInspectedCompanionId(cid);
          }}
          onFocusCompanion={handleFocusCompanion}
          onCampCounsel={(cid) => {
            playTone('heal', sfxEnabled);
            setState((prev) => (prev ? performCampCounselDeterministic(prev, cid) : prev));
          }}
          onCraftBolts={() => {
            playTone('coin', sfxEnabled);
            setState((prev) => (prev ? craftSilverBoltsDeterministic(prev) : prev));
          }}
          onOpenCaravanTab={() => {
            playTone('click', sfxEnabled);
            setActiveTab('caravan');
          }}
        />

        <main className="flex-1 min-w-0 flex flex-col bg-[#16131d] bg-parchment-grain">
          {/* Stage Visual Backdrop & Presence Strip */}
          <div className="relative h-44 md:h-52 border-b border-[#473c4a] overflow-hidden shrink-0 vignette-stage">
            <img
              src={node.backdrop}
              alt={node.name}
              referrerPolicy="no-referrer"
              decoding="async"
              fetchPriority="high"
              className="w-full h-full object-cover object-center opacity-100 brightness-[1.16] contrast-[1.05] saturate-[1.06] animate-stage-drift"
            />
            <div className={`absolute inset-0 transition-colors duration-700 ${timeTintClass}`} />
            <div className="absolute inset-0 bg-gradient-to-t from-[#16131d] via-[#16131d]/18 to-transparent" />
            <StageAtmosphereCanvas
              sceneMode={state.sceneMode}
              weather={state.weather}
              paused={stageOverlayActive}
            />

            <div className="absolute inset-0 p-4 md:px-6 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-[#181420]/78 border border-[#524656]/80 text-[#f4ecda] shadow-sm">
                  <span className="font-display text-base md:text-lg font-bold text-[#faf3e2]">
                    {node.name}
                  </span>
                  <span aria-hidden="true" className="text-[#a89d8b]">
                    ·
                  </span>
                  <span
                    className={
                      state.sceneMode === 'crisis'
                        ? 'text-[#f0837d] font-semibold'
                        : 'text-[#f0cb7f]'
                    }
                  >
                    {SCENE_MODE_LABEL[state.sceneMode]}
                  </span>
                  <span aria-hidden="true" className="text-[#a89d8b]">
                    ·
                  </span>
                  <span className="font-data text-[#e6dec8]">威胁 {state.threatLevel}%</span>
                </div>

                <div className="font-data text-[#f4ecda] px-2.5 py-1 rounded bg-[#181420]/78 border border-[#524656]/80 shadow-sm">
                  {state.playerName} · HP {state.playerStats.hp}/{state.playerStats.maxHp} · 压力{' '}
                  {state.playerStats.stress}/100
                </div>
              </div>

              <div className="flex items-end justify-between gap-4">
                <div className="hidden lg:flex items-center gap-2 px-2.5 py-1 rounded bg-[#141118]/78 border border-[#3d3540]/80 text-[11px] text-[#e6dec8]">
                  <span className="text-[#e0b86b]">{node.subtitle}</span>
                  {equippedRelicNames.length > 0 && (
                    <>
                      <span className="text-[#7c7365]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-data text-[#cfc5b0]">
                        遗物：{equippedRelicNames.join(' / ')}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex lg:hidden items-center gap-2.5 overflow-x-auto pb-0.5">
                  {presentCompanions.length === 0 ? (
                    <span className="text-xs text-[#b8ae9c]">
                      当前孤身一人（其余同伴留守或外派）
                    </span>
                  ) : (
                    presentCompanions.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          playTone('click', sfxEnabled);
                          setInspectedCompanionId(c.id);
                        }}
                        className="flex items-center gap-2 pr-3 pl-1 py-1 rounded-md bg-[#18141d]/90 border border-[#3e3642] hover:border-[#d8aa60] transition-colors cursor-pointer shrink-0"
                      >
                        <CompanionPortrait src={c.portrait} name={c.name} className="w-8 h-8" />
                        <div className="text-left">
                          <div className="text-[11px] font-medium text-[#f4ecda] leading-tight whitespace-nowrap">
                            {c.name}
                          </div>
                          <div className="text-[10px] font-data text-[#cfc5b0] leading-tight whitespace-nowrap">
                            HP {c.hp} · 压 {c.stress}
                            {c.maxSpellSlots > 0 ? ` · 术 ${c.spellSlots}` : ''}
                            {c.maxAmmo > 0 ? ` · 矢 ${c.ammo}` : ''}
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="lg:hidden text-[11px] font-data text-[#cfc5b0] whitespace-nowrap mr-1">
                    存活同伴 {aliveCompanions.length}/4
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playTone('click', sfxEnabled);
                      setWarTableNodeId(state.nodeId);
                    }}
                    className="py-1 px-2.5 rounded-md bg-[#19151f]/90 border border-[#4c424b] hover:border-[#d8aa60] text-[11px] text-[#f4ecda] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <MapIcon className="w-3.5 h-3.5 text-[#e0b86b]" />
                    <span>大舆图</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTone('click', sfxEnabled);
                      setShowCodexModal(true);
                    }}
                    className="py-1 px-2.5 rounded-md bg-[#19151f]/90 border border-[#4c424b] hover:border-[#d8aa60] text-[11px] text-[#f4ecda] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#e0b86b]" />
                    <span>见闻录</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTone('click', sfxEnabled);
                      setDioramaFocus('overview');
                    }}
                    className="py-1 px-2.5 rounded-md bg-[#1e1915]/90 border border-[#614e34] hover:border-[#e6c27a] text-[11px] text-[#f0cb7f] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>车队绘卷</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Active Tactical Encounter Strip */}
          {state.activeEncounter && (
            <div
              className={`relative px-4 md:px-6 py-3 border-b shrink-0 ${
                state.activeEncounter.isBoss
                  ? 'bg-[#221014] border-[#8c383d]'
                  : 'bg-[#1d1114] border-[#632f33]'
              }`}
            >
              <BrassCornerFiligree tone="crimson" />
              <div
                key={`${state.activeEncounter.templateId}_${state.activeEncounter.round}_${state.activeEncounter.hp}`}
                className={`max-w-3xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  state.activeEncounter.round > 1 ||
                  state.activeEncounter.hp < state.activeEncounter.maxHp
                    ? 'animate-impact-shake'
                    : 'animate-chronicle-enter'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <EnemyArtPlate
                    templateId={state.activeEncounter.templateId}
                    name={state.activeEncounter.name}
                    isBoss={state.activeEncounter.isBoss}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#f3cbc8]">
                      <span>
                        第 {state.activeEncounter.round} 回合 · {state.activeEncounter.name}
                      </span>
                      <span className="font-normal text-[#b99694]">
                        ({state.activeEncounter.subtitle})
                      </span>
                      {state.activeEncounter.suppressed && (
                        <span className="font-data text-[#7db388]">· 已受压制</span>
                      )}
                      {state.activeEncounter.negotiable && (
                        <span className="font-data text-[#e6c27a]">· 可输入文本议和/贿赂</span>
                      )}
                    </div>
                    <div className="mt-1 text-[11px] text-[#cba9a6]">
                      {state.activeEncounter.trait} · 弱点提示：{state.activeEncounter.weaknessHint}
                    </div>
                  </div>
                </div>
                <div className="sm:w-48 shrink-0">
                  <StatGaugeBar
                    label="敌方战力生命"
                    value={state.activeEncounter.hp}
                    max={state.activeEncounter.maxHp}
                    segments={5}
                    tone="crimson"
                    statusText={
                      state.activeEncounter.hp <= state.activeEncounter.maxHp * 0.35
                        ? '垂死'
                        : state.activeEncounter.suppressed
                        ? '受压'
                        : '凶悍'
                    }
                    compact
                  />
                </div>
              </div>
            </div>
          )}

          {/* Chronicle Filter Sub-bar */}
          <div className="px-4 md:px-8 py-2 border-b border-[#3a3242] bg-[#1c1826] flex items-center justify-between shrink-0">
            <div className="max-w-3xl w-full mx-auto flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#c4b8a4]">
                行会编年史 · 共 {state.chronicle.length} 条记录
              </span>
              <div className="flex items-center gap-1 p-0.5 rounded-md bg-[#241f2f] border border-[#433a4c]">
                {[
                  { id: 'all' as const, label: '全部' },
                  { id: 'story' as const, label: '叙事对话' },
                  { id: 'ledger' as const, label: '骰点账本' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setChronicleFilter(f.id)}
                    className={`px-2.5 py-1 rounded text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                      chronicleFilter === f.id
                        ? 'bg-[#362e42] text-[#faf3e2]'
                        : 'text-[#bfb4a2] hover:text-[#f4ecda]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Chronicle Stream */}
          <div className="relative flex-1 min-h-0">
            <div
              ref={chronicleScrollRef}
              onScroll={handleChronicleScroll}
              className="h-full overflow-y-auto px-4 md:px-8 py-5"
            >
              <div className="max-w-3xl mx-auto space-y-4">
                <ChronicleStream entries={visibleChronicle} isSending={isSending} />

                <div ref={chronicleEndRef} />
              </div>
            </div>

            {showScrollBottom && (
              <button
                type="button"
                onClick={scrollChronicleToBottom}
                className="absolute bottom-3 right-6 py-1.5 px-3 rounded-md bg-[#1a171e]/95 border border-[#c89b54]/60 text-xs text-[#f4ecda] shadow-lg flex items-center gap-1.5 hover:bg-[#242029] cursor-pointer animate-chronicle-enter"
              >
                <ArrowDown className="w-3.5 h-3.5 text-[#c89b54]" />
                <span>回到底部</span>
              </button>
            )}
          </div>

          {/* Dilemma Arbitration Overlay Card OR Normal Command Dock */}
          {state.activeDilemma ? (
            <div className="relative border-t border-[#d8aa60]/60 bg-[#1d1923] px-4 md:px-6 py-4 shrink-0">
              <BrassCornerFiligree />
              <div className="max-w-3xl mx-auto space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-[#f0cb7f]">
                    <Scale className="w-4 h-4" />
                    <span>{state.activeDilemma.title}</span>
                  </span>
                  <span className="text-[#b5aa98]">{state.activeDilemma.tag}</span>
                </div>
                <p className="text-sm text-[#f4ecda] leading-relaxed">
                  {state.activeDilemma.prompt}
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {state.activeDilemma.choices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        playTone('dice', sfxEnabled);
                        setState((prev) => (prev ? resolveDilemmaChoice(prev, ch.id) : prev));
                      }}
                      className="p-3 rounded-md border border-[#4a404c] bg-[#16131b] hover:border-[#d8aa60] text-left cursor-pointer transition-colors"
                    >
                      <div className="text-xs font-semibold text-[#f8f1e0]">{ch.label}</div>
                      <div className="mt-0.5 text-[11px] font-data text-[#b5aa98]">
                        {ch.consequenceHint}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="border-t border-[#43394a] bg-[#1c1826] px-4 md:px-6 py-3.5 space-y-3 shrink-0">
              {apiError && (
                <div className="max-w-3xl mx-auto p-2.5 rounded-md bg-[#231416] border border-[#6e3539] text-xs text-[#f0b9b6]">
                  {apiError}
                </div>
              )}

              {(hoverHint || state.activeEncounter) && (
                <div className="max-w-3xl mx-auto text-[11px] font-data text-[#b8ae9c] min-h-[18px] flex items-center gap-1.5">
                  <span className="text-[#c89b54] shrink-0">战术预判:</span>
                  <span className="truncate text-[#dcd2bd]">
                    {hoverHint || '悬停或聚焦下方行动按钮，查看伤害、法术位或物资消耗细节'}
                  </span>
                </div>
              )}

              <div className="max-w-3xl mx-auto flex flex-wrap items-center gap-2">
                {state.activeEncounter ? (
                  <>
                    <button
                      type="button"
                      onMouseEnter={() =>
                        setHoverHint('2d6 武力协同强攻 · 命中造成 6~11 点伤害；大成功可顺势压制敌人')
                      }
                      onFocus={() =>
                        setHoverHint('2d6 武力协同强攻 · 命中造成 6~11 点伤害；大成功可顺势压制敌人')
                      }
                      onMouseLeave={() => setHoverHint(null)}
                      onBlur={() => setHoverHint(null)}
                      onClick={() => {
                        playTone('sword', sfxEnabled);
                        setState((prev) => (prev ? performSkirmishAction(prev, 'strike') : prev));
                      }}
                      className="py-1.5 px-3 rounded-md border border-[#964242] bg-[#2e1719] hover:border-[#e07670] text-xs text-[#f6d9d7] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      <span>协同强攻（2d6武力）</span>
                    </button>

                    {aldricPresent && (
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHoverHint('奥德里克架起塔盾 · 本回合获得守备减伤并压制敌方攻势')
                        }
                        onFocus={() =>
                          setHoverHint('奥德里克架起塔盾 · 本回合获得守备减伤并压制敌方攻势')
                        }
                        onMouseLeave={() => setHoverHint(null)}
                        onBlur={() => setHoverHint(null)}
                        onClick={() => {
                          playTone('click', sfxEnabled);
                          setState((prev) =>
                            prev ? performSkirmishAction(prev, 'shield_wall') : prev
                          );
                        }}
                        className="py-1.5 px-3 rounded-md border border-[#6b5a3d] bg-[#221d14] hover:border-[#c89b54] text-xs text-[#f0e2c4] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>奥德里克·重盾护阵</span>
                      </button>
                    )}

                    {kaelPresent && (
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHoverHint(
                            '消耗 1 枚镀银弩矢 · 高精度远程穿透打击（克制怕银弱点目标）'
                          )
                        }
                        onFocus={() =>
                          setHoverHint(
                            '消耗 1 枚镀银弩矢 · 高精度远程穿透打击（克制怕银弱点目标）'
                          )
                        }
                        onMouseLeave={() => setHoverHint(null)}
                        onBlur={() => setHoverHint(null)}
                        onClick={() => {
                          playTone('sword', sfxEnabled);
                          setState((prev) => (prev ? performSkirmishAction(prev, 'snipe') : prev));
                        }}
                        className="py-1.5 px-3 rounded-md border border-[#4a6350] bg-[#162119] hover:border-[#7db388] text-xs text-[#d6ebd9] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Target className="w-3.5 h-3.5" />
                        <span>凯尔·冷箭狙杀（矢 {kaelPresent.ammo}）</span>
                      </button>
                    )}

                    {miraPresent && (
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHoverHint('米拉挥动重锻锤猛击 · 震碎护甲并强制压制敌方一回合')
                        }
                        onFocus={() =>
                          setHoverHint('米拉挥动重锻锤猛击 · 震碎护甲并强制压制敌方一回合')
                        }
                        onMouseLeave={() => setHoverHint(null)}
                        onBlur={() => setHoverHint(null)}
                        onClick={() => {
                          playTone('sword', sfxEnabled);
                          setState((prev) =>
                            prev ? performSkirmishAction(prev, 'anvil_smash') : prev
                          );
                        }}
                        className="py-1.5 px-3 rounded-md border border-[#69483b] bg-[#241814] hover:border-[#d69a5c] text-xs text-[#f4dec8] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Hammer className="w-3.5 h-3.5" />
                        <span>米拉·铁锤破甲</span>
                      </button>
                    )}

                    {baronPresent && (
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHoverHint('巴隆掘墓铁锹重劈 · 专攻尸鬼与不死族关节要害')
                        }
                        onFocus={() =>
                          setHoverHint('巴隆掘墓铁锹重劈 · 专攻尸鬼与不死族关节要害')
                        }
                        onMouseLeave={() => setHoverHint(null)}
                        onBlur={() => setHoverHint(null)}
                        onClick={() => {
                          playTone('sword', sfxEnabled);
                          setState((prev) =>
                            prev ? performSkirmishAction(prev, 'shovel_rend') : prev
                          );
                        }}
                        className="py-1.5 px-3 rounded-md border border-[#524942] bg-[#1d1a17] hover:border-[#c89b54] text-xs text-[#e8dfd2] cursor-pointer whitespace-nowrap transition-colors"
                      >
                        巴隆·铁锹破防
                      </button>
                    )}

                    {anyCasterPresent && (
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHoverHint('0 环戏法不消耗法术位 · 稳定造成轻度奥术/圣光伤害')
                        }
                        onFocus={() =>
                          setHoverHint('0 环戏法不消耗法术位 · 稳定造成轻度奥术/圣光伤害')
                        }
                        onMouseLeave={() => setHoverHint(null)}
                        onBlur={() => setHoverHint(null)}
                        onClick={() => {
                          playTone('spell', sfxEnabled);
                          setState((prev) => (prev ? performSkirmishAction(prev, 'cantrip') : prev));
                        }}
                        className="py-1.5 px-3 rounded-md border border-[#3d4d5e] bg-[#141a22] hover:border-[#8ab2d4] text-xs text-[#cce0f2] cursor-pointer whitespace-nowrap transition-colors"
                      >
                        {anyCasterPresent.name}·0环戏法
                      </button>
                    )}

                    {readyCaster && (
                      <>
                        <button
                          type="button"
                          onMouseEnter={() =>
                            setHoverHint('消耗 1 个 1 环法术位 · 爆发奥术/圣火重创并克制灵体目标')
                          }
                          onFocus={() =>
                            setHoverHint('消耗 1 个 1 环法术位 · 爆发奥术/圣火重创并克制灵体目标')
                          }
                          onMouseLeave={() => setHoverHint(null)}
                          onBlur={() => setHoverHint(null)}
                          onClick={() => {
                            playTone('spell', sfxEnabled);
                            setState((prev) => (prev ? performSkirmishAction(prev, 'spell') : prev));
                          }}
                          className="py-1.5 px-3 rounded-md border border-[#455c78] bg-[#17212e] hover:border-[#8ab2d4] text-xs text-[#d7e6f5] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>1环曳光圣击（位 {readyCaster.spellSlots}）</span>
                        </button>
                        <button
                          type="button"
                          onMouseEnter={() =>
                            setHoverHint('消耗 1 个 1 环法术位 · 立即治疗主角与重伤同伴')
                          }
                          onFocus={() =>
                            setHoverHint('消耗 1 个 1 环法术位 · 立即治疗主角与重伤同伴')
                          }
                          onMouseLeave={() => setHoverHint(null)}
                          onBlur={() => setHoverHint(null)}
                          onClick={() => {
                            playTone('heal', sfxEnabled);
                            setState((prev) =>
                              prev ? performSkirmishAction(prev, 'spell_heal') : prev
                            );
                          }}
                          className="py-1.5 px-3 rounded-md border border-[#3f635d] bg-[#142220] hover:border-[#7db388] text-xs text-[#d2ebe3] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                        >
                          <HeartHandshake className="w-3.5 h-3.5" />
                          <span>1环疗伤真言</span>
                        </button>
                      </>
                    )}

                    {hasShieldAlchemist && (
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHoverHint(
                            '合击·盾护淬火：消耗维斯佩拉 1 法术位，造成 16+学识 高额伤害并同时护阵+压制+士气 +4'
                          )
                        }
                        onFocus={() =>
                          setHoverHint(
                            '合击·盾护淬火：消耗维斯佩拉 1 法术位，造成 16+学识 高额伤害并同时护阵+压制+士气 +4'
                          )
                        }
                        onMouseLeave={() => setHoverHint(null)}
                        onBlur={() => setHoverHint(null)}
                        onClick={() => {
                          playTone('spell', sfxEnabled);
                          setState((prev) =>
                            prev ? performSkirmishAction(prev, 'combo_shield_alchemist') : prev
                          );
                        }}
                        className="py-1.5 px-3 rounded-md border border-[#b88b46] bg-[#2a2016] hover:border-[#f0cb7f] text-xs text-[#f9e8c3] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#f0cb7f]" />
                        <span>合击·盾护淬火</span>
                      </button>
                    )}

                    {hasForgeSilver && (
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHoverHint(
                            '合击·破甲穿心矢：消耗 1 枚弩矢，米拉震开甲胄配合凯尔穿透点射造成 18+武力 伤害并压制'
                          )
                        }
                        onFocus={() =>
                          setHoverHint(
                            '合击·破甲穿心矢：消耗 1 枚弩矢，米拉震开甲胄配合凯尔穿透点射造成 18+武力 伤害并压制'
                          )
                        }
                        onMouseLeave={() => setHoverHint(null)}
                        onBlur={() => setHoverHint(null)}
                        onClick={() => {
                          playTone('sword', sfxEnabled);
                          setState((prev) =>
                            prev ? performSkirmishAction(prev, 'combo_forge_silver') : prev
                          );
                        }}
                        className="py-1.5 px-3 rounded-md border border-[#5f8d68] bg-[#19281d] hover:border-[#89c996] text-xs text-[#def2e1] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Target className="w-3.5 h-3.5 text-[#89c996]" />
                        <span>合击·破甲穿心矢</span>
                      </button>
                    )}

                    {hasVigilSpade && (
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHoverHint(
                            '合击·安魂净葬（0消耗）：瑟拉与巴隆夹击敌阵，同时在场全员回血 +6、压力 -5'
                          )
                        }
                        onFocus={() =>
                          setHoverHint(
                            '合击·安魂净葬（0消耗）：瑟拉与巴隆夹击敌阵，同时在场全员回血 +6、压力 -5'
                          )
                        }
                        onMouseLeave={() => setHoverHint(null)}
                        onBlur={() => setHoverHint(null)}
                        onClick={() => {
                          playTone('heal', sfxEnabled);
                          setState((prev) =>
                            prev ? performSkirmishAction(prev, 'combo_vigil_spade') : prev
                          );
                        }}
                        className="py-1.5 px-3 rounded-md border border-[#617b96] bg-[#18222d] hover:border-[#9dc3e6] text-xs text-[#dceafa] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <HeartHandshake className="w-3.5 h-3.5 text-[#9dc3e6]" />
                        <span>合击·安魂净葬</span>
                      </button>
                    )}

                    {scrollQty > 0 && (
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHoverHint('焚毁 1 张火球术残卷 · 造成巨额烈焰范围伤害并压制首领')
                        }
                        onFocus={() =>
                          setHoverHint('焚毁 1 张火球术残卷 · 造成巨额烈焰范围伤害并压制首领')
                        }
                        onMouseLeave={() => setHoverHint(null)}
                        onBlur={() => setHoverHint(null)}
                        onClick={() => {
                          playTone('scroll', sfxEnabled);
                          setState((prev) =>
                            prev ? performSkirmishAction(prev, 'scroll_fireball') : prev
                          );
                        }}
                        className="py-1.5 px-2.5 rounded-md border border-[#9e532b] bg-[#2e180e] hover:border-[#e88b54] text-xs text-[#fce0c7] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <ItemArtPlate itemId="scroll_fireball" name="火球术焦边残卷" size="xs" category="tactical" />
                        <span>焚毁火球术残卷（×{scrollQty}）</span>
                      </button>
                    )}

                    {fireOilQty > 0 && (
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHoverHint('消耗 1 瓶火油 · 灼烧敌人并触发畏火弱点双倍压制')
                        }
                        onFocus={() =>
                          setHoverHint('消耗 1 瓶火油 · 灼烧敌人并触发畏火弱点双倍压制')
                        }
                        onMouseLeave={() => setHoverHint(null)}
                        onBlur={() => setHoverHint(null)}
                        onClick={() => {
                          playTone('scroll', sfxEnabled);
                          setState((prev) =>
                            prev ? performSkirmishAction(prev, 'fire_oil') : prev
                          );
                        }}
                        className="py-1.5 px-2.5 rounded-md border border-[#6e4a2b] bg-[#261a12] hover:border-[#c89b54] text-xs text-[#f4dfb6] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <ItemArtPlate itemId="fire_oil" name="封蜡火油瓶" size="xs" category="tactical" />
                        <span>投掷火油（×{fireOilQty}）</span>
                      </button>
                    )}

                    {smokeQty > 0 && (
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHoverHint('消耗 1 袋石灰粉 · 致盲敌人并压制其本回合攻势')
                        }
                        onFocus={() =>
                          setHoverHint('消耗 1 袋石灰粉 · 致盲敌人并压制其本回合攻势')
                        }
                        onMouseLeave={() => setHoverHint(null)}
                        onBlur={() => setHoverHint(null)}
                        onClick={() => {
                          playTone('click', sfxEnabled);
                          setState((prev) =>
                            prev ? performSkirmishAction(prev, 'smoke_powder') : prev
                          );
                        }}
                        className="py-1.5 px-2.5 rounded-md border border-[#4a4452] bg-[#1e1b22] hover:border-[#c89b54] text-xs text-[#dfd8e6] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <ItemArtPlate itemId="smoke_powder" name="致盲石灰粉" size="xs" category="tactical" />
                        <span>撒石灰粉（×{smokeQty}）</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onMouseEnter={() =>
                        setHoverHint('2d6 诡诈掩护撤离 · 脱离本次遭遇战（可能擦伤大篷车）')
                      }
                      onFocus={() =>
                        setHoverHint('2d6 诡诈掩护撤离 · 脱离本次遭遇战（可能擦伤大篷车）')
                      }
                      onMouseLeave={() => setHoverHint(null)}
                      onBlur={() => setHoverHint(null)}
                      onClick={() => {
                        playTone('dice', sfxEnabled);
                        setState((prev) => (prev ? performSkirmishAction(prev, 'retreat') : prev));
                      }}
                      className="py-1.5 px-3 rounded-md border border-[#3a333c] bg-[#18151b] hover:border-[#c89b54] text-xs text-[#cfc5b0] cursor-pointer whitespace-nowrap transition-colors"
                    >
                      掩护撤退
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onMouseEnter={() =>
                        setHoverHint('消耗 2 小时 · 搜寻当地战利品或触发道路抉择与伏击遭遇')
                      }
                      onFocus={() =>
                        setHoverHint('消耗 2 小时 · 搜寻当地战利品或触发道路抉择与伏击遭遇')
                      }
                      onMouseLeave={() => setHoverHint(null)}
                      onBlur={() => setHoverHint(null)}
                      onClick={() => {
                        playTone('dice', sfxEnabled);
                        setState((prev) => (prev ? performDeterministicExplore(prev) : prev));
                      }}
                      className="py-1.5 px-3 rounded-md border border-[#4f4232] bg-[#211b15] hover:border-[#c89b54] text-xs text-[#f4ecda] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                    >
                      <Compass className="w-3.5 h-3.5 text-[#c89b54]" />
                      <span>探索搜刮（2h）</span>
                    </button>
                    <button
                      type="button"
                      onMouseEnter={() =>
                        setHoverHint('消耗 2 小时 · 不消耗口粮，全队恢复少量生命并舒缓压力')
                      }
                      onFocus={() =>
                        setHoverHint('消耗 2 小时 · 不消耗口粮，全队恢复少量生命并舒缓压力')
                      }
                      onMouseLeave={() => setHoverHint(null)}
                      onBlur={() => setHoverHint(null)}
                      onClick={() => {
                        playTone('heal', sfxEnabled);
                        setState((prev) => (prev ? shortRestDeterministic(prev) : prev));
                      }}
                      className="py-1.5 px-3 rounded-md border border-[#342f37] bg-[#19161c] hover:border-[#c89b54] text-xs text-[#e6dec8] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                    >
                      <Coffee className="w-3.5 h-3.5 text-[#c89b54]" />
                      <span>原地短休（2h）</span>
                    </button>
                    <button
                      type="button"
                      onMouseEnter={() =>
                        setHoverHint('消耗 8 小时及每日口粮薪水 · 重置法术位、修车并触发营地异动')
                      }
                      onFocus={() =>
                        setHoverHint('消耗 8 小时及每日口粮薪水 · 重置法术位、修车并触发营地异动')
                      }
                      onMouseLeave={() => setHoverHint(null)}
                      onBlur={() => setHoverHint(null)}
                      onClick={() => {
                        playTone('coin', sfxEnabled);
                        setState((prev) => (prev ? restAtCamp(prev) : prev));
                      }}
                      className="py-1.5 px-3 rounded-md border border-[#342f37] bg-[#19161c] hover:border-[#c89b54] text-xs text-[#e6dec8] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                    >
                      <Flame className="w-3.5 h-3.5 text-[#c89b54]" />
                      <span>扎营长休（8h）</span>
                    </button>
                    {state.sceneMode === 'camp' &&
                      state.lastCampActionDay < state.day &&
                      state.caravan.rations >= 2 && (
                        <button
                          type="button"
                          onMouseEnter={() =>
                            setHoverHint('消耗 2 份口粮 · 提振士气、降低压力并增进全体同伴信任')
                          }
                          onFocus={() =>
                            setHoverHint('消耗 2 份口粮 · 提振士气、降低压力并增进全体同伴信任')
                          }
                          onMouseLeave={() => setHoverHint(null)}
                          onBlur={() => setHoverHint(null)}
                          onClick={() => {
                            playTone('coin', sfxEnabled);
                            setState((prev) =>
                              prev ? performCampFeastDeterministic(prev) : prev
                            );
                          }}
                          className="py-1.5 px-3 rounded-md border border-[#5c482e] bg-[#231b12] hover:border-[#c89b54] text-xs text-[#f4dfb6] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                        >
                          <Wine className="w-3.5 h-3.5 text-[#e6c27a]" />
                          <span>篝火分酒（-2口粮）</span>
                        </button>
                      )}
                  </>
                )}

                {state.suggestedChoices.map((ch, idx) => (
                  <button
                    key={`${ch.label}_${idx}`}
                    type="button"
                    disabled={isSending || state.screen === 'GAME_OVER'}
                    onMouseEnter={() => setHoverHint(`AI 叙事引导：${ch.intentText}`)}
                    onFocus={() => setHoverHint(`AI 叙事引导：${ch.intentText}`)}
                    onMouseLeave={() => setHoverHint(null)}
                    onBlur={() => setHoverHint(null)}
                    onClick={() => handleSendNarrativeTurn(ch.intentText)}
                    className="py-1.5 px-3 rounded-md border border-[#3e3547] bg-[#221d2b] hover:border-[#e0b86b] disabled:opacity-45 text-xs text-[#e6dec8] cursor-pointer whitespace-nowrap transition-colors"
                  >
                    {ch.label}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendNarrativeTurn();
                }}
                className="max-w-3xl mx-auto flex items-center gap-2"
              >
                <input
                  ref={inputRef}
                  type="text"
                  disabled={isSending || state.screen === 'GAME_OVER'}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={
                    geminiReady === false
                      ? '未配置 GEMINI_API_KEY（可继续使用上方 0 Token 探索、战斗与经营按钮）'
                      : '输入自由行动、@同伴试探，或向可议和敌人开价买路...'
                  }
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-md bg-[#131019] border border-[#453b4e] text-sm text-[#faf3e2] placeholder:text-[#968c7d] focus:outline-none focus:border-[#e0b86b]"
                />
                <button
                  type="submit"
                  disabled={isSending || !inputText.trim() || state.screen === 'GAME_OVER'}
                  className="py-2.5 px-4 rounded-md bg-[#d4a456] hover:bg-[#e4b668] disabled:opacity-40 text-[#141118] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>执行</span>
                </button>
              </form>
            </div>
          )}
        </main>

        {/* Desktop Tactical Drawer */}
        <div className="hidden lg:block w-[370px] xl:w-[400px] shrink-0 h-full">
          <Suspense
            fallback={
              <div className="h-full bg-[#121014] border-l border-[#2a252c] flex items-center justify-center text-xs font-data text-[#8d8374]">
                载入行会战术账本……
              </div>
            }
          >
            <TacticalDrawer
              state={state}
              activeTab={activeTab}
              onTabChange={(t) => {
                playTone('click', sfxEnabled);
                setActiveTab(t);
              }}
              onUseItem={handleUseItemWithSfx}
              onBuySupply={(kind) => {
                playTone('coin', sfxEnabled);
                setState((prev) => (prev ? buySupplyDeterministic(prev, kind) : prev));
              }}
              onSellItem={(itemId) => {
                playTone('coin', sfxEnabled);
                setState((prev) => (prev ? sellTradeItemDeterministic(prev, itemId) : prev));
              }}
              onRefreshRumors={() => {
                playTone('coin', sfxEnabled);
                setState((prev) => (prev ? refreshMarketRumorsDeterministic(prev) : prev));
              }}
              onUpgradeFacility={(fac) => {
                playTone('coin', sfxEnabled);
                setState((prev) => (prev ? upgradeFacilityDeterministic(prev, fac) : prev));
              }}
              onUnlockPerk={(pk: PerkId) => {
                playTone('coin', sfxEnabled);
                setState((prev) => (prev ? unlockPerkDeterministic(prev, pk) : prev));
              }}
              onToggleRelic={(rid: RelicId) => {
                playTone('coin', sfxEnabled);
                setState((prev) => (prev ? toggleEquipRelicDeterministic(prev, rid) : prev));
              }}
              onRecruitCompanion={(cid) => {
                playTone('coin', sfxEnabled);
                setState((prev) => (prev ? recruitCompanionDeterministic(prev, cid) : prev));
              }}
              onAssignCompanion={(cid, a: AssignmentType) => {
                playTone('click', sfxEnabled);
                setState((prev) =>
                  prev ? setCompanionAssignmentDeterministic(prev, cid, a) : prev
                );
              }}
              onFocusCompanion={handleFocusCompanion}
              onTravelNode={(nid) => handleTravelWithSfx(nid, false)}
              onAcceptContract={(ctId) => {
                playTone('coin', sfxEnabled);
                setState((prev) => (prev ? acceptContractDeterministic(prev, ctId) : prev));
              }}
              onSendRaven={(cid, txt) => {
                playTone('click', sfxEnabled);
                setState((prev) => (prev ? sendRavenDeterministic(prev, cid, txt) : prev));
              }}
              onInspectCompanion={(cid) => {
                playTone('click', sfxEnabled);
                setInspectedCompanionId(cid);
              }}
              onOpenCaravanShowcase={(focus) => {
                playTone('click', sfxEnabled);
                setDioramaFocus(focus || 'overview');
              }}
              onOpenWarTable={(nid) => {
                playTone('click', sfxEnabled);
                setWarTableNodeId(nid || state.nodeId);
              }}
            />
          </Suspense>
        </div>

        {/* Mobile Overlay Drawer */}
        {mobileDrawerOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex justify-end bg-black/70">
            <div className="w-full max-w-sm h-full flex flex-col bg-[#121014]">
              <div className="px-4 py-3 border-b border-[#2a252c] flex items-center justify-between">
                <span className="font-display text-sm font-semibold text-[#f4ecda]">
                  行会战术账本
                </span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="py-1 px-2.5 rounded border border-[#38313b] text-xs text-[#e6dec8] cursor-pointer"
                >
                  关闭
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <Suspense
                  fallback={
                    <div className="h-full bg-[#121014] flex items-center justify-center text-xs font-data text-[#8d8374]">
                      载入行会战术账本……
                    </div>
                  }
                >
                  <TacticalDrawer
                    state={state}
                    activeTab={activeTab}
                    onTabChange={(t) => {
                      playTone('click', sfxEnabled);
                      setActiveTab(t);
                    }}
                    onUseItem={handleUseItemWithSfx}
                    onBuySupply={(kind) => {
                      playTone('coin', sfxEnabled);
                      setState((prev) => (prev ? buySupplyDeterministic(prev, kind) : prev));
                    }}
                    onSellItem={(itemId) => {
                      playTone('coin', sfxEnabled);
                      setState((prev) => (prev ? sellTradeItemDeterministic(prev, itemId) : prev));
                    }}
                    onRefreshRumors={() => {
                      playTone('coin', sfxEnabled);
                      setState((prev) => (prev ? refreshMarketRumorsDeterministic(prev) : prev));
                    }}
                    onUpgradeFacility={(fac) => {
                      playTone('coin', sfxEnabled);
                      setState((prev) => (prev ? upgradeFacilityDeterministic(prev, fac) : prev));
                    }}
                    onUnlockPerk={(pk: PerkId) => {
                      playTone('coin', sfxEnabled);
                      setState((prev) => (prev ? unlockPerkDeterministic(prev, pk) : prev));
                    }}
                    onToggleRelic={(rid: RelicId) => {
                      playTone('coin', sfxEnabled);
                      setState((prev) => (prev ? toggleEquipRelicDeterministic(prev, rid) : prev));
                    }}
                    onRecruitCompanion={(cid) => {
                      playTone('coin', sfxEnabled);
                      setState((prev) => (prev ? recruitCompanionDeterministic(prev, cid) : prev));
                    }}
                    onAssignCompanion={(cid, a) => {
                      playTone('click', sfxEnabled);
                      setState((prev) =>
                        prev ? setCompanionAssignmentDeterministic(prev, cid, a) : prev
                      );
                    }}
                    onFocusCompanion={handleFocusCompanion}
                    onTravelNode={(nid) => handleTravelWithSfx(nid, true)}
                    onAcceptContract={(ctId) => {
                      playTone('coin', sfxEnabled);
                      setState((prev) => (prev ? acceptContractDeterministic(prev, ctId) : prev));
                    }}
                    onSendRaven={(cid, txt) => {
                      playTone('click', sfxEnabled);
                      setState((prev) => (prev ? sendRavenDeterministic(prev, cid, txt) : prev));
                    }}
                    onInspectCompanion={(cid) => {
                      playTone('click', sfxEnabled);
                      setMobileDrawerOpen(false);
                      setInspectedCompanionId(cid);
                    }}
                    onOpenCaravanShowcase={(focus) => {
                      playTone('click', sfxEnabled);
                      setMobileDrawerOpen(false);
                      setDioramaFocus(focus || 'overview');
                    }}
                    onOpenWarTable={(nid) => {
                      playTone('click', sfxEnabled);
                      setMobileDrawerOpen(false);
                      setWarTableNodeId(nid || state.nodeId);
                    }}
                  />
                </Suspense>
              </div>
            </div>
          </div>
        )}

        {/* Cinematic Caravan Travel Transit Vignette (click anywhere to dismiss immediately) */}
        {travelTransition && (
          <div
            role="status"
            onClick={() => setTravelTransition(null)}
            className="fixed inset-0 z-50 bg-[#0b090c]/90 flex items-center justify-center p-4 cursor-pointer animate-chronicle-enter"
          >
            <div className="relative max-w-2xl w-full rounded-lg overflow-hidden border border-[#5a4831] bg-[#120f14] shadow-2xl">
              <BrassCornerFiligree />
              <div className="relative aspect-[16/9] overflow-hidden">
                <img
                  src="/src/assets/images/stage_caravan_travel_1797276323731.jpg"
                  alt="车队拔营启程"
                  referrerPolicy="no-referrer"
                  decoding="async"
                  className="w-full h-full object-cover object-center animate-stage-drift"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#120f14] via-[#120f14]/25 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-data text-[#c89b54] tracking-wider">
                      车队拔营迁徙 · 行军 {travelTransition.hours} 小时
                    </div>
                    <div className="mt-1 font-display text-xl md:text-2xl font-bold text-[#f4ecda]">
                      {travelTransition.fromName} → {travelTransition.toName}
                    </div>
                  </div>
                  <span className="text-[11px] text-[#a59b8b] whitespace-nowrap">
                    点击跳过
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Lazy-loaded Heavy Modals */}
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 bg-[#08070a]/85 flex items-center justify-center text-xs font-data text-[#c89b54]">
              正在加载卷宗绘卷……
            </div>
          }
        >
          {warTableNodeId && (
            <WarTableMapModal
              currentNodeId={state.nodeId}
              initialSelectedNodeId={warTableNodeId}
              canTravel={state.sceneMode !== 'crisis' && !state.activeDilemma}
              fuelAvailable={state.caravan.fuel}
              hasForcedMarch={state.unlockedPerks.includes('forced_march')}
              contracts={state.contracts}
              onTravelNode={(nid) => handleTravelWithSfx(nid, true)}
              onClose={() => setWarTableNodeId(null)}
            />
          )}

          {showCodexModal && (
            <GuildCodexModal
              state={state}
              onSelectMapNode={(nid) => {
                setShowCodexModal(false);
                setWarTableNodeId(nid);
              }}
              onClose={() => setShowCodexModal(false)}
            />
          )}

          {showCardExport && (
            <CardExportModal state={state} onClose={() => setShowCardExport(false)} />
          )}

          {dioramaFocus && (
            <CaravanDiorama25DModal
              hull={state.caravan.hull}
              maxHull={state.caravan.maxHull}
              wagonsLevel={state.caravan.wagonsLevel}
              forgeLevel={state.caravan.forgeLevel}
              infirmaryLevel={state.caravan.infirmaryLevel}
              hour={state.hour}
              weather={state.weather}
              nodeName={node.name}
              nodeBackdrop={node.backdrop}
              initialFocus={dioramaFocus}
              onClose={() => setDioramaFocus(null)}
            />
          )}

          {inspectedCompanion && (
            <CompanionDossierModal
              companion={inspectedCompanion}
              isPresent={presentIdSet.has(inspectedCompanion.id)}
              day={state.day}
              inventory={state.inventory}
              onClose={() => setInspectedCompanionId(null)}
              onAssign={(assignment) => {
                playTone('click', sfxEnabled);
                setState((prev) =>
                  prev
                    ? setCompanionAssignmentDeterministic(prev, inspectedCompanion.id, assignment)
                    : prev
                );
              }}
              onUseItem={(itemId) => handleUseItemWithSfx(itemId, inspectedCompanion.id)}
              onFocusChat={() => handleFocusCompanion(inspectedCompanion.name)}
            />
          )}
        </Suspense>

        {/* Game Over Modal */}
        {state.screen === 'GAME_OVER' && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-6">
            <div className="max-w-md w-full p-6 rounded-lg bg-[#151317] border border-[#6e3539] space-y-4 animate-modal-pop">
              <div className="font-display text-2xl font-bold text-[#e07670]">行会覆灭</div>
              <p className="text-sm text-[#e6dec8] leading-relaxed">
                {state.gameOverReason || '你在碎疆走廊走到了尽头。'}
              </p>
              <div className="text-xs font-data text-[#9e9484]">
                存活至第 {state.day} 天 · 击溃 {state.killsCount} 批强敌 · 最终钱袋{' '}
                {state.caravan.gold} 第纳尔
              </div>
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem(STORAGE_KEY);
                  localStorage.removeItem(LEGACY_STORAGE_KEY);
                  setHasSavedRun(false);
                  setInspectedCompanionId(null);
                  setState(null);
                }}
                className="w-full py-2.5 px-4 rounded-md bg-[#c89b54] hover:bg-[#d8ab62] text-[#110f12] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>重开一局</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
