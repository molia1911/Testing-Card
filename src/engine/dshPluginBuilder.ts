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
      version: '1.2.0',
      private: true,
      type: 'module',
      description:
        '《灰轮行会》全屏沉浸式 RPG 玩法插件：1:1 移植起源开局、三栏群像战棋、2.5D大篷车绘卷、手绘大舆图、图鉴见闻与 Program-as-Harness 0-Token 引擎。',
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
        started: true,
        chapter: state.chapter,
        chapterTitle: state.chapterTitle,
        day: state.day,
        hour: state.hour,
        weather: state.weather,
        nodeId: state.nodeId,
        sceneMode: state.sceneMode,
        worldTension: state.worldTension,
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
          injuries: c.injuries,
          quirks: c.quirks,
        })),
        contracts: state.contracts,
        activeEncounter: state.activeEncounter,
        unlockedPerks: state.unlockedPerks,
        renownPoints: state.renownPoints,
        unlockedRelics: state.unlockedRelics,
        equippedRelics: state.equippedRelics,
        campBuff: state.campBuff,
        lastCampOrderDay: state.lastCampOrderDay,
        lastCampActionDay: state.lastCampActionDay,
        lastMiraForgeDay: 0,
        discoveredBestiary: state.discoveredBestiary,
        chronicle: state.chronicle.slice(-30),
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
  const staticWorld = buildStaticWorldDataJson(state, originPreset);

  return `// 灰轮行会 · The Ashen Caravan 宿主侧 GameMode + MVU 混合沙盘引擎
import { AsyncLocalStorage } from 'node:async_hooks'

export const name = '${DSH_PLUGIN_NAME}'
export const inject = ['tavern']

const WORLD_DATA = ${staticWorld}
const WEATHERS = ['冷雾', '细雨', '寒风', '阴霾']
const DC_MAP = { trivial: 6, moderate: 9, hard: 12 }
const ASSIGN_TO_LABEL = { escort: '随行', guard: '守备', forage: '踩点', forge: '修车', rest: '养伤' }
const ASSIGN_TO_ACTION = {
  escort: '随行护卫',
  guard: '营地守备',
  forage: '外出踩点搜寻',
  forge: '随车炉火修缮',
  rest: '医疗篷休养',
}
const SCENE_MODE_TO_ZH = {
  camp: '篝火驻扎',
  town: '集镇交涉',
  explore: '荒野潜行',
  crisis: '遭遇危机',
}

function clamp(v, min, max) {
  const n = Number(v)
  if (!Number.isFinite(n)) return min
  return Math.max(min, Math.min(max, Math.round(n)))
}

function toCleanJson(v) {
  return JSON.parse(JSON.stringify(v))
}

function findNode(nameOrId) {
  return (
    WORLD_DATA.nodes.find(n => n.id === nameOrId || n.name === nameOrId) ||
    WORLD_DATA.nodes[1] ||
    WORLD_DATA.nodes[0]
  )
}

function getTravelHours(fromId, toId) {
  if (fromId === toId) return 0
  const a = findNode(fromId)
  const b = findNode(toId)
  const dist = Math.hypot((a?.pos?.[0] || 0) - (b?.pos?.[0] || 0), (a?.pos?.[1] || 0) - (b?.pos?.[1] || 0))
  return Math.max(2, Math.round(dist / 12))
}

function roll2d6(mod, dc, adv) {
  const r1 = Math.floor(Math.random() * 6) + 1
  const r2 = Math.floor(Math.random() * 6) + 1
  let d1 = r1
  let d2 = r2
  if (adv === 'advantage' || adv === 'disadvantage') {
    const r3 = Math.floor(Math.random() * 6) + 1
    const sorted = [r1, r2, r3].sort((a, b) => a - b)
    if (adv === 'advantage') { d1 = sorted[1]; d2 = sorted[2] }
    else { d1 = sorted[0]; d2 = sorted[1] }
  }
  const total = d1 + d2 + mod
  let outcome = 'FAILURE'
  if (d1 + d2 === 12 || total >= dc + 3) outcome = 'CRITICAL'
  else if (total >= dc) outcome = 'SUCCESS'
  else if (total >= dc - 2) outcome = 'COSTLY'
  return { dice: [d1, d2], total, dc, outcome }
}

function isCompanionPresent(comp, sceneMode) {
  if (!comp || !comp.alive || comp.departed || !comp.recruited) return false
  if (sceneMode === 'camp') return comp.assignment !== 'forage'
  return comp.assignment === 'escort'
}

function getActiveSynergies(state) {
  const out = []
  for (const syn of WORLD_DATA.synergies || []) {
    const ok = syn.companionIds.every(cid => {
      const c = (state.companions || []).find(x => x.id === cid)
      return c && isCompanionPresent(c, state.sceneMode) && (c.trust || 0) >= (syn.minTrust || 35)
    })
    if (ok) out.push(syn.id)
  }
  return out
}

function getSellPrice(state, itemId) {
  const item = WORLD_DATA.items.find(i => i.id === itemId)
  if (!item) return 0
  const node = findNode(state.nodeId)
  const mult = node?.marketMultiplier?.[itemId] ?? 1
  const rep = Number(state.factions?.silver_guild ?? 0)
  const repBonus = rep >= 25 ? 1.1 : rep <= -20 ? 0.85 : 1
  const lantern = (state.equippedRelics || []).includes('nightcrow_lantern') ? 1.12 : 1
  return Math.max(4, Math.round(item.price * mult * repBonus * lantern))
}

function getBuyPrice(state, itemId) {
  const item = WORLD_DATA.items.find(i => i.id === itemId)
  if (!item) return 999
  const node = findNode(state.nodeId)
  const mult = node?.marketMultiplier?.[itemId] ?? 1
  const rep = Number(state.factions?.silver_guild ?? 0)
  const repMult = rep >= 25 ? 0.9 : rep <= -20 ? 1.15 : 1
  const ferryOil = itemId === 'fire_oil' && node.id === 'mist_ferry' ? 0.75 : mult
  return Math.max(5, Math.round(item.price * ferryOil * repMult))
}

function createFromOrigin(originId, playerName, bonusStat) {
  const preset = WORLD_DATA.origins.find(o => o.id === originId) || WORLD_DATA.origins[0]
  const cleanName = String(playerName || '格雷文').trim().slice(0, 16) || '格雷文'
  const stats = {
    might: preset.stats.might + (bonusStat === 'might' ? 1 : 0),
    guile: preset.stats.guile + (bonusStat === 'guile' ? 1 : 0),
    lore: preset.stats.lore + (bonusStat === 'lore' ? 1 : 0),
  }
  const baseMaxHp = 28 + stats.might * 4
  const extra = preset.extraItems || {}
  const invBase = { torch: 4, bandage: 3, herb_poultice: 2, fire_oil: 2, smoke_powder: 1, incense: 1, scroll_fireball: 0, silver_bolts: 2, repair_kit: 1, iron_scrap: 2, ancient_relic: 0, ashen_salt: 0 }
  const inventory = WORLD_DATA.items.map(it => ({ id: it.id, qty: (invBase[it.id] || 0) + (extra[it.id] || 0) }))
  const companions = WORLD_DATA.companions.map(c => ({
    id: c.id,
    alive: true,
    departed: false,
    recruited: c.recruitedDefault,
    assignment: c.defaultAssignment || 'escort',
    hp: c.maxHp,
    maxHp: c.maxHp,
    stress: c.defaultStress || 18,
    trust: c.defaultTrust || 40,
    spellSlots: c.maxSpellSlots,
    ammo: c.defaultAmmo || 0,
    injuries: [],
    quirks: [],
  }))
  const startRelic = preset.id === 'liquidator' ? 'nightcrow_lantern' : preset.id === 'quartermaster' ? 'dwarf_anvil_core' : 'saint_censer'
  const openingNarration = '冷雾漫过苔石古堡的半截石门，三驾灰轮大篷车刚卸下铁链。铁盆里的松木刚点着火苗，奥德里克正在检查车轮暗榫，维斯佩拉摆弄着玻璃药瓶，凯尔站在断墙阴影里望向通往锈血矿坑的泥路——这支随时可能散伙的行会，今天起全凭你掌舵。'
  const aldricLine = '“天擦黑前得决定好明天的去向，队长。白银商会那单精铁箱虽然赏金厚，可矿坑里至少窝着两窝绿皮杂种。”'

  return {
    started: true,
    step: 1,
    chapter: 1,
    chapterTitle: '第一幕 · 碎疆初驻',
    day: 1,
    hour: 16,
    weather: '冷雾',
    nodeId: 'moss_watch',
    sceneMode: 'camp',
    worldTension: 10,
    playerName: cleanName,
    originId: preset.id,
    originTitle: preset.title,
    playerStats: { ...stats, hp: baseMaxHp, maxHp: baseMaxHp, stress: 12 },
    caravan: {
      gold: preset.startGold,
      rations: preset.startRations,
      fuel: preset.startFuel,
      hull: preset.startHull,
      maxHull: 100,
      morale: 68,
      wagonsLevel: 1,
      forgeLevel: 1,
      infirmaryLevel: 1,
    },
    factions: {
      iron_crown: preset.factionBonus?.iron_crown ?? 0,
      silver_guild: preset.factionBonus?.silver_guild ?? 10,
      ashen_see: preset.factionBonus?.ashen_see ?? 0,
      night_crows: preset.factionBonus?.night_crows ?? 5,
    },
    inventory,
    companions,
    contracts: toCleanJson(WORLD_DATA.defaultContracts),
    activeEncounter: null,
    unlockedPerks: [],
    renownPoints: 2,
    unlockedRelics: [startRelic],
    equippedRelics: [startRelic],
    campBuff: 'none',
    lastCampOrderDay: 0,
    lastCampActionDay: 0,
    lastMiraForgeDay: 0,
    discoveredBestiary: [],
    pendingEvents: [],
    chronicle: [
      { id: 'c_open_1', day: 1, hour: 16, role: 'narrator', speaker: '走廊纪事', text: openingNarration },
      { id: 'c_open_2', day: 1, hour: 16, role: 'companion', companionId: 'aldric', speaker: '奥德里克爵士', tone: '低沉警惕', text: aldricLine },
    ],
    suggestedChoices: [
      { label: '问清矿坑情报', intentText: '奥德里克、凯尔，把矿坑和周边路况的底细告诉我。' },
      { label: '审视众人分歧', intentText: '维斯佩拉和奥德里克刚才眼神不对，试探一下他俩的立场。' },
      { label: '即兴：检查车底夹层', intentText: '我提着火把绕到二号车底盘检查有没有遗留的暗格或异常痕迹。' },
    ],
  }
}

function createInitialGameState(input) {
  if (WORLD_DATA.seededSave && !input?.forceOriginScreen) {
    return {
      ...toCleanJson(WORLD_DATA.seededSave),
      started: true,
      step: 1,
      pendingEvents: [],
    }
  }
  if (input && input.originId) {
    return createFromOrigin(input.originId, input.playerName, input.bonusStat)
  }
  const base = createFromOrigin(WORLD_DATA.defaultOriginId || 'liquidator', '格雷文', 'guile')
  base.started = false
  base.step = 0
  return base
}

function advanceHours(next, hours, receipts) {
  let day = clamp(next.day || 1, 1, 999)
  let hour = clamp(next.hour ?? 16, 0, 23) + Math.max(0, Math.round(hours))
  while (hour >= 24) {
    hour -= 24
    day += 1
    next.weather = WEATHERS[Math.floor(Math.random() * WEATHERS.length)]
    next.worldTension = clamp((next.worldTension ?? 10) + 8, 0, 100)
    if (next.worldTension >= 40 && next.chapter === 1) {
      next.chapter = 2
      next.chapterTitle = '第二幕 · 税卡封锁与矿潮低语'
      receipts.push('世界局势推进至【第二幕 · 税卡封锁与矿潮低语】')
    } else if (next.worldTension >= 75 && next.chapter === 2) {
      next.chapter = 3
      next.chapterTitle = '第三幕 · 灰月血潮压境'
      receipts.push('世界局势推进至【第三幕 · 灰月血潮压境】')
    }

    const aliveTeam = (next.companions || []).filter(c => c.alive && !c.departed && c.recruited)
    const rationNeed = aliveTeam.length + 1
    let wageNeed = 0
    for (const c of aliveTeam) {
      const def = WORLD_DATA.companions.find(d => d.id === c.id)
      wageNeed += def?.dailyWage ?? 9
    }

    if ((next.caravan.rations ?? 0) >= rationNeed) {
      next.caravan.rations -= rationNeed
      receipts.push('跨入第 ' + day + ' 天（' + next.weather + '）：口粮 -' + rationNeed)
    } else {
      next.caravan.rations = 0
      next.playerStats.hp = clamp(next.playerStats.hp - 3, 1, next.playerStats.maxHp)
      next.playerStats.stress = clamp(next.playerStats.stress + 12, 0, 100)
      next.caravan.morale = clamp(next.caravan.morale - 14, 0, 100)
      for (const c of aliveTeam) {
        c.hp = clamp(c.hp - 3, 1, c.maxHp)
        c.stress = clamp(c.stress + 12, 0, 100)
      }
      receipts.push('断粮危机！全员生命受损、士气 -14')
    }

    if ((next.caravan.gold ?? 0) >= wageNeed) {
      next.caravan.gold -= wageNeed
      receipts.push('支付同伴日薪 -' + wageNeed + 'G')
    } else {
      next.caravan.morale = clamp(next.caravan.morale - 12, 0, 100)
      for (const c of aliveTeam) {
        c.trust = clamp(c.trust - 7, 0, 100)
      }
      receipts.push('欠薪警告！全员信任 -7、士气 -12')
    }

    const hasCenser = (next.equippedRelics || []).includes('saint_censer')
    const hasAnvil = (next.equippedRelics || []).includes('dwarf_anvil_core')
    for (const c of aliveTeam) {
      const def = WORLD_DATA.companions.find(d => d.id === c.id)
      if (def?.maxSpellSlots > 0) c.spellSlots = def.maxSpellSlots
      if (hasCenser) c.stress = clamp(c.stress - 5, 0, 100)
      if (c.assignment === 'rest') {
        const heal = 6 + (next.caravan.infirmaryLevel || 1) * 3
        c.hp = clamp(c.hp + heal, 0, c.maxHp)
        c.stress = clamp(c.stress - 10, 0, 100)
      } else if (c.assignment === 'forge') {
        const fix = 6 + (next.caravan.forgeLevel || 1) * 4 + (hasAnvil ? 4 : 0)
        next.caravan.hull = clamp(next.caravan.hull + fix, 0, next.caravan.maxHull)
      } else if (c.assignment === 'forage') {
        const gained = Math.random() < 0.7 ? 2 : 1
        next.caravan.rations = clamp(next.caravan.rations + gained, 0, 999)
        receipts.push((def?.name || c.id) + ' 外出踩点带回口粮 ×' + gained)
      }
    }

    if (next.sceneMode === 'camp') {
      next.playerStats.hp = clamp(next.playerStats.hp + 4, 0, next.playerStats.maxHp)
      next.playerStats.stress = clamp(next.playerStats.stress - (6 + (hasCenser ? 5 : 0)), 0, 100)
    }
  }
  next.day = day
  next.hour = hour
}

function getItemQty(state, itemId) {
  return (state.inventory || []).find(i => i.id === itemId)?.qty || 0
}

function addItemQty(state, itemId, delta) {
  const row = (state.inventory || []).find(i => i.id === itemId)
  if (row) row.qty = clamp(row.qty + delta, 0, 999)
  else if (delta > 0) state.inventory.push({ id: itemId, qty: delta })
}

function resolveContracts(next, nodeId, receipts, bossId) {
  for (const ct of next.contracts || []) {
    if (ct.status !== 'active' || ct.targetNodeId !== nodeId) continue
    if (ct.spawnsBossId && ct.spawnsBossId !== bossId) continue
    ct.status = 'completed'
    next.caravan.gold = clamp(next.caravan.gold + ct.rewardGold, 0, 99999)
    next.factions[ct.faction] = clamp((next.factions[ct.faction] ?? 0) + 18, -100, 100)
    next.worldTension = clamp(next.worldTension + 12, 0, 100)
    next.renownPoints = (next.renownPoints || 0) + (ct.spawnsBossId ? 3 : 2)
    receipts.push('完成委托【' + ct.title + '】！赏金 +' + ct.rewardGold + 'G')
  }
}

function applyUiAction(prev, action, payload) {
  const next = toCleanJson(prev)
  next.step = (prev.step || 0) + 1
  const receipts = []
  const node = findNode(next.nodeId)
  const aliveTeam = (next.companions || []).filter(c => c.alive && !c.departed && c.recruited)
  const presentTeam = aliveTeam.filter(c => isCompanionPresent(c, next.sceneMode))

  const fail = (msg) => { throw new Error(msg) }

  if (action === 'short_rest') {
    if (next.activeEncounter) fail('战斗中无法原地短休')
    const usedRation = next.caravan.rations > 0
    if (usedRation) next.caravan.rations -= 1
    const heal = usedRation ? 7 : 4
    const calm = usedRation ? 7 : 3
    next.playerStats.hp = clamp(next.playerStats.hp + heal, 0, next.playerStats.maxHp)
    next.playerStats.stress = clamp(next.playerStats.stress - calm, 0, 100)
    for (const c of presentTeam) {
      c.hp = clamp(c.hp + heal, 0, c.maxHp)
      c.stress = clamp(c.stress - calm, 0, 100)
    }
    receipts.push('原地短休（2h' + (usedRation ? ' · 口粮-1' : '') + '）：在场全员 HP +' + heal + '、压力 -' + calm)
    advanceHours(next, 2, receipts)
  } else if (action === 'camp_rest') {
    if (next.activeEncounter) fail('战斗中无法扎营长休')
    next.sceneMode = 'camp'
    receipts.push('营地生火长休整备（8h · 重置法术位并修车）')
    advanceHours(next, 8, receipts)
  } else if (action === 'camp_feast') {
    if (next.activeEncounter) fail('战斗中无法举行篝火分酒')
    if ((next.lastCampActionDay || 0) >= next.day) fail('今日已举行过篝火分酒')
    if (next.caravan.rations < 2) fail('口粮不足 2 份')
    next.caravan.rations -= 2
    next.lastCampActionDay = next.day
    next.caravan.morale = clamp(next.caravan.morale + 12, 0, 100)
    next.playerStats.stress = clamp(next.playerStats.stress - 10, 0, 100)
    for (const c of presentTeam) {
      c.stress = clamp(c.stress - 10, 0, 100)
      c.trust = clamp(c.trust + 3, 0, 100)
    }
    receipts.push('篝火热汤分酒（口粮-2）：士气 +12、压力 -10、信任 +3')
  } else if (action === 'camp_counsel') {
    if (next.activeEncounter) fail('战斗中无法夜谈点验')
    if ((next.lastCampOrderDay || 0) >= next.day) fail('今日已完成过战备点验')
    const compId = String(payload?.companionId || '')
    const comp = presentTeam.find(c => c.id === compId || WORLD_DATA.companions.find(d => d.id === c.id)?.name === payload?.companionName)
    if (!comp) fail('该同伴当前不在场')
    const def = WORLD_DATA.companions.find(d => d.id === comp.id)
    next.lastCampOrderDay = next.day
    comp.trust = clamp(comp.trust + 5, 0, 100)
    comp.stress = clamp(comp.stress - 6, 0, 100)
    next.playerStats.stress = clamp(next.playerStats.stress - 4, 0, 100)
    if (comp.id === 'kael') {
      next.campBuff = 'watchful_eyes'
      receipts.push('夜谈点验【凯尔】：信任 +5，获得【哨戒预警】')
    } else if (comp.id === 'vespera' || comp.id === 'seraphina') {
      next.campBuff = 'blessed_wards'
      next.playerStats.hp = clamp(next.playerStats.hp + 4, 0, next.playerStats.maxHp)
      for (const c of aliveTeam) c.hp = clamp(c.hp + 4, 0, c.maxHp)
      receipts.push('夜谈点验【' + (def?.name || comp.id) + '】：信任 +5，全员清创 +4 HP')
    } else {
      next.campBuff = 'sharpened_blades'
      if (comp.id === 'mira') next.caravan.hull = clamp(next.caravan.hull + 6, 0, next.caravan.maxHull)
      receipts.push('夜谈点验【' + (def?.name || comp.id) + '】：信任 +5，获得【锋锐擦刃】')
    }
  } else if (action === 'mira_forge') {
    if (next.activeEncounter) fail('战斗中无法锻造弩矢')
    if ((next.lastMiraForgeDay || 0) >= next.day) fail('今日米拉已完成随车锻箭')
    const mira = presentTeam.find(c => c.id === 'mira')
    const kael = aliveTeam.find(c => c.id === 'kael')
    if (!mira || !kael) fail('需要米拉与凯尔同时在队中')
    if (getItemQty(next, 'iron_scrap') < 1) fail('缺少 粗炼铁锭×1')
    addItemQty(next, 'iron_scrap', -1)
    kael.ammo = clamp(kael.ammo + 4, 0, 10)
    next.lastMiraForgeDay = next.day
    mira.trust = clamp(mira.trust + 3, 0, 100)
    kael.trust = clamp(kael.trust + 3, 0, 100)
    receipts.push('米拉随车锻箭（-1 粗炼铁锭 → 凯尔弩矢 +4 · 当前 ' + kael.ammo + '/10）')
  } else if (action === 'assign') {
    const cid = String(payload?.companionId || '')
    const assignKey = String(payload?.assignment || 'escort')
    const comp = (next.companions || []).find(c => c.id === cid || WORLD_DATA.companions.find(d => d.id === c.id)?.name === payload?.companionName)
    if (!comp) fail('未找到该同伴')
    comp.assignment = ['escort', 'guard', 'forage', 'forge', 'rest'].includes(assignKey) ? assignKey : 'escort'
    const def = WORLD_DATA.companions.find(d => d.id === comp.id)
    receipts.push('排班调整：【' + (def?.name || cid) + '】→「' + (ASSIGN_TO_LABEL[comp.assignment] || '随行') + '」')
  } else if (action === 'travel') {
    if (next.activeEncounter) fail('遭遇战未解除，无法拔营迁徙')
    const target = findNode(payload?.nodeId)
    if (target.id === node.id) return next
    const hours = getTravelHours(node.id, target.id)
    const hasForced = (next.unlockedPerks || []).includes('forced_march')
    const hasAstrolabe = (next.equippedRelics || []).includes('bronze_astrolabe')
    const baseFuel = hasForced ? 1 : Math.max(1, Math.ceil(hours / 3))
    const fuelNeed = hasAstrolabe ? Math.max(1, baseFuel - 1) : baseFuel
    if (next.caravan.fuel < fuelNeed) fail('燃料不足：需要 ' + fuelNeed + '（当前 ' + next.caravan.fuel + '）')
    next.caravan.fuel -= fuelNeed
    const rawWear = target.danger * 3
    const wear = hasForced ? Math.max(1, Math.floor(rawWear / 2)) : rawWear
    next.caravan.hull = clamp(next.caravan.hull - wear, 10, next.caravan.maxHull)
    next.nodeId = target.id
    next.sceneMode = target.hasMarket ? 'town' : target.danger >= 2 ? 'explore' : 'camp'
    receipts.push('迁徙至【' + target.name + '】(' + hours + 'h · 燃料-' + fuelNeed + ' · 耐久-' + wear + ')')
    advanceHours(next, hours, receipts)
  } else if (action === 'explore') {
    if (next.activeEncounter) fail('正处于敌我交锋，请先处理当前敌情')
    const hasTorch = getItemQty(next, 'torch') > 0
    if (node.danger >= 2 && hasTorch) {
      addItemQty(next, 'torch', -1)
      receipts.push('点亮松脂火把 ×1')
    }
    const bossCt = (next.contracts || []).find(c => c.status === 'active' && c.targetNodeId === node.id && c.spawnsBossId)
    if (bossCt && bossCt.spawnsBossId) {
      const tpl = WORLD_DATA.enemies.find(e => e.id === bossCt.spawnsBossId)
      if (tpl) {
        next.activeEncounter = {
          templateId: tpl.id, name: tpl.name, subtitle: tpl.subtitle,
          hp: tpl.maxHp, maxHp: tpl.maxHp, attackPower: tpl.attackPower,
          trait: tpl.trait, weaknessTag: tpl.weaknessTag, weaknessHint: tpl.weaknessHint,
          suppressed: false, guarded: false, round: 1, isBoss: true,
        }
        if (!next.discoveredBestiary.includes(tpl.id)) next.discoveredBestiary.push(tpl.id)
        next.sceneMode = 'crisis'
        receipts.push('终局首领现身：【' + tpl.name + '】！')
        advanceHours(next, 2, receipts)
        next.chronicle = [...(next.chronicle || []).slice(-39), { id: 'c_' + Date.now(), day: next.day, hour: next.hour, role: 'rule', speaker: '程序结算', text: receipts.join(' · ') }]
        next.pendingEvents = [...(next.pendingEvents || []), ...receipts].slice(-5)
        return next
      }
    }
    const hasWatch = next.campBuff === 'watchful_eyes'
    if (hasWatch) next.campBuff = 'none'
    const mod = clamp(next.playerStats.guile, 0, 10) + ((next.equippedRelics || []).includes('bronze_astrolabe') ? 1 : 0) + (hasWatch ? 2 : 0)
    const dc = 6 + node.danger * 2
    const adv = node.danger >= 2 ? ((hasTorch || (next.equippedRelics || []).includes('nightcrow_lantern')) ? 'advantage' : 'disadvantage') : 'normal'
    const roll = roll2d6(mod, dc, adv)
    if (roll.outcome === 'CRITICAL' || roll.outcome === 'SUCCESS') {
      const goldGain = 24 + node.danger * 16 + (roll.outcome === 'CRITICAL' ? 20 : 0)
      next.caravan.gold = clamp(next.caravan.gold + goldGain, 0, 99999)
      const pool = node.lootPool || ['iron_scrap']
      const lootId = pool[Math.floor(Math.random() * pool.length)]
      if (lootId === 'rations') {
        next.caravan.rations = clamp(next.caravan.rations + 2, 0, 999)
        receipts.push('探索大捷（2d6=' + roll.total + '/DC' + dc + '）：第纳尔 +' + goldGain + '，口粮 +2')
      } else {
        addItemQty(next, lootId, 1)
        const itemDef = WORLD_DATA.items.find(i => i.id === lootId)
        receipts.push('探索得手（2d6=' + roll.total + '/DC' + dc + '）：第纳尔 +' + goldGain + '，缴获【' + (itemDef?.name || lootId) + '×1】')
      }
      next.renownPoints = (next.renownPoints || 0) + 1
      next.caravan.morale = clamp(next.caravan.morale + 4, 0, 100)
      if (node.danger >= 2 && !next.unlockedRelics.includes('bronze_astrolabe') && Math.random() < 0.35) {
        next.unlockedRelics.push('bronze_astrolabe')
        receipts.push('发掘稀世遗物：【旧帝国黄铜星盘】！')
      }
      resolveContracts(next, node.id, receipts)
    } else {
      const ep = node.encounterPool || ['goblin_pack']
      const eid = ep[Math.floor(Math.random() * ep.length)]
      const tpl = WORLD_DATA.enemies.find(e => e.id === eid) || WORLD_DATA.enemies[0]
      next.activeEncounter = {
        templateId: tpl.id, name: tpl.name, subtitle: tpl.subtitle,
        hp: tpl.maxHp, maxHp: tpl.maxHp, attackPower: tpl.attackPower,
        trait: tpl.trait, weaknessTag: tpl.weaknessTag, weaknessHint: tpl.weaknessHint,
        suppressed: false, guarded: false, round: 1, negotiable: Boolean(tpl.negotiable),
      }
      if (!next.discoveredBestiary.includes(tpl.id)) next.discoveredBestiary.push(tpl.id)
      const dmg = roll.outcome === 'FAILURE' ? 5 : 2
      next.playerStats.hp = clamp(next.playerStats.hp - dmg, 1, next.playerStats.maxHp)
      next.playerStats.stress = clamp(next.playerStats.stress + 10, 0, 100)
      next.sceneMode = 'crisis'
      receipts.push('探索失手（2d6=' + roll.total + '/DC' + dc + '）遭遇【' + tpl.name + '】！擦伤 -' + dmg + ' HP')
    }
    advanceHours(next, 2, receipts)
  } else if (action === 'skirmish') {
    const enc = next.activeEncounter
    if (!enc) fail('当前没有活跃敌情')
    const kind = String(payload?.kind || 'strike')
    const silver = ((next.unlockedPerks || []).includes('silver_forging') ? 3 : 0) + ((next.equippedRelics || []).includes('dwarf_anvil_core') ? 2 : 0)
    const sharp = next.campBuff === 'sharpened_blades' ? 4 : 0
    if (kind === 'fire_oil') {
      if (getItemQty(next, 'fire_oil') <= 0) fail('封蜡火油瓶已耗尽')
      addItemQty(next, 'fire_oil', -1)
      const dmg = enc.weaknessTag === 'fire_oil' ? 18 : 13
      enc.hp = Math.max(0, enc.hp - dmg)
      enc.suppressed = true
      receipts.push('投掷封蜡火油！造成 ' + dmg + ' 点灼烧并压制敌方特性')
    } else if (kind === 'smoke_powder') {
      if (getItemQty(next, 'smoke_powder') <= 0) fail('致盲石灰粉已耗尽')
      addItemQty(next, 'smoke_powder', -1)
      enc.hp = Math.max(0, enc.hp - 6)
      enc.suppressed = true
      enc.guarded = true
      receipts.push('撒出石灰粉！致盲压制并掩护阵线（6 伤害）')
    } else if (kind === 'scroll_fireball') {
      if (getItemQty(next, 'scroll_fireball') <= 0) fail('火球术残卷已耗尽')
      addItemQty(next, 'scroll_fireball', -1)
      const dmg = 24 + Math.floor(next.playerStats.lore / 2)
      enc.hp = Math.max(0, enc.hp - dmg)
      enc.suppressed = true
      receipts.push('焚毁火球术残卷！轰出 ' + dmg + ' 点烈焰伤害并压制敌势')
    } else if (kind === 'shield_wall') {
      enc.guarded = true
      enc.suppressed = true
      enc.hp = Math.max(0, enc.hp - 6)
      receipts.push('奥德里克举盾压阵！本回合减伤并压制敌方（6 伤害）')
    } else if (kind === 'snipe') {
      const kael = presentTeam.find(c => c.id === 'kael')
      if (!kael || kael.ammo <= 0) fail('凯尔不在场或弩矢已耗尽')
      kael.ammo -= 1
      const dmg = (enc.weaknessTag === 'silver_bolts' ? 15 : 10) + silver + sharp
      if (sharp > 0) next.campBuff = 'none'
      enc.hp = Math.max(0, enc.hp - dmg)
      receipts.push('凯尔冷箭穿透（余矢 ' + kael.ammo + '）：造成 ' + dmg + ' 点伤害')
    } else if (kind === 'spell') {
      const caster = presentTeam.find(c => c.spellSlots > 0)
      if (!caster) fail('当前在场施法者法术位已耗尽')
      caster.spellSlots -= 1
      const def = WORLD_DATA.companions.find(d => d.id === caster.id)
      const dmg = (enc.weaknessTag === 'spell' ? 19 : 14) + Math.floor(next.playerStats.lore / 2)
      enc.hp = Math.max(0, enc.hp - dmg)
      enc.suppressed = true
      receipts.push((def?.name || caster.id) + ' 施放 1 环圣击：造成 ' + dmg + ' 伤害并压制敌势')
    } else if (kind === 'spell_heal') {
      const caster = presentTeam.find(c => c.spellSlots > 0)
      if (!caster) fail('当前在场施法者法术位已耗尽')
      caster.spellSlots -= 1
      const def = WORLD_DATA.companions.find(d => d.id === caster.id)
      const heal = 12 + ((next.equippedRelics || []).includes('saint_censer') ? 3 : 0)
      next.playerStats.hp = clamp(next.playerStats.hp + heal, 0, next.playerStats.maxHp)
      for (const c of presentTeam) c.hp = clamp(c.hp + 8, 0, c.maxHp)
      receipts.push((def?.name || caster.id) + ' 施放疗伤真言：团长 +' + heal + ' HP、同伴 +8 HP')
    } else if (kind === 'combo_shield_alchemist') {
      const ves = presentTeam.find(c => c.id === 'vespera')
      const ald = presentTeam.find(c => c.id === 'aldric')
      if (!ald || !ves || ves.spellSlots <= 0) fail('需要奥德里克与有法术位的维斯佩拉在场')
      ves.spellSlots -= 1
      const dmg = 17 + silver
      enc.hp = Math.max(0, enc.hp - dmg)
      enc.suppressed = true
      enc.guarded = true
      receipts.push('合击【盾护淬火】！护阵减伤并轰出 ' + dmg + ' 点炼金烈伤')
    } else if (kind === 'combo_forge_silver') {
      const mira = presentTeam.find(c => c.id === 'mira')
      const kael = presentTeam.find(c => c.id === 'kael')
      if (!mira || !kael || kael.ammo <= 0) fail('需要米拉与有弩矢的凯尔在场')
      kael.ammo -= 1
      const dmg = 20 + silver
      enc.hp = Math.max(0, enc.hp - dmg)
      enc.suppressed = true
      receipts.push('合击【破甲穿心矢】！击碎护甲造成 ' + dmg + ' 点穿透伤害')
    } else if (kind === 'combo_vigil_spade') {
      const sera = presentTeam.find(c => c.id === 'seraphina')
      const baron = presentTeam.find(c => c.id === 'baron')
      if (!sera || !baron) fail('需要瑟拉修女与巴隆同时在场')
      const dmg = 16 + silver
      enc.hp = Math.max(0, enc.hp - dmg)
      enc.suppressed = true
      next.playerStats.stress = clamp(next.playerStats.stress - 5, 0, 100)
      for (const c of presentTeam) {
        c.hp = clamp(c.hp + 6, 0, c.maxHp)
        c.stress = clamp(c.stress - 5, 0, 100)
      }
      receipts.push('合击【安魂净葬】！重创 ' + dmg + ' 点伤害并全队回血 +6、压制惊惧')
    } else if (kind === 'retreat') {
      const roll = roll2d6(next.playerStats.guile, 8, enc.suppressed ? 'advantage' : 'normal')
      if (roll.outcome === 'CRITICAL' || roll.outcome === 'SUCCESS' || enc.suppressed) {
        next.activeEncounter = null
        next.sceneMode = node.hasMarket ? 'town' : 'camp'
        next.caravan.hull = clamp(next.caravan.hull - 5, 10, next.caravan.maxHull)
        receipts.push('成功掩护撤出战线（车体磨损 -5）')
        next.chronicle = [...(next.chronicle || []).slice(-39), { id: 'c_' + Date.now(), day: next.day, hour: next.hour, role: 'rule', speaker: '战术撤退', text: receipts.join(' · ') }]
        next.pendingEvents = [...(next.pendingEvents || []), ...receipts].slice(-5)
        return next
      } else {
        receipts.push('撤退受阻（2d6=' + roll.total + '/DC8）！敌军追击')
      }
    } else {
      const roll = roll2d6(next.playerStats.might, 8, 'normal')
      const dmg = (roll.outcome === 'CRITICAL' ? 13 : roll.outcome === 'SUCCESS' ? 9 : 5) + silver + sharp
      if (sharp > 0) next.campBuff = 'none'
      enc.hp = Math.max(0, enc.hp - dmg)
      if (roll.outcome === 'CRITICAL') enc.suppressed = true
      receipts.push('协同强攻（2d6=' + roll.total + '）：造成 ' + dmg + ' 点伤害')
    }

    if (enc.hp <= 0) {
      const tpl = WORLD_DATA.enemies.find(e => e.id === enc.templateId)
      const lo = tpl?.lootGold?.[0] ?? 24
      const hi = tpl?.lootGold?.[1] ?? 42
      const goldGain = lo + Math.floor(Math.random() * Math.max(1, hi - lo + 1))
      next.caravan.gold = clamp(next.caravan.gold + goldGain, 0, 99999)
      if (tpl?.lootItem) addItemQty(next, tpl.lootItem, 1)
      next.renownPoints = (next.renownPoints || 0) + (enc.isBoss ? 3 : 1)
      next.caravan.morale = clamp(next.caravan.morale + 6, 0, 100)
      receipts.push('击溃【' + enc.name + '】！缴获 +' + goldGain + 'G')
      resolveContracts(next, node.id, receipts, enc.isBoss ? enc.templateId : undefined)
      next.activeEncounter = null
      next.sceneMode = node.hasMarket ? 'town' : 'camp'
    } else {
      let eDmg = enc.attackPower
      if (enc.suppressed) eDmg = Math.max(2, Math.floor(eDmg * 0.45))
      if (enc.guarded) eDmg = Math.max(2, Math.floor(eDmg * 0.55))
      next.playerStats.hp = clamp(next.playerStats.hp - eDmg, 1, next.playerStats.maxHp)
      next.playerStats.stress = clamp(next.playerStats.stress + 4, 0, 100)
      enc.round += 1
      enc.suppressed = false
      enc.guarded = false
      receipts.push(enc.name + ' 反击：团长 -' + eDmg + ' HP')
    }
  } else if (action === 'use_item') {
    const itemId = String(payload?.itemId || '')
    const targetId = String(payload?.targetId || 'self')
    if (getItemQty(next, itemId) <= 0) fail('该物资库存不足')
    const triage = (next.unlockedPerks || []).includes('field_triage')
    const comp = targetId !== 'self' ? aliveTeam.find(c => c.id === targetId || WORLD_DATA.companions.find(d => d.id === c.id)?.name === targetId) : null
    const cDef = comp ? WORLD_DATA.companions.find(d => d.id === comp.id) : null
    if (itemId === 'bandage') {
      addItemQty(next, 'bandage', -1)
      const amt = 14 + (triage ? 6 : 0)
      if (comp) {
        comp.hp = clamp(comp.hp + amt, 0, comp.maxHp)
        comp.trust = clamp(comp.trust + 4, 0, 100)
        receipts.push('为【' + (cDef?.name || comp.id) + '】使用亚麻绷带：HP +' + amt)
      } else {
        next.playerStats.hp = clamp(next.playerStats.hp + amt, 0, next.playerStats.maxHp)
        receipts.push('包扎亚麻绷带：团长 HP +' + amt)
      }
    } else if (itemId === 'herb_poultice') {
      addItemQty(next, 'herb_poultice', -1)
      const calm = 18 + (triage ? 5 : 0)
      if (comp) {
        comp.stress = clamp(comp.stress - calm, 0, 100)
        comp.trust = clamp(comp.trust + 5, 0, 100)
        receipts.push('为【' + (cDef?.name || comp.id) + '】敷安神苦艾膏：压力 -' + calm)
      } else {
        next.playerStats.stress = clamp(next.playerStats.stress - calm, 0, 100)
        receipts.push('服下安神苦艾膏：团长压力 -' + calm)
      }
    } else if (itemId === 'incense') {
      const targetCaster = comp && WORLD_DATA.companions.find(d => d.id === comp.id)?.maxSpellSlots > 0
        ? comp
        : aliveTeam.find(c => {
            const d = WORLD_DATA.companions.find(x => x.id === c.id)
            return (d?.maxSpellSlots || 0) > 0 && c.spellSlots < d.maxSpellSlots
          })
      if (!targetCaster) fail('没有需要恢复法术位的施法者')
      const tcDef = WORLD_DATA.companions.find(d => d.id === targetCaster.id)
      addItemQty(next, 'incense', -1)
      targetCaster.spellSlots = clamp(targetCaster.spellSlots + 1, 0, tcDef?.maxSpellSlots || 3)
      receipts.push('点燃灰烬熏香：【' + (tcDef?.name || targetCaster.id) + '】法术位 +1')
    } else if (itemId === 'silver_bolts') {
      const kael = aliveTeam.find(c => c.id === 'kael')
      if (!kael) fail('凯尔不在队伍中')
      addItemQty(next, 'silver_bolts', -1)
      kael.ammo = clamp(kael.ammo + 4, 0, 10)
      receipts.push('补充镀银弩矢：凯尔箭矢 +4（当前 ' + kael.ammo + '/10）')
    } else if (itemId === 'repair_kit') {
      if (next.caravan.hull >= next.caravan.maxHull) fail('车体耐久已满')
      addItemQty(next, 'repair_kit', -1)
      next.caravan.hull = clamp(next.caravan.hull + 20, 0, next.caravan.maxHull)
      receipts.push('使用修补包加固车轴：车体耐久 +20')
    }
  } else if (action === 'buy_supply') {
    if (!node.hasMarket) fail('仅在集镇或黑市才可采购物资')
    const kind = String(payload?.kind || '')
    if (kind === 'rations') {
      if (next.caravan.gold < 18) fail('第纳尔不足 18G')
      next.caravan.gold -= 18
      next.caravan.rations = clamp(next.caravan.rations + 4, 0, 999)
      receipts.push('集镇采买：口粮 ×4（-18G）')
    } else if (kind === 'fuel') {
      if (next.caravan.gold < 16) fail('第纳尔不足 16G')
      next.caravan.gold -= 16
      next.caravan.fuel = clamp(next.caravan.fuel + 3, 0, 999)
      receipts.push('集镇采买：燃料 ×3（-16G）')
    } else {
      const item = WORLD_DATA.items.find(i => i.id === kind)
      if (!item) fail('未知物品')
      const price = getBuyPrice(next, kind)
      if (next.caravan.gold < price) fail('第纳尔不足 ' + price + 'G')
      next.caravan.gold -= price
      addItemQty(next, kind, 1)
      receipts.push('集镇采买：【' + item.name + '】×1（-' + price + 'G）')
    }
  } else if (action === 'sell_item') {
    if (!node.hasMarket) fail('仅在集镇或黑市才可出售货物')
    const itemId = String(payload?.itemId || '')
    if (getItemQty(next, itemId) <= 0) fail('库存为空')
    const price = getSellPrice(next, itemId)
    addItemQty(next, itemId, -1)
    next.caravan.gold = clamp(next.caravan.gold + price, 0, 99999)
    const item = WORLD_DATA.items.find(i => i.id === itemId)
    receipts.push('商市出售：【' + (item?.name || itemId) + '】×1（+' + price + 'G）')
  } else if (action === 'upgrade_facility') {
    const fac = String(payload?.facility || '')
    if (fac === 'wagonsLevel') {
      if (next.caravan.wagonsLevel >= 3 || next.caravan.gold < 75) fail('第纳尔不足或已满级')
      next.caravan.gold -= 75
      next.caravan.wagonsLevel += 1
      next.caravan.maxHull += 20
      next.caravan.hull += 20
      receipts.push('主帅厢车升级至 Lv.' + next.caravan.wagonsLevel + '（耐久上限 +20）')
    } else if (fac === 'forgeLevel') {
      if (next.caravan.forgeLevel >= 2 || next.caravan.gold < 60 || getItemQty(next, 'iron_scrap') < 1) fail('需要 60G 与 粗炼铁锭×1')
      next.caravan.gold -= 60
      addItemQty(next, 'iron_scrap', -1)
      next.caravan.forgeLevel += 1
      receipts.push('随车铁匠炉升级至 Lv.2')
    } else if (fac === 'infirmaryLevel') {
      if (next.caravan.infirmaryLevel >= 2 || next.caravan.gold < 60) fail('需要 60G')
      next.caravan.gold -= 60
      next.caravan.infirmaryLevel += 1
      receipts.push('医疗篷车升级至 Lv.2')
    }
  } else if (action === 'accept_contract') {
    const ct = (next.contracts || []).find(c => c.id === payload?.contractId && c.status === 'available')
    if (!ct) fail('委托不可接取')
    ct.status = 'active'
    receipts.push('接取委托：【' + ct.title + '】')
  } else if (action === 'toggle_relic') {
    const rid = String(payload?.relicId || '')
    if (!next.unlockedRelics.includes(rid)) fail('尚未发掘该遗物')
    if (next.equippedRelics.includes(rid)) {
      next.equippedRelics = next.equippedRelics.filter(x => x !== rid)
      receipts.push('已卸下遗物')
    } else {
      next.equippedRelics = next.equippedRelics.length >= 2 ? [next.equippedRelics[1], rid] : [...next.equippedRelics, rid]
      receipts.push('遗物匣已激活新遗物')
    }
  } else if (action === 'unlock_perk') {
    const perk = WORLD_DATA.perks.find(p => p.id === payload?.perkId)
    if (!perk || next.unlockedPerks.includes(perk.id) || next.renownPoints < perk.cost) fail('历练点不足或已解锁')
    next.renownPoints -= perk.cost
    next.unlockedPerks.push(perk.id)
    receipts.push('解锁行会专精：【' + perk.name + '】')
  } else if (action === 'recruit') {
    if (!node.hasMarket) fail('仅在集镇或黑市可招募新同伴')
    if (aliveTeam.length >= 5) fail('随行编制已达 5 人上限')
    const cid = String(payload?.companionId || '')
    const comp = (next.companions || []).find(c => c.id === cid || WORLD_DATA.companions.find(d => d.id === c.id)?.name === payload?.companionName)
    if (!comp || comp.recruited) fail('不可招募该人物')
    const def = WORLD_DATA.companions.find(d => d.id === comp.id)
    const cost = def?.recruitCost || 60
    if (next.caravan.gold < cost) fail('第纳尔不足 ' + cost + 'G')
    next.caravan.gold -= cost
    comp.recruited = true
    comp.assignment = 'escort'
    receipts.push('酒馆签约招募：【' + (def?.name || comp.id) + '】入队（-' + cost + 'G）')
  } else if (action === 'send_raven') {
    const fid = String(payload?.factionId || '')
    const fmeta = WORLD_DATA.factions[fid]
    if (!fmeta) fail('未知势力')
    if (next.caravan.gold < 12) fail('放飞信鸦需 12G 封蜡打点费用')
    next.caravan.gold -= 12
    next.factions[fid] = clamp((next.factions[fid] ?? 0) + 6, -100, 100)
    receipts.push('放飞黑羽信鸦致函【' + fmeta.name + '】（-12G · 声望 +6）')
  }

  if (receipts.length) {
    next.chronicle = [
      ...(next.chronicle || []).slice(-39),
      { id: 'c_' + Date.now() + '_' + next.step, day: next.day, hour: next.hour, role: 'rule', speaker: '程序账本', text: receipts.join(' · ') },
    ]
    next.pendingEvents = [...(next.pendingEvents || []), ...receipts].slice(-6)
  }
  return next
}

function buildPublicProjection(state) {
  const node = findNode(state.nodeId)
  const sceneZh = SCENE_MODE_TO_ZH[state.sceneMode] || '篝火驻扎'
  const companions = (state.companions || []).map(c => {
    const def = WORLD_DATA.companions.find(d => d.id === c.id) || WORLD_DATA.companions[0]
    const present = isCompanionPresent(c, state.sceneMode)
    const secrets = (def.secrets || []).map(s => {
      const unlocked = state.day >= s.minDay && c.trust >= s.minTrust
      return {
        tier: s.tier,
        minDay: s.minDay,
        minTrust: s.minTrust,
        unlocked,
        title: unlocked ? s.title : '未解锁秘密',
        text: unlocked ? s.text : '需第 ' + s.minDay + ' 天且信任 ≥ ' + s.minTrust + ' 后揭晓',
      }
    })
    return {
      ...c,
      name: def.name,
      title: def.title,
      role: def.role,
      factionTag: def.factionTag,
      dailyWage: def.dailyWage,
      maxSpellSlots: def.maxSpellSlots,
      maxAmmo: def.maxAmmo,
      recruitCost: def.recruitCost,
      personaPrompt: def.personaPrompt,
      portraitFile: def.portraitFile,
      present,
      assignmentLabel: ASSIGN_TO_LABEL[c.assignment] || '随行',
      actionLabel: !c.alive ? '已阵亡' : !c.recruited ? '酒馆待招募' : (ASSIGN_TO_ACTION[c.assignment] || '随行护卫'),
      secrets,
    }
  })

  const aliveCount = companions.filter(c => c.alive && !c.departed && c.recruited).length
  const dailyWageNeed = companions.filter(c => c.alive && !c.departed && c.recruited).reduce((s, c) => s + c.dailyWage, 0)
  const buyPrices = {}
  const sellPrices = {}
  for (const it of WORLD_DATA.items) {
    buyPrices[it.id] = getBuyPrice(state, it.id)
    sellPrices[it.id] = getSellPrice(state, it.id)
  }
  const travelHours = {}
  for (const n of WORLD_DATA.nodes) {
    travelHours[n.id] = getTravelHours(node.id, n.id)
  }

  return toCleanJson({
    state,
    node,
    sceneZh,
    companions,
    presentCompanions: companions.filter(c => c.present),
    absentCompanions: companions.filter(c => c.recruited && c.alive && !c.present),
    synergies: getActiveSynergies(state),
    dailyRationNeed: aliveCount + 1,
    dailyWageNeed,
    buyPrices,
    sellPrices,
    travelHours,
    world: {
      nodes: WORLD_DATA.nodes,
      anchors: WORLD_DATA.anchors,
      items: WORLD_DATA.items,
      enemies: WORLD_DATA.enemies,
      relics: WORLD_DATA.relics,
      perks: WORLD_DATA.perks,
      synergies: WORLD_DATA.synergies,
      factions: WORLD_DATA.factions,
      origins: WORLD_DATA.origins,
    },
  })
}

const DIRECTOR_SYSTEM = [
  '你是暗黑西幻群像 RPG《灰轮行会（The Ashen Caravan）》的叙事导演与在场剧团。文风冷峻克制（近似《极乐迪斯科》与《暗黑地牢》），杜绝爽文套话。',
  '【核心规则与工具用法】',
  '1) 若玩家意图涉及即兴行动、撬锁、潜行、交涉议和，或试图违背资源/规则作弊（如凭空变钱/秒杀首领），必须先调用 propose_check({ verdict, difficultyTier, statKey, consumedItemId, offeredGold, reason })，由程序执行真骰裁定或驳回作弊。',
  '2) 绝对服从 propose_check 返回的骰点结果与【不在场隔离】：只有【在场同伴】名单内的人能听见并开口，禁止缺席者突然插话或读心！',
  '3) 同伴台词请调用 companion_speak({ companionId, line, tone })，每轮最多 0~2 名在场同伴接话。',
  '4) 调用 submit_turn_deltas({ playerHpDelta, playerStressDelta, moraleDelta, factionShiftId, factionShiftDelta, companionDeltas, suggestedChoices }) 提交微调变化与 3 条下一步建议行动，然后直接输出 90~180 字冷峻中文现场叙事。',
].join('\\n')

function buildDirectorPrompt(state, playerText) {
  const proj = buildPublicProjection(state)
  const owned = (state.inventory || [])
    .filter(i => i.qty > 0)
    .map(i => {
      const def = WORLD_DATA.items.find(d => d.id === i.id)
      return i.id + '(' + (def?.name || i.id) + '×' + i.qty + ')'
    })
    .join('、') || '无'
  const presentBlock = proj.presentCompanions.map(c => {
    const sec = c.secrets.filter(s => s.unlocked).map(s => s.title + ':' + s.text).join('；')
    return '- ' + c.name + ' (id:' + c.id + '，' + c.role + '，HP ' + c.hp + '/' + c.maxHp + '，压力 ' + c.stress + '，信任 ' + c.trust + ')' + (sec ? '\\n  已解锁秘密:' + sec : '')
  }).join('\\n') || '（无在场同伴）'
  const absentBlock = proj.absentCompanions.map(c => c.name + '(' + c.actionLabel + ')').join('、') || '无'
  const histBlock = (state.chronicle || []).slice(-6).map(h => h.speaker + ': ' + h.text).join('\\n')

  return [
    '【世界时刻】' + state.chapterTitle + ' · 第' + state.day + '天 ' + String(state.hour).padStart(2, '0') + ':00 · ' + state.weather + ' · 据点：' + proj.node.name + '（' + proj.sceneZh + '）',
    state.activeEncounter ? '【当前敌情】' + state.activeEncounter.name + '（HP ' + state.activeEncounter.hp + '/' + state.activeEncounter.maxHp + (state.activeEncounter.negotiable ? ' · 可议和/贿赂' : '') + '）' : '',
    '【团长】' + state.playerName + '（' + state.originTitle + '）武力' + state.playerStats.might + '/机巧' + state.playerStats.guile + '/学识' + state.playerStats.lore + ' · HP ' + state.playerStats.hp + '/' + state.playerStats.maxHp + ' · 第纳尔 ' + state.caravan.gold,
    '【携带道具】' + owned,
    '【在场同伴（仅这些人可发言）】\\n' + presentBlock,
    '【不在场同伴（严禁出场或插话）】' + absentBlock,
    (state.pendingEvents || []).length ? '【刚刚发生的程序结算】' + state.pendingEvents.join('；') : '',
    histBlock ? '【近期编年史】\\n' + histBlock : '',
    '【玩家本轮行动/对话】' + playerText,
  ].filter(Boolean).join('\\n\\n')
}

export function apply(ctx) {
  const tavern = ctx.tavern
  if (!tavern) return

  const turnStorage = new AsyncLocalStorage()
  let fallbackSlot = null
  const getSlot = () => turnStorage.getStore() || fallbackSlot

  if (typeof tavern.member === 'function') {
    try {
      tavern.member({
        name: 'director',
        title: '灰轮行会 · 叙事导演',
        system: DIRECTOR_SYSTEM,
        tools: [
          {
            name: 'propose_check',
            description: '当玩家行动需要 2d6 检定、议和贿赂或判定越权作弊时调用，由程序返回真实裁定。',
            parameters: {
              type: 'object',
              properties: {
                verdict: { type: 'string', enum: ['ALLOWED_CONVERSATION', 'IMPROVISED_CHECK', 'NEGOTIATE_TRUCE', 'REJECTED_GODMODE'] },
                difficultyTier: { type: 'string', enum: ['trivial', 'moderate', 'hard'] },
                statKey: { type: 'string', enum: ['might', 'guile', 'lore'] },
                consumedItemId: { type: 'string' },
                offeredGold: { type: 'integer' },
                reason: { type: 'string' },
              },
              required: ['verdict', 'reason'],
            },
            execute: async (args) => {
              const slot = getSlot()
              if (!slot) return { ok: false, error: '无活跃回合' }
              const st = slot.state
              let verdict = args?.verdict || 'ALLOWED_CONVERSATION'
              if (verdict === 'NEGOTIATE_TRUCE' && (!st.activeEncounter || !st.activeEncounter.negotiable)) {
                verdict = 'IMPROVISED_CHECK'
              }
              if (verdict === 'REJECTED_GODMODE') {
                st.playerStats.stress = clamp(st.playerStats.stress + 6, 0, 100)
                slot.diceReceipt = '【铁律驳回】' + String(args?.reason || '越权指令在现实约束前落空（压力 +6）')
                return { verdict: 'REJECTED_GODMODE', reason: args?.reason }
              }
              if (verdict === 'NEGOTIATE_TRUCE') {
                const offer = clamp(args?.offeredGold || 0, 0, 200)
                if (offer > 0 && st.caravan.gold < offer) {
                  st.playerStats.stress = clamp(st.playerStats.stress + 6, 0, 100)
                  slot.diceReceipt = '【铁律驳回】第纳尔不足以兑现 ' + offer + 'G 贿金！'
                  return { verdict: 'REJECTED_GODMODE', reason: '钱袋不足' }
                }
                if (offer >= 25) {
                  st.caravan.gold -= offer
                  st.activeEncounter = null
                  st.sceneMode = findNode(st.nodeId).hasMarket ? 'town' : 'camp'
                  slot.diceReceipt = '【议和停火】支出 ' + offer + ' 第纳尔平息敌对！'
                  return { verdict: 'NEGOTIATE_TRUCE', truceResolved: true, paidGold: offer }
                }
                const statKey = ['might', 'guile', 'lore'].includes(args?.statKey) ? args.statKey : 'guile'
                const dc = DC_MAP[args?.difficultyTier] || 9
                const mod = (st.playerStats[statKey] || 1) + (offer >= 12 ? 2 : offer > 0 ? 1 : 0)
                const roll = roll2d6(mod, dc, 'normal')
                const ok = roll.outcome === 'CRITICAL' || roll.outcome === 'SUCCESS' || (roll.outcome === 'COSTLY' && offer > 0)
                if (ok) {
                  if (offer > 0) st.caravan.gold -= offer
                  st.activeEncounter = null
                  st.sceneMode = findNode(st.nodeId).hasMarket ? 'town' : 'camp'
                }
                slot.diceReceipt = '【议和检定】2d6=[' + roll.dice[0] + ',' + roll.dice[1] + ']+' + mod + '=' + roll.total + '/DC' + dc + ' → ' + (ok ? '停火成立' : '谈判破裂')
                return { verdict: 'NEGOTIATE_TRUCE', ...roll, mod, truceResolved: ok }
              }
              if (verdict === 'IMPROVISED_CHECK') {
                const statKey = ['might', 'guile', 'lore'].includes(args?.statKey) ? args.statKey : 'guile'
                const dc = DC_MAP[args?.difficultyTier] || 9
                let consumedName = null
                if (args?.consumedItemId && getItemQty(st, args.consumedItemId) > 0) {
                  addItemQty(st, args.consumedItemId, -1)
                  consumedName = WORLD_DATA.items.find(i => i.id === args.consumedItemId)?.name || args.consumedItemId
                }
                const mod = (st.playerStats[statKey] || 1) + (consumedName ? 1 : 0)
                const roll = roll2d6(mod, dc, 'normal')
                if (roll.outcome === 'FAILURE') {
                  st.playerStats.hp = clamp(st.playerStats.hp - 4, 1, st.playerStats.maxHp)
                  st.playerStats.stress = clamp(st.playerStats.stress + 5, 0, 100)
                }
                const labels = { might: '武力', guile: '机巧', lore: '学识' }
                slot.diceReceipt = '【2d6 ' + labels[statKey] + '检定】[' + roll.dice[0] + ',' + roll.dice[1] + ']+' + mod + '=' + roll.total + ' vs DC' + dc + ' → ' + roll.outcome + (consumedName ? '（消耗 ' + consumedName + '）' : '')
                return { verdict: 'IMPROVISED_CHECK', ...roll, mod, consumedName }
              }
              return { verdict: 'ALLOWED_CONVERSATION' }
            },
          },
          {
            name: 'companion_speak',
            description: '让一位当前在场的同伴对玩家刚才的话做出角色回应（不在场者严禁调用）。',
            parameters: {
              type: 'object',
              properties: {
                companionId: { type: 'string', enum: WORLD_DATA.companions.map(c => c.id) },
                line: { type: 'string' },
                tone: { type: 'string' },
              },
              required: ['companionId', 'line'],
            },
            execute: async (args) => {
              const slot = getSlot()
              if (!slot) return { ok: false }
              const comp = (slot.state.companions || []).find(c => c.id === args?.companionId)
              if (!comp || !isCompanionPresent(comp, slot.state.sceneMode)) {
                return { ok: false, error: '该同伴当前不在场，不能插话' }
              }
              if (slot.speeches.length >= 2) return { ok: false, error: '本轮发言人数已达上限' }
              const def = WORLD_DATA.companions.find(d => d.id === comp.id)
              slot.speeches.push({
                companionId: comp.id,
                speaker: def?.name || comp.id,
                tone: String(args?.tone || '克制').slice(0, 16),
                text: String(args?.line || '').trim().slice(0, 160),
              })
              return { ok: true }
            },
          },
          {
            name: 'submit_turn_deltas',
            description: '提交本轮情绪、压力与信赖的微调提案以及 3 条下一步建议选项。',
            parameters: {
              type: 'object',
              properties: {
                playerHpDelta: { type: 'integer' },
                playerStressDelta: { type: 'integer' },
                moraleDelta: { type: 'integer' },
                factionShiftId: { type: 'string' },
                factionShiftDelta: { type: 'integer' },
                companionDeltas: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      companionId: { type: 'string' },
                      trustDelta: { type: 'integer' },
                      stressDelta: { type: 'integer' },
                    },
                  },
                },
                suggestedChoices: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      label: { type: 'string' },
                      intentText: { type: 'string' },
                    },
                    required: ['label', 'intentText'],
                  },
                },
              },
            },
            execute: async (args) => {
              const slot = getSlot()
              if (!slot) return { ok: false }
              const st = slot.state
              st.playerStats.hp = clamp(st.playerStats.hp + clamp(args?.playerHpDelta || 0, -10, 0), 1, st.playerStats.maxHp)
              st.playerStats.stress = clamp(st.playerStats.stress + clamp(args?.playerStressDelta || 0, -6, 12), 0, 100)
              st.caravan.morale = clamp(st.caravan.morale + clamp(args?.moraleDelta || 0, -6, 6), 0, 100)
              if (args?.factionShiftId && WORLD_DATA.factions[args.factionShiftId]) {
                st.factions[args.factionShiftId] = clamp((st.factions[args.factionShiftId] ?? 0) + clamp(args?.factionShiftDelta || 0, -5, 5), -100, 100)
              }
              for (const cd of Array.isArray(args?.companionDeltas) ? args.companionDeltas : []) {
                const comp = (st.companions || []).find(c => c.id === cd?.companionId)
                if (comp && isCompanionPresent(comp, st.sceneMode)) {
                  comp.trust = clamp(comp.trust + clamp(cd?.trustDelta || 0, -8, 8), 0, 100)
                  comp.stress = clamp(comp.stress + clamp(cd?.stressDelta || 0, -6, 10), 0, 100)
                }
              }
              if (Array.isArray(args?.suggestedChoices) && args.suggestedChoices.length) {
                slot.choices = args.suggestedChoices.slice(0, 3).map(c => ({
                  label: String(c?.label || '').slice(0, 16),
                  intentText: String(c?.intentText || c?.label || '').slice(0, 100),
                }))
              }
              return { ok: true }
            },
          },
        ],
      })
    } catch {}
  }

  if (typeof tavern.gameMode === 'function') {
    try {
      tavern.gameMode({
        name: '${DSH_GAMEMODE_NAME}',
        title: '灰轮行会 · The Ashen Caravan',
        version: 1,
        async create({ input }) {
          return toCleanJson({
            state: createInitialGameState(input),
            events: [{ type: 'game-created', at: Date.now() }],
          })
        },
        async advance({ gameId, state, input, signal, agent }) {
          const payload = input && typeof input === 'object' ? input : {}
          const kind = String(payload.kind || payload.type || 'ui-action')

          if (kind === 'start-origin') {
            const fresh = createFromOrigin(payload.originId, payload.playerName, payload.bonusStat)
            fresh.step = (state.step || 0) + 1
            return toCleanJson({ state: fresh, events: [{ type: 'origin-started', originId: fresh.originId }] })
          }

          if (kind === 'restart-origin') {
            const reset = createInitialGameState({ forceOriginScreen: true })
            reset.step = (state.step || 0) + 1
            return toCleanJson({ state: reset, events: [{ type: 'origin-reset' }] })
          }

          if (kind === 'ui-action') {
            const next = applyUiAction(state, payload.action, payload.payload || {})
            return toCleanJson({ state: next, events: [{ type: 'ui-action', action: payload.action }] })
          }

          if (kind === 'chat') {
            const text = String(payload.text || '').trim()
            if (!text) return toCleanJson({ state, events: [] })
            const next = toCleanJson(state)
            next.step = (state.step || 0) + 1

            const slot = { state: next, speeches: [], diceReceipt: '', choices: [] }
            fallbackSlot = slot
            let llmText = ''
            try {
              const prompt = buildDirectorPrompt(next, text)
              const llmRes = await turnStorage.run(slot, async () => {
                if (typeof tavern.runTask === 'function') {
                  return tavern.runTask({
                    gameId,
                    member: 'director',
                    history: 'conversation',
                    fromUser: true,
                    prompt,
                    signal,
                    acceptWithoutText: true,
                  })
                }
                if (typeof agent === 'function') {
                  return agent({ id: 'director', member: 'director', system: DIRECTOR_SYSTEM, prompt })
                }
                return { text: '' }
              })
              llmText = String(llmRes?.text || '').trim()
            } finally {
              if (fallbackSlot === slot) fallbackSlot = null
            }

            const newLogs = [
              { id: 'c_p_' + Date.now(), day: next.day, hour: next.hour, role: 'player', speaker: next.playerName, text },
            ]
            if (slot.diceReceipt) {
              newLogs.push({ id: 'c_d_' + Date.now(), day: next.day, hour: next.hour, role: 'dice', speaker: '2d6 裁判账本', text: slot.diceReceipt })
            }
            if (llmText) {
              newLogs.push({ id: 'c_n_' + Date.now(), day: next.day, hour: next.hour, role: 'narrator', speaker: '走廊纪事', text: llmText })
            } else if (!slot.speeches.length) {
              newLogs.push({ id: 'c_n_' + Date.now(), day: next.day, hour: next.hour, role: 'narrator', speaker: '走廊纪事', text: '风声掠过车篷帆布，在场众人交换了一个沉静的眼神，等待你接下来的号令。' })
            }
            for (let i = 0; i < slot.speeches.length; i++) {
              const sp = slot.speeches[i]
              newLogs.push({
                id: 'c_s_' + Date.now() + '_' + i,
                day: next.day,
                hour: next.hour,
                role: 'companion',
                companionId: sp.companionId,
                speaker: sp.speaker,
                tone: sp.tone,
                text: sp.text,
              })
            }

            next.chronicle = [...(next.chronicle || []), ...newLogs].slice(-45)
            next.pendingEvents = []
            if (slot.choices.length) next.suggestedChoices = slot.choices
            return toCleanJson({ state: next, events: [{ type: 'chat-turn', step: next.step }] })
          }

          return toCleanJson({ state, events: [] })
        },
        project({ state }) {
          return buildPublicProjection(state)
        },
        foreground({ data }) {
          const st = data?.state
          if (!st) return '灰轮行会正在整备出发。'
          const node = data?.node || findNode(st.nodeId)
          const latest = (st.chronicle || []).slice(-3).map(c => c.speaker + '：' + c.text).join('\\n')
          return '【灰轮行会 · ' + node.name + ' · 第 ' + st.day + ' 天 ' + String(st.hour).padStart(2, '0') + ':00】\\n' +
            '钱袋 ' + st.caravan.gold + 'G · 口粮 ' + st.caravan.rations + ' · 燃料 ' + st.caravan.fuel + ' · 车体 ' + st.caravan.hull + '/' + st.caravan.maxHull + '\\n\\n' +
            (latest || '三驾大篷车驻扎在寒雾中。')
        },
      })
    } catch {}
  }

  // Also keep fixed host handlers + MVU controller for native Tavern chat / status bar fallback
  if (typeof tavern.registerMvuController === 'function') {
    try {
      tavern.registerMvuController({
        name: '${DSH_PLUGIN_NAME}',
        modulate(mvuCtx) {
          return { operations: Array.isArray(mvuCtx?.operations) ? mvuCtx.operations : [] }
        },
        tick(mvuCtx) {
          const st = mvuCtx?.state || {}
          const set = {}
          if (st?.世界?.小时 >= 24) {
            set['/世界/小时'] = Number(st.世界.小时) % 24
            set['/世界/天数'] = clamp((st.世界.天数 ?? 1) + Math.floor(st.世界.小时 / 24), 1, 999)
          }
          return { set, signals: [] }
        },
      })
    } catch {}
  }

  async function buildStatusFallbackSnapshot(gameId) {
    const head = typeof tavern.getTurnState === 'function' ? await tavern.getTurnState(gameId) : null
    const turnObj = head?.turn != null && typeof tavern.getTurn === 'function' ? await tavern.getTurn({ gameId, turn: head.turn }).catch(() => null) : null
    const gd = typeof tavern.readGameData === 'function' ? await tavern.readGameData({ gameId }).catch(() => null) : null
    const saved = gd?.ashenState || createInitialGameState(null)
    if (turnObj?.variables?.stat_data?.车队) {
      saved.caravan.gold = Number(turnObj.variables.stat_data.车队.第纳尔 ?? saved.caravan.gold)
      saved.caravan.rations = Number(turnObj.variables.stat_data.车队.口粮 ?? saved.caravan.rations)
      saved.caravan.fuel = Number(turnObj.variables.stat_data.车队.燃料 ?? saved.caravan.fuel)
      saved.caravan.hull = Number(turnObj.variables.stat_data.车队.车体耐久 ?? saved.caravan.hull)
    }
    return buildPublicProjection(saved)
  }

  if (typeof tavern.handle === 'function') {
    tavern.handle('${DSH_PLUGIN_NAME}/caravan:state', async ({ gameId }) => {
      return await buildStatusFallbackSnapshot(gameId)
    })
    tavern.handle('${DSH_PLUGIN_NAME}/caravan:action', async ({ gameId, action, payload }) => {
      const gd = typeof tavern.readGameData === 'function' ? await tavern.readGameData({ gameId }).catch(() => ({})) : {}
      const cur = gd?.ashenState || createInitialGameState(null)
      const next = applyUiAction(cur, action, payload || {})
      if (typeof tavern.saveGameData === 'function') {
        await tavern.saveGameData({ gameId, data: { ...(gd || {}), ashenState: next } })
      }
      const proj = buildPublicProjection(next)
      if (typeof tavern.publishState === 'function') {
        try { await tavern.publishState({ gameId, name: 'caravan', data: proj }) } catch {}
      }
      return proj
    })
  }
}
`;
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
    var STYLE_ID = 'ashen-caravan-fullscreen-styles';

    var CSS_TEXT = [
      '.ac-fs-root,.ac-lobby,.ac-root{color:#efe7d6;font-family:"Source Serif 4","Noto Serif SC",Georgia,serif;font-size:12.5px;line-height:1.5;box-sizing:border-box}',
      '.ac-fs-root *,.ac-lobby *,.ac-overlay *,.ac-root *{box-sizing:border-box}',
      '.ac-mono{font-family:"JetBrains Mono",ui-monospace,monospace;font-variant-numeric:tabular-nums}',
      '.ac-disp{font-family:"Cinzel","Noto Serif SC",Georgia,serif}',
      '.ac-gold{color:#e6c27a}',
      '.ac-red{color:#ef8b84}',
      '.ac-green{color:#8ad099}',
      '.ac-muted{color:#b0a594;font-size:11.5px}',
      '.ac-fs-root{position:fixed;inset:0;z-index:10001;width:100vw;height:100vh;display:flex;flex-direction:column;background:radial-gradient(circle at 22% 10%,#251e2c 0%,#131018 55%,#0c0a10 100%);overflow:hidden}',
      '.ac-lobby{position:fixed;inset:0;z-index:10001;width:100vw;height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;background:radial-gradient(circle at 22% 15%,#261e2e 0%,#100d15 100%)}',
      '.ac-topbar{height:48px;flex-shrink:0;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 14px;background:rgba(16,13,21,.96);border-bottom:1px solid #44382c;box-shadow:0 4px 18px rgba(0,0,0,.4)}',
      '.ac-topbar-group{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}',
      '.ac-fs-grid{flex:1;min-height:0;display:grid;grid-template-columns:276px minmax(0,1fr) 396px;overflow:hidden}',
      '@media(max-width:1080px){.ac-fs-grid{grid-template-columns:1fr;overflow-y:auto}.ac-col{overflow:visible!important;height:auto!important;border-right:none!important;border-left:none!important;border-bottom:1px solid #352d3c}}',
      '.ac-col{display:flex;flex-direction:column;min-height:0;overflow:hidden;background:rgba(20,17,26,.85)}',
      '.ac-col-left{border-right:1px solid #3a3140}',
      '.ac-col-center{background:linear-gradient(180deg,#16131d 0%,#110f17 100%)}',
      '.ac-col-right{border-left:1px solid #3a3140;background:#17131e}',
      '.ac-scroll{flex:1;min-height:0;overflow-y:auto;padding:10px 12px;display:flex;flex-direction:column;gap:9px}',
      '.ac-card{background:linear-gradient(180deg,#201b29 0%,#181420 100%);border:1px solid #3e3545;border-radius:8px;padding:10px 11px}',
      '.ac-card-gold{border-color:#785d38;background:linear-gradient(180deg,#261f1a 0%,#19141d 100%)}',
      '.ac-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
      '.ac-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:5px 10px;border-radius:6px;border:1px solid #4a3f50;background:#221d2b;color:#f2ead8;font-size:11.5px;font-weight:600;cursor:pointer;white-space:nowrap;transition:border-color .15s,background .15s}',
      '.ac-btn:hover:not(:disabled){border-color:#e0b86b;background:#2e273a}',
      '.ac-btn:disabled{opacity:.42;cursor:not-allowed}',
      '.ac-btn-gold{border-color:#9e773e;background:linear-gradient(180deg,#3b2b18 0%,#261c11 100%);color:#fae8be}',
      '.ac-btn-gold:hover:not(:disabled){border-color:#f0cb7f;background:#4a361e}',
      '.ac-btn-primary{border-color:#e0b86b;background:linear-gradient(180deg,#d8a855 0%,#b88635 100%);color:#141016;font-weight:700}',
      '.ac-btn-primary:hover:not(:disabled){background:#e6b968}',
      '.ac-btn-danger{border-color:#994343;background:#33181b;color:#f8d2ce}',
      '.ac-btn-danger:hover:not(:disabled){border-color:#e87b75}',
      '.ac-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:4px;background:rgba(20,17,26,.86);border:1px solid rgba(218,173,96,.48);color:#f7e9c7;font-size:11px}',
      '.ac-bar-track{height:6px;width:100%;border-radius:99px;background:#2c2633;overflow:hidden}',
      '.ac-bar-fill{height:100%;border-radius:99px;transition:width .25s ease}',
      '.ac-portrait{width:46px;height:46px;border-radius:8px;object-fit:cover;border:1px solid #8a6c40;flex-shrink:0;filter:brightness(1.1) contrast(1.04);background:#17131d}',
      '.ac-item-art{width:38px;height:38px;border-radius:6px;object-fit:cover;border:1px solid #6a5538;flex-shrink:0;filter:brightness(1.12)}',
      '.ac-stage-hero{position:relative;min-height:152px;flex-shrink:0;overflow:hidden;border-bottom:1px solid #44382c;background:#17131d}',
      '.ac-stage-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(1.14) contrast(1.05)}',
      '.ac-stage-scrim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,11,18,.48) 0%,rgba(16,13,20,.26) 45%,rgba(17,14,22,.94) 100%)}',
      '.ac-stage-inner{position:relative;z-index:2;padding:12px 16px;min-height:152px;display:flex;flex-direction:column;justify-content:space-between;gap:10px}',
      '.ac-chronicle{flex:1;min-height:0;overflow-y:auto;padding:14px 18px;display:flex;flex-direction:column;gap:10px}',
      '.ac-entry{padding:11px 14px;border-radius:8px;border:1px solid #352d3e;background:#1b1724}',
      '.ac-entry-narr{border-color:#4b3f52;background:linear-gradient(180deg,#201b29 0%,#191521 100%);font-size:13.5px;line-height:1.7;color:#f5ede0}',
      '.ac-entry-comp{display:flex;gap:10px;align-items:flex-start;border-color:#5f4a2e;background:#1e1922}',
      '.ac-entry-player{align-self:flex-end;max-width:82%;border-color:#8a6a38;background:linear-gradient(180deg,#2d2419 0%,#221b14 100%);color:#faf2df}',
      '.ac-entry-dice{border-color:#785d38;background:#1c1722;font-family:"JetBrains Mono",monospace;font-size:11.5px;color:#f0cb7f}',
      '.ac-entry-rule{align-self:center;max-width:92%;padding:5px 12px;border-radius:999px;border:1px solid #3c3445;background:rgba(28,23,36,.9);font-size:11px;color:#c9bea9;text-align:center}',
      '.ac-composer-dock{flex-shrink:0;padding:10px 16px 12px;border-top:1px solid #3c3242;background:#15121c;display:flex;flex-direction:column;gap:8px}',
      '.ac-input-row{display:flex;gap:8px;align-items:center}',
      '.ac-input{flex:1;min-width:0;padding:8px 12px;border-radius:7px;border:1px solid #4c4054;background:#0e0c12;color:#f7eed9;font-size:12.5px;outline:none}',
      '.ac-input:focus{border-color:#e0b86b}',
      '.ac-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:7px 9px;background:#14101a;border-bottom:1px solid #342c3c;flex-shrink:0}',
      '.ac-tab{padding:6px 4px;border-radius:6px;border:1px solid transparent;background:transparent;color:#a89e8c;font-size:11.5px;font-weight:700;cursor:pointer;text-align:center}',
      '.ac-tab.active{background:rgba(200,155,84,.22);border-color:rgba(218,173,96,.68);color:#faf2df}',
      '.ac-diorama{position:relative;aspect-ratio:16/10;border-radius:8px;overflow:hidden;border:1px solid #59472e;background:#141118;flex-shrink:0}',
      '.ac-diorama img{width:100%;height:100%;object-fit:cover;filter:brightness(1.12) contrast(1.04)}',
      '.ac-pin{position:absolute;transform:translate(-50%,-50%);padding:3px 8px;border-radius:5px;border:1px solid #d8ab62;background:rgba(20,17,25,.9);color:#f7e4bc;font-size:10.5px;font-weight:600;cursor:pointer;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.6)}',
      '.ac-pin:hover{background:#342818;border-color:#f6d48a}',
      '.ac-map-box{position:relative;aspect-ratio:4/3;border-radius:8px;overflow:hidden;border:1px solid #59472e;background:#151218;flex-shrink:0}',
      '.ac-map-img{width:100%;height:100%;object-fit:cover;filter:brightness(1.12) saturate(1.06)}',
      '.ac-node{position:absolute;transform:translate(-50%,-50%);background:none;border:none;padding:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px}',
      '.ac-diamond{width:24px;height:24px;border-radius:50%;border:2px solid #91764c;background:rgba(21,18,26,.92);color:#e6dec8;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;box-shadow:0 3px 10px rgba(0,0,0,.65)}',
      '.ac-diamond.cur{border-color:#f6d48a;background:#c89b54;color:#141116;box-shadow:0 0 14px rgba(232,188,108,.85)}',
      '.ac-diamond.sel{border-color:#f0cb7f;background:#2f2416;color:#faf2df}',
      '.ac-node-lbl{padding:1px 6px;border-radius:4px;background:rgba(16,13,20,.92);border:1px solid rgba(155,126,82,.55);color:#f6eedc;font-size:10px;white-space:nowrap}',
      '.ac-pips{display:inline-flex;gap:3px;align-items:center}',
      '.ac-pip{width:8px;height:8px;transform:rotate(45deg);border:1px solid #5c4d3d;background:#1b1721}',
      '.ac-pip.on{background:#e6c27a;border-color:#fae0a2}',
      '.ac-overlay{position:fixed;inset:0;z-index:10050;background:rgba(6,5,9,.84);display:flex;align-items:center;justify-content:center;padding:14px}',
      '.ac-modal{width:100%;max-width:960px;max-height:92vh;background:#17131d;border:1px solid #6b5435;border-radius:10px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 64px rgba(0,0,0,.78);color:#efe7d6}',
      '.ac-modal-head{padding:12px 16px;border-bottom:1px solid #3a3140;background:#131018;display:flex;align-items:center;justify-content:space-between;gap:10px}',
      '.ac-modal-body{flex:1;min-height:0;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:12px}',
      '.ac-origin-wrap{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column}',
      '.ac-origin-hero{position:relative;min-height:220px;display:flex;align-items:flex-end;border-bottom:1px solid #4a3c2c;overflow:hidden;flex-shrink:0}',
      '.ac-origin-body{max-width:1180px;width:100%;margin:0 auto;padding:22px 20px;display:grid;grid-template-columns:minmax(0,2fr) minmax(300px,1fr);gap:18px}',
      '@media(max-width:900px){.ac-origin-body{grid-template-columns:1fr}}',
      '.ac-origin-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}',
      '.ac-origin-card{text-align:left;padding:14px;border-radius:8px;border:1px solid #3c3342;background:#1b1723;color:#efe7d6;cursor:pointer;display:flex;flex-direction:column;gap:8px;transition:border-color .15s,background .15s}',
      '.ac-origin-card:hover{border-color:#9e7b47;background:#221c2c}',
      '.ac-origin-card.active{border-color:#e6c27a;background:linear-gradient(180deg,#29211b 0%,#1d1824 100%);box-shadow:0 0 20px rgba(200,155,84,.2)}',
      '.ac-grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
      '.ac-comp{display:flex;gap:10px;align-items:flex-start;padding:9px 10px;border-radius:8px;border:1px solid #3c3342;background:#1c1824}',
      '.ac-notice{padding:7px 11px;border-radius:6px;border:1px solid #755b33;background:#271f14;color:#f5deb0;font-size:11.5px}',
      '.ac-err{padding:8px 12px;border-radius:6px;border:1px solid #964444;background:#2e1619;color:#f7cbc7;font-size:11.5px;display:flex;align-items:center;justify-content:space-between;gap:8px}',
      '.ac-panel{background:linear-gradient(180deg,#1a1621 0%,#141119 100%);border:1px solid #4c3e2c;border-radius:10px;overflow:hidden}'
    ].join('');

    function ensureStyles() {
      if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
      var style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = CSS_TEXT;
      document.head.appendChild(style);
    }

    var audioCtx = null;
    function playTone(kind, muted) {
      if (muted || typeof window === 'undefined') return;
      try {
        var Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return;
        if (!audioCtx) audioCtx = new Ctor();
        var now = audioCtx.currentTime;
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = kind === 'coin' ? 'triangle' : kind === 'dice' ? 'sine' : 'triangle';
        var freq = kind === 'coin' ? 920 : kind === 'dice' ? 420 : kind === 'danger' ? 190 : 320;
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * (kind === 'coin' ? 1.35 : 0.72), now + 0.08);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.095);
      } catch (e) {}
    }

    function exitToTavern() {
      if (typeof document === 'undefined') return;
      var btn = document.querySelector('.dsh-tavern-game-page > .page-nav button');
      if (btn) btn.click();
    }

    function renderBar(val, max, color) {
      var pct = Math.max(0, Math.min(100, (Number(val || 0) / Math.max(1, Number(max || 100))) * 100));
      return h('div', { className: 'ac-bar-track' },
        h('div', { className: 'ac-bar-fill', style: { width: pct + '%', background: color || '#e0b86b' } })
      );
    }

    function renderPips(label, val, max) {
      var items = [];
      var total = max || 5;
      for (var i = 0; i < total; i++) {
        items.push(h('span', { key: i, className: 'ac-pip' + (i < val ? ' on' : '') }));
      }
      return h('div', { className: 'ac-row', style: { gap: 6 } },
        h('span', { className: 'ac-muted', style: { minWidth: 28 } }, label),
        h('span', { className: 'ac-pips' }, items),
        h('span', { className: 'ac-mono ac-gold', style: { fontSize: 11 } }, '+' + val)
      );
    }

    function CaravanOverlayModal(props) {
      var ui = props.ui;
      var data = props.data;
      var onAct = props.onAct;
      var busy = props.busy;
      var close = props.close;
      var st = data.state;
      var world = data.world;
      var [focus, setFocus] = useState(props.initialFocus || 'overview');
      var [mood, setMood] = useState('campfire');

      var fileMap = {
        overview: 'caravan/convoy.jpg',
        forge: 'caravan/forge.jpg',
        infirmary: 'caravan/infirmary.jpg',
        command: 'caravan/command.jpg',
      };
      var moodFilter = mood === 'dusk'
        ? 'brightness(1.02) saturate(0.95) hue-rotate(-8deg)'
        : mood === 'day'
        ? 'brightness(1.22) contrast(1.06)'
        : 'brightness(1.12) contrast(1.05) sepia(0.1)';
      var scrap = (st.inventory || []).find(function (i) { return i.id === 'iron_scrap'; })?.qty || 0;

      return h('div', { className: 'ac-overlay', onClick: close },
        h('div', { className: 'ac-modal', onClick: function (e) { e.stopPropagation(); } },
          h('div', { className: 'ac-modal-head' },
            h('div', { className: 'ac-disp', style: { fontSize: 16, fontWeight: 700, color: '#faf2df' } }, '2.5D 大篷车绘卷与车厢工坊改造'),
            h('button', { type: 'button', className: 'ac-btn', onClick: close }, '关闭 ✕')
          ),
          h('div', { className: 'ac-modal-body' },
            h('div', { className: 'ac-row' },
              h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
                [['overview', '全列编队'], ['forge', '铁匠炉车 Lv.' + st.caravan.forgeLevel], ['infirmary', '医疗篷车 Lv.' + st.caravan.infirmaryLevel], ['command', '主帅厢车 Lv.' + st.caravan.wagonsLevel]].map(function (t) {
                  return h('button', { key: t[0], type: 'button', className: 'ac-btn' + (focus === t[0] ? ' ac-btn-gold' : ''), onClick: function () { setFocus(t[0]); } }, t[1]);
                })
              ),
              h('div', { style: { display: 'flex', gap: 5 } },
                [['campfire', '篝火'], ['dusk', '暮色'], ['day', '白昼']].map(function (m) {
                  return h('button', { key: m[0], type: 'button', className: 'ac-btn' + (mood === m[0] ? ' ac-btn-gold' : ''), onClick: function () { setMood(m[0]); } }, m[1]);
                })
              )
            ),
            h('div', { className: 'ac-diorama', style: { aspectRatio: '16/9' } },
              h('img', { src: ui.assetUrl(fileMap[focus] || fileMap.overview), alt: focus, style: { filter: moodFilter } }),
              focus === 'overview' ? [
                ['forge', '◆ 铁炉 Lv.' + st.caravan.forgeLevel, '22%', '56%'],
                ['infirmary', '◆ 医疗 Lv.' + st.caravan.infirmaryLevel, '48%', '43%'],
                ['command', '◆ 主帅 Lv.' + st.caravan.wagonsLevel, '76%', '54%'],
              ].map(function (p) {
                return h('button', { key: p[0], type: 'button', className: 'ac-pin', style: { left: p[2], top: p[3] }, onClick: function () { setFocus(p[0]); } }, p[1]);
              }) : null
            ),
            h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 10 } },
              h('div', { className: 'ac-card' },
                h('div', { className: 'ac-gold', style: { fontWeight: 700, marginBottom: 8 } }, '车队设施改造（0 Token）'),
                h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
                  h('button', { type: 'button', disabled: busy || st.caravan.wagonsLevel >= 3 || st.caravan.gold < 75, className: 'ac-btn', onClick: function () { onAct('upgrade_facility', { facility: 'wagonsLevel' }); } }, st.caravan.wagonsLevel >= 3 ? '主帅厢车已满级 (Lv.3)' : '升级主帅厢车 (-75G · 耐久上限+20)'),
                  h('button', { type: 'button', disabled: busy || st.caravan.forgeLevel >= 2 || st.caravan.gold < 60 || scrap < 1, className: 'ac-btn', onClick: function () { onAct('upgrade_facility', { facility: 'forgeLevel' }); } }, st.caravan.forgeLevel >= 2 ? '随车铁匠炉已满级 (Lv.2)' : '升级铁匠炉 (-60G · 铁锭×1)'),
                  h('button', { type: 'button', disabled: busy || st.caravan.infirmaryLevel >= 2 || st.caravan.gold < 60, className: 'ac-btn', onClick: function () { onAct('upgrade_facility', { facility: 'infirmaryLevel' }); } }, st.caravan.infirmaryLevel >= 2 ? '医疗篷车已满级 (Lv.2)' : '升级医疗篷车 (-60G)')
                )
              ),
              h('div', { className: 'ac-card' },
                h('div', { className: 'ac-gold', style: { fontWeight: 700, marginBottom: 6 } }, '车厢遗物匣 (' + (st.equippedRelics || []).length + '/2 激活)'),
                (world.relics || []).map(function (r) {
                  var owned = (st.unlockedRelics || []).indexOf(r.id) >= 0;
                  var eq = (st.equippedRelics || []).indexOf(r.id) >= 0;
                  return h('div', { key: r.id, style: { padding: '6px 0', borderTop: '1px solid #2e2736' } },
                    h('div', { className: 'ac-row' },
                      h('strong', null, r.name),
                      owned ? h('button', { type: 'button', disabled: busy, className: 'ac-btn' + (eq ? ' ac-btn-gold' : ''), onClick: function () { onAct('toggle_relic', { relicId: r.id }); } }, eq ? '已镶嵌' : '镶嵌') : h('span', { className: 'ac-muted' }, '未发掘')
                    ),
                    h('div', { className: 'ac-muted' }, r.effectSummary)
                  );
                })
              )
            )
          )
        )
      );
    }

    function AtlasOverlayModal(props) {
      var ui = props.ui;
      var data = props.data;
      var onAct = props.onAct;
      var busy = props.busy;
      var close = props.close;
      var st = data.state;
      var world = data.world;
      var curNode = data.node;
      var [selId, setSelId] = useState(curNode.id);
      var selNode = (world.nodes || []).find(function (n) { return n.id === selId; }) || curNode;
      var travelH = (data.travelHours || {})[selNode.id] || 0;
      var hasForced = (st.unlockedPerks || []).indexOf('forced_march') >= 0;
      var hasAstrolabe = (st.equippedRelics || []).indexOf('bronze_astrolabe') >= 0;
      var baseFuel = selNode.id === curNode.id ? 0 : (hasForced ? 1 : Math.max(1, Math.ceil(travelH / 3)));
      var fuelNeed = selNode.id === curNode.id ? 0 : (hasAstrolabe ? Math.max(1, baseFuel - 1) : baseFuel);

      return h('div', { className: 'ac-overlay', onClick: close },
        h('div', { className: 'ac-modal', onClick: function (e) { e.stopPropagation(); } },
          h('div', { className: 'ac-modal-head' },
            h('div', { className: 'ac-disp', style: { fontSize: 16, fontWeight: 700, color: '#faf2df' } }, '碎疆走廊战桌大舆图 · 迁徙与密约悬赏'),
            h('button', { type: 'button', className: 'ac-btn', onClick: close }, '关闭 ✕')
          ),
          h('div', { className: 'ac-modal-body' },
            h('div', { style: { display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) minmax(260px,1fr)', gap: 14 } },
              h('div', { className: 'ac-map-box', style: { aspectRatio: '16/10' } },
                h('img', { className: 'ac-map-img', src: ui.assetUrl('atlas/illuminated.jpg'), alt: '碎疆走廊羊皮大舆图' }),
                (world.nodes || []).map(function (n) {
                  var pt = (world.anchors || {})[n.id] || n.pos;
                  var isCur = n.id === curNode.id;
                  var isSel = n.id === selNode.id;
                  return h('button', { key: n.id, type: 'button', className: 'ac-node', style: { left: pt[0] + '%', top: pt[1] + '%' }, onClick: function () { setSelId(n.id); } },
                    h('div', { className: 'ac-diamond' + (isCur ? ' cur' : isSel ? ' sel' : '') }, isCur ? '★' : String(n.danger)),
                    h('span', { className: 'ac-node-lbl' }, n.name)
                  );
                })
              ),
              h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
                h('div', { className: 'ac-card ac-card-gold' },
                  h('img', { src: ui.assetUrl(selNode.backdropFile), alt: selNode.name, style: { width: '100%', height: 108, objectFit: 'cover', borderRadius: 6, marginBottom: 8, filter: 'brightness(1.12)' } }),
                  h('div', { className: 'ac-row' },
                    h('strong', { style: { fontSize: 14, color: '#faf2df' } }, selNode.name),
                    h('span', { className: 'ac-gold ac-mono' }, '危险 ' + '★'.repeat(selNode.danger))
                  ),
                  h('div', { className: 'ac-gold', style: { fontSize: 11, marginTop: 2 } }, selNode.subtitle),
                  h('p', { style: { color: '#dcd2bd', margin: '6px 0' } }, selNode.desc),
                  selNode.id !== curNode.id
                    ? h('button', { type: 'button', disabled: busy || Boolean(st.activeEncounter) || st.caravan.fuel < fuelNeed, className: 'ac-btn ac-btn-primary', style: { width: '100%', marginTop: 6 }, onClick: function () { onAct('travel', { nodeId: selNode.id }); close(); } }, '拔营迁徙至【' + selNode.name + '】（' + travelH + 'h · 燃料-' + fuelNeed + '）')
                    : h('div', { className: 'ac-green', style: { fontWeight: 700, marginTop: 4 } }, '● 当前大篷车驻扎于此')
                ),
                h('div', { className: 'ac-card' },
                  h('div', { className: 'ac-gold', style: { fontWeight: 700, marginBottom: 6 } }, '密约委托悬赏榜'),
                  (st.contracts || []).map(function (ct) {
                    var lockedChap = ct.minChapter && st.chapter < ct.minChapter;
                    return h('div', { key: ct.id, style: { padding: '6px 0', borderTop: '1px solid #2e2736' } },
                      h('div', { className: 'ac-row' },
                        h('strong', { style: { fontSize: 11.5 } }, ct.title),
                        h('span', { className: 'ac-gold ac-mono' }, ct.rewardGold + 'G')
                      ),
                      h('div', { className: 'ac-muted' }, ct.factionName + ' → ' + ct.targetNodeName + ' · 限第' + ct.deadlineDay + '天'),
                      ct.status === 'available'
                        ? h('button', { type: 'button', disabled: busy || lockedChap, className: 'ac-btn ac-btn-gold', style: { marginTop: 4 }, onClick: function () { onAct('accept_contract', { contractId: ct.id }); } }, lockedChap ? '第 ' + ct.minChapter + ' 幕解锁' : '接取悬赏')
                        : h('span', { className: ct.status === 'completed' ? 'ac-green' : 'ac-gold', style: { fontSize: 11, fontWeight: 700 } }, ct.status === 'completed' ? '✓ 已完成' : '● 进行中')
                    );
                  })
                )
              )
            )
          )
        )
      );
    }

    function CodexOverlayModal(props) {
      var ui = props.ui;
      var data = props.data;
      var onAct = props.onAct;
      var busy = props.busy;
      var close = props.close;
      var st = data.state;
      var world = data.world;
      var [sub, setSub] = useState('cover');

      return h('div', { className: 'ac-overlay', onClick: close },
        h('div', { className: 'ac-modal', onClick: function (e) { e.stopPropagation(); } },
          h('div', { className: 'ac-modal-head' },
            h('div', { className: 'ac-disp', style: { fontSize: 16, fontWeight: 700, color: '#faf2df' } }, '灰轮见闻录 · 群像原画、异怪图鉴与行会专精'),
            h('button', { type: 'button', className: 'ac-btn', onClick: close }, '关闭 ✕')
          ),
          h('div', { className: 'ac-modal-body' },
            h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
              [['cover', '行会群像封面'], ['bestiary', '异怪弱点图鉴'], ['factions', '势力声望与专精']].map(function (t) {
                return h('button', { key: t[0], type: 'button', className: 'ac-btn' + (sub === t[0] ? ' ac-btn-gold' : ''), onClick: function () { setSub(t[0]); } }, t[1]);
              })
            ),
            sub === 'cover'
              ? h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 16, alignItems: 'center' } },
                  h('img', { src: ui.assetUrl('cover/ensemble.jpg'), alt: '灰轮行会群像封面', style: { width: '100%', maxHeight: 440, objectFit: 'cover', borderRadius: 8, border: '1px solid #8a6c40' } }),
                  h('div', { className: 'ac-card ac-card-gold' },
                    h('div', { className: 'ac-disp ac-gold', style: { fontSize: 18, fontWeight: 700 } }, '灰轮行会 · The Ashen Caravan'),
                    h('p', { style: { color: '#e6dcc6', marginTop: 8, lineHeight: 1.7 } }, '奥德里克擦拭塔盾、维斯佩拉检视玻璃药瓶、凯尔削制银羽弩矢、米拉敲打炉火铁箍。在冷雾与篝火之间，程序规则铁律守住一切损耗与秘密门槛，让你全心推进每一次抉择。'),
                    h('div', { className: 'ac-mono ac-gold', style: { marginTop: 10 } }, '当前历练点数：' + (st.renownPoints || 0) + ' 点')
                  )
                )
              : sub === 'bestiary'
              ? h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 10 } },
                  (world.enemies || []).map(function (en) {
                    var seen = (st.discoveredBestiary || []).indexOf(en.id) >= 0;
                    return h('div', { key: en.id, className: 'ac-comp' },
                      en.artFile ? h('img', { src: ui.assetUrl(en.artFile), alt: en.name, className: 'ac-portrait', style: { width: 58, height: 58 } }) : null,
                      h('div', { style: { minWidth: 0, flex: 1 } },
                        h('div', { className: 'ac-row' },
                          h('strong', { style: { color: '#faf2df' } }, en.name),
                          h('span', { className: 'ac-red ac-mono' }, 'HP ' + en.maxHp)
                        ),
                        h('div', { className: 'ac-gold', style: { fontSize: 11 } }, en.subtitle + (seen ? ' · 已遭遇' : '')),
                        h('div', { className: 'ac-muted', style: { marginTop: 4 } }, '特性：' + en.trait),
                        h('div', { className: 'ac-green', style: { fontSize: 11, marginTop: 2 } }, '弱点：' + en.weaknessHint)
                      )
                    );
                  })
                )
              : h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 10 } },
                  Object.entries(world.factions || {}).map(function (entry) {
                    var fid = entry[0];
                    var fm = entry[1];
                    var val = Number((st.factions || {})[fid] ?? 0);
                    return h('div', { key: fid, className: 'ac-card' },
                      h('div', { className: 'ac-row' },
                        h('strong', null, fm.name),
                        h('span', { className: val >= 0 ? 'ac-green ac-mono' : 'ac-red ac-mono' }, (val > 0 ? '+' : '') + val)
                      ),
                      h('div', { className: 'ac-muted', style: { marginTop: 4 } }, fm.desc)
                    );
                  }),
                  (world.perks || []).map(function (pk) {
                    var owned = (st.unlockedPerks || []).indexOf(pk.id) >= 0;
                    return h('div', { key: pk.id, className: 'ac-card ac-card-gold' },
                      h('div', { className: 'ac-row' },
                        h('strong', { style: { color: '#faf2df' } }, pk.name),
                        owned
                          ? h('span', { className: 'ac-green ac-mono' }, '✓ 已掌握')
                          : h('button', { type: 'button', disabled: busy || (st.renownPoints || 0) < pk.cost, className: 'ac-btn ac-btn-gold', onClick: function () { onAct('unlock_perk', { perkId: pk.id }); } }, '研习 (-' + pk.cost + '历练)')
                      ),
                      h('div', { className: 'ac-muted', style: { marginTop: 4 } }, pk.desc)
                    );
                  })
                )
          )
        )
      );
    }

    function CompanionOverlayModal(props) {
      var ui = props.ui;
      var comp = props.comp;
      var onAct = props.onAct;
      var onTalk = props.onTalk;
      var busy = props.busy;
      var close = props.close;

      return h('div', { className: 'ac-overlay', onClick: close },
        h('div', { className: 'ac-modal', style: { maxWidth: 660 }, onClick: function (e) { e.stopPropagation(); } },
          h('div', { className: 'ac-modal-head' },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 12 } },
              h('img', { src: ui.assetUrl(comp.portraitFile), alt: comp.name, className: 'ac-portrait', style: { width: 56, height: 56 } }),
              h('div', null,
                h('div', { className: 'ac-disp', style: { fontSize: 16, fontWeight: 700, color: '#faf2df' } }, comp.name + ' · ' + comp.title),
                h('div', { className: 'ac-gold', style: { fontSize: 11.5 } }, comp.role + ' · ' + comp.factionTag + ' · 日薪 ' + comp.dailyWage + 'G')
              )
            ),
            h('button', { type: 'button', className: 'ac-btn', onClick: close }, '关闭 ✕')
          ),
          h('div', { className: 'ac-modal-body' },
            h('div', { className: 'ac-card' },
              h('div', { style: { color: '#efe7d6', lineHeight: 1.65 } }, comp.personaPrompt),
              h('div', { className: 'ac-row', style: { marginTop: 10 } },
                h('span', { className: 'ac-mono ac-gold' }, 'HP ' + comp.hp + '/' + comp.maxHp + ' · 压力 ' + comp.stress + '/100 · 信任 ' + comp.trust + '/100'),
                comp.present ? h('button', { type: 'button', className: 'ac-btn ac-btn-gold', onClick: function () { onTalk('@' + comp.name + ' '); close(); } }, '@在编年史中对话') : null
              )
            ),
            h('div', { className: 'ac-card' },
              h('div', { className: 'ac-gold', style: { fontWeight: 700, marginBottom: 8 } }, '排班指派（严格控制「在场隔离」与过夜收益）'),
              h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
                [['escort', '随行护卫'], ['guard', '营地守备'], ['forage', '外出踩点'], ['forge', '炉火修车'], ['rest', '医疗养伤']].map(function (a) {
                  var active = comp.assignment === a[0];
                  return h('button', { key: a[0], type: 'button', disabled: busy, className: 'ac-btn' + (active ? ' ac-btn-gold' : ''), onClick: function () { onAct('assign', { companionId: comp.id, assignment: a[0] }); } }, a[1]);
                })
              )
            ),
            h('div', { className: 'ac-card' },
              h('div', { className: 'ac-gold', style: { fontWeight: 700, marginBottom: 6 } }, '秘密阶梯（天数与信任达标前严格保密）'),
              (comp.secrets || []).map(function (s) {
                return h('div', { key: s.tier, style: { padding: '6px 0', borderTop: '1px solid #2e2736' } },
                  h('div', { className: 'ac-row' },
                    h('strong', { style: { color: s.unlocked ? '#faf2df' : '#8e8475' } }, '第 ' + s.tier + ' 阶 · ' + s.title),
                    h('span', { className: 'ac-mono ac-muted' }, '需第' + s.minDay + '天 / 信任≥' + s.minTrust)
                  ),
                  h('div', { style: { color: s.unlocked ? '#e0d6c2' : '#7b7163', marginTop: 2 } }, s.text)
                );
              })
            )
          )
        )
      );
    }

    function TitleOriginScreen(props) {
      var ui = props.ui;
      var data = props.data;
      var busy = props.busy;
      var advance = props.advance;
      var onOpenOverlay = props.onOpenOverlay;
      var origins = (data.world && data.world.origins) || [];
      var [selOriginId, setSelOriginId] = useState(origins[0]?.id || 'liquidator');
      var [playerName, setPlayerName] = useState('格雷文');
      var [bonusStat, setBonusStat] = useState('guile');

      return h('div', { className: 'ac-origin-wrap' },
        h('div', { className: 'ac-origin-hero' },
          h('img', { src: ui.assetUrl('backdrops/camp.jpg'), alt: '灰轮行会营地', style: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(1.12)' } }),
          h('div', { style: { position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(14,11,18,.35) 0%,rgba(16,13,20,.94) 100%)' } }),
          h('div', { style: { position: 'relative', zIndex: 2, maxWidth: 1180, width: '100%', margin: '0 auto', padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 8 } },
            h('div', { className: 'ac-row' },
              h('span', { className: 'ac-badge ac-gold' }, '碎疆走廊 · 移动地下行会 · 程序主导型群像 RPG'),
              h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
                h('button', { type: 'button', className: 'ac-btn ac-btn-gold', onClick: function () { onOpenOverlay('codex'); } }, '📖 行会群像与图鉴'),
                h('button', { type: 'button', className: 'ac-btn', onClick: function () { onOpenOverlay('caravan'); } }, '🚐 2.5D 车队绘卷'),
                h('button', { type: 'button', className: 'ac-btn', onClick: exitToTavern }, '返回酒馆')
              )
            ),
            h('div', { className: 'ac-disp', style: { fontSize: 30, fontWeight: 700, color: '#faf2df', letterSpacing: 1 } }, '灰轮行会 · THE ASHEN CARAVAN'),
            h('p', { style: { maxWidth: 760, margin: 0, color: '#dfd5c0', fontSize: 13 } }, '三驾改造马车就是你全部的领地与生路。时钟流转、口粮薪水、行军耗时、2d6 骰子与同伴秘密由程序铁律结算；而在篝火旁的每一句试探与险境里的即兴奇谋，由你亲自推动。')
          )
        ),
        h('div', { className: 'ac-origin-body' },
          h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
            h('div', { className: 'ac-row' },
              h('strong', { className: 'ac-disp', style: { fontSize: 15, color: '#faf2df' } }, '01. 选择你的行会起源'),
              h('span', { className: 'ac-muted' }, '决定初始物资、通缉处境与阵营声望')
            ),
            h('div', { className: 'ac-origin-cards' },
              origins.map(function (o) {
                var active = selOriginId === o.id;
                return h('button', { key: o.id, type: 'button', className: 'ac-origin-card' + (active ? ' active' : ''), onClick: function () { setSelOriginId(o.id); } },
                  h('div', { className: 'ac-disp', style: { fontSize: 14, fontWeight: 700, color: active ? '#f6d48a' : '#faf2df' } }, o.title),
                  h('div', { className: 'ac-gold', style: { fontSize: 11 } }, o.subtitle),
                  h('div', { style: { fontSize: 11.5, color: '#cfc5b0', flex: 1 } }, o.desc),
                  renderPips('武力', o.stats.might + (active && bonusStat === 'might' ? 1 : 0), 5),
                  renderPips('机巧', o.stats.guile + (active && bonusStat === 'guile' ? 1 : 0), 5),
                  renderPips('学识', o.stats.lore + (active && bonusStat === 'lore' ? 1 : 0), 5),
                  h('div', { className: 'ac-mono ac-muted', style: { paddingTop: 6, borderTop: '1px solid #352d3e' } }, '金币 ' + o.startGold + ' · 口粮 ' + o.startRations + ' · 车体 ' + o.startHull)
                );
              })
            )
          ),
          h('div', { className: 'ac-card ac-card-gold', style: { alignSelf: 'start', display: 'flex', flexDirection: 'column', gap: 12, padding: 16 } },
            h('div', { className: 'ac-disp', style: { fontSize: 15, fontWeight: 700, color: '#faf2df' } }, '02. 签署行会契约'),
            h('div', null,
              h('label', { className: 'ac-muted', style: { display: 'block', marginBottom: 4 } }, '队长名讳'),
              h('input', { type: 'text', className: 'ac-input', style: { width: '100%' }, value: playerName, onChange: function (e) { setPlayerName(e.target.value); } })
            ),
            h('div', null,
              h('div', { className: 'ac-muted', style: { marginBottom: 5 } }, '额外专长倾斜 (+1 点)'),
              h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6 } },
                [['might', '🛡 武力'], ['guile', '🧭 机巧'], ['lore', '📖 学识']].map(function (b) {
                  return h('button', { key: b[0], type: 'button', className: 'ac-btn' + (bonusStat === b[0] ? ' ac-btn-gold' : ''), onClick: function () { setBonusStat(b[0]); } }, b[1]);
                })
              )
            ),
            h('button', {
              type: 'button',
              disabled: busy,
              className: 'ac-btn ac-btn-primary',
              style: { width: '100%', padding: '10px 14px', fontSize: 13.5 },
              onClick: function () {
                advance({ kind: 'start-origin', originId: selOriginId, playerName: playerName, bonusStat: bonusStat });
              },
            }, busy ? '正在启程…' : '开始旅程')
          )
        )
      );
    }

    function GameView(props) {
      ensureStyles();
      var ui = props.ui;
      var data = props.data;
      var busy = props.busy;
      var error = props.error;
      var resume = props.resume;
      var advance = props.advance;

      var [tab, setTab] = useState('caravan');
      var [filter, setFilter] = useState('all');
      var [draft, setDraft] = useState('');
      var [pendingText, setPendingText] = useState('');
      var [healTarget, setHealTarget] = useState('self');
      var [selNodeId, setSelNodeId] = useState('');
      var [muted, setMuted] = useState(false);
      var [modal, setModal] = useState(null);
      var [modalComp, setModalComp] = useState(null);
      var endRef = useRef(null);
      var inputRef = useRef(null);

      var st = data && data.state;
      var node = data && data.node;
      var world = (data && data.world) || {};

      useEffect(function () {
        if (!busy && pendingText) setPendingText('');
      }, [busy, st && st.chronicle && st.chronicle.length]);

      useEffect(function () {
        if (endRef.current && endRef.current.scrollIntoView) {
          endRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }
      }, [st && st.chronicle && st.chronicle.length, pendingText]);

      if (!st || !node) {
        return h('div', { className: 'ac-lobby' },
          h('div', { className: 'ac-card ac-card-gold', style: { maxWidth: 420, textAlign: 'center', padding: 24 } },
            h('div', { className: 'ac-disp ac-gold', style: { fontSize: 18, fontWeight: 700 } }, '灰轮行会 · 正在载入沙盘'),
            h('p', { className: 'ac-muted', style: { marginTop: 8 } }, '正在读取大篷车编队与手绘原画资源……')
          )
        );
      }

      function act(action, payload) {
        if (busy) return;
        playTone(action === 'buy_supply' || action === 'sell_item' ? 'coin' : action === 'explore' ? 'dice' : 'click', muted);
        advance({ kind: 'ui-action', action: action, payload: payload || {} });
      }

      function sendChat(textOverride) {
        var text = String(textOverride != null ? textOverride : draft).trim();
        if (!text || busy) return;
        playTone('dice', muted);
        setPendingText(text);
        if (textOverride == null) setDraft('');
        advance({ kind: 'chat', text: text });
      }

      function fillTalk(prefix) {
        setDraft(prefix);
        if (inputRef.current && inputRef.current.focus) inputRef.current.focus();
      }

      var overlayNode = null;
      if (modal === 'caravan') overlayNode = h(CaravanOverlayModal, { ui: ui, data: data, onAct: act, busy: busy, close: function () { setModal(null); } });
      else if (modal === 'forge' || modal === 'infirmary' || modal === 'command') overlayNode = h(CaravanOverlayModal, { ui: ui, data: data, initialFocus: modal, onAct: act, busy: busy, close: function () { setModal(null); } });
      else if (modal === 'atlas') overlayNode = h(AtlasOverlayModal, { ui: ui, data: data, onAct: act, busy: busy, close: function () { setModal(null); } });
      else if (modal === 'codex') overlayNode = h(CodexOverlayModal, { ui: ui, data: data, onAct: act, busy: busy, close: function () { setModal(null); } });
      else if (modal === 'companion' && modalComp) overlayNode = h(CompanionOverlayModal, { ui: ui, comp: modalComp, onAct: act, onTalk: fillTalk, busy: busy, close: function () { setModal(null); setModalComp(null); } });

      if (!st.started) {
        return h('div', { className: 'ac-fs-root' },
          h(TitleOriginScreen, { ui: ui, data: data, busy: busy, advance: advance, onOpenOverlay: function (k) { setModal(k); } }),
          overlayNode
        );
      }

      var hourStr = String(st.hour).padStart(2, '0') + ':00';
      var companions = data.companions || [];
      var recruitedComps = companions.filter(function (c) { return c.recruited; });
      var activeComps = recruitedComps.filter(function (c) { return c.alive; });
      var enc = st.activeEncounter;
      var invMap = {};
      (st.inventory || []).forEach(function (i) { invMap[i.id] = i.qty; });
      var synergies = data.synergies || [];
      var canMiraForge = recruitedComps.some(function (c) { return c.id === 'mira' && c.present; }) && recruitedComps.some(function (c) { return c.id === 'kael' && c.alive; }) && (st.lastMiraForgeDay || 0) < st.day && (invMap.iron_scrap || 0) >= 1;

      var chronicleList = (st.chronicle || []).filter(function (item) {
        if (filter === 'narrative') return item.role === 'narrator' || item.role === 'companion' || item.role === 'player';
        if (filter === 'ledger') return item.role === 'dice' || item.role === 'rule';
        return true;
      });

      var activeSelId = selNodeId || node.id;
      var selNode = (world.nodes || []).find(function (n) { return n.id === activeSelId; }) || node;
      var travelH = (data.travelHours || {})[selNode.id] || 0;
      var hasForced = (st.unlockedPerks || []).indexOf('forced_march') >= 0;
      var hasAstrolabe = (st.equippedRelics || []).indexOf('bronze_astrolabe') >= 0;
      var baseFuel = selNode.id === node.id ? 0 : (hasForced ? 1 : Math.max(1, Math.ceil(travelH / 3)));
      var fuelNeed = selNode.id === node.id ? 0 : (hasAstrolabe ? Math.max(1, baseFuel - 1) : baseFuel);

      var tabBody = null;
      if (tab === 'caravan') {
        tabBody = h('div', { className: 'ac-scroll' },
          h('div', { className: 'ac-row' },
            h('span', { className: 'ac-gold', style: { fontWeight: 700 } }, '2.5D 车队绘卷 · ' + node.name),
            h('button', { type: 'button', className: 'ac-btn', onClick: function () { setModal('caravan'); } }, '全屏检视 ⤢')
          ),
          h('div', { className: 'ac-diorama' },
            h('img', { src: ui.assetUrl('caravan/convoy.jpg'), alt: '2.5D 车队绘卷' }),
            [
              ['forge', '◆ 铁炉 Lv.' + st.caravan.forgeLevel, '22%', '56%'],
              ['infirmary', '◆ 医疗 Lv.' + st.caravan.infirmaryLevel, '48%', '43%'],
              ['command', '◆ 主帅 Lv.' + st.caravan.wagonsLevel, '76%', '54%'],
            ].map(function (p) {
              return h('button', { key: p[0], type: 'button', className: 'ac-pin', style: { left: p[2], top: p[3] }, onClick: function () { setModal(p[0]); } }, p[1]);
            })
          ),
          h('div', { className: 'ac-card' },
            h('div', { className: 'ac-row' },
              h('span', { className: 'ac-muted' }, '每日硬消耗账本'),
              h('span', { className: 'ac-gold ac-mono' }, '口粮 ' + data.dailyRationNeed + '/日 · 薪水 ' + data.dailyWageNeed + 'G/日')
            ),
            h('div', { className: 'ac-grid2', style: { marginTop: 8 } },
              h('div', { className: 'ac-card', style: { padding: 8 } },
                h('div', { className: 'ac-muted' }, '第纳尔钱袋'),
                h('div', { className: 'ac-gold ac-mono', style: { fontSize: 16, fontWeight: 700 } }, st.caravan.gold + ' G')
              ),
              h('div', { className: 'ac-card', style: { padding: 8 } },
                h('div', { className: 'ac-muted' }, '口粮 · 燃料'),
                h('div', { className: 'ac-mono', style: { fontSize: 16, fontWeight: 700, color: '#faf2df' } }, st.caravan.rations + ' · ' + st.caravan.fuel)
              ),
              h('div', { className: 'ac-card', style: { padding: 8 } },
                h('div', { className: 'ac-row' },
                  h('span', { className: 'ac-muted' }, '车体耐久'),
                  h('span', { className: 'ac-green ac-mono' }, st.caravan.hull + '/' + st.caravan.maxHull)
                ),
                renderBar(st.caravan.hull, st.caravan.maxHull, st.caravan.hull < 35 ? '#e06b65' : '#85c492')
              ),
              h('div', { className: 'ac-card', style: { padding: 8 } },
                h('div', { className: 'ac-row' },
                  h('span', { className: 'ac-muted' }, '士气 · 动荡'),
                  h('span', { className: 'ac-mono ac-gold' }, st.caravan.morale + ' · ' + st.worldTension)
                ),
                renderBar(st.caravan.morale, 100, st.caravan.morale < 30 ? '#e06b65' : '#ddb061')
              )
            )
          ),
          h('div', { className: 'ac-card ac-card-gold' },
            h('div', { className: 'ac-row' },
              h('strong', { style: { color: '#faf2df' } }, '队长 ' + st.playerName + ' · ' + st.originTitle),
              h('span', { className: 'ac-mono ac-gold' }, (st.renownPoints || 0) + ' 历练')
            ),
            h('div', { className: 'ac-row ac-mono', style: { marginTop: 4, fontSize: 11 } },
              h('span', { className: 'ac-green' }, 'HP ' + st.playerStats.hp + '/' + st.playerStats.maxHp),
              h('span', { className: 'ac-gold' }, '压力 ' + st.playerStats.stress + '/100')
            ),
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6 } },
              renderPips('武力', st.playerStats.might, 5),
              renderPips('机巧', st.playerStats.guile, 5),
              renderPips('学识', st.playerStats.lore, 5)
            )
          ),
          h('div', { className: 'ac-card' },
            h('div', { className: 'ac-gold', style: { fontWeight: 700, marginBottom: 6 } }, '移动据点设施（0 Token 改装）'),
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 5 } },
              h('button', { type: 'button', disabled: busy || st.caravan.wagonsLevel >= 3 || st.caravan.gold < 75, className: 'ac-btn', onClick: function () { act('upgrade_facility', { facility: 'wagonsLevel' }); } }, st.caravan.wagonsLevel >= 3 ? '主帅厢车已满级 (Lv.3)' : '升级主帅厢车 (-75G · 耐久上限+20)'),
              h('button', { type: 'button', disabled: busy || st.caravan.forgeLevel >= 2 || st.caravan.gold < 60 || (invMap.iron_scrap || 0) < 1, className: 'ac-btn', onClick: function () { act('upgrade_facility', { facility: 'forgeLevel' }); } }, st.caravan.forgeLevel >= 2 ? '随车铁匠炉已满级 (Lv.2)' : '升级铁匠炉 (-60G · 铁锭×1)'),
              h('button', { type: 'button', disabled: busy || st.caravan.infirmaryLevel >= 2 || st.caravan.gold < 60, className: 'ac-btn', onClick: function () { act('upgrade_facility', { facility: 'infirmaryLevel' }); } }, st.caravan.infirmaryLevel >= 2 ? '医疗篷车已满级 (Lv.2)' : '升级医疗篷车 (-60G)')
            )
          )
        );
      } else if (tab === 'satchel') {
        var healOpts = [['self', '团长 (' + st.playerStats.hp + 'HP)']].concat(
          activeComps.map(function (c) { return [c.id, c.name + ' (' + c.hp + 'HP)']; })
        );
        tabBody = h('div', { className: 'ac-scroll' },
          h('div', { className: 'ac-card ac-row' },
            h('span', { className: 'ac-gold', style: { fontWeight: 700 } }, '包扎/施药目标'),
            h('select', { value: healTarget, onChange: function (e) { setHealTarget(e.target.value); }, style: { background: '#120f16', color: '#f4ecda', border: '1px solid #4c4054', borderRadius: 5, padding: '3px 8px', fontSize: 11.5 } },
              healOpts.map(function (o) { return h('option', { key: o[0], value: o[0] }, o[1]); })
            )
          ),
          node.hasMarket ? h('div', { className: 'ac-row' },
            h('button', { type: 'button', disabled: busy || st.caravan.gold < 18, className: 'ac-btn ac-btn-gold', style: { flex: 1 }, onClick: function () { act('buy_supply', { kind: 'rations' }); } }, '买口粮×4 (-18G)'),
            h('button', { type: 'button', disabled: busy || st.caravan.gold < 16, className: 'ac-btn ac-btn-gold', style: { flex: 1 }, onClick: function () { act('buy_supply', { kind: 'fuel' }); } }, '买燃料×3 (-16G)')
          ) : null,
          (world.items || []).map(function (it) {
            var qty = invMap[it.id] || 0;
            var usable = ['bandage', 'herb_poultice', 'incense', 'silver_bolts', 'repair_kit'].indexOf(it.id) >= 0;
            var buyP = (data.buyPrices || {})[it.id] || it.price;
            var sellP = (data.sellPrices || {})[it.id] || it.price;
            return h('div', { key: it.id, className: 'ac-comp' },
              it.art
                ? h('img', { src: ui.assetUrl(it.art), alt: it.name, className: 'ac-item-art' })
                : h('div', { className: 'ac-item-art', style: { display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#17141d', color: '#e8c47a', fontWeight: 700 } }, it.name.slice(0, 1)),
              h('div', { style: { minWidth: 0, flex: 1 } },
                h('div', { className: 'ac-row' },
                  h('strong', { style: { color: '#faf2df' } }, it.name),
                  h('span', { className: 'ac-mono ac-gold' }, '×' + qty)
                ),
                h('div', { className: 'ac-muted' }, it.desc),
                h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 5 } },
                  usable && qty > 0 ? h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-btn-gold', onClick: function () { act('use_item', { itemId: it.id, targetId: healTarget }); } }, '使用 (0 Token)') : null,
                  node.hasMarket ? h('button', { type: 'button', disabled: busy || st.caravan.gold < buyP, className: 'ac-btn', onClick: function () { act('buy_supply', { kind: it.id }); } }, '买 -' + buyP + 'G') : null,
                  node.hasMarket && it.category === 'trade' && qty > 0 ? h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-btn-gold', onClick: function () { act('sell_item', { itemId: it.id }); } }, '卖 +' + sellP + 'G') : null
                )
              )
            );
          })
        );
      } else if (tab === 'roster') {
        tabBody = h('div', { className: 'ac-scroll' },
          h('div', { className: 'ac-card' },
            h('div', { className: 'ac-row' },
              h('strong', { className: 'ac-gold' }, '行会传书乌鸦（-12G 打点势力）'),
              h('span', { className: 'ac-muted' }, '声望 +6')
            ),
            h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 6 } },
              Object.entries(world.factions || {}).map(function (entry) {
                var fid = entry[0];
                var fm = entry[1];
                var val = Number((st.factions || {})[fid] ?? 0);
                return h('button', { key: fid, type: 'button', disabled: busy || st.caravan.gold < 12, className: 'ac-btn', style: { justifyContent: 'space-between' }, onClick: function () { act('send_raven', { factionId: fid }); } },
                  h('span', null, fm.name),
                  h('span', { className: 'ac-mono ' + (val >= 0 ? 'ac-green' : 'ac-red') }, (val > 0 ? '+' : '') + val)
                );
              })
            )
          ),
          companions.map(function (c) {
            return h('div', { key: c.id, className: 'ac-comp', style: { opacity: c.alive ? 1 : 0.55 } },
              h('img', { src: ui.assetUrl(c.portraitFile), alt: c.name, className: 'ac-portrait' }),
              h('div', { style: { minWidth: 0, flex: 1 } },
                h('div', { className: 'ac-row' },
                  h('strong', { style: { color: '#faf2df' } }, c.name),
                  h('span', { className: 'ac-mono ' + (c.present ? 'ac-green' : 'ac-muted') }, !c.alive ? '已阵亡' : !c.recruited ? '待招募' : c.assignmentLabel + (c.present ? ' · 在场' : ''))
                ),
                h('div', { className: 'ac-muted' }, c.title + ' · 信 ' + c.trust + ' · 压 ' + c.stress),
                c.recruited && c.alive
                  ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 } },
                      h('button', { type: 'button', className: 'ac-btn', onClick: function () { setModalComp(c); setModal('companion'); } }, '详档与秘密'),
                      [['escort', '随行'], ['forage', '踩点'], ['forge', '修车'], ['rest', '养伤']].map(function (a) {
                        return h('button', { key: a[0], type: 'button', disabled: busy, className: 'ac-btn' + (c.assignment === a[0] ? ' ac-btn-gold' : ''), style: { padding: '3px 7px', fontSize: 10.5 }, onClick: function () { act('assign', { companionId: c.id, assignment: a[0] }); } }, a[1]);
                      })
                    )
                  : !c.recruited && node.hasMarket
                  ? h('button', { type: 'button', disabled: busy || st.caravan.gold < (c.recruitCost || 60), className: 'ac-btn ac-btn-gold', style: { marginTop: 6 }, onClick: function () { act('recruit', { companionId: c.id }); } }, '签约招募 (-' + (c.recruitCost || 60) + 'G)')
                  : h('div', { className: 'ac-muted', style: { marginTop: 4 } }, '需前往集镇或黑市酒馆签约')
              )
            );
          })
        );
      } else {
        tabBody = h('div', { className: 'ac-scroll' },
          h('div', { className: 'ac-map-box' },
            h('img', { className: 'ac-map-img', src: ui.assetUrl('atlas/illuminated.jpg'), alt: '碎疆走廊羊皮舆图' }),
            (world.nodes || []).map(function (n) {
              var pt = (world.anchors || {})[n.id] || n.pos;
              var isCur = n.id === node.id;
              var isSel = n.id === selNode.id;
              return h('button', { key: n.id, type: 'button', className: 'ac-node', style: { left: pt[0] + '%', top: pt[1] + '%' }, onClick: function () { setSelNodeId(n.id); } },
                h('div', { className: 'ac-diamond' + (isCur ? ' cur' : isSel ? ' sel' : '') }, isCur ? '★' : String(n.danger)),
                h('span', { className: 'ac-node-lbl' }, n.name)
              );
            })
          ),
          h('div', { className: 'ac-card ac-card-gold' },
            h('div', { className: 'ac-row' },
              h('strong', { style: { color: '#faf2df' } }, selNode.name),
              h('span', { className: 'ac-gold ac-mono' }, '危险 ' + '★'.repeat(selNode.danger))
            ),
            h('div', { className: 'ac-muted', style: { marginTop: 3 } }, selNode.subtitle),
            selNode.id !== node.id
              ? h('button', { type: 'button', disabled: busy || Boolean(enc) || st.caravan.fuel < fuelNeed, className: 'ac-btn ac-btn-primary', style: { width: '100%', marginTop: 8 }, onClick: function () { act('travel', { nodeId: selNode.id }); } }, '拔营前往【' + selNode.name + '】（' + travelH + 'h · 燃料-' + fuelNeed + '）')
              : h('div', { className: 'ac-row', style: { marginTop: 8 } },
                  h('span', { className: 'ac-green' }, '● 当前驻扎地'),
                  h('button', { type: 'button', className: 'ac-btn', onClick: function () { setModal('atlas'); } }, '打开全屏战桌 ⤢')
                )
          ),
          h('div', { className: 'ac-card' },
            h('div', { className: 'ac-gold', style: { fontWeight: 700, marginBottom: 6 } }, '密约委托悬赏榜'),
            (st.contracts || []).map(function (ct) {
              var lockedChap = ct.minChapter && st.chapter < ct.minChapter;
              return h('div', { key: ct.id, style: { padding: '6px 0', borderTop: '1px solid #2e2736' } },
                h('div', { className: 'ac-row' },
                  h('strong', { style: { fontSize: 11.5 } }, ct.title),
                  h('span', { className: 'ac-gold ac-mono' }, ct.rewardGold + 'G')
                ),
                h('div', { className: 'ac-muted' }, ct.factionName + ' → ' + ct.targetNodeName),
                ct.status === 'available'
                  ? h('button', { type: 'button', disabled: busy || lockedChap, className: 'ac-btn ac-btn-gold', style: { marginTop: 4 }, onClick: function () { act('accept_contract', { contractId: ct.id }); } }, lockedChap ? '第 ' + ct.minChapter + ' 幕解锁' : '接取悬赏')
                  : h('span', { className: ct.status === 'completed' ? 'ac-green' : 'ac-gold', style: { fontSize: 11, fontWeight: 700 } }, ct.status === 'completed' ? '✓ 已完成' : '● 进行中')
              );
            })
          )
        );
      }

      return h('div', { className: 'ac-fs-root' },
        // Top Header Bar
        h('div', { className: 'ac-topbar' },
          h('div', { className: 'ac-topbar-group' },
            h('strong', { className: 'ac-disp', style: { fontSize: 15, color: '#faf2df' } }, '灰轮行会'),
            h('button', { type: 'button', disabled: busy, className: 'ac-btn', style: { padding: '3px 8px', fontSize: 11 }, onClick: function () { advance({ kind: 'restart-origin' }); } }, '返回开局')
          ),
          h('div', { className: 'ac-topbar-group ac-mono', style: { fontSize: 11.5, color: '#dfd5c0' } },
            h('span', null, st.chapterTitle),
            h('span', { className: 'ac-gold' }, '第 ' + st.day + ' 天 ' + hourStr),
            h('span', null, st.weather),
            h('span', { className: 'ac-gold' }, '钱袋 ' + st.caravan.gold + 'G'),
            h('span', null, '口粮 ' + st.caravan.rations)
          ),
          h('div', { className: 'ac-topbar-group' },
            h('button', { type: 'button', className: 'ac-btn', onClick: function () { setMuted(!muted); } }, muted ? '🔇' : '🔊'),
            h('button', { type: 'button', className: 'ac-btn', onClick: function () { setModal('atlas'); } }, '🗺 大舆图'),
            h('button', { type: 'button', className: 'ac-btn', onClick: function () { setModal('codex'); } }, '📖 见闻录'),
            h('button', { type: 'button', className: 'ac-btn ac-btn-gold', onClick: function () { setModal('caravan'); } }, '🚐 2.5D 车队'),
            h('button', { type: 'button', className: 'ac-btn', onClick: exitToTavern }, '返回酒馆')
          )
        ),

        error ? h('div', { className: 'ac-err' },
          h('span', null, '执行提示：' + error),
          h('button', { type: 'button', className: 'ac-btn', onClick: resume }, '恢复继续')
        ) : null,

        // 3-Column Tactical Workbench
        h('div', { className: 'ac-fs-grid' },
          // Left Party Rail
          h('div', { className: 'ac-col ac-col-left' },
            h('div', { style: { padding: '9px 12px', borderBottom: '1px solid #352d3e', display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
              h('strong', { className: 'ac-gold' }, '行会队伍纵列'),
              h('span', { className: 'ac-mono ac-muted' }, '在场 ' + (data.presentCompanions || []).length + ' · 存活 ' + activeComps.length)
            ),
            h('div', { className: 'ac-scroll' },
              recruitedComps.map(function (c) {
                return h('div', { key: c.id, className: 'ac-card', style: { opacity: c.alive ? 1 : 0.55 } },
                  h('div', { style: { display: 'flex', gap: 9, alignItems: 'flex-start' } },
                    h('img', { src: ui.assetUrl(c.portraitFile), alt: c.name, className: 'ac-portrait' }),
                    h('div', { style: { minWidth: 0, flex: 1 } },
                      h('div', { className: 'ac-row' },
                        h('strong', { style: { color: '#faf2df' } }, c.name),
                        h('span', { className: 'ac-mono ' + (c.present ? 'ac-green' : 'ac-muted'), style: { fontSize: 10.5 } }, !c.alive ? '已阵亡' : c.assignmentLabel + (c.present ? '出战' : ''))
                      ),
                      h('div', { className: 'ac-muted', style: { fontSize: 10.5 } }, c.title + ' · 信 ' + c.trust + (c.maxSpellSlots > 0 ? ' · 术 ' + c.spellSlots + '/' + c.maxSpellSlots : '') + (c.maxAmmo > 0 ? ' · 矢 ' + c.ammo + '/' + c.maxAmmo : '')),
                      c.alive ? h('div', { style: { marginTop: 4, display: 'flex', flexDirection: 'column', gap: 3 } },
                        h('div', { className: 'ac-row ac-mono', style: { fontSize: 10 } }, h('span', null, 'HP ' + c.hp + '/' + c.maxHp), h('span', null, '压 ' + c.stress)),
                        renderBar(c.hp, c.maxHp, '#85c492'),
                        renderBar(c.stress, 100, c.stress > 65 ? '#e06b65' : '#ddb061')
                      ) : null
                    )
                  ),
                  c.alive ? h('div', { style: { display: 'flex', gap: 5, marginTop: 7 } },
                    h('button', { type: 'button', disabled: !c.present, className: 'ac-btn', style: { flex: 1, fontSize: 10.5, padding: '4px 6px' }, onClick: function () { fillTalk('@' + c.name + ' '); } }, '@对话'),
                    h('button', { type: 'button', disabled: busy || Boolean(enc) || !c.present || (st.lastCampOrderDay || 0) >= st.day, className: 'ac-btn ac-btn-gold', style: { flex: 1, fontSize: 10.5, padding: '4px 6px' }, onClick: function () { act('camp_counsel', { companionId: c.id }); } }, '夜谈点验'),
                    h('button', { type: 'button', className: 'ac-btn', style: { padding: '4px 7px', fontSize: 10.5 }, onClick: function () { setModalComp(c); setModal('companion'); } }, '详档')
                  ) : null
                );
              }),
              h('div', { className: 'ac-card ac-card-gold' },
                h('div', { className: 'ac-row' },
                  h('span', { className: 'ac-gold', style: { fontWeight: 700, fontSize: 11 } }, '战备整备'),
                  h('span', { className: 'ac-mono ac-muted', style: { fontSize: 10.5 } }, (st.lastCampOrderDay || 0) >= st.day ? '今日已点验' : '未整备')
                ),
                h('button', { type: 'button', disabled: busy || !canMiraForge || Boolean(enc), className: 'ac-btn ac-btn-gold', style: { width: '100%', marginTop: 6, fontSize: 11 }, onClick: function () { act('mira_forge'); } }, '米拉随车锻箭 (-1铁锭 → +4弩矢)')
              ),
              h('div', { className: 'ac-card' },
                h('div', { className: 'ac-gold', style: { fontWeight: 700, fontSize: 11, marginBottom: 4 } }, '战术共鸣 (' + synergies.length + '/3)'),
                (world.synergies || []).map(function (syn) {
                  var ok = synergies.indexOf(syn.id) >= 0;
                  return h('div', { key: syn.id, className: 'ac-row', style: { fontSize: 11, padding: '2px 0' } },
                    h('span', { style: { color: ok ? '#faf2df' : '#857b6c' } }, syn.name),
                    h('span', { className: ok ? 'ac-green' : 'ac-muted' }, ok ? '合击就绪' : '未齐员')
                  );
                })
              ),
              h('div', { className: 'ac-card' },
                h('div', { className: 'ac-row' },
                  h('span', { className: 'ac-gold', style: { fontWeight: 700, fontSize: 11 } }, '车厢遗物匣 (' + (st.equippedRelics || []).length + '/2)'),
                  h('button', { type: 'button', className: 'ac-btn', style: { padding: '2px 7px', fontSize: 10.5 }, onClick: function () { setModal('caravan'); } }, '管理 →')
                ),
                (st.equippedRelics || []).map(function (rid) {
                  var rel = (world.relics || []).find(function (r) { return r.id === rid; });
                  return rel ? h('div', { key: rid, className: 'ac-muted', style: { marginTop: 3 } }, '◆ ' + rel.name) : null;
                })
              )
            )
          ),

          // Center Stage + Chronicle + Input
          h('div', { className: 'ac-col ac-col-center' },
            h('div', { className: 'ac-stage-hero' },
              h('img', { className: 'ac-stage-img', src: ui.assetUrl(node.backdropFile), alt: node.name }),
              h('div', { className: 'ac-stage-scrim' }),
              h('div', { className: 'ac-stage-inner' },
                h('div', { className: 'ac-row' },
                  h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
                    h('span', { className: 'ac-disp', style: { fontSize: 20, fontWeight: 700, color: '#faf2df' } }, node.name),
                    h('span', { className: 'ac-badge ac-gold' }, data.sceneZh + ' · 威胁 ' + st.worldTension + '%')
                  ),
                  h('span', { className: 'ac-badge ac-mono' }, st.playerName + ' · HP ' + st.playerStats.hp + '/' + st.playerStats.maxHp + ' · 压力 ' + st.playerStats.stress + '/100')
                ),
                h('div', { className: 'ac-row' },
                  h('span', { className: 'ac-badge', style: { color: '#e6dcc6' } }, node.subtitle),
                  h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
                    h('button', { type: 'button', className: 'ac-btn', onClick: function () { setModal('atlas'); } }, '🗺 大舆图'),
                    h('button', { type: 'button', className: 'ac-btn', onClick: function () { setModal('codex'); } }, '📖 见闻录'),
                    h('button', { type: 'button', className: 'ac-btn ac-btn-gold', onClick: function () { setModal('caravan'); } }, '🚐 车队绘卷')
                  )
                )
              )
            ),

            enc ? h('div', { style: { padding: '10px 16px', background: '#281317', borderBottom: '1px solid #8c3d3d', display: 'flex', flexDirection: 'column', gap: 7, flexShrink: 0 } },
              h('div', { className: 'ac-row' },
                h('div', { style: { display: 'flex', alignItems: 'center', gap: 9 } },
                  enc.templateId === 'blood_altar_fiend' || enc.templateId === 'iron_warlord' || enc.templateId === 'chapel_wraiths' || enc.templateId === 'mine_ghouls'
                    ? h('img', { src: ui.assetUrl('enemies/' + enc.templateId + '.jpg'), alt: enc.name, className: 'ac-portrait', style: { width: 44, height: 44, borderColor: '#c85a54' } })
                    : null,
                  h('div', null,
                    h('div', { className: 'ac-red', style: { fontWeight: 700 } }, '第 ' + enc.round + ' 回合 · ' + enc.name),
                    h('div', { className: 'ac-muted' }, '弱点：' + enc.weaknessHint)
                  )
                ),
                h('span', { className: 'ac-mono ac-red', style: { fontWeight: 700, fontSize: 13 } }, 'HP ' + enc.hp + '/' + enc.maxHp)
              ),
              renderBar(enc.hp, enc.maxHp, '#e06b65'),
              h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 5 } },
                h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-btn-danger', onClick: function () { act('skirmish', { kind: 'strike' }); } }, '⚔️ 协同强攻'),
                h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-btn-gold', onClick: function () { act('skirmish', { kind: 'shield_wall' }); } }, '🛡 重盾护阵'),
                recruitedComps.some(function (c) { return c.id === 'kael' && c.present && c.ammo > 0; }) ? h('button', { type: 'button', disabled: busy, className: 'ac-btn', onClick: function () { act('skirmish', { kind: 'snipe' }); } }, '🏹 凯尔狙击') : null,
                (invMap.fire_oil || 0) > 0 ? h('button', { type: 'button', disabled: busy, className: 'ac-btn', onClick: function () { act('skirmish', { kind: 'fire_oil' }); } }, '🔥 火油×' + invMap.fire_oil) : null,
                (invMap.smoke_powder || 0) > 0 ? h('button', { type: 'button', disabled: busy, className: 'ac-btn', onClick: function () { act('skirmish', { kind: 'smoke_powder' }); } }, '💨 石灰×' + invMap.smoke_powder) : null,
                (invMap.scroll_fireball || 0) > 0 ? h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-btn-gold', onClick: function () { act('skirmish', { kind: 'scroll_fireball' }); } }, '📜 火球残卷×' + invMap.scroll_fireball) : null,
                recruitedComps.some(function (c) { return c.present && c.spellSlots > 0; }) ? h('button', { type: 'button', disabled: busy, className: 'ac-btn', onClick: function () { act('skirmish', { kind: 'spell' }); } }, '✨ 1环圣击') : null,
                recruitedComps.some(function (c) { return c.present && c.spellSlots > 0; }) ? h('button', { type: 'button', disabled: busy, className: 'ac-btn', onClick: function () { act('skirmish', { kind: 'spell_heal' }); } }, '✚ 疗伤真言') : null,
                synergies.indexOf('shield_and_alchemist') >= 0 ? h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-btn-gold', onClick: function () { act('skirmish', { kind: 'combo_shield_alchemist' }); } }, '⚡ 合击·盾护淬火') : null,
                synergies.indexOf('forge_and_silver') >= 0 ? h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-btn-gold', onClick: function () { act('skirmish', { kind: 'combo_forge_silver' }); } }, '⚡ 合击·破甲穿心') : null,
                synergies.indexOf('vigil_and_spade') >= 0 ? h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-btn-gold', onClick: function () { act('skirmish', { kind: 'combo_vigil_spade' }); } }, '⚡ 合击·安魂净葬') : null,
                h('button', { type: 'button', disabled: busy, className: 'ac-btn', onClick: function () { act('skirmish', { kind: 'retreat' }); } }, '撤退')
              )
            ) : null,

            h('div', { style: { padding: '8px 16px', borderBottom: '1px solid #302838', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 } },
              h('span', { className: 'ac-muted' }, '行会编年史 · 共 ' + (st.chronicle || []).length + ' 条记录'),
              h('div', { style: { display: 'flex', gap: 4 } },
                [['all', '全部'], ['narrative', '叙事对话'], ['ledger', '骰点账本']].map(function (f) {
                  return h('button', { key: f[0], type: 'button', className: 'ac-btn' + (filter === f[0] ? ' ac-btn-gold' : ''), style: { padding: '3px 9px', fontSize: 11 }, onClick: function () { setFilter(f[0]); } }, f[1]);
                })
              )
            ),

            h('div', { className: 'ac-chronicle' },
              chronicleList.map(function (entry) {
                var timeTag = '第 ' + entry.day + ' 天 ' + String(entry.hour).padStart(2, '0') + ':00';
                if (entry.role === 'rule') {
                  return h('div', { key: entry.id, className: 'ac-entry-rule' }, entry.speaker + '：' + entry.text);
                }
                if (entry.role === 'dice') {
                  return h('div', { key: entry.id, className: 'ac-entry ac-entry-dice' }, entry.text);
                }
                if (entry.role === 'player') {
                  return h('div', { key: entry.id, className: 'ac-entry ac-entry-player' },
                    h('div', { className: 'ac-row ac-muted', style: { marginBottom: 3 } }, h('strong', { className: 'ac-gold' }, entry.speaker), h('span', null, timeTag)),
                    h('div', null, entry.text)
                  );
                }
                if (entry.role === 'companion') {
                  var compDef = (world.companions || []).find(function (d) { return d.id === entry.companionId; });
                  return h('div', { key: entry.id, className: 'ac-entry ac-entry-comp' },
                    compDef ? h('img', { src: ui.assetUrl(compDef.portraitFile), alt: entry.speaker, className: 'ac-portrait', style: { width: 40, height: 40 } }) : null,
                    h('div', { style: { minWidth: 0, flex: 1 } },
                      h('div', { className: 'ac-row', style: { marginBottom: 3 } },
                        h('span', null, h('strong', { style: { color: '#faf2df' } }, entry.speaker), entry.tone ? h('span', { className: 'ac-gold', style: { marginLeft: 6, fontSize: 11 } }, '· ' + entry.tone) : null),
                        h('span', { className: 'ac-muted' }, timeTag)
                      ),
                      h('div', { style: { color: '#efe7d6' } }, entry.text)
                    )
                  );
                }
                return h('div', { key: entry.id, className: 'ac-entry ac-entry-narr' },
                  h('div', { className: 'ac-row ac-muted', style: { marginBottom: 5 } }, h('span', { className: 'ac-gold' }, '📖 ' + (entry.speaker || '走廊纪事')), h('span', null, timeTag)),
                  h('div', { style: { whiteSpace: 'pre-wrap' } }, entry.text)
                );
              }),
              busy && pendingText ? h('div', { className: 'ac-entry ac-entry-player', style: { opacity: 0.78 } }, pendingText) : null,
              busy && pendingText ? h('div', { className: 'ac-entry ac-entry-narr', style: { opacity: 0.7 } }, '叙事导演与在场同伴正在推演回应……') : null,
              h('div', { ref: endRef })
            ),

            h('div', { className: 'ac-composer-dock' },
              h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
                h('button', { type: 'button', disabled: busy || Boolean(enc), className: 'ac-btn ac-btn-gold', onClick: function () { act('explore'); } }, '🧭 探索搜刮 (2h)'),
                h('button', { type: 'button', disabled: busy || Boolean(enc), className: 'ac-btn', onClick: function () { act('short_rest'); } }, '☕ 原地短休 (2h)'),
                h('button', { type: 'button', disabled: busy || Boolean(enc), className: 'ac-btn', onClick: function () { act('camp_rest'); } }, '🔥 扎营长休 (8h)'),
                st.sceneMode === 'camp' && st.caravan.rations >= 2 ? h('button', { type: 'button', disabled: busy || Boolean(enc) || (st.lastCampActionDay || 0) >= st.day, className: 'ac-btn', onClick: function () { act('camp_feast'); } }, '🍷 篝火分酒 (-2口粮)') : null,
                (st.suggestedChoices || []).map(function (ch, idx) {
                  return h('button', { key: idx, type: 'button', disabled: busy, className: 'ac-btn', style: { borderColor: '#4c3e52' }, onClick: function () { sendChat(ch.intentText); } }, ch.label);
                })
              ),
              h('div', { className: 'ac-input-row' },
                h('input', {
                  ref: inputRef,
                  type: 'text',
                  disabled: busy,
                  className: 'ac-input',
                  placeholder: '输入对话（可用 @同伴名 点名在场者）或即兴奇谋（程序自动判骰与防作弊）……',
                  value: draft,
                  onChange: function (e) { setDraft(e.target.value); },
                  onKeyDown: function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); } },
                }),
                h('button', { type: 'button', disabled: busy || !draft.trim(), className: 'ac-btn ac-btn-primary', onClick: function () { sendChat(); } }, busy ? '推演中…' : '✈ 执行')
              )
            )
          ),

          // Right Tactical Drawer
          h('div', { className: 'ac-col ac-col-right' },
            h('div', { className: 'ac-tabs' },
              [['caravan', '🔧 车队'], ['satchel', '🎒 行囊'], ['roster', '👥 群像'], ['atlas', '🗺 舆图']].map(function (t) {
                return h('button', { key: t[0], type: 'button', className: 'ac-tab' + (tab === t[0] ? ' active' : ''), onClick: function () { setTab(t[0]); } }, t[1]);
              })
            ),
            tabBody
          )
        ),

        overlayNode
      );
    }

    function Lobby(props) {
      ensureStyles();
      return h('div', { className: 'ac-lobby' },
        h('div', { className: 'ac-card ac-card-gold', style: { maxWidth: 500, width: '100%', padding: 24, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' } },
          h('img', { src: props.ui.assetUrl('cover/ensemble.jpg'), alt: '灰轮行会封面', style: { width: 170, aspectRatio: '3/4', objectFit: 'cover', borderRadius: 8, border: '1px solid #8a6c40' } }),
          h('div', { className: 'ac-disp ac-gold', style: { fontSize: 20, fontWeight: 700 } }, '灰轮行会 · THE ASHEN CARAVAN'),
          h('div', { className: 'ac-muted', style: { lineHeight: 1.65 } }, '程序主导型暗黑奇幻车载生存 RPG：全屏三栏战棋沙盘、2.5D 大篷车绘卷、6 位同伴排班与秘密阶梯、手绘大舆图与 2d6 真骰规则引擎。'),
          h('div', { style: { display: 'flex', gap: 10, width: '100%' } },
            h('button', { type: 'button', className: 'ac-btn', style: { flex: 1 }, onClick: exitToTavern }, '返回酒馆'),
            h('button', { type: 'button', disabled: props.busy, className: 'ac-btn ac-btn-primary', style: { flex: 2, padding: '10px 14px' }, onClick: function () { props.start(); } }, props.busy ? '正在启程…' : '进入灰轮行会沙盘')
          )
        )
      );
    }

    // Compact Fallback Status Section if user switches back to native Tavern chat view
    function AshenStatusFallback(props) {
      var ui = props.ui;
      var gameId = props.gameId;
      var [proj, setProj] = useState(null);
      var [errText, setErrText] = useState('');
      var [busy, setBusy] = useState(false);

      useEffect(function () {
        if (!gameId || typeof ui.callHost !== 'function') return;
        var alive = true;
        function load() {
          ui.callHost(PLUGIN_NAME + '/caravan:state', { gameId: gameId })
            .then(function (res) { if (alive && res) { setProj(res); setErrText(''); } })
            .catch(function (e) { if (alive) setErrText(String((e && e.message) || e || '加载失败')); });
        }
        load();
        var stopTurn = typeof ui.watchTurnState === 'function' ? ui.watchTurnState(gameId, load) : null;
        var stopState = typeof ui.watchState === 'function' ? ui.watchState(gameId, 'caravan', function (n) { if (alive && n) setProj(n); }) : null;
        return function () {
          alive = false;
          try { if (stopTurn) stopTurn(); } catch (e) {}
          try { if (stopState) stopState(); } catch (e) {}
        };
      }, [ui, gameId]);

      if (errText) {
        return h('div', { className: 'ac-root ac-err' }, '状态同步异常：' + errText);
      }
      if (!proj || !proj.state) {
        return h('div', { className: 'ac-root ac-card' }, h('span', { className: 'ac-gold' }, '灰轮行会正在同步最新车队快照…'));
      }
      var st = proj.state;
      var node = proj.node;
      function quickAct(action, payload) {
        if (busy) return;
        setBusy(true);
        ui.callHost(PLUGIN_NAME + '/caravan:action', { gameId: gameId, action: action, payload: payload || {} })
          .then(function (r) { if (r) setProj(r); })
          .catch(function () {})
          .finally(function () { setBusy(false); });
      }
      return h('div', { className: 'ac-root ac-panel', style: { padding: 11, display: 'flex', flexDirection: 'column', gap: 8 } },
        h('div', { className: 'ac-row' },
          h('strong', { className: 'ac-gold' }, '灰轮行会 · ' + node.name),
          h('span', { className: 'ac-mono ac-muted' }, '第 ' + st.day + ' 天 ' + String(st.hour).padStart(2, '0') + ':00')
        ),
        h('div', { className: 'ac-grid2 ac-mono', style: { fontSize: 11 } },
          h('div', null, '钱袋: ' + st.caravan.gold + 'G'),
          h('div', null, '口粮/燃料: ' + st.caravan.rations + ' / ' + st.caravan.fuel),
          h('div', null, '车体: ' + st.caravan.hull + '/' + st.caravan.maxHull),
          h('div', null, '士气: ' + st.caravan.morale + '/100')
        ),
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 5 } },
          h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-btn-gold', onClick: function () { quickAct('explore'); } }, '🧭 探索 (2h)'),
          h('button', { type: 'button', disabled: busy, className: 'ac-btn', onClick: function () { quickAct('camp_rest'); } }, '🔥 扎营长休')
        )
      );
    }

    return {
      name: PLUGIN_NAME,
      inject: ['tavernUi'],
      apply: function (ctx) {
        var ui = ctx.tavernUi;
        if (!ui) return;
        ensureStyles();
        if (typeof ui.registerGameModeView === 'function') {
          try {
            ui.registerGameModeView({
              name: GAMEMODE_NAME,
              presentation: 'page',
              lobby: function (p) { return h(Lobby, Object.assign({}, p, { ui: ui })); },
              render: function (p) { return h(GameView, Object.assign({}, p, { ui: ui })); },
            });
          } catch (e) {}
        }
        if (typeof ui.registerStatusSection === 'function') {
          try {
            ui.registerStatusSection({
              id: 'ashen-caravan-hud',
              title: '灰轮行会 · 战术沙盘',
              render: function (args) {
                var gid = args && args.gameId;
                if (!gid) return null;
                return h(AshenStatusFallback, { ui: ui, gameId: gid });
              },
            });
          } catch (e) {}
        }
      },
    };
  },
});
`;
  return cachedClientScript;
}
