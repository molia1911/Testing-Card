import { buildZipArchive, crc32Bytes, ZipInputEntry } from '../utils/zip';
import {
  Companion,
  Contract,
  FactionId,
  GameState,
  OriginPreset,
} from './types';
import {
  CARD_COVER_ART,
  createInitialCompanions,
  createInitialContracts,
  createInitialInventory,
  ENEMY_TEMPLATES,
  FACTION_META,
  ORIGIN_PRESETS,
  PERK_CATALOG,
  WORLD_NODES,
} from './world';
import {
  buildPluginClientScript,
  buildPluginHostScript,
  buildPluginPackageJson,
  DSH_GAMEMODE_KEY,
  DSH_PLUGIN_NAME,
  DSH_PLUGIN_PREFIX,
  getPluginAssetDescriptors,
} from './dshPluginBuilder';

export interface LorebookEntry {
  id: number;
  keys: string[];
  secondary_keys: string[];
  comment: string;
  content: string;
  constant: boolean;
  selective: boolean;
  insertion_order: number;
  position: number;
  enabled: boolean;
  extensions: Record<string, unknown>;
  category: 'mvu' | 'world' | 'location' | 'faction' | 'companion' | 'bestiary' | 'rules';
}

export interface DshRegexScript {
  id: string;
  scriptName: string;
  findRegex: string;
  replaceString: string;
  placement: number[];
  disabled: boolean;
  markdownOnly: boolean;
  promptOnly: boolean;
  runOnEdit: boolean;
}

export interface DshManifest {
  format: 'dshcard';
  formatVersion: 1;
  card: {
    version: string;
    title: string;
    author: string;
  };
  requires: {
    tavernApi: number;
  };
  defaults?: {
    stage: boolean;
  };
  plugins: Array<{
    name: string;
    path: string;
    purpose: string;
  }>;
}

export interface CardAssetEntry {
  type: 'icon' | 'emotion';
  uri: string;
  name: string;
  ext: string;
  sourceUrl: string;
  zipPath: string;
}

export interface CharacterCardBundle {
  spec: 'chara_card_v2' | 'chara_card_v3';
  spec_version: string;
  dsh_manifest: DshManifest;
  asset_manifest: CardAssetEntry[];
  plugin_files: Array<{ path: string; content: string }>;
  plugin_assets_count: number;
  meta: {
    sourceMode: 'preset' | 'current_save';
    mvuPayloadBytes: number;
    mvuLimitBytes: number;
    cardJsonBytes: number;
    hasDollarInStatusHtml: boolean;
  };
  card: {
    spec: 'chara_card_v2' | 'chara_card_v3';
    spec_version: string;
    data: {
      name: string;
      description: string;
      personality: string;
      scenario: string;
      first_mes: string;
      alternate_greetings: string[];
      mes_example: string;
      creator_notes: string;
      system_prompt: string;
      post_history_instructions: string;
      tags: string[];
      creator: string;
      character_version: string;
      assets?: Array<{ type: string; uri: string; name: string; ext: string }>;
      character_book: {
        name: string;
        description: string;
        scan_depth: number;
        token_budget: number;
        recursive_scanning: boolean;
        entries: Array<Omit<LorebookEntry, 'category'>>;
      };
      extensions: {
        tavern_helper: {
          scripts: unknown[];
          variables: Record<string, unknown>;
        };
        regex_scripts: DshRegexScript[];
        dsh_tavern: {
          schemaVersion: 1;
          assetBindings: {
            boundPackIds: string[];
          };
          stage: {
            enabled: boolean;
          };
          gameMode: string;
        };
      };
    };
  };
  status_html: string;
  mvu_initial_state: Record<string, unknown>;
  lorebook_preview: LorebookEntry[];
}

export const MVU_MAX_FLOOR_BYTES = 720 * 1024; // 720 KB

