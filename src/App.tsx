import { ChangeEvent, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  AssignmentType,
  GameState,
  OriginPreset,
  PerkId,
  RelicId,
  SkirmishActionType,
  StatKey,
} from './engine/types';
import { RELIC_CATALOG } from './engine/world';
import {
  CombatActionItem,
  computeNextGuidance,
  getCombatActionGroups,
  GuidanceCta,
} from './engine/guidance';
import {
  acceptContractDeterministic,
  AiTurnPayload,
  applyAiTurnOutcome,
  buildWorldSnapshot,
  buySupplyDeterministic,
  craftSilverBoltsDeterministic,
  createInitialState,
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
  ChevronDown,
  Coffee,
  Compass,
  Download,
  FileArchive,
  Flame,
  Hammer,
  HeartHandshake,
  Layers,
  Lightbulb,
  Map as MapIcon,
  PanelRight,
  RotateCcw,
  Scale,
  Send,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Target,
  Upload,
  Volume2,
  VolumeX,
  Wine,
  X,
} from 'lucide-react';

const STORAGE_KEY = 'ashen_caravan_save_v3';
const LEGACY_STORAGE_KEY = 'ashen_caravan_save_v2';
const GUIDANCE_DISMISSED_KEY = 'ashen_caravan_guidance_dismissed';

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
  const [guidanceDismissed, setGuidanceDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(GUIDANCE_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [sysMenuOpen, setSysMenuOpen] = useState(false);
  const [openDockGroup, setOpenDockGroup] = useState<'skills' | 'items' | 'retreat' | 'more' | null>(null);
  const [externalAtlasNodeId, setExternalAtlasNodeId] = useState<string | null>(null);
  const [relicFocusNonce, setRelicFocusNonce] = useState(0);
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
    if (!sysMenuOpen && !openDockGroup) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSysMenuOpen(false);
        setOpenDockGroup(null);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-popover-container="true"]')) return;
      setSysMenuOpen(false);
      setOpenDockGroup(null);
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [sysMenuOpen, openDockGroup]);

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

  const toggleGuidanceBar = () => {
    playTone('click', sfxEnabled);
    setGuidanceDismissed((prev) => {
      const next = !prev;
      try {
        if (next) localStorage.setItem(GUIDANCE_DISMISSED_KEY, '1');
        else localStorage.removeItem(GUIDANCE_DISMISSED_KEY);
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const handleRunCombatItem = (item: CombatActionItem) => {
    setOpenDockGroup(null);
    setHoverHint(null);
    playTone(item.sfx, sfxEnabled);
    setState((prev) => (prev ? performSkirmishAction(prev, item.action) : prev));
  };

  const handleGuidanceCta = (cta: GuidanceCta) => {
    setOpenDockGroup(null);
    if (cta.kind === 'open_tab_satchel') {
      playTone('click', sfxEnabled);
      setActiveTab('satchel');
      if (window.innerWidth < 1024) setMobileDrawerOpen(true);
      return;
    }
    if (cta.kind === 'open_tab_atlas') {
      playTone('click', sfxEnabled);
      setActiveTab('atlas');
      if (cta.targetNodeId) setExternalAtlasNodeId(cta.targetNodeId);
      if (window.innerWidth < 1024) setMobileDrawerOpen(true);
      return;
    }
    if (cta.kind === 'open_tab_roster') {
      playTone('click', sfxEnabled);
      setActiveTab('roster');
      if (window.innerWidth < 1024) setMobileDrawerOpen(true);
      return;
    }
    if (cta.kind === 'run_explore') {
      playTone('dice', sfxEnabled);
      setState((prev) => (prev ? performDeterministicExplore(prev) : prev));
      return;
    }
    if (cta.kind === 'run_short_rest') {
      playTone('heal', sfxEnabled);
      setState((prev) => (prev ? shortRestDeterministic(prev) : prev));
      return;
    }
    if (cta.kind === 'run_camp_rest') {
      playTone('coin', sfxEnabled);
      setState((prev) => (prev ? restAtCamp(prev) : prev));
      return;
    }
    if (cta.kind === 'run_skirmish' && cta.skirmishAction) {
      const a: SkirmishActionType = cta.skirmishAction;
      const tone: SfxKind =
        a === 'spell_heal' || a === 'combo_vigil_spade'
          ? 'heal'
          : a === 'spell' || a === 'cantrip' || a === 'combo_shield_alchemist'
          ? 'spell'
          : a === 'fire_oil' || a === 'scroll_fireball'
          ? 'scroll'
          : a === 'retreat'
          ? 'dice'
          : a === 'shield_wall' || a === 'smoke_powder'
          ? 'click'
          : 'sword';
      playTone(tone, sfxEnabled);
      setState((prev) => (prev ? performSkirmishAction(prev, a) : prev));
    }
  };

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

  const guidance = computeNextGuidance(state);
  const combatGroups = state.activeEncounter ? getCombatActionGroups(state) : null;
  const preferCampRest = state.hour >= 20 || state.sceneMode === 'camp';
  const campFeastAvailable =
    state.sceneMode === 'camp' &&
    state.lastCampActionDay < state.day &&
    state.caravan.rations >= 2;
  const primarySuggestedChoice = state.suggestedChoices[0] ?? null;
  const extraSuggestedChoices = state.suggestedChoices.slice(1);

  const renderCombatIcon = (item: CombatActionItem) => {
    if (item.itemIconId) {
      return <ItemArtPlate itemId={item.itemIconId} name={item.label} size="xs" category="tactical" />;
    }
    switch (item.action) {
      case 'shield_wall':
        return <Shield className="w-4 h-4 shrink-0" />;
      case 'snipe':
      case 'combo_forge_silver':
        return <Target className="w-4 h-4 shrink-0" />;
      case 'anvil_smash':
        return <Hammer className="w-4 h-4 shrink-0" />;
      case 'spell':
      case 'cantrip':
      case 'combo_shield_alchemist':
        return <Sparkles className="w-4 h-4 shrink-0" />;
      case 'spell_heal':
      case 'combo_vigil_spade':
        return <HeartHandshake className="w-4 h-4 shrink-0" />;
      case 'strike':
      default:
        return <Swords className="w-4 h-4 shrink-0" />;
    }
  };

  const getCombatBtnToneClass = (item: CombatActionItem, highlighted: boolean) => {
    if (highlighted || item.isWeaknessCounter) {
      return 'border-[#d8aa60] bg-[#2c2214] hover:border-[#f4d48c] text-[#f9e7be] ring-1 ring-[#e6c27a]/45 shadow-[0_0_14px_rgba(216,170,96,0.22)]';
    }
    switch (item.tone) {
      case 'crimson':
        return 'border-[#964242] bg-[#2e1719] hover:border-[#e07670] text-[#f6d9d7]';
      case 'brass':
        return 'border-[#7c6642] bg-[#241e14] hover:border-[#d8aa60] text-[#f3e4c4]';
      case 'emerald':
        return 'border-[#4a6b52] bg-[#162219] hover:border-[#7db388] text-[#d6ebd9]';
      case 'azure':
        return 'border-[#455c78] bg-[#17212e] hover:border-[#8ab2d4] text-[#d7e6f5]';
      case 'flame':
        return 'border-[#8a4d2c] bg-[#2a1810] hover:border-[#e88b54] text-[#fce0c7]';
      default:
        return 'border-[#453d4a] bg-[#1e1a22] hover:border-[#c89b54] text-[#e6dec8]';
    }
  };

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
      {/* Top Bar Contract: 3 clean zones with collapsed System popover */}
      <header className="h-[58px] px-4 md:px-6 border-b border-[#43394a] bg-[#1c1826] flex items-center justify-between gap-4 md:gap-8 shrink-0">
        <div className="flex items-center gap-3 shrink-0">
          <span className="font-display text-lg font-bold text-[#f4ecda] tracking-wide whitespace-nowrap">
            灰轮行会
          </span>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => {
                playTone('click', sfxEnabled);
                setConfirmReset(true);
              }}
              className="py-1.5 px-2.5 rounded border border-[#2d2730] bg-[#17141a] hover:border-[#c89b54] text-xs text-[#b8ae9c] hover:text-[#e6dec8] transition-colors cursor-pointer whitespace-nowrap"
            >
              返回开局
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleResetToTitle}
                className="py-1.5 px-2.5 rounded border border-[#8e3d3d] bg-[#2a1517] hover:border-[#e07670] text-xs text-[#f4cbc8] cursor-pointer whitespace-nowrap"
              >
                确认返回？
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="py-1.5 px-2.5 rounded border border-[#2d2730] bg-[#17141a] text-xs text-[#a59b8b] hover:text-[#e6dec8] cursor-pointer whitespace-nowrap"
              >
                取消
              </button>
            </div>
          )}
        </div>

        <div className="hidden md:flex items-center gap-3 text-[13px] text-[#c4b9a6] font-data truncate">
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
          <input
            ref={importFileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportSnapshot}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => {
              playTone('click', sfxEnabled);
              setShowCodexModal(true);
            }}
            className="hidden sm:flex items-center gap-1.5 py-2 px-3 rounded-md border border-[#3d3447] bg-[#1e1a27] hover:border-[#d8aa60] text-[13px] text-[#f4ecda] cursor-pointer whitespace-nowrap transition-colors"
          >
            <BookOpen className="w-4 h-4 text-[#e0b86b]" />
            <span>见闻录</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playTone('click', sfxEnabled);
              setShowCardExport(true);
            }}
            title="世界书、人物卡与 .dshcard 导出工坊"
            className="flex items-center gap-1.5 py-2 px-3 rounded-md border border-[#5a472e] bg-[#1b1713] hover:border-[#c89b54] text-[13px] text-[#e6c27a] cursor-pointer whitespace-nowrap transition-colors"
          >
            <FileArchive className="w-4 h-4" />
            <span>导出卡包</span>
          </button>

          <div className="relative" data-popover-container="true">
            <button
              type="button"
              aria-expanded={sysMenuOpen}
              onClick={() => {
                playTone('click', sfxEnabled);
                setOpenDockGroup(null);
                setSysMenuOpen((v) => !v);
              }}
              className="flex items-center gap-1.5 py-2 px-3 rounded-md border border-[#3a3242] bg-[#18151f] hover:border-[#c89b54] text-[13px] text-[#e6dec8] cursor-pointer whitespace-nowrap transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#c89b54]" />
              <span>系统</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#a59b8b]" />
            </button>
            {sysMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 rounded-lg border border-[#52463a] bg-[#1a1622] shadow-2xl p-1.5 z-50 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setSfxEnabled((v) => !v);
                    setSysMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-md hover:bg-[#272132] text-[13px] text-[#f4ecda] cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2">
                    {sfxEnabled ? <Volume2 className="w-4 h-4 text-[#e0b86b]" /> : <VolumeX className="w-4 h-4 text-[#a59b8b]" />}
                    <span>音效与提示音</span>
                  </span>
                  <span className="text-xs font-data text-[#c89b54]">{sfxEnabled ? '开启' : '静音'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSysMenuOpen(false);
                    importFileRef.current?.click();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-md hover:bg-[#272132] text-[13px] text-[#f4ecda] cursor-pointer text-left"
                >
                  <Upload className="w-4 h-4 text-[#c89b54]" />
                  <span>导入 JSON 存档</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSysMenuOpen(false);
                    handleExportSnapshot();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-md hover:bg-[#272132] text-[13px] text-[#f4ecda] cursor-pointer text-left"
                >
                  <Download className="w-4 h-4 text-[#c89b54]" />
                  <span>导出 JSON 存档</span>
                </button>
                <div className="my-1 border-t border-[#322b3b]" />
                <button
                  type="button"
                  onClick={() => {
                    toggleGuidanceBar();
                    setSysMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-md hover:bg-[#272132] text-[13px] text-[#f4ecda] cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-[#e6c27a]" />
                    <span>当下指引条</span>
                  </span>
                  <span className="text-xs font-data text-[#c89b54]">
                    {guidanceDismissed ? '已隐藏' : '显示中'}
                  </span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileDrawerOpen((v) => !v)}
            className="lg:hidden flex items-center gap-1.5 py-2 px-3 rounded-md border border-[#c89b54]/50 bg-[#1c181f] text-[13px] text-[#f4ecda] cursor-pointer whitespace-nowrap"
          >
            <PanelRight className="w-4 h-4" />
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
            setRelicFocusNonce((n) => n + 1);
          }}
        />

        <main className="flex-1 min-w-0 flex flex-col bg-[#16131d] bg-parchment-grain">
          {/* Stage Visual Backdrop & Presence Strip */}
          <div className="relative h-44 md:h-48 border-b border-[#473c4a] overflow-hidden shrink-0 vignette-stage">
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
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-[#181420]/82 border border-[#524656]/80 text-[#f4ecda] shadow-sm">
                  <span className="font-display text-lg md:text-xl font-bold text-[#faf3e2]">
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

                <div className="font-data text-[#f4ecda] px-3 py-1.5 rounded bg-[#181420]/82 border border-[#524656]/80 shadow-sm">
                  {state.playerName} · HP {state.playerStats.hp}/{state.playerStats.maxHp} · 压力{' '}
                  {state.playerStats.stress}/100
                </div>
              </div>

              <div className="flex items-end justify-between gap-4">
                <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded bg-[#141118]/80 border border-[#3d3540]/80 text-xs text-[#e6dec8]">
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
                          <div className="text-xs font-medium text-[#f4ecda] leading-tight whitespace-nowrap">
                            {c.name}
                          </div>
                          <div className="text-[11px] font-data text-[#cfc5b0] leading-tight whitespace-nowrap">
                            HP {c.hp} · 压 {c.stress}
                            {c.maxSpellSlots > 0 ? ` · 术 ${c.spellSlots}` : ''}
                            {c.maxAmmo > 0 ? ` · 矢 ${c.ammo}` : ''}
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>

                {/* Mobile-only quick modal bar (desktop removes duplicates of Right Drawer & Topbar) */}
                <div className="flex lg:hidden items-center gap-2 shrink-0">
                  <span className="text-xs font-data text-[#cfc5b0] whitespace-nowrap mr-1">
                    存活 {aliveCompanions.length}/4
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playTone('click', sfxEnabled);
                      setWarTableNodeId(state.nodeId);
                    }}
                    className="py-1.5 px-2.5 rounded-md bg-[#19151f]/90 border border-[#4c424b] hover:border-[#d8aa60] text-xs text-[#f4ecda] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <MapIcon className="w-3.5 h-3.5 text-[#e0b86b]" />
                    <span>舆图</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTone('click', sfxEnabled);
                      setShowCodexModal(true);
                    }}
                    className="py-1.5 px-2.5 rounded-md bg-[#19151f]/90 border border-[#4c424b] hover:border-[#d8aa60] text-xs text-[#f4ecda] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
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
                    className="py-1.5 px-2.5 rounded-md bg-[#1e1915]/90 border border-[#614e34] hover:border-[#e6c27a] text-xs text-[#f0cb7f] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>绘卷</span>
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
                    <div className="flex flex-wrap items-center gap-2 text-[13.5px] font-semibold text-[#f3cbc8]">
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
                    <div className="mt-1 text-xs text-[#cba9a6]">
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
              <span className="text-xs text-[#c4b8a4]">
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
                    className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer whitespace-nowrap ${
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
                className="absolute bottom-3 right-6 py-2 px-3 rounded-md bg-[#1a171e]/95 border border-[#c89b54]/60 text-[13px] text-[#f4ecda] shadow-lg flex items-center gap-1.5 hover:bg-[#242029] cursor-pointer animate-chronicle-enter"
              >
                <ArrowDown className="w-4 h-4 text-[#c89b54]" />
                <span>回到底部</span>
              </button>
            )}
          </div>

          {/* Collapsible Beginner Onboarding / Next-Step Guidance Strip */}
          {guidance && !guidanceDismissed && (
            <div className="px-4 md:px-6 py-2.5 border-t border-[#4a3e2c] bg-[#1e1915] shrink-0">
              <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold border ${
                      guidance.tone === 'crimson'
                        ? 'bg-[#2c1518] border-[#8c3d41] text-[#f5c7c4]'
                        : guidance.tone === 'emerald'
                        ? 'bg-[#142319] border-[#446b50] text-[#bce3c4]'
                        : 'bg-[#2a2013] border-[#785e36] text-[#f0cb7f]'
                    }`}
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>当下指引 · {guidance.badge}</span>
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium text-[#f8f1e0] leading-snug">
                      {guidance.title}
                    </div>
                    <div className="text-xs text-[#bdb19d] leading-snug mt-0.5">
                      {guidance.detail}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {guidance.cta && (
                    <button
                      type="button"
                      onClick={() => handleGuidanceCta(guidance.cta!)}
                      className="py-1.5 px-3 rounded-md bg-[#c89b54] hover:bg-[#dcb068] text-[#141118] text-[13px] font-semibold cursor-pointer whitespace-nowrap transition-colors"
                    >
                      {guidance.cta.label}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={toggleGuidanceBar}
                    title="收起当下指引条（可在右上角系统菜单中重新打开）"
                    className="py-1.5 px-2.5 rounded-md border border-[#3d3444] bg-[#17131d] hover:border-[#c89b54] text-xs text-[#b8ae9c] hover:text-[#f4ecda] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>收起</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Dilemma Arbitration Overlay Card OR Grouped Command Dock */}
          {state.activeDilemma ? (
            <div className="relative border-t border-[#d8aa60]/60 bg-[#1d1923] px-4 md:px-6 py-4 shrink-0">
              <BrassCornerFiligree />
              <div className="max-w-3xl mx-auto space-y-3">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="flex items-center gap-1.5 font-semibold text-[#f0cb7f]">
                    <Scale className="w-4 h-4" />
                    <span>{state.activeDilemma.title}</span>
                  </span>
                  <span className="text-[#b5aa98]">{state.activeDilemma.tag}</span>
                </div>
                <p className="text-[15px] text-[#f4ecda] leading-relaxed">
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
                      <div className="text-[13.5px] font-semibold text-[#f8f1e0]">{ch.label}</div>
                      <div className="mt-0.5 text-xs font-data text-[#b5aa98]">
                        {ch.consequenceHint}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="border-t border-[#43394a] bg-[#1c1826] px-4 md:px-6 py-3.5 space-y-2.5 shrink-0">
              {apiError && (
                <div className="max-w-3xl mx-auto p-2.5 rounded-md bg-[#231416] border border-[#6e3539] text-[13px] text-[#f0b9b6]">
                  {apiError}
                </div>
              )}

              {(hoverHint || state.activeEncounter) && (
                <div className="max-w-3xl mx-auto text-xs font-data text-[#b8ae9c] min-h-[20px] flex items-center gap-1.5">
                  <span className="text-[#c89b54] shrink-0">战术预判:</span>
                  <span className="truncate text-[#dcd2bd]">
                    {hoverHint || '悬停或聚焦下方行动按钮，查看伤害、法术位或物资消耗细节'}
                  </span>
                </div>
              )}

              <div className="max-w-3xl mx-auto flex flex-wrap items-center gap-2" data-popover-container="true">
                {combatGroups ? (
                  <>
                    {/* Pinned primary strike + auto-promoted weakness counters + emergency heal */}
                    {combatGroups.pinned.map((item) => {
                      const isRec = guidance?.highlightKey === item.action;
                      return (
                        <button
                          key={item.action}
                          type="button"
                          onMouseEnter={() => setHoverHint(item.hint)}
                          onFocus={() => setHoverHint(item.hint)}
                          onMouseLeave={() => setHoverHint(null)}
                          onBlur={() => setHoverHint(null)}
                          onClick={() => handleRunCombatItem(item)}
                          className={`py-2 px-3.5 rounded-md border text-[13px] font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${getCombatBtnToneClass(
                            item,
                            isRec
                          )}`}
                        >
                          {renderCombatIcon(item)}
                          <span>{item.label}</span>
                          {item.isWeaknessCounter && (
                            <span className="ml-0.5 px-1.5 py-0.5 rounded bg-[#d8aa60]/20 text-[11px] font-semibold text-[#f5d58b]">
                              克制弱点
                            </span>
                          )}
                        </button>
                      );
                    })}

                    {/* Group 1: Companion Skills Popover */}
                    {combatGroups.companionSkills.length > 0 && (
                      <div className="relative">
                        <button
                          type="button"
                          aria-expanded={openDockGroup === 'skills'}
                          onClick={() => {
                            playTone('click', sfxEnabled);
                            setSysMenuOpen(false);
                            setOpenDockGroup((v) => (v === 'skills' ? null : 'skills'));
                          }}
                          className="py-2 px-3 rounded-md border border-[#4b4156] bg-[#221d2b] hover:border-[#c89b54] text-[13px] text-[#f0e7d5] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                        >
                          <span>同伴战技</span>
                          <span className="text-xs font-data text-[#c89b54]">
                            ({combatGroups.companionSkills.length})
                          </span>
                          <ChevronDown className="w-3.5 h-3.5 text-[#b8ae9c]" />
                        </button>
                        {openDockGroup === 'skills' && (
                          <div className="absolute left-0 bottom-full mb-2 w-72 rounded-lg border border-[#564838] bg-[#1a1622] shadow-2xl p-1.5 z-50 space-y-1">
                            {combatGroups.companionSkills.map((item) => (
                              <button
                                key={item.action}
                                type="button"
                                onMouseEnter={() => setHoverHint(item.hint)}
                                onFocus={() => setHoverHint(item.hint)}
                                onMouseLeave={() => setHoverHint(null)}
                                onBlur={() => setHoverHint(null)}
                                onClick={() => handleRunCombatItem(item)}
                                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md hover:bg-[#282133] text-left cursor-pointer"
                              >
                                <span className="flex items-center gap-2 text-[13px] text-[#f4ecda] min-w-0">
                                  {renderCombatIcon(item)}
                                  <span className="truncate">{item.label}</span>
                                </span>
                                {item.isWeaknessCounter && (
                                  <span className="shrink-0 text-[11px] font-semibold text-[#f5d58b]">
                                    克制
                                  </span>
                                )}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Group 2: Bond Combos & Tactical Items Popover */}
                    {combatGroups.combosAndItems.length > 0 && (
                      <div className="relative">
                        <button
                          type="button"
                          aria-expanded={openDockGroup === 'items'}
                          onClick={() => {
                            playTone('click', sfxEnabled);
                            setSysMenuOpen(false);
                            setOpenDockGroup((v) => (v === 'items' ? null : 'items'));
                          }}
                          className="py-2 px-3 rounded-md border border-[#5c4a32] bg-[#241d17] hover:border-[#d8aa60] text-[13px] text-[#f4dfb6] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                        >
                          <span>道具与合击</span>
                          <span className="text-xs font-data text-[#e6c27a]">
                            ({combatGroups.combosAndItems.length})
                          </span>
                          <ChevronDown className="w-3.5 h-3.5 text-[#c89b54]" />
                        </button>
                        {openDockGroup === 'items' && (
                          <div className="absolute left-0 bottom-full mb-2 w-72 rounded-lg border border-[#5c4a32] bg-[#1a1622] shadow-2xl p-1.5 z-50 space-y-1">
                            {combatGroups.combosAndItems.map((item) => (
                              <button
                                key={item.action}
                                type="button"
                                onMouseEnter={() => setHoverHint(item.hint)}
                                onFocus={() => setHoverHint(item.hint)}
                                onMouseLeave={() => setHoverHint(null)}
                                onBlur={() => setHoverHint(null)}
                                onClick={() => handleRunCombatItem(item)}
                                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md hover:bg-[#282133] text-left cursor-pointer"
                              >
                                <span className="flex items-center gap-2 text-[13px] text-[#f4ecda] min-w-0">
                                  {renderCombatIcon(item)}
                                  <span className="truncate">{item.label}</span>
                                </span>
                                {item.isWeaknessCounter && (
                                  <span className="shrink-0 text-[11px] font-semibold text-[#f5d58b]">
                                    克制
                                  </span>
                                )}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Group 3: Retreat & Negotiate Popover */}
                    <div className="relative">
                      <button
                        type="button"
                        aria-expanded={openDockGroup === 'retreat'}
                        onClick={() => {
                          playTone('click', sfxEnabled);
                          setSysMenuOpen(false);
                          setOpenDockGroup((v) => (v === 'retreat' ? null : 'retreat'));
                        }}
                        className="py-2 px-3 rounded-md border border-[#3e3645] bg-[#191620] hover:border-[#c89b54] text-[13px] text-[#dcd2bd] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <span>撤退与议和</span>
                        <ChevronDown className="w-3.5 h-3.5 text-[#a59b8b]" />
                      </button>
                      {openDockGroup === 'retreat' && (
                        <div className="absolute right-0 sm:left-0 sm:right-auto bottom-full mb-2 w-64 rounded-lg border border-[#4a4050] bg-[#1a1622] shadow-2xl p-1.5 z-50 space-y-1">
                          <button
                            type="button"
                            onMouseEnter={() => setHoverHint(combatGroups.retreatAction.hint)}
                            onFocus={() => setHoverHint(combatGroups.retreatAction.hint)}
                            onMouseLeave={() => setHoverHint(null)}
                            onBlur={() => setHoverHint(null)}
                            onClick={() => handleRunCombatItem(combatGroups.retreatAction)}
                            className="w-full px-3 py-2 rounded-md hover:bg-[#282133] text-left text-[13px] text-[#f4ecda] cursor-pointer"
                          >
                            {combatGroups.retreatAction.label}
                          </button>
                          {state.suggestedChoices.map((ch, idx) => (
                            <button
                              key={`${ch.label}_${idx}`}
                              type="button"
                              disabled={isSending || state.screen === 'GAME_OVER'}
                              onMouseEnter={() => setHoverHint(`AI 叙事引导：${ch.intentText}`)}
                              onFocus={() => setHoverHint(`AI 叙事引导：${ch.intentText}`)}
                              onMouseLeave={() => setHoverHint(null)}
                              onBlur={() => setHoverHint(null)}
                              onClick={() => {
                                setOpenDockGroup(null);
                                handleSendNarrativeTurn(ch.intentText);
                              }}
                              className="w-full px-3 py-2 rounded-md hover:bg-[#282133] disabled:opacity-45 text-left text-[13px] text-[#e6dec8] cursor-pointer"
                            >
                              {ch.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    {/* Normal Mode Pinned 1: Explore */}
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
                        setOpenDockGroup(null);
                        playTone('dice', sfxEnabled);
                        setState((prev) => (prev ? performDeterministicExplore(prev) : prev));
                      }}
                      className={`py-2 px-3.5 rounded-md border text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                        guidance?.highlightKey === 'explore'
                          ? 'border-[#d8aa60] bg-[#2b2216] hover:border-[#f4d48c] text-[#faf0d7] ring-1 ring-[#e6c27a]/45 shadow-[0_0_14px_rgba(216,170,96,0.2)]'
                          : 'border-[#5a4a34] bg-[#231d16] hover:border-[#c89b54] text-[#f4ecda]'
                      }`}
                    >
                      <Compass className="w-4 h-4 text-[#e0b86b]" />
                      <span>探索搜刮（2h）</span>
                    </button>

                    {/* Normal Mode Pinned 2: Contextual Rest (Camp Rest at night/camp, else Short Rest) */}
                    {preferCampRest ? (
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
                          setOpenDockGroup(null);
                          playTone('coin', sfxEnabled);
                          setState((prev) => (prev ? restAtCamp(prev) : prev));
                        }}
                        className={`py-2 px-3.5 rounded-md border text-[13px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                          guidance?.highlightKey === 'camp_rest'
                            ? 'border-[#d8aa60] bg-[#2a2115] hover:border-[#f4d48c] text-[#faf0d7] ring-1 ring-[#e6c27a]/45'
                            : 'border-[#3d3645] bg-[#1a1720] hover:border-[#c89b54] text-[#e6dec8]'
                        }`}
                      >
                        <Flame className="w-4 h-4 text-[#e0b86b]" />
                        <span>扎营长休（8h）</span>
                      </button>
                    ) : (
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
                          setOpenDockGroup(null);
                          playTone('heal', sfxEnabled);
                          setState((prev) => (prev ? shortRestDeterministic(prev) : prev));
                        }}
                        className={`py-2 px-3.5 rounded-md border text-[13px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                          guidance?.highlightKey === 'short_rest'
                            ? 'border-[#d8aa60] bg-[#2a2115] hover:border-[#f4d48c] text-[#faf0d7] ring-1 ring-[#e6c27a]/45'
                            : 'border-[#3d3645] bg-[#1a1720] hover:border-[#c89b54] text-[#e6dec8]'
                        }`}
                      >
                        <Coffee className="w-4 h-4 text-[#c89b54]" />
                        <span>原地短休（2h）</span>
                      </button>
                    )}

                    {/* Normal Mode Pinned 3: First suggestedChoice */}
                    {primarySuggestedChoice && (
                      <button
                        type="button"
                        disabled={isSending || state.screen === 'GAME_OVER'}
                        onMouseEnter={() => setHoverHint(`AI 叙事引导：${primarySuggestedChoice.intentText}`)}
                        onFocus={() => setHoverHint(`AI 叙事引导：${primarySuggestedChoice.intentText}`)}
                        onMouseLeave={() => setHoverHint(null)}
                        onBlur={() => setHoverHint(null)}
                        onClick={() => {
                          setOpenDockGroup(null);
                          handleSendNarrativeTurn(primarySuggestedChoice.intentText);
                        }}
                        className="py-2 px-3 rounded-md border border-[#3e3547] bg-[#221d2b] hover:border-[#e0b86b] disabled:opacity-45 text-[13px] text-[#e6dec8] cursor-pointer whitespace-nowrap transition-colors"
                      >
                        {primarySuggestedChoice.label}
                      </button>
                    )}

                    {/* Collapsed More Actions Popover */}
                    <div className="relative">
                      <button
                        type="button"
                        aria-expanded={openDockGroup === 'more'}
                        onClick={() => {
                          playTone('click', sfxEnabled);
                          setSysMenuOpen(false);
                          setOpenDockGroup((v) => (v === 'more' ? null : 'more'));
                        }}
                        className="py-2 px-3 rounded-md border border-[#3d3645] bg-[#18151f] hover:border-[#c89b54] text-[13px] text-[#dcd2bd] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <span>更多行动</span>
                        <ChevronDown className="w-3.5 h-3.5 text-[#a59b8b]" />
                      </button>
                      {openDockGroup === 'more' && (
                        <div className="absolute right-0 sm:left-0 sm:right-auto bottom-full mb-2 w-64 rounded-lg border border-[#52463a] bg-[#1a1622] shadow-2xl p-1.5 z-50 space-y-1">
                          {preferCampRest ? (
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
                                setOpenDockGroup(null);
                                playTone('heal', sfxEnabled);
                                setState((prev) => (prev ? shortRestDeterministic(prev) : prev));
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 rounded-md hover:bg-[#272132] text-[13px] text-[#f4ecda] cursor-pointer text-left"
                            >
                              <Coffee className="w-4 h-4 text-[#c89b54]" />
                              <span>原地短休（2h）</span>
                            </button>
                          ) : (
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
                                setOpenDockGroup(null);
                                playTone('coin', sfxEnabled);
                                setState((prev) => (prev ? restAtCamp(prev) : prev));
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 rounded-md hover:bg-[#272132] text-[13px] text-[#f4ecda] cursor-pointer text-left"
                            >
                              <Flame className="w-4 h-4 text-[#e0b86b]" />
                              <span>扎营长休（8h）</span>
                            </button>
                          )}

                          {campFeastAvailable && (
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
                                setOpenDockGroup(null);
                                playTone('coin', sfxEnabled);
                                setState((prev) =>
                                  prev ? performCampFeastDeterministic(prev) : prev
                                );
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 rounded-md hover:bg-[#272132] text-[13px] text-[#f4dfb6] cursor-pointer text-left"
                            >
                              <Wine className="w-4 h-4 text-[#e6c27a]" />
                              <span>篝火分酒（-2口粮）</span>
                            </button>
                          )}

                          {extraSuggestedChoices.map((ch, idx) => (
                            <button
                              key={`${ch.label}_${idx}`}
                              type="button"
                              disabled={isSending || state.screen === 'GAME_OVER'}
                              onMouseEnter={() => setHoverHint(`AI 叙事引导：${ch.intentText}`)}
                              onFocus={() => setHoverHint(`AI 叙事引导：${ch.intentText}`)}
                              onMouseLeave={() => setHoverHint(null)}
                              onBlur={() => setHoverHint(null)}
                              onClick={() => {
                                setOpenDockGroup(null);
                                handleSendNarrativeTurn(ch.intentText);
                              }}
                              className="w-full px-3 py-2 rounded-md hover:bg-[#272132] disabled:opacity-45 text-[13px] text-[#e6dec8] cursor-pointer text-left"
                            >
                              {ch.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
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
                      ? '自由叙事未开启（上方探索、战斗与经营按钮均可直接游玩）'
                      : '输入自由行动、@同伴试探，或向可议和敌人开价买路...'
                  }
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-md bg-[#131019] border border-[#453b4e] text-[15px] text-[#faf3e2] placeholder:text-[#9e9384] focus:outline-none focus:border-[#e0b86b]"
                />
                <button
                  type="submit"
                  disabled={isSending || !inputText.trim() || state.screen === 'GAME_OVER'}
                  className="py-2.5 px-4 rounded-md bg-[#d4a456] hover:bg-[#e4b668] disabled:opacity-40 text-[#141118] text-[13.5px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span>执行</span>
                </button>
              </form>
            </div>
          )}
        </main>

        {/* Desktop Tactical Drawer */}
        <div className="hidden lg:block w-[396px] xl:w-[416px] shrink-0 h-full">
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
              controlledAtlasNodeId={externalAtlasNodeId}
              relicFocusNonce={relicFocusNonce}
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
                  className="py-1.5 px-3 rounded border border-[#38313b] text-xs text-[#e6dec8] cursor-pointer"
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
                    controlledAtlasNodeId={externalAtlasNodeId}
                    relicFocusNonce={relicFocusNonce}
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
                    <div className="text-xs font-data text-[#c89b54] tracking-wider">
                      车队拔营迁徙 · 行军 {travelTransition.hours} 小时
                    </div>
                    <div className="mt-1 font-display text-xl md:text-2xl font-bold text-[#f4ecda]">
                      {travelTransition.fromName} → {travelTransition.toName}
                    </div>
                  </div>
                  <span className="text-xs text-[#a59b8b] whitespace-nowrap">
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
              <p className="text-[15px] text-[#e6dec8] leading-relaxed">
                {state.gameOverReason || '你在碎疆走廊走到了尽头。'}
              </p>
              <div className="text-[13px] font-data text-[#b8ae9c]">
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
