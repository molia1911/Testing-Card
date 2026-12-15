import { GameState, OriginPreset } from './types';
import {
  BOND_SYNERGIES,
  CARD_COVER_ART,
  createInitialCompanions,
  createInitialContracts,
  createInitialInventory,
  ENEMY_TEMPLATES,
  FACTION_META,
  ORIGIN_PRESETS,
  PERK_CATALOG,
  RELIC_CATALOG,
  STAGE_BACKDROPS,
  WORLD_NODES,
} from './world';
import { buildPluginHostScriptBody } from './dshPlugin/hostEngine';
import { PLUGIN_CSS_TEXT, PLUGIN_VISUAL_HELPERS_JS } from './dshPlugin/clientStyles';
import { PLUGIN_MODALS_JS } from './dshPlugin/clientModals';
import { PLUGIN_VIEW_JS } from './dshPlugin/clientView';

export const DSH_PLUGIN_NAME = 'ashen-caravan-controller';
export const DSH_PLUGIN_PREFIX = `plugins/${DSH_PLUGIN_NAME}/`;
export const DSH_GAMEMODE_NAME = 'ashen-caravan';
export const DSH_GAMEMODE_KEY = `${DSH_PLUGIN_NAME}:${DSH_GAMEMODE_NAME}`;

export interface PluginAssetDescriptor {
  zipPath: string;
  relPath: string;
  sourceUrl: string;
  label: string;
}