export function buildMvuInitialState(
  state: GameState | null,
  originPreset: OriginPreset
): Record<string, unknown> {
  const companions = state?.companions?.length ? state.companions : createInitialCompanions();
  const inv = state?.inventory?.length ? state.inventory : createInitialInventory(originPreset.extraItems);

  const companionTemplate = {
    姓名: '',
    头衔: '',
    定位: '',
    排班: '随行',
    在场: true,
    已招募: true,
    存活: true,
    生命: 30,
    生命上限: 30,
    压力: 20,
    信任: 40,
    法术位: 0,
    弩矢: 0,
    当前行动: '守在篝火与车阵旁',
  };

  const companionMap: Record<string, unknown> = {
    $meta: { extensible: true, template: companionTemplate },
  };

  const assignMap: Record<string, string> = {
    escort: '随行',
    guard: '守备',
    forage: '踩点',
    forge: '修车',
    rest: '养伤',
  };

  companions.forEach((c) => {
    const isPresent =
      c.recruited &&
      c.alive &&
      !c.departed &&
      (state ? (state.sceneMode === 'camp' ? c.assignment !== 'forage' : c.assignment === 'escort') : c.assignment !== 'forage');
    companionMap[c.name] = {
      姓名: c.name,
      头衔: c.title,
      定位: c.role,
      排班: assignMap[c.assignment] || '随行',
      在场: isPresent,
      已招募: c.recruited,
      存活: c.alive && !c.departed,
      生命: c.hp,
      生命上限: c.maxHp,
      压力: c.stress,
      信任: c.trust,
      法术位: c.spellSlots,
      弩矢: c.ammo,
      当前行动: !c.alive
        ? '已阵亡'
        : c.departed
        ? '已离队'
        : !c.recruited
        ? '酒馆待招募'
        : c.assignment === 'forage'
        ? '外出踩点搜寻'
        : c.assignment === 'forge'
        ? '随车炉火修缮'
        : c.assignment === 'rest'
        ? '医疗篷休养'
        : '随行护卫',
    };
  });

  const nodeObj = WORLD_NODES.find((n) => n.id === state?.nodeId) || WORLD_NODES[1];
  const sceneMap: Record<string, string> = {
    camp: '篝火驻扎',
    town: '集镇交涉',
    explore: '荒野潜行',
    crisis: '遭遇危机',
  };

  const ownedSummary = inv
    .filter((i) => i.qty > 0)
    .map((i) => `${i.name}×${i.qty}`);

  return {
    $meta: {
      limits: {
        '世界/幕数': { min: 1, max: 5, integer: true, clamp: true },
        '世界/天数': { min: 1, max: 999, integer: true, clamp: true },
        '世界/小时': { min: 0, max: 23, integer: true, clamp: true },
        '世界/灰月动荡': { min: 0, max: 100, integer: true, clamp: true },
        '车队/第纳尔': { min: 0, max: 99999, integer: true, clamp: true },
        '车队/口粮': { min: 0, max: 999, integer: true, clamp: true },
        '车队/燃料': { min: 0, max: 999, integer: true, clamp: true },
        '车队/车体耐久': { min: 0, max: 160, integer: true, clamp: true },
        '车队/士气': { min: 0, max: 100, integer: true, clamp: true },
        '团长/生命': { min: 0, max: 80, integer: true, clamp: true },
        '团长/压力': { min: 0, max: 100, integer: true, clamp: true },
        '队伍/*/生命': { min: 0, max: 80, integer: true, clamp: true },
        '队伍/*/压力': { min: 0, max: 100, integer: true, clamp: true },
        '队伍/*/信任': { min: 0, max: 100, integer: true, clamp: true },
      },
    },
    世界: {
      幕数: state?.chapter ?? 1,
      章节: state?.chapterTitle ?? '第一幕：碎疆初驻',
      天数: state?.day ?? 1,
      小时: state?.hour ?? 19,
      天气: state?.weather ?? '冷雾',
      据点: nodeObj.name,
      场景模式: state ? sceneMap[state.sceneMode] : '篝火驻扎',
      灰月动荡: state?.worldTension ?? 14,
      当前敌情: state?.activeEncounter
        ? `${state.activeEncounter.name}（HP ${state.activeEncounter.hp}/${state.activeEncounter.maxHp}）`
        : '无',
    },
    团长: {
      姓名: state?.playerName || '格雷文',
      出身: state?.originTitle || originPreset.title,
      武力: state?.playerStats.might ?? originPreset.stats.might,
      机巧: state?.playerStats.guile ?? originPreset.stats.guile,
      学识: state?.playerStats.lore ?? originPreset.stats.lore,
      生命: state?.playerStats.hp ?? 30,
      生命上限: state?.playerStats.maxHp ?? 30,
      压力: state?.playerStats.stress ?? 12,
    },
    车队: {
      第纳尔: state?.caravan.gold ?? originPreset.startGold,
      口粮: state?.caravan.rations ?? originPreset.startRations,
      燃料: state?.caravan.fuel ?? originPreset.startFuel,
      车体耐久: state?.caravan.hull ?? originPreset.startHull,
      耐久上限: state?.caravan.maxHull ?? 100,
      士气: state?.caravan.morale ?? 72,
    },
    势力声望: {
      铁冠议会: state?.factions.iron_crown ?? originPreset.factionBonus.iron_crown ?? 0,
      白银商会: state?.factions.silver_guild ?? originPreset.factionBonus.silver_guild ?? 0,
      灰袍圣座: state?.factions.ashen_see ?? originPreset.factionBonus.ashen_see ?? 0,
      夜鸦兄弟会: state?.factions.night_crows ?? originPreset.factionBonus.night_crows ?? 0,
    },
    行囊: ownedSummary,
    队伍: companionMap,
  };
}

export function buildMvuUpdateRules(): string {
  return [
    '你负责维护《灰轮行会》的 MVU 状态，只使用当前变量快照与本轮正文已经发生的客观事实，通过 mvu_submit_update 提交 JSON Pointer 变更；无变化时提交空 operations。',
    '核心变量路径（相对于 stat_data）：',
    '1) /世界/天数、/世界/小时、/世界/天气、/世界/据点、/世界/场景模式、/世界/灰月动荡、/世界/当前敌情：仅在时间流逝、移动据点、开战或终战时更新。',
    '2) /团长/生命、/团长/压力、/车队/第纳尔、/车队/口粮、/车队/燃料、/车队/车体耐久、/车队/士气：严格按消耗与受伤事实增减（支持 delta），禁止凭空生钱或无中生有。',
    '3) /势力声望/铁冠议会、白银商会、灰袍圣座、夜鸦兄弟会：仅在完成委托、贿赂冲突或派系抉择后微调。',
    '4) /行囊：物品列表字符串数组，新增或耗尽道具时以 replace 更新。',
    '5) /队伍/<姓名>：离队或外出踩点时将「在场」设为 false、更新「排班」与「当前行动」，不要删除人物对象；同伴生命、压力、信任、法术位、弩矢按本轮战斗与对话事实结算。',
    '严禁在正文里输出状态栏 HTML、代码块或 UpdateVariable 文本。',
  ].join('\n');
}

