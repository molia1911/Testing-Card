import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { GameState } from '../engine/types';
import {
  buildCharacterCardBundle,
  buildDshcardZipFast,
  LorebookEntry,
  MVU_MAX_FLOOR_BYTES,
} from '../engine/cardExport';
import { CARD_COVER_ART } from '../engine/world';
import { StatGaugeBar } from './GameVisuals';
import { BrassCornerFiligree, EngravedDivider } from './OrnamentFrames';
import {
  BookOpen,
  Check,
  Code2,
  Copy,
  Download,
  FileArchive,
  FileJson,
  Image as ImageIcon,
  Info,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';

type ExportTab = 'card' | 'lorebook' | 'mvu';
type LoreCategoryFilter = 'all' | LorebookEntry['category'];

const CATEGORY_LABELS: Array<{ id: LoreCategoryFilter; label: string }> = [
  { id: 'all', label: '全部条目' },
  { id: 'mvu', label: 'MVU规则' },
  { id: 'world', label: '世界与物资' },
  { id: 'rules', label: '跑团铁律' },
  { id: 'location', label: '地理据点' },
  { id: 'faction', label: '四方势力' },
  { id: 'companion', label: '同伴群像' },
  { id: 'bestiary', label: '怪物图鉴' },
];

function triggerDownload(filename: string, content: BlobPart | Blob, mime = 'application/json;charset=utf-8') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function CardExportModal({
  state,
  onClose,
}: {
  state: GameState | null;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<ExportTab>('card');
  const [useCurrentSave, setUseCurrentSave] = useState<boolean>(Boolean(state));
  const [includeImages, setIncludeImages] = useState<boolean>(true);
  const [isPackingZip, setIsPackingZip] = useState<boolean>(false);
  const [customName, setCustomName] = useState('灰轮行会 · The Ashen Caravan');
  const [customPrompt, setCustomPrompt] = useState('');
  const [loreCategory, setLoreCategory] = useState<LoreCategoryFilter>('all');
  const [searchText, setSearchText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (!copiedId) return;
    const t = window.setTimeout(() => setCopiedId(null), 1600);
    return () => window.clearTimeout(t);
  }, [copiedId]);

  useEffect(() => {
    if (!downloadNotice) return;
    const t = window.setTimeout(() => setDownloadNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [downloadNotice]);

  const deferredName = useDeferredValue(customName);
  const deferredPrompt = useDeferredValue(customPrompt);

  const bundleV3 = useMemo(
    () =>
      buildCharacterCardBundle({
        spec: 'chara_card_v3',
        state,
        useCurrentSave,
        customName: deferredName,
        customPrompt: deferredPrompt.trim() || undefined,
      }),
    [state, useCurrentSave, deferredName, deferredPrompt]
  );

  const entries = bundleV3.lorebook_preview;
  const filteredEntries = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return entries.filter((entry) => {
      if (loreCategory !== 'all' && entry.category !== loreCategory) return false;
      if (!q) return true;
      return (
        entry.comment.toLowerCase().includes(q) ||
        entry.keys.some((k) => k.toLowerCase().includes(q)) ||
        entry.secondary_keys.some((k) => k.toLowerCase().includes(q)) ||
        entry.content.toLowerCase().includes(q)
      );
    });
  }, [entries, loreCategory, searchText]);

  const mvuKb = (bundleV3.meta.mvuPayloadBytes / 1024).toFixed(1);
  const cardKb = (bundleV3.meta.cardJsonBytes / 1024).toFixed(1);
  const mvuCapKb = Math.round(MVU_MAX_FLOOR_BYTES / 1024);
  const hasUnescapedDollar = bundleV3.meta.hasDollarInStatusHtml;

  const mvuWorld = bundleV3.mvu_initial_state['世界'] as Record<string, string | number>;
  const mvuLeader = bundleV3.mvu_initial_state['团长'] as Record<string, string | number>;
  const mvuCaravan = bundleV3.mvu_initial_state['车队'] as Record<string, string | number>;

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleDownloadDshcard = async () => {
    if (isPackingZip) return;
    setIsPackingZip(true);
    try {
      const slug = state && useCurrentSave ? `ashen-caravan-day${state.day}` : 'ashen-caravan';
      const exportBundle =
        deferredName === customName && deferredPrompt === customPrompt
          ? bundleV3
          : buildCharacterCardBundle({
              spec: 'chara_card_v3',
              state,
              useCurrentSave,
              customName,
              customPrompt: customPrompt.trim() || undefined,
            });
      const { blob, byteLength, includedAssets, skippedAssets, buildMs, usedServer } =
        await buildDshcardZipFast(exportBundle, {
          includeImages,
        });
      triggerDownload(`${slug}.dshcard`, blob, 'application/zip');
      const zipKb = (byteLength / 1024).toFixed(1);
      const assetNote = includeImages
        ? `含全屏插件与 ${includedAssets} 份原画资源${skippedAssets > 0 ? `（跳过 ${skippedAssets} 张）` : ''}`
        : '含全屏插件（无贴图）';
      const speedMode = usedServer ? '服务端极速封装' : '本地缓存封装';
      setDownloadNotice(
        `已导出 ${slug}.dshcard（ZIP · ${zipKb} KB · 耗时 ${buildMs} ms · ${speedMode} · ${assetNote}）`
      );
    } finally {
      setIsPackingZip(false);
    }
  };

  const handleDownloadCcv2 = () => {
    const bundleV2 = buildCharacterCardBundle({
      spec: 'chara_card_v2',
      state,
      useCurrentSave,
      customName,
      customPrompt: customPrompt.trim() || undefined,
    });
    triggerDownload('ashen-caravan-ccv2.json', JSON.stringify(bundleV2.card, null, 2));
    setDownloadNotice('已导出标准角色卡 ashen-caravan-ccv2.json（含完整内嵌世界书与 MVU 正则）');
  };

  const handleDownloadLorebook = () => {
    const loreMap: Record<string, Record<string, unknown>> = {};
    bundleV3.card.data.character_book.entries.forEach((e, index) => {
      loreMap[String(index)] = {
        uid: e.id,
        key: e.keys,
        keysecondary: e.secondary_keys,
        comment: e.comment,
        content: e.content,
        constant: e.constant,
        vectorized: false,
        selective: e.selective,
        selectiveLogic: 0,
        addMemo: true,
        order: e.insertion_order,
        position: e.position,
        disable: !e.enabled,
        probability: 100,
        useProbability: true,
        depth: 4,
      };
    });
    triggerDownload(
      'ashen-caravan-lorebook.json',
      JSON.stringify({ entries: loreMap }, null, 2)
    );
    setDownloadNotice(
      `已导出独立世界书 ashen-caravan-lorebook.json（共 ${bundleV3.card.data.character_book.entries.length} 条）`
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 md:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="世界书与 .dshcard 导出工坊"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-5xl w-full max-h-[92vh] rounded-lg bg-[#131015] border border-[#4f4130] shadow-2xl overflow-hidden flex flex-col animate-modal-pop"
      >
        <BrassCornerFiligree />

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#2b242c] bg-[#0f0d11] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileArchive className="w-5 h-5 text-[#c89b54] shrink-0" />
            <div className="min-w-0">
              <div className="font-display text-base md:text-lg font-bold text-[#f4ecda] truncate">
                角色卡工坊 · 世界书与 .dshcard 导出
              </div>
              <div className="text-[11px] font-data text-[#b5aa98] truncate">
                DSH Tavern 卡内互动插件 · {entries.length} 条世界书 ·{' '}
                {bundleV3.asset_manifest.length + bundleV3.plugin_assets_count} 份原画资源 · MVU 单楼 {mvuKb} KB / {mvuCapKb} KB
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 rounded-md bg-[#1a1722] border border-[#3a3240]">
              {(
                [
                  { id: 'card', label: '封面与插件', icon: Sparkles },
                  { id: 'lorebook', label: `世界书 (${entries.length})`, icon: BookOpen },
                  { id: 'mvu', label: 'MVU 与状态栏', icon: Code2 },
                ] as Array<{ id: ExportTab; label: string; icon: typeof Sparkles }>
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
                        ? 'bg-[#c89b54]/25 text-[#faf2df] border border-[#c89b54]/60'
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
              aria-label="关闭导出工坊"
              className="py-1.5 px-3 rounded border border-[#4a3f4a] bg-[#211c26] hover:border-[#c89b54] text-xs text-[#f0e7d5] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              <span>关闭</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 md:p-6 bg-parchment-grain space-y-4">
          {/* Official DSH Tavern Spec Banner */}
          <div className="p-3 rounded-md bg-[#1d1924] border border-[#614e36] flex items-start gap-2.5 text-xs text-[#dfd5c0]">
            <Info className="w-4 h-4 text-[#e0b86b] shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              已按官方 <code className="font-data text-[#f0cb7f]">flizzywine/dsh-tavern</code> 与全屏 <code className="font-data text-[#f0cb7f]">gameMode</code> 规范极速封装 <code className="font-data text-[#f0cb7f]">.dshcard</code>：已绑定 <code className="font-data text-[#f0cb7f]">{bundleV3.card.data.extensions.dsh_tavern.gameMode}</code>，导入宿主后直接展开 1:1 网页端三栏暗黑战术沙盘（含出身选择、左栏群像、中栏编年史、右栏 2.5D 车队/行囊/舆图与 4 个全屏浮层，并保留「酒馆状态」兜底面板），打包共 <b className="text-[#faf2df]">{bundleV3.asset_manifest.length + bundleV3.plugin_assets_count}</b> 份原画资源。
            </div>
          </div>

          {/* Export Source, Assets & Quick Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3 rounded-md bg-[#1b1721] border border-[#3a3240] space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#e6dcc6]">
                <span>导出数据来源</span>
                <button
                  type="button"
                  onClick={() => setIncludeImages((v) => !v)}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] cursor-pointer transition-colors ${
                    includeImages
                      ? 'bg-[#c89b54]/20 border-[#c89b54]/70 text-[#f0cb7f]'
                      : 'bg-[#141118] border-[#38303e] text-[#a59b8b]'
                  }`}
                  title="切换是否在 .dshcard ZIP 中内嵌封面、同伴立绘与插件全套画作"
                >
                  <ImageIcon className="w-3 h-3" />
                  <span>{includeImages ? `含 ${bundleV3.asset_manifest.length + bundleV3.plugin_assets_count} 份画作` : '仅插件与文本'}</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setUseCurrentSave(false)}
                  className={`py-1.5 px-2 rounded border text-xs cursor-pointer whitespace-nowrap ${
                    !useCurrentSave
                      ? 'bg-[#c89b54]/20 border-[#c89b54] text-[#f4ecda]'
                      : 'bg-[#100e13] border-[#2c2530] text-[#968c7d]'
                  }`}
                >
                  标准开局预设
                </button>
                <button
                  type="button"
                  disabled={!state}
                  onClick={() => setUseCurrentSave(true)}
                  className={`py-1.5 px-2 rounded border text-xs cursor-pointer whitespace-nowrap disabled:opacity-40 ${
                    useCurrentSave && state
                      ? 'bg-[#c89b54]/20 border-[#c89b54] text-[#f4ecda]'
                      : 'bg-[#100e13] border-[#2c2530] text-[#968c7d]'
                  }`}
                >
                  {state ? `当前第 ${state.day} 天存档` : '无进行中存档'}
                </button>
              </div>
            </div>

            <div className="p-3 rounded-md bg-[#161318] border border-[#2c2530] space-y-1.5">
              <label htmlFor="dsh-card-name" className="block text-[11px] font-semibold text-[#d7ccb8]">
                角色卡名称
              </label>
              <input
                id="dsh-card-name"
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-[#0d0c0e] border border-[#342e35] text-xs text-[#f4ecda] focus:outline-none focus:border-[#c89b54]"
              />
            </div>

            <div className="p-3 rounded-md bg-[#161318] border border-[#2c2530] flex flex-col justify-center">
              <StatGaugeBar
                label="MVU 单楼状态包体积"
                value={Math.max(1, Math.round(bundleV3.meta.mvuPayloadBytes / 1024))}
                max={mvuCapKb}
                segments={4}
                tone="emerald"
                statusText={`card.json ${cardKb} KB · 合规`}
              />
            </div>
          </div>

          {tab === 'card' && (
            <div className="space-y-4">
              {/* New Painted Ensemble Card Cover Showcase + Bundled Plugin Manifest */}
              <div className="p-4 rounded-lg bg-[#1b1721] border border-[#59472e] grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-4">
                  <div className="relative rounded-lg overflow-hidden border border-[#8c6b3b] shadow-xl aspect-[3/4] bg-[#141118]">
                    <img
                      src={CARD_COVER_ART}
                      alt="灰轮行会群像卡面"
                      className="w-full h-full object-cover object-center brightness-[1.06]"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-[#120f16] via-[#120f16]/75 to-transparent">
                      <div className="text-[11px] font-semibold text-[#f7eed9]">
                        embeded://assets/icon/images/main.jpg
                      </div>
                      <div className="text-[10px] text-[#e0b86b]">
                        篝火守夜群像封面（奥德里克 · 维斯佩拉 · 凯尔 · 米拉）
                      </div>
                    </div>
                  </div>
                </div>
                <div className="md:col-span-8 space-y-3">
                  <div>
                    <div className="font-display text-base font-bold text-[#faf2df]">
                      1:1 全屏沉浸式 GameMode 插件 · {bundleV3.dsh_manifest.plugins[0]?.name}
                    </div>
                    <p className="mt-1 text-xs text-[#d6cbb6] leading-relaxed">
                      导入 DSH Tavern 后默认以全屏沉浸式网页视图启动（亦可随时一键切回宿主聊天栏与状态面板）：
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded bg-[#231e2a] border border-[#3d3444]">
                      <div className="font-semibold text-[#f0cb7f]">2.5D 大篷车与全屏特写</div>
                      <div className="mt-0.5 text-[11px] text-[#cfc5b0]">
                        内嵌全列编队、铁匠炉、医疗篷、主帅厢四套绘制底板，支持 0-Token 设施升级与遗物镶嵌。
                      </div>
                    </div>
                    <div className="p-2.5 rounded bg-[#231e2a] border border-[#3d3444]">
                      <div className="font-semibold text-[#f0cb7f]">同伴立绘、排班与详档</div>
                      <div className="mt-0.5 text-[11px] text-[#cfc5b0]">
                        6 位同伴肖像、排班在场隔离、每日夜谈点验与三阶秘密解锁，一键 @呼叫进对话栏。
                      </div>
                    </div>
                    <div className="p-2.5 rounded bg-[#231e2a] border border-[#3d3444]">
                      <div className="font-semibold text-[#f0cb7f]">手绘羊皮大舆图与商市</div>
                      <div className="mt-0.5 text-[11px] text-[#cfc5b0]">
                        碎疆走廊全图与 6 处据点绘景，支持 0-Token 拔营迁徙、委托悬赏与集镇黑市买卖。
                      </div>
                    </div>
                    <div className="p-2.5 rounded bg-[#231e2a] border border-[#3d3444]">
                      <div className="font-semibold text-[#f0cb7f]">探索遭遇、图鉴与快捷输入</div>
                      <div className="mt-0.5 text-[11px] text-[#cfc5b0]">
                        2d6 探索、火油/石灰/圣击战斗、异怪弱点图鉴及对话输入框上方快捷行动栏。
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-[#1b1721] border border-[#38303e] space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#f0cb7f]">系统指令 · System Prompt</span>
                    <button
                      type="button"
                      onClick={() => handleCopyText('sys', bundleV3.card.data.system_prompt)}
                      className="text-[11px] text-[#c7bba7] hover:text-[#faf2df] flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === 'sys' ? <Check className="w-3 h-3 text-[#89c996]" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === 'sys' ? '已复制' : '复制'}</span>
                    </button>
                  </div>
                  <textarea
                    rows={8}
                    value={customPrompt || bundleV3.card.data.system_prompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    className="w-full p-2.5 rounded bg-[#131018] border border-[#3c3442] text-xs text-[#ebe1cd] leading-relaxed focus:outline-none focus:border-[#c89b54]"
                  />
                </div>

                <div className="p-4 rounded-lg bg-[#1b1721] border border-[#38303e] space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#f0cb7f]">开场白 · First Message</span>
                    <button
                      type="button"
                      onClick={() => handleCopyText('first', bundleV3.card.data.first_mes)}
                      className="text-[11px] text-[#c7bba7] hover:text-[#faf2df] flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === 'first' ? <Check className="w-3 h-3 text-[#89c996]" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === 'first' ? '已复制' : '复制'}</span>
                    </button>
                  </div>
                  <div className="p-3 rounded bg-[#131018] border border-[#3c3442] text-xs text-[#ebe1cd] leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {bundleV3.card.data.first_mes}
                  </div>
                  <div className="text-[11px] text-[#b5aa98]">
                    另附 {bundleV3.card.data.alternate_greetings.length} 条不同出身开场白（均以 &lt;mvu-status/&gt; 结尾）。
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[#161318] border border-[#2e2732] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#d7ccb8]">角色简介 · 场景 · 示范对话</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        'desc',
                        `${bundleV3.card.data.description}\n\n[场景]\n${bundleV3.card.data.scenario}\n\n[示例]\n${bundleV3.card.data.mes_example}`
                      )
                    }
                    className="text-[11px] text-[#b8ae9c] hover:text-[#f4ecda] flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === 'desc' ? <Check className="w-3 h-3 text-[#7db388]" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === 'desc' ? '已复制' : '复制全文'}</span>
                  </button>
                </div>
                <p className="text-xs text-[#cfc5b0] leading-relaxed whitespace-pre-wrap">
                  {bundleV3.card.data.description}
                </p>
                <div className="pt-2 border-t border-[#262129] text-xs text-[#b8ae9c] whitespace-pre-wrap leading-relaxed">
                  {bundleV3.card.data.mes_example}
                </div>
              </div>
            </div>
          )}

          {tab === 'lorebook' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {CATEGORY_LABELS.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setLoreCategory(cat.id)}
                      className={`py-1 px-2.5 rounded border text-xs cursor-pointer whitespace-nowrap ${
                        loreCategory === cat.id
                          ? 'bg-[#c89b54]/20 border-[#c89b54] text-[#f4ecda]'
                          : 'bg-[#151218] border-[#2a242d] text-[#968c7d] hover:text-[#e6dec8]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 text-[#8d8374] absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder="检索词条关键词或正文..."
                    className="w-full pl-8 pr-3 py-1.5 rounded bg-[#0d0c0e] border border-[#322b35] text-xs text-[#f4ecda] focus:outline-none focus:border-[#c89b54]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3.5 rounded-lg bg-[#161318] border border-[#2c2530] space-y-2 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f4ecda] truncate">
                            {entry.comment}
                          </div>
                          <div className="text-[11px] font-data text-[#c89b54] mt-0.5 truncate">
                            {entry.enabled ? (entry.constant ? '常驻激活' : '关键词触发') : '初始化词条'} · 权重{' '}
                            {entry.insertion_order} ·{' '}
                            {entry.keys.length > 0 ? `词: ${entry.keys.join(' / ')}` : '无触发词'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyText(`lore_${entry.id}`, entry.content)}
                          className="p-1 rounded border border-[#322c36] text-[#a59b8b] hover:text-[#f4ecda] hover:border-[#c89b54] cursor-pointer shrink-0"
                          title="复制词条正文"
                        >
                          {copiedId === `lore_${entry.id}` ? (
                            <Check className="w-3.5 h-3.5 text-[#7db388]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <p className="text-xs text-[#cfc5b0] leading-relaxed whitespace-pre-wrap max-h-36 overflow-y-auto pr-1">
                        {entry.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'mvu' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-[#161318] border border-[#2c2530] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#e6c27a]">
                    MVU 状态栏与 regex_scripts 合规检查（零字面 $ · ≤720 KB）
                  </span>
                  <span className="font-data text-[#7db388]">
                    {hasUnescapedDollar
                      ? '检测到 $ 警告'
                      : `校验通过 · 0 处 $ 字符 · ${bundleV3.card.data.extensions.regex_scripts.length} 条正则脚本`}
                  </span>
                </div>
                <div className="rounded border border-[#2a242c] bg-[#121015] p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between border-b border-[#2b242d] pb-2">
                    <strong className="text-sm text-[#f4ecda]">
                      灰轮行会 · {String(mvuWorld['据点'] || '苔石古堡暗桩')}（
                      {String(mvuWorld['场景模式'] || '篝火驻扎')}）
                    </strong>
                    <span className="font-data text-[#c89b54]">
                      第 {mvuWorld['天数']} 天 {String(mvuWorld['小时']).padStart(2, '0')}:00 ·{' '}
                      {String(mvuWorld['天气'])}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-data">
                    <div className="rounded bg-[#18151b] border border-[#2c2630] p-2">
                      第纳尔钱袋:{' '}
                      <b className="text-[#e6c27a]">{mvuCaravan['第纳尔']}</b>
                    </div>
                    <div className="rounded bg-[#18151b] border border-[#2c2630] p-2">
                      口粮/燃料:{' '}
                      <b>
                        {mvuCaravan['口粮']} / {mvuCaravan['燃料']}
                      </b>
                    </div>
                    <div className="rounded bg-[#18151b] border border-[#2c2630] p-2">
                      车体耐久:{' '}
                      <b className="text-[#7db388]">
                        {mvuCaravan['车体耐久']}/{mvuCaravan['耐久上限']}
                      </b>
                    </div>
                    <div className="rounded bg-[#18151b] border border-[#2c2630] p-2">
                      士气/动荡:{' '}
                      <b>
                        {mvuCaravan['士气']} / {mvuWorld['灰月动荡']}
                      </b>
                    </div>
                  </div>
                  <div className="text-[11px] text-[#b8ae9c]">
                    团长：{String(mvuLeader['姓名'])}（HP {mvuLeader['生命']}/{mvuLeader['生命上限']} · 压力{' '}
                    {mvuLeader['压力']}）｜ 敌情：{String(mvuWorld['当前敌情'] || '无')}
                  </div>
                </div>

                <div className="relative rounded bg-[#0e0c10] border border-[#2a242c] p-3">
                  <button
                    type="button"
                    onClick={() => handleCopyText('mvu_html', bundleV3.status_html)}
                    className="absolute top-2.5 right-2.5 py-1 px-2 rounded border border-[#352f38] bg-[#161318] text-[11px] text-[#d7ccb8] hover:border-[#c89b54] flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === 'mvu_html' ? (
                      <Check className="w-3 h-3 text-[#7db388]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedId === 'mvu_html' ? '已复制 HTML' : '复制状态栏 HTML'}</span>
                  </button>
                  <pre className="text-[11px] font-data text-[#9b9181] overflow-x-auto max-h-40 leading-relaxed">
                    {bundleV3.status_html}
                  </pre>
                </div>
              </div>

              <EngravedDivider label="初始 MVU 变量结构 (stat_data · [initvar])" />

              <div className="relative p-3.5 rounded-lg bg-[#0e0c10] border border-[#2a242c]">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      'mvu_json',
                      JSON.stringify(bundleV3.mvu_initial_state, null, 2)
                    )
                  }
                  className="absolute top-3 right-3 py-1 px-2.5 rounded border border-[#352f38] bg-[#161318] text-[11px] text-[#d7ccb8] hover:border-[#c89b54] flex items-center gap-1 cursor-pointer"
                >
                  {copiedId === 'mvu_json' ? (
                    <Check className="w-3 h-3 text-[#7db388]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>{copiedId === 'mvu_json' ? '已复制' : '复制 MVU JSON'}</span>
                </button>
                <pre className="text-[11px] font-data text-[#cfc5b0] overflow-x-auto max-h-64 leading-relaxed">
                  {JSON.stringify(bundleV3.mvu_initial_state, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer Download Bar */}
        <div className="px-5 py-3.5 border-t border-[#38303e] bg-[#141118] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs font-data text-[#89c996] min-h-[18px]">
            {downloadNotice ||
              `DSH Tavern 插件化卡包就绪（dsh.json + card.json + 卡内插件 + ${
                includeImages ? `${bundleV3.asset_manifest.length + bundleV3.plugin_assets_count} 份原画` : '纯代码'
              }）`}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadLorebook}
              className="py-2 px-3 rounded border border-[#3c343e] bg-[#18151b] hover:border-[#c89b54] text-xs text-[#e6dec8] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#c89b54]" />
              <span>导出世界书 (.json)</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCcv2}
              className="py-2 px-3 rounded border border-[#4a3e2e] bg-[#1c1814] hover:border-[#c89b54] text-xs text-[#f4ecda] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileJson className="w-3.5 h-3.5 text-[#e6c27a]" />
              <span>导出酒馆卡 CCv2 (.json)</span>
            </button>
            <button
              type="button"
              disabled={isPackingZip}
              onClick={handleDownloadDshcard}
              className="py-2 px-4 rounded bg-[#c89b54] hover:bg-[#d8ab62] disabled:opacity-60 text-[#110f12] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              {isPackingZip ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{isPackingZip ? '正在封装 ZIP...' : '导出 .dshcard 卡包 (ZIP)'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