export function getPluginAssetDescriptors(): PluginAssetDescriptor[] {
  return [
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/cover/ensemble.jpg`,
      relPath: 'cover/ensemble.jpg',
      sourceUrl: CARD_COVER_ART,
      label: '行会群像封面',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/atlas/illuminated.jpg`,
      relPath: 'atlas/illuminated.jpg',
      sourceUrl: '/src/assets/images/atlas_illuminated_map_1797323208355.jpg',
      label: '碎疆走廊手绘大舆图',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/caravan/convoy.jpg`,
      relPath: 'caravan/convoy.jpg',
      sourceUrl: '/src/assets/images/caravan_convoy_25d_1797321770729.jpg',
      label: '2.5D 车队全列绘卷',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/caravan/forge.jpg`,
      relPath: 'caravan/forge.jpg',
      sourceUrl: '/src/assets/images/wagon_forge_25d_1797321772764.jpg',
      label: '2.5D 铁匠炉车',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/caravan/infirmary.jpg`,
      relPath: 'caravan/infirmary.jpg',
      sourceUrl: '/src/assets/images/wagon_infirmary_25d_1797321774158.jpg',
      label: '2.5D 医疗篷车',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/caravan/command.jpg`,
      relPath: 'caravan/command.jpg',
      sourceUrl: '/src/assets/images/wagon_command_25d_1797321773942.jpg',
      label: '2.5D 主帅厢车',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/backdrops/camp.jpg`,
      relPath: 'backdrops/camp.jpg',
      sourceUrl: STAGE_BACKDROPS.camp,
      label: '苔石古堡暗桩',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/backdrops/town.jpg`,
      relPath: 'backdrops/town.jpg',
      sourceUrl: STAGE_BACKDROPS.town,
      label: '灰烬十字驿',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/backdrops/mist_ferry.jpg`,
      relPath: 'backdrops/mist_ferry.jpg',
      sourceUrl: STAGE_BACKDROPS.mist_ferry,
      label: '迷雾渡口黑市',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/backdrops/slaughter_mine.jpg`,
      relPath: 'backdrops/slaughter_mine.jpg',
      sourceUrl: STAGE_BACKDROPS.slaughter_mine,
      label: '锈血旧矿坑',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/backdrops/crow_chapel.jpg`,
      relPath: 'backdrops/crow_chapel.jpg',
      sourceUrl: STAGE_BACKDROPS.crow_chapel,
      label: '黑鸦圣堂废墟',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/backdrops/broken_halberd.jpg`,
      relPath: 'backdrops/broken_halberd.jpg',
      sourceUrl: STAGE_BACKDROPS.broken_halberd,
      label: '断戟高地旧军营',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/backdrops/travel.jpg`,
      relPath: 'backdrops/travel.jpg',
      sourceUrl: '/src/assets/images/stage_caravan_travel_1797276323731.jpg',
      label: '车队拔营启程',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/companions/aldric.jpg`,
      relPath: 'companions/aldric.jpg',
      sourceUrl: '/src/assets/images/companion_ser_aldric_1797273411838.jpg',
      label: '奥德里克爵士立绘',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/companions/vespera.jpg`,
      relPath: 'companions/vespera.jpg',
      sourceUrl: '/src/assets/images/companion_vespera_1797273412077.jpg',
      label: '维斯佩拉立绘',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/companions/kael.jpg`,
      relPath: 'companions/kael.jpg',
      sourceUrl: '/src/assets/images/companion_kael_1797273412982.jpg',
      label: '凯尔立绘',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/companions/mira.jpg`,
      relPath: 'companions/mira.jpg',
      sourceUrl: '/src/assets/images/companion_mira_1797273414806.jpg',
      label: '米拉立绘',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/companions/seraphina.jpg`,
      relPath: 'companions/seraphina.jpg',
      sourceUrl: '/src/assets/images/companion_seraphina_1797275190298.jpg',
      label: '瑟拉修女立绘',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/companions/baron.jpg`,
      relPath: 'companions/baron.jpg',
      sourceUrl: '/src/assets/images/companion_baron_1797275192544.jpg',
      label: '掘墓人巴隆立绘',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/enemies/blood_altar_fiend.jpg`,
      relPath: 'enemies/blood_altar_fiend.jpg',
      sourceUrl: '/src/assets/images/enemy_blood_fiend_1797276323829.jpg',
      label: '深坑母巢缝合兽',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/enemies/iron_warlord.jpg`,
      relPath: 'enemies/iron_warlord.jpg',
      sourceUrl: '/src/assets/images/enemy_iron_warlord_1797276322031.jpg',
      label: '断戟黑铠督军幽魂',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/enemies/chapel_wraiths.jpg`,
      relPath: 'enemies/chapel_wraiths.jpg',
      sourceUrl: '/src/assets/images/enemy_chapel_wraith_1797276324557.jpg',
      label: '钟楼游荡灰影',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/enemies/mine_ghouls.jpg`,
      relPath: 'enemies/mine_ghouls.jpg',
      sourceUrl: '/src/assets/images/enemy_mine_ghoul_1797276324960.jpg',
      label: '蚀骨食腐者',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/items/fire_oil.jpg`,
      relPath: 'items/fire_oil.jpg',
      sourceUrl: '/src/assets/images/item_fire_oil_1797323207460.jpg',
      label: '封蜡火油瓶',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/items/herb_poultice.jpg`,
      relPath: 'items/herb_poultice.jpg',
      sourceUrl: '/src/assets/images/item_herb_poultice_1797323208940.jpg',
      label: '安神苦艾膏',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/items/scroll_fireball.jpg`,
      relPath: 'items/scroll_fireball.jpg',
      sourceUrl: '/src/assets/images/item_scroll_fireball_1797323208278.jpg',
      label: '火球术焦边残卷',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/items/incense.jpg`,
      relPath: 'items/incense.jpg',
      sourceUrl: '/src/assets/images/item_incense_1797323208243.jpg',
      label: '灰烬祈祷熏香',
    },
    {
      zipPath: `${DSH_PLUGIN_PREFIX}assets/items/ancient_relic.jpg`,
      relPath: 'items/ancient_relic.jpg',
      sourceUrl: '/src/assets/images/item_ancient_relic_1797323208668.jpg',
      label: '裂纹旧银徽',
    },
  ];
}

let cachedPackageJson: string | null = null;
export function buildPluginPackageJson(): string {
  if (cachedPackageJson) return cachedPackageJson;
  cachedPackageJson = JSON.stringify(
    {
      name: DSH_PLUGIN_NAME,
      displayName: '灰轮行会 · 全屏战术沙盘与车队生存RPG',
      version: '1.3.0',
      private: true,
      type: 'module',
      description:
        '《灰轮行会》全屏沉浸式 RPG 玩法插件：1:1 完整复刻起源开局、三栏群像战棋、2.5D大篷车绘卷、手绘大舆图、图鉴见闻、遗物专精声望、动效气象与 Program-as-Harness 0-Token 引擎。',
      exports: {
        '.': './index.mjs',
        './client': './client.js',
      },
      files: ['package.json', 'index.mjs', 'client.js', 'assets'],
      dsh: {
        client: {
          platform: 'web',
          inject: ['dsh-tavern-plugin'],
        },
      },
    },
    null,
    2
  );
  return cachedPackageJson;
}

function buildStaticWorldDataJson(state: GameState | null, originPreset: OriginPreset): string {
  const worldNodes = WORLD_NODES.map((n) => ({
    id: n.id,
    name: n.name,
    subtitle: n.subtitle,
    pos: n.pos,
    danger: n.danger,
    hasMarket: n.hasMarket,
    marketMultiplier: n.marketMultiplier || {},
    desc: n.desc,
    lootPool: n.lootPool,
    encounterPool: n.encounterPool,
    backdropFile:
      n.id === 'ash_crossroads'
        ? 'backdrops/town.jpg'
        : n.id === 'moss_watch'
        ? 'backdrops/camp.jpg'
        : `backdrops/${n.id}.jpg`,
  }));

  const companionsSource = createInitialCompanions();
  const companions = companionsSource.map((c) => ({
    id: c.id,
    name: c.name,
    title: c.title,
    role: c.role,
    factionTag: c.factionTag,
    idealTag: c.idealTag,
    dailyWage: c.dailyWage,
    maxHp: c.maxHp,
    maxSpellSlots: c.maxSpellSlots,
    maxAmmo: c.maxAmmo,
    recruitedDefault: c.recruited,
    defaultAssignment: c.assignment,
    defaultTrust: c.trust,
    defaultStress: c.stress,
    defaultAmmo: c.ammo,
    recruitCost: c.recruitCost || 60,
    personaPrompt: c.personaPrompt,
    portraitFile: `companions/${c.id}.jpg`,
    secrets: c.secrets.map((s) => ({
      tier: s.tier,
      minDay: s.minDay,
      minTrust: s.minTrust,
      title: s.title,
      text: s.text,
    })),
  }));

  const anchors: Record<string, [number, number]> = {
    ash_crossroads: [27, 42],
    moss_watch: [49, 22],
    mist_ferry: [18, 79],
    slaughter_mine: [80, 23],
    crow_chapel: [59, 71],
    broken_halberd: [87, 54],
  };

  const itemArtMap: Record<string, string> = {
    fire_oil: 'items/fire_oil.jpg',
    herb_poultice: 'items/herb_poultice.jpg',
    scroll_fireball: 'items/scroll_fireball.jpg',
    incense: 'items/incense.jpg',
    ancient_relic: 'items/ancient_relic.jpg',
  };

  const itemsCatalog = createInitialInventory({}).map((it) => ({
    id: it.id,
    name: it.name,
    category: it.category,
    price: it.price,
    contraband: Boolean(it.contraband),
    art: itemArtMap[it.id] || undefined,
    desc: it.desc,
  }));

  const seededSave = state
    ? {
        started: state.screen !== 'TITLE_ORIGIN',
        screen: state.screen,
        gameOverReason: state.gameOverReason || '',
        chapter: state.chapter,
        chapterTitle: state.chapterTitle,
        chapterVictoryClaimed: Boolean(state.chapterVictoryClaimed),
        day: state.day,
        hour: state.hour,
        weather: state.weather,
        nodeId: state.nodeId,
        sceneMode: state.sceneMode,
        threatLevel: state.threatLevel,
        worldTension: state.worldTension,
        killsCount: state.killsCount,
        playerName: state.playerName,
        originId: state.originId,
        originTitle: state.originTitle,
        playerStats: state.playerStats,
        caravan: state.caravan,
        factions: state.factions,
        inventory: state.inventory.map((i) => ({ id: i.id, qty: i.qty })),
        companions: state.companions.map((c) => ({
          id: c.id,
          alive: c.alive,
          departed: c.departed,
          recruited: c.recruited,
          assignment: c.assignment,
          hp: c.hp,
          maxHp: c.maxHp,
          stress: c.stress,
          trust: c.trust,
          spellSlots: c.spellSlots,
          ammo: c.ammo,
          secretTier: c.secretTier,
          injuries: c.injuries,
          quirks: c.quirks,
          deathNote: c.deathNote || '',
        })),
        contracts: state.contracts,
        ravens: state.ravens,
        activeEncounter: state.activeEncounter,
        activeDilemma: state.activeDilemma,
        triggeredDilemmas: state.triggeredDilemmas,
        unlockedPerks: state.unlockedPerks,
        renownPoints: state.renownPoints,
        unlockedRelics: state.unlockedRelics,
        equippedRelics: state.equippedRelics,
        campBuff: state.campBuff,
        lastCampOrderDay: state.lastCampOrderDay,
        lastCampActionDay: state.lastCampActionDay,
        lastCampDriftDay: state.lastCampDriftDay,
        lastMarketRefreshDay: state.lastMarketRefreshDay,
        lastMiraForgeDay: 0,
        discoveredBestiary: state.discoveredBestiary,
        chronicle: state.chronicle.slice(-45).map((entry) => ({
          id: entry.id,
          day: entry.day,
          hour: entry.hour,
          role:
            entry.kind === 'narration'
              ? 'narrator'
              : entry.kind === 'speech'
              ? 'companion'
              : entry.kind === 'dice_check'
              ? 'dice'
              : entry.kind === 'system_receipt'
              ? 'rule'
              : entry.kind,
          speaker:
            entry.speakerName ||
            (entry.kind === 'player'
              ? state.playerName
              : entry.kind === 'dice_check'
              ? '2d6 裁判账本'
              : entry.kind === 'system_receipt'
              ? '账本回执'
              : '走廊纪事'),
          companionId: entry.speakerId,
          tone: entry.tone,
          text: entry.text,
          roll: entry.roll,
        })),
        suggestedChoices: state.suggestedChoices,
      }
    : null;

  return JSON.stringify(
    {
      nodes: worldNodes,
      anchors,
      companions,
      items: itemsCatalog,
      enemies: Object.values(ENEMY_TEMPLATES).map((e) => ({
        ...e,
        artFile:
          e.id === 'blood_altar_fiend' ||
          e.id === 'iron_warlord' ||
          e.id === 'chapel_wraiths' ||
          e.id === 'mine_ghouls'
            ? `enemies/${e.id}.jpg`
            : null,
      })),
      relics: RELIC_CATALOG,
      perks: PERK_CATALOG,
      synergies: BOND_SYNERGIES,
      factions: FACTION_META,
      origins: ORIGIN_PRESETS,
      defaultOriginId: originPreset.id,
      defaultContracts: createInitialContracts(),
      seededSave,
    },
    null,
    2
  );
}

export function buildPluginHostScript(state: GameState | null, originPreset: OriginPreset): string {
  return buildPluginHostScriptBody(buildStaticWorldDataJson(state, originPreset));
}

let cachedClientScript: string | null = null;
export function buildPluginClientScript(): string {
  if (cachedClientScript) return cachedClientScript;
  cachedClientScript = `// 灰轮行会 · The Ashen Caravan 浏览器侧 1:1 全屏沉浸式战术沙盘与群像 RPG
window.__ModuleLoader__.load({
  id: '${DSH_PLUGIN_NAME}',
  factory: function (require) {
    var React = require('react');
    var useState = React.useState;
    var useEffect = React.useEffect;
    var useRef = React.useRef;
    var h = React.createElement;

    var PLUGIN_NAME = '${DSH_PLUGIN_NAME}';
    var GAMEMODE_NAME = '${DSH_GAMEMODE_NAME}';
    var CSS_TEXT = ${JSON.stringify(PLUGIN_CSS_TEXT)};
${PLUGIN_VISUAL_HELPERS_JS}
${PLUGIN_MODALS_JS}
${PLUGIN_VIEW_JS}
  },
});
`;
  return cachedClientScript;
}