export function buildSanitizedMvuStatusHtml(): string {
  // Strictly avoids literal currency/template dollar characters per DSH Tavern regex_scripts rule
  return [
    '<!doctype html>',
    '<html lang="zh-CN">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<style>',
    '*{box-sizing:border-box}',
    'body{margin:0;font:13px/1.5 system-ui,-apple-system,sans-serif;color:var(--dsh-theme-text,#e6dec8);background:transparent}',
    '.panel{background:var(--dsh-theme-surface,#141117);border:1px solid var(--dsh-theme-border,#4a3e2e);border-radius:8px;padding:12px 14px}',
    '.head{display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid var(--dsh-theme-border,#2d2630);padding-bottom:8px;margin-bottom:10px}',
    '.title{font-weight:700;font-size:14px;color:var(--dsh-theme-text,#f4ecda)}',
    '.clock{font-family:monospace;font-size:12px;color:var(--dsh-theme-accent,#c89b54)}',
    '.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin-bottom:10px}',
    '.cell{background:var(--dsh-theme-bg,#0f0d11);border:1px solid var(--dsh-theme-border,#2a242c);border-radius:6px;padding:7px 9px}',
    '.lbl{font-size:11px;color:var(--dsh-theme-muted,#9e9484)}',
    '.val{font-family:monospace;font-weight:600;margin-top:2px}',
    '.bar{height:5px;background:var(--dsh-theme-border,#2a242c);border-radius:3px;overflow:hidden;margin-top:4px}',
    '.bar i{display:block;height:100%;background:var(--dsh-theme-accent,#c89b54);transition:width .25s ease}',
    '.sub{font-size:12px;color:var(--dsh-theme-muted,#b8ae9c);margin-bottom:8px}',
    '.actions{display:flex;flex-wrap:wrap;gap:6px}',
    '.btn{background:var(--dsh-theme-bg,#18151b);color:var(--dsh-theme-text,#f0e7d5);border:1px solid var(--dsh-theme-border,#493e32);border-radius:4px;padding:4px 9px;font-size:11px;cursor:pointer}',
    '.btn:hover{border-color:var(--dsh-theme-accent,#c89b54)}',
    '</style>',
    '</head>',
    '<body>',
    '<section class="panel">',
    '  <div class="head">',
    '    <span class="title">灰轮行会 · <span data-mvu="/世界/据点">苔石古堡暗桩</span>（<span data-mvu="/世界/场景模式">篝火驻扎</span>）</span>',
    '    <span class="clock">第 <span data-mvu="/世界/天数">1</span> 天 <span data-mvu="/世界/小时">19</span>:00 · <span data-mvu="/世界/天气">冷雾</span></span>',
    '  </div>',
    '  <div class="grid">',
    '    <div class="cell"><div class="lbl">第纳尔钱袋</div><div class="val" data-mvu="/车队/第纳尔">155</div></div>',
    '    <div class="cell"><div class="lbl">口粮 / 燃料</div><div class="val"><span data-mvu="/车队/口粮">9</span> / <span data-mvu="/车队/燃料">6</span></div></div>',
    '    <div class="cell"><div class="lbl">车体耐久</div><div class="val"><span data-mvu="/车队/车体耐久">78</span>/<span data-mvu="/车队/耐久上限">100</span></div><div class="bar"><i data-mvu-width="/车队/车体耐久" data-max="100"></i></div></div>',
    '    <div class="cell"><div class="lbl">士气 / 动荡</div><div class="val"><span data-mvu="/车队/士气">72</span> / <span data-mvu="/世界/灰月动荡">14</span></div><div class="bar"><i data-mvu-width="/车队/士气" data-max="100"></i></div></div>',
    '  </div>',
    '  <div class="sub">团长：<span data-mvu="/团长/姓名">格雷文</span>（HP <span data-mvu="/团长/生命">30</span>/<span data-mvu="/团长/生命上限">30</span> · 压力 <span data-mvu="/团长/压力">12</span>）｜ 敌情：<span data-mvu="/世界/当前敌情">无</span></div>',
    '  <div class="actions">',
    '    <button type="button" class="btn" onclick="triggerSlash(\'/setinput 探索当前据点周边\')">探索周边</button>',
    '    <button type="button" class="btn" onclick="triggerSlash(\'/setinput 清点车队物资与伤员，准备扎营长休\')">扎营长休</button>',
    '    <button type="button" class="btn" onclick="triggerSlash(\'/setinput @奥德里克爵士 今晚守夜怎么看？\')">询问奥德里克</button>',
    '    <button type="button" class="btn" onclick="triggerSlash(\'/setinput @维斯佩拉 检查一下药箱和车底暗格\')">询问维斯佩拉</button>',
    '  </div>',
    '</section>',
    '<script>',
    '(function () {',
    '  function get(data, path) {',
    '    return path.split("/").slice(1).reduce(function (val, key) {',
    '      return val == null ? undefined : val[key];',
    '    }, data);',
    '  }',
    '  function render() {',
    '    var data = (window.Mvu && Mvu.getMvuData({ type: "message", message_id: "latest" }).stat_data) || {};',
    '    document.querySelectorAll("[data-mvu]").forEach(function (el) {',
    '      var v = get(data, el.dataset.mvu);',
    '      if (v != null && v !== "") el.textContent = String(v);',
    '    });',
    '    document.querySelectorAll("[data-mvu-width]").forEach(function (el) {',
    '      var v = Number(get(data, el.dataset.mvuWidth));',
    '      if (!Number.isFinite(v)) return;',
    '      var max = Number(el.dataset.max) || 100;',
    '      el.style.width = Math.max(0, Math.min(100, (v / max) * 100)) + "%";',
    '    });',
    '  }',
    '  if (typeof waitGlobalInitialized === "function") {',
    '    waitGlobalInitialized("Mvu").then(function () {',
    '      new Set([Mvu.events.VARIABLE_INITIALIZED, Mvu.events.VARIABLE_UPDATE_ENDED].concat(Object.values(tavern_events || {}))).forEach(function (ev) {',
    '        eventOn(ev, render);',
    '      });',
    '      render();',
    '    });',
    '  }',
    '})();',
    '</script>',
    '</body>',
    '</html>',
  ].join('\n');
}

function formatCompanionProfile(c: Companion): string {
  const secretLines = c.secrets
    .map((s) => `  - [第${s.tier}阶秘密｜需第${s.minDay}天且信任≥${s.minTrust}] ${s.title}：${s.text}`)
    .join('\n');
  return [
    `【${c.name}｜${c.title}】`,
    `定位：${c.role} ｜ 阵营印记：${c.factionTag} ｜ 日薪：${c.dailyWage}第纳尔`,
    `面板：HP ${c.hp}/${c.maxHp} ｜ 压力 ${c.stress}/100 ｜ 信任 ${c.trust}/100` +
      (c.maxSpellSlots > 0 ? ` ｜ 1环法术位 ${c.spellSlots}/${c.maxSpellSlots}` : '') +
      (c.maxAmmo > 0 ? ` ｜ 镀银弩矢 ${c.ammo}/${c.maxAmmo}` : ''),
    `性情与行为准绳：${c.personaPrompt}`,
    c.dislikedBy ? `队内摩擦倾向：常与 ${c.dislikedBy} 产生理念分歧` : '',
    `秘密阶梯（未解锁前严禁在正文主动剧透）：\n${secretLines}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildLorebookEntries(
  state: GameState | null,
  mvuInitialState: Record<string, unknown>
): LorebookEntry[] {
  const companions = state?.companions?.length ? state.companions : createInitialCompanions();
  const inv = state?.inventory?.length ? state.inventory : createInitialInventory({});
  const contracts: Contract[] = state?.contracts?.length
    ? state.contracts
    : createInitialContracts();

  const entries: LorebookEntry[] = [];
  let id = 0;

  // MVU Init & Update entries (exact DSH Tavern MVU convention)
  entries.push({
    id: id++,
    keys: [],
    secondary_keys: [],
    comment: '[initvar]灰轮行会初始状态',
    category: 'mvu',
    constant: false,
    selective: false,
    insertion_order: 100,
    position: 0,
    enabled: false,
    extensions: {},
    content: JSON.stringify(mvuInitialState, null, 2),
  });

  entries.push({
    id: id++,
    keys: [],
    secondary_keys: [],
    comment: '[mvu_update]灰轮行会变量更新规则',
    category: 'mvu',
    constant: true,
    selective: false,
    insertion_order: 100,
    position: 0,
    enabled: true,
    extensions: {},
    content: buildMvuUpdateRules(),
  });

  // Constant index entry per DSH Tavern worldbook-entries.md guidance
  const indexLines = [
    '<lorebook_index>',
    '下列《灰轮行会》档案平时不在上下文中。写到相关地点、人物、强敌、物品或委托之前，先用 query_lorebook（action: "read" 按完整标题读取，或 action: "search" 搜索关键词）查清后再描写，不凭空编造设定：',
    '- 势力·碎疆四方势力：涉及铁冠议会、白银商会、灰袍圣座、夜鸦兄弟会或税卡/黑市交涉时',
    ...WORLD_NODES.map((n) => `- 地点·${n.name}：车队行军前往、驻扎或提到该地风貌与产出时`),
    ...companions.map((c) => `- 人物·${c.name}：该同伴出场、开口对话、被提及或涉及身世秘密时`),
    '- 物品·行囊物资与违禁品：玩家使用、买卖火油、石灰粉、熏香、灰烬盐、旧银徽等道具时',
    '- 图鉴·碎疆异怪与首领弱点：遭遇怪物或触发矿坑母巢缝合兽、断戟黑铠督军首领战时',
    '- 委托·密约悬赏榜：玩家查看悬赏、讨论接单或核对赏金截止天数时',
    '</lorebook_index>',
  ];

  entries.push({
    id: id++,
    keys: ['资料索引', '目录'],
    secondary_keys: [],
    comment: '资料索引',
    category: 'rules',
    constant: true,
    selective: false,
    insertion_order: 98,
    position: 0,
    enabled: true,
    extensions: {},
    content: indexLines.join('\n'),
  });

  // Constant core world & rules (pure static lore, NO {{user}}/{{char}} macros)
  entries.push({
    id: id++,
    keys: ['碎疆走廊', '灰轮行会', '灰月动荡'],
    secondary_keys: ['黑潮', '暗黑奇幻'],
    comment: '设定·碎疆走廊与灰月动荡',
    category: 'world',
    constant: true,
    selective: false,
    insertion_order: 96,
    position: 0,
    enabled: true,
    extensions: {},
    content: [
      '【碎疆走廊与灰月动荡】旧帝国崩溃后在边境遗留的半封闭险地，官道泥泞、税卡横行、废弃矿坑与诅咒圣堂交错。',
      '玩家统领的「灰轮行会」依靠三驾改装大篷车队在走廊内穿行求生，随时面对黑潮与灰月动荡度上升带来的危机。第 3 幕后将在锈血矿坑与断戟高地唤醒终局首领。',
      '文风准绳：冷峻克制的暗黑低魔西幻（近似《极乐迪斯科》与《暗黑地牢》），一切物资消耗、负伤、精神崩解与背叛皆具沉重质感，杜绝爽文套话。',
    ].join('\n'),
  });

  entries.push({
    id: id++,
    keys: ['大篷车', '口粮', '燃料', '修车', '专精'],
    secondary_keys: ['铁匠炉', '医疗篷', '主帅厢车'],
    comment: '规则·三驾大篷车与每日消耗',
    category: 'rules',
    constant: true,
    selective: false,
    insertion_order: 94,
    position: 0,
    enabled: true,
    extensions: {},
    content: [
      '【三驾大篷车编制】主帅厢车（Lv.1~3，每级车体耐久上限 +20）、随车铁匠炉（Lv.1~2，提高修车回复）、医疗篷车（Lv.1~2，提高养伤回血）。',
      '【每日消耗】过夜长休消耗口粮（存活同伴数 + 1）与同伴日薪；连续断粮断薪会导致士气溃散甚至同伴决裂离队。',
      '【行会历练专精】' + PERK_CATALOG.map((p) => `${p.name}(${p.cost}点)：${p.desc}`).join('；'),
    ].join('\n'),
  });

  entries.push({
    id: id++,
    keys: ['2d6检定', '在场隔离', '排班', '渡鸦传讯', '越权作弊'],
    secondary_keys: ['骰子', '议和', '贿赂'],
    comment: '规则·2d6检定与在场隔离',
    category: 'rules',
    constant: true,
    selective: false,
    insertion_order: 92,
    position: 0,
    enabled: true,
    extensions: {},
    content: [
      '【2d6 检定】2d6 + 对应属性（武力/机巧/学识）+ 道具加成：DC 6（轻松）/ DC 9（普通）/ DC 12（艰险）。分大成功、成功、代价成功、失利四档。',
      '【在场隔离】仅排班为随行、守备、修车或养伤且当前在场的同伴能听见对话并回应；外派踩点或已离队/阵亡者严禁突然插话或读心，只能通过渡鸦传讯联络。',
      '【禁止越权作弊】玩家凭空变出未持有的金币、装备或宣称直接秒杀强敌时，一律判定为高压幻觉或虚张声势落空。',
    ].join('\n'),
  });

  // Selective entries (all keywords appear inside content!)
  entries.push({
    id: id++,
    keys: ['铁冠议会', '白银商会', '灰袍圣座', '夜鸦兄弟会'],
    secondary_keys: ['势力', '声望'],
    comment: '势力·碎疆四方势力',
    category: 'faction',
    constant: false,
    selective: true,
    insertion_order: 86,
    position: 0,
    enabled: true,
    extensions: {},
    content: [
      '【碎疆四方势力声望法则】',
      ...(Object.keys(FACTION_META) as FactionId[]).map((fid) => {
        const meta = FACTION_META[fid];
        const current = state?.factions?.[fid];
        return `- ${meta.name}：${meta.desc}${
          typeof current === 'number' ? `（当前声望 ${current > 0 ? `+${current}` : current}）` : ''
        }`;
      }),
    ].join('\n'),
  });

  WORLD_NODES.forEach((node, index) => {
    const shortSub = node.subtitle.split('·')[0].trim();
    const marketNotes = node.marketMultiplier
      ? Object.entries(node.marketMultiplier)
          .map(([itemId, mult]) => `${itemId}×${mult}`)
          .join('、')
      : '';
    entries.push({
      id: id++,
      keys: [node.name, shortSub],
      secondary_keys: [node.id],
      comment: `地点·${node.name}`,
      category: 'location',
      constant: false,
      selective: true,
      insertion_order: 80 - index,
      position: 0,
      enabled: true,
      extensions: {},
      content: [
        `【${node.name}】定位：${shortSub} ｜ ${node.subtitle}（危险评级：${'★'.repeat(node.danger)}）`,
        node.desc,
        `商市情况：${node.hasMarket ? '设有集镇市集或黑市交易点' : '荒野地段，无常规商铺'}${
          marketNotes ? ` ｜ 物价倍率：${marketNotes}` : ''
        }`,
        `常见探索产出：${node.lootPool.join('、')} ｜ 常见敌情：${node.encounterPool.join('、')}`,
      ].join('\n'),
    });
  });

  companions.forEach((c, index) => {
    entries.push({
      id: id++,
      keys: [c.name, c.title, c.factionTag],
      secondary_keys: [c.id],
      comment: `人物·${c.name}`,
      category: 'companion',
      constant: false,
      selective: true,
      insertion_order: 70 - index,
      position: 1,
      enabled: true,
      extensions: {},
      content: formatCompanionProfile(c),
    });
  });

  entries.push({
    id: id++,
    keys: ['火油', '石灰粉', '火球术残卷', '亚麻绷带', '苦艾膏', '熏香', '镀银弩矢', '灰烬盐', '旧银徽'],
    secondary_keys: ['松脂火把', '粗炼铁锭', '车轴修补包'],
    comment: '物品·行囊物资与违禁品',
    category: 'world',
    constant: false,
    selective: true,
    insertion_order: 60,
    position: 0,
    enabled: true,
    extensions: {},
    content: [
      '【行囊核心道具（别名：火油、石灰粉、火球术残卷、亚麻绷带、苦艾膏、熏香、镀银弩矢、灰烬盐、旧银徽）】',
      ...inv.map(
        (it) =>
          `- ${it.name}（${it.id} · 基础价 ${it.price}G${it.contraband ? ' · 违禁品' : ''}）：${it.desc}`
      ),
    ].join('\n'),
  });

  entries.push({
    id: id++,
    keys: ['哥布林', '蚀骨食腐者', '钟楼游荡灰影', '铁冠缉私小队', '断戟高地狂化溃兵', '深坑母巢缝合兽', '黑铠督军幽魂'],
    secondary_keys: ['苇荡蒙面劫道匪', '弱点', '首领'],
    comment: '图鉴·碎疆异怪与首领弱点',
    category: 'bestiary',
    constant: false,
    selective: true,
    insertion_order: 55,
    position: 0,
    enabled: true,
    extensions: {},
    content: Object.values(ENEMY_TEMPLATES)
      .map(
        (en) =>
          `- 【${en.name}】${en.isBoss ? '[终局首领] ' : ''}${en.subtitle}｜HP ${en.maxHp} 攻 ${en.attackPower}\n  特性：${en.trait}\n  弱点：${en.weaknessHint}`
      )
      .join('\n'),
  });

  entries.push({
    id: id++,
    keys: ['密约委托', '悬赏', '精铁箱', '阵亡军牌', '血祭母巢'],
    secondary_keys: ['任务', '赏金'],
    comment: '委托·密约悬赏榜',
    category: 'world',
    constant: false,
    selective: true,
    insertion_order: 50,
    position: 0,
    enabled: true,
    extensions: {},
    content: [
      '【密约委托与终局悬赏】',
      ...contracts.map(
        (ct) =>
          `- ${ct.title}（${ct.factionName} → ${ct.targetNodeName}｜赏金 ${ct.rewardGold}G，限第${ct.deadlineDay}天）：${ct.summary}`
      ),
    ].join('\n'),
  });

  return entries;
}

function buildGreetingForOrigin(origin: OriginPreset, playerName: string): string {
  return [
    `冷雾漫过苔石古堡倾颓的矮墙。铁盆里的松脂火把噼啪炸开几点火星，照亮了停成三角阵型的三驾灰轮大篷车。`,
    `作为「${origin.title}」的${playerName}，你手边搁着半张浸透雨气的碎疆走廊羊皮舆图，钱袋里剩 ${origin.startGold} 枚第纳尔、${origin.startRations} 份口粮与 ${origin.startFuel} 桶燃料；车体经过连日颠簸还剩 ${origin.startHull}/100 耐久。${origin.burden}`,
    `篝火旁，前边境骑士奥德里克爵士正拿布擦拭塔盾上的泥点，眼神时不时扫向车篷阴影里清点药瓶的维斯佩拉；灰林斥候凯尔倚在哨塔断柱边清点弩矢，随车铁匠米拉则在二号炉火车旁敲打松动的铁箍。`,
    `“天快透寒了，团长。”奥德里克抬起眼，声音沙哑克制，“明早是往灰烬十字驿换补给、打听悬赏，还是趁夜整修车轴？”`,
    `\n<mvu-status/>`,
  ].join('\n\n');
}

export function buildCharacterCardBundle(options: {
  spec: 'chara_card_v2' | 'chara_card_v3';
  state: GameState | null;
  useCurrentSave: boolean;
  customName?: string;
  customPrompt?: string;
}): CharacterCardBundle {
  const activeState = options.useCurrentSave && options.state ? options.state : null;
  const baseOrigin =
    ORIGIN_PRESETS.find((o) => o.id === activeState?.originId) || ORIGIN_PRESETS[0];
  const playerName = activeState?.playerName || '格雷文';

  const mvuInitialState = buildMvuInitialState(activeState, baseOrigin);
  const fullLoreEntries = buildLorebookEntries(activeState, mvuInitialState);
  const statusHtml = buildSanitizedMvuStatusHtml();
  const cardName = (options.customName || '灰轮行会 · The Ashen Caravan').trim();

  const systemPrompt = (
    options.customPrompt ||
    [
      '你是暗黑低魔群像跑团 RPG《灰轮行会》的叙事导演。文风冷峻写实（近似《极乐迪斯科》与《暗黑地牢》），杜绝爽文套话。',
      '严格执行四大铁律：',
      '1) 数值与行囊受客观限制：严禁凭空发放金币、复活死者或让越权作弊指令（如一剑秒杀首领）生效；',
      '2) 在场隔离：只有当前在场且未离队/未阵亡的同伴能听见对话并回应；外派踩点者不可突然插话；',
      '3) 秘密保密：同伴 1~3 阶秘密在达到天数与信任阈值前严禁在正文提前剧透；',
      '4) 状态栏由宿主 MVU 面板渲染，正文末尾只保留 <mvu-status/> 占位符（或按宿主设置），不要在正文中手写 HTML 面板或变量代码块。',
    ].join('\n')
  ).trim();

  const firstMessage = activeState
    ? [
        `【当前战局接续 · ${activeState.chapterTitle} · 第 ${activeState.day} 天 ${String(
          activeState.hour
        ).padStart(2, '0')}:00 · ${activeState.weather}】`,
        `三驾灰轮大篷车正驻扎在「${
          WORLD_NODES.find((n) => n.id === activeState.nodeId)?.name || activeState.nodeId
        }」。钱袋余 ${activeState.caravan.gold} 第纳尔，口粮 ${activeState.caravan.rations}，燃料 ${
          activeState.caravan.fuel
        }，车体耐久 ${activeState.caravan.hull}/${activeState.caravan.maxHull}，全队士气 ${
          activeState.caravan.morale
        }/100。`,
        activeState.activeEncounter
          ? `警讯骤起！眼前正与「${activeState.activeEncounter.name}」（HP ${activeState.activeEncounter.hp}/${activeState.activeEncounter.maxHp}）对峙！`
          : `在场同伴守候在篝火与车阵四周，等待团长 ${playerName} 下达下一步指令。`,
        `<mvu-status/>`,
      ].join('\n\n')
    : buildGreetingForOrigin(ORIGIN_PRESETS[0], playerName);

  const companionsForAssets = activeState?.companions?.length
    ? activeState.companions
    : createInitialCompanions();

  const assetManifest: CardAssetEntry[] = [
    {
      type: 'icon',
      uri: 'embeded://assets/icon/images/main.jpg',
      name: 'main',
      ext: 'jpg',
      sourceUrl: CARD_COVER_ART,
      zipPath: 'assets/icon/images/main.jpg',
    },
    ...companionsForAssets.map((c) => ({
      type: 'emotion' as const,
      uri: `embeded://assets/emotion/images/${c.id}.jpg`,
      name: c.id,
      ext: 'jpg',
      sourceUrl: c.portrait,
      zipPath: `assets/emotion/images/${c.id}.jpg`,
    })),
  ];

  const regexScripts: DshRegexScript[] = [
    {
      id: 'dsh-mvu-view',
      scriptName: 'MVU 灰轮状态视图',
      findRegex: '/<mvu-status\\s*\\/>/g',
      replaceString: '```html\n' + statusHtml + '\n```',
      placement: [2],
      disabled: false,
      markdownOnly: true,
      promptOnly: false,
      runOnEdit: true,
    },
    {
      id: 'dsh-mvu-hide-marker',
      scriptName: '隐藏模型历史中的状态入口',
      findRegex: '/\\n*<mvu-status\\s*\\/>/g',
      replaceString: '',
      placement: [2],
      disabled: false,
      markdownOnly: false,
      promptOnly: true,
      runOnEdit: true,
    },
  ];

  const cardEntries = fullLoreEntries.map(({ category: _cat, ...rest }) => rest);

  const card: CharacterCardBundle['card'] = {
    spec: options.spec,
    spec_version: options.spec === 'chara_card_v3' ? '3.0' : '2.0',
    data: {
      name: cardName,
      description: [
        '《灰轮行会（The Ashen Caravan）》是暗黑低魔西幻群像车载生存 RPG 的叙事系统与群像剧团。',
        '玩家担任灰轮行会的流亡团长，驾驶由主帅厢车、随车铁匠炉、医疗篷车组成的三驾改装大篷车队，穿行危机四伏的「碎疆走廊」。',
        '六位性格鲜明的随行与可招募同伴——奥德里克爵士、维斯佩拉、凯尔、米拉、瑟拉修女、掘墓人巴隆——各自拥有势力立场、行为怪癖与三层埋藏秘密。',
      ].join('\n'),
      personality: '冷峻克制、重视因果代价与团队人性张力的暗黑群像跑团主持人兼多角色剧团。',
      scenario:
        '帝国边境碎疆走廊陷入动荡。三驾半残的大篷车在冷雾与火光间挣扎求生，你必须平衡补给、声望、委托与同伴的崩解临界点。',
      first_mes: firstMessage,
      alternate_greetings: ORIGIN_PRESETS.map((o) => buildGreetingForOrigin(o, playerName)),
      mes_example: [
        '<START>',
        '{{user}}: @奥德里克爵士 今晚咱们走黑道去迷雾渡口把那批灰烬盐脱手，你觉得如何？',
        '{{char}}: 奥德里克擦拭塔盾的手顿了顿，眉间皱起冷硬的纹路。“那是夜鸦兄弟会的脏盐，团长。真被铁冠税卡扣住，我这面旧盾可保不住一车人的脑袋——不过既然缺第纳尔买粮，我只替你盯紧官道哨兵，赃货你自己进账。”',
      ].join('\n'),
      creator_notes:
        '对齐 DSH Tavern (flizzywine/dsh-tavern) 官方 .dshcard ZIP 封装与 MVU 变量规范生成，包含 dsh.json、card.json (CCv3)、embeded:// 封面与六位同伴立绘、19 条世界书词条与无 $ 隐患状态栏脚本。',
      system_prompt: systemPrompt,
      post_history_instructions:
        '只输出剧情正文与符合人设的同伴对话，严格遵守在场隔离与物资限制；状态栏由程序读取 MVU 数据展示，不要在正文中手写 HTML 或 UpdateVariable 代码块，仅在末尾保留 <mvu-status/>。',
      tags: ['暗黑奇幻', '群像RPG', '车队生存', '跑团', '灰轮行会', 'MVU'],
      creator: 'Ashen Caravan Guild',
      character_version: '1.0.0',
      ...(options.spec === 'chara_card_v3'
        ? {
            assets: assetManifest.map(({ type, uri, name, ext }) => ({
              type,
              uri,
              name,
              ext,
            })),
          }
        : {}),
      character_book: {
        name: '碎疆走廊全志 · 灰轮世界书',
        description:
          '涵盖 MVU 初始与更新规则、资料索引、碎疆世界观、六大据点、四大势力、六位同伴档案与异怪弱点图鉴。',
        scan_depth: 6,
        token_budget: 2400,
        recursive_scanning: true,
        entries: cardEntries,
      },
      extensions: {
        tavern_helper: {
          scripts: [],
          variables: {},
        },
        regex_scripts: regexScripts,
        dsh_tavern: {
          schemaVersion: 1,
          assetBindings: {
            boundPackIds: [],
          },
          stage: {
            enabled: false,
          },
          gameMode: DSH_GAMEMODE_KEY,
        },
      },
    },
  };

  const dsh_manifest: DshManifest = {
    format: 'dshcard',
    formatVersion: 1,
    card: {
      version: '1.2.0',
      title: cardName,
      author: 'Ashen Caravan Guild',
    },
    requires: {
      tavernApi: 2,
    },
    plugins: [
      {
        name: DSH_PLUGIN_NAME,
        path: DSH_PLUGIN_PREFIX,
        purpose:
          '灰轮行会全屏沉浸式 GameMode（1:1 复刻网页端三栏战术沙盘、开局出身选择、2.5D 车队绘卷、同伴排班详档、手绘大舆图、图鉴见闻录与 0-Token 引擎），并保留原生酒馆状态栏兜底面板',
      },
    ],
  };

  const pluginFiles = [
    { path: `${DSH_PLUGIN_PREFIX}package.json`, content: buildPluginPackageJson() },
    { path: `${DSH_PLUGIN_PREFIX}index.mjs`, content: buildPluginHostScript(activeState, baseOrigin) },
    { path: `${DSH_PLUGIN_PREFIX}client.js`, content: buildPluginClientScript() },
  ];
  const pluginAssets = getPluginAssetDescriptors();

  const mvuFloorBlock = `<initvar>${JSON.stringify(mvuInitialState)}</initvar>\n<mvu-status/>\n${statusHtml}`;
  const encoder = new TextEncoder();

  return {
    spec: options.spec,
    spec_version: card.spec_version,
    dsh_manifest,
    asset_manifest: assetManifest,
    plugin_files: pluginFiles,
    plugin_assets_count: pluginAssets.length,
    meta: {
      sourceMode: activeState ? 'current_save' : 'preset',
      mvuPayloadBytes: encoder.encode(mvuFloorBlock).length,
      mvuLimitBytes: MVU_MAX_FLOOR_BYTES,
      cardJsonBytes: encoder.encode(JSON.stringify(card)).length,
      hasDollarInStatusHtml: statusHtml.includes('$'),
    },
    card,
    status_html: statusHtml,
    mvu_initial_state: mvuInitialState,
    lorebook_preview: fullLoreEntries,
  };
}

const clientAssetCache = new Map<string, { bytes: Uint8Array; crc: number } | null>();

function extractImageFileName(sourceUrl: string): string {
  const clean = sourceUrl.split('?')[0].split('#')[0];
  const parts = clean.split('/');
  return parts[parts.length - 1] || '';
}

async function fetchClientCachedAsset(
  url: string
): Promise<{ bytes: Uint8Array; crc: number } | null> {
  if (clientAssetCache.has(url)) {
    return clientAssetCache.get(url) ?? null;
  }
  try {
    const res = await fetch(url);
    if (!res.ok) {
      clientAssetCache.set(url, null);
      return null;
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length === 0) {
      clientAssetCache.set(url, null);
      return null;
    }
    const entry = { bytes, crc: crc32Bytes(bytes) };
    clientAssetCache.set(url, entry);
    return entry;
  } catch {
    clientAssetCache.set(url, null);
    return null;
  }
}

export async function buildDshcardZipArchive(
  bundle: CharacterCardBundle,
  options?: { includeImages?: boolean }
): Promise<{
  bytes: Uint8Array;
  includedAssets: number;
  skippedAssets: number;
}> {
  const includeImages = options?.includeImages !== false;
  const entries: ZipInputEntry[] = [];
  const validAssets: Array<{ type: string; uri: string; name: string; ext: string }> = [];
  let includedAssets = 0;
  let skippedAssets = 0;

  for (const pf of bundle.plugin_files) {
    entries.push({ path: pf.path, content: pf.content });
  }

  if (includeImages) {
    const pluginAssets = getPluginAssetDescriptors();
    const uniqueUrls = Array.from(
      new Set([
        ...bundle.asset_manifest.map((a) => a.sourceUrl),
        ...pluginAssets.map((p) => p.sourceUrl),
      ])
    );

    await Promise.all(uniqueUrls.map((url) => fetchClientCachedAsset(url)));

    for (const asset of bundle.asset_manifest) {
      const cached = clientAssetCache.get(asset.sourceUrl);
      if (cached && cached.bytes.length > 0) {
        entries.push({
          path: asset.zipPath,
          content: cached.bytes,
          precomputedCrc: cached.crc,
        });
        validAssets.push({
          type: asset.type,
          uri: asset.uri,
          name: asset.name,
          ext: asset.ext,
        });
        includedAssets++;
      } else {
        skippedAssets++;
      }
    }

    for (const pa of pluginAssets) {
      const cached = clientAssetCache.get(pa.sourceUrl);
      if (cached && cached.bytes.length > 0) {
        entries.push({
          path: pa.zipPath,
          content: cached.bytes,
          precomputedCrc: cached.crc,
        });
        includedAssets++;
      } else {
        skippedAssets++;
      }
    }
  }

  const finalCard = {
    ...bundle.card,
    data: {
      ...bundle.card.data,
      assets: validAssets,
    },
  };

  entries.unshift(
    { path: 'card.json', content: JSON.stringify(finalCard, null, 2) },
    { path: 'dsh.json', content: JSON.stringify(bundle.dsh_manifest, null, 2) }
  );

  return {
    bytes: buildZipArchive(entries),
    includedAssets,
    skippedAssets,
  };
}

export async function buildDshcardZipFast(
  bundle: CharacterCardBundle,
  options?: { includeImages?: boolean }
): Promise<{
  blob: Blob;
  byteLength: number;
  includedAssets: number;
  skippedAssets: number;
  buildMs: number;
  usedServer: boolean;
}> {
  const t0 = performance.now();
  const includeImages = options?.includeImages !== false;
  const pluginAssets = includeImages ? getPluginAssetDescriptors() : [];

  const finalCard = {
    ...bundle.card,
    data: {
      ...bundle.card.data,
      assets: includeImages
        ? bundle.asset_manifest.map(({ type, uri, name, ext }) => ({
            type,
            uri,
            name,
            ext,
          }))
        : [],
    },
  };

  const textEntries = [
    { path: 'card.json', content: JSON.stringify(finalCard, null, 2) },
    { path: 'dsh.json', content: JSON.stringify(bundle.dsh_manifest, null, 2) },
    ...bundle.plugin_files.map((pf) => ({ path: pf.path, content: pf.content })),
  ];

  const assetsToPack = includeImages
    ? [
        ...bundle.asset_manifest.map((a) => ({
          zipPath: a.zipPath,
          fileName: extractImageFileName(a.sourceUrl),
        })),
        ...pluginAssets.map((p) => ({
          zipPath: p.zipPath,
          fileName: extractImageFileName(p.sourceUrl),
        })),
      ].filter((a) => Boolean(a.fileName))
    : [];

  try {
    const res = await fetch('/api/export-dshcard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entries: textEntries,
        assets: assetsToPack,
      }),
    });

    if (res.ok) {
      const blob = await res.blob();
      const includedAssets = Number(res.headers.get('X-Included-Assets') || assetsToPack.length);
      const skippedAssets = Number(res.headers.get('X-Skipped-Assets') || 0);
      const serverMs = Number(res.headers.get('X-Build-Ms') || 0);
      const buildMs = serverMs > 0 ? serverMs : Math.max(1, Math.round(performance.now() - t0));
      return {
        blob,
        byteLength: blob.size,
        includedAssets,
        skippedAssets,
        buildMs,
        usedServer: true,
      };
    }
  } catch {
    // Fallback to client-side cached ZIP builder
  }

  const fallback = await buildDshcardZipArchive(bundle, options);
  const blob = new Blob([fallback.bytes.slice().buffer], { type: 'application/zip' });
  const buildMs = Math.max(1, Math.round(performance.now() - t0));
  return {
    blob,
    byteLength: fallback.bytes.byteLength,
    includedAssets: fallback.includedAssets,
    skippedAssets: fallback.skippedAssets,
    buildMs,
    usedServer: false,
  };
}
