import { DSH_GAMEMODE_NAME, DSH_PLUGIN_NAME } from '../dshPluginBuilder';

export function buildPluginHostScriptBody(staticWorld: string): string {
  return `// 灰轮行会 · The Ashen Caravan 宿主侧 GameMode + MVU 混合沙盘引擎
import { AsyncLocalStorage } from 'node:async_hooks'

export const name = '${DSH_PLUGIN_NAME}'
export const inject = ['tavern']

const WORLD_DATA = ${staticWorld}
const WEATHERS = ['冷雾', '细雨', '寒风', '阴霾']
const DC_MAP = { trivial: 6, moderate: 9, hard: 12 }
const INJURY_POOL = ['臂部撕裂(-1武力)', '冻疮溃烂', '肋骨骨裂', '伤口化脓']
const QUIRK_POOL = ['偏执多疑', '夜盲恐火', '嗜血狂躁', '厌战麻木']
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

function normalizeGameId(raw) {
  if (typeof raw === 'string') return raw.trim()
  if (raw && typeof raw === 'object' && typeof raw.gameId === 'string') return raw.gameId.trim()
  return ''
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

function roll2d6(mod, dc, adv, statKey, consumedItemName) {
  const r1 = Math.floor(Math.random() * 6) + 1
  const r2 = Math.floor(Math.random() * 6) + 1
  let d1 = r1
  let d2 = r2
  let droppedDie
  if (adv === 'advantage' || adv === 'disadvantage') {
    const r3 = Math.floor(Math.random() * 6) + 1
    const sorted = [r1, r2, r3].sort((a, b) => a - b)
    if (adv === 'advantage') { droppedDie = sorted[0]; d1 = sorted[1]; d2 = sorted[2] }
    else { droppedDie = sorted[2]; d1 = sorted[0]; d2 = sorted[1] }
  }
  const total = d1 + d2 + mod
  let outcome = 'FAILURE'
  if (d1 + d2 === 12 || total >= dc + 3) outcome = 'CRITICAL'
  else if (total >= dc) outcome = 'SUCCESS'
  else if (total >= dc - 2) outcome = 'COSTLY'
  const labels = { might: '武力', guile: '机巧', lore: '学识' }
  return {
    statKey: statKey || 'guile',
    statLabel: labels[statKey] || '机巧',
    dice: [d1, d2],
    droppedDie,
    advantageState: adv || 'normal',
    modifier: mod,
    total,
    dc,
    outcome,
    consumedItemName: consumedItemName || null,
  }
}

function isCompanionPresent(comp, sceneMode) {
  if (!comp || !comp.alive || comp.departed || !comp.recruited) return false
  if (sceneMode === 'camp') return comp.assignment !== 'forage'
  return comp.assignment === 'escort'
}

function getAliveCompanions(state) {
  return (state.companions || []).filter(c => c.recruited && c.alive && !c.departed)
}

function getPresentCompanions(state) {
  return (state.companions || []).filter(c => isCompanionPresent(c, state.sceneMode))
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

function getItemQty(state, itemId) {
  return (state.inventory || []).find(i => i.id === itemId)?.qty || 0
}

function addItemQty(state, itemId, delta) {
  const row = (state.inventory || []).find(i => i.id === itemId)
  if (row) row.qty = clamp(row.qty + delta, 0, 999)
  else if (delta > 0) state.inventory.push({ id: itemId, qty: delta })
}

function pushChronicle(state, entry) {
  const full = {
    id: 'c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    day: state.day || 1,
    hour: state.hour ?? 16,
    ...entry,
  }
  state.chronicle = [...(state.chronicle || []).slice(-74), full]
  return full
}

function tryUnlockNextRelic(state, receipts) {
  const locked = (WORLD_DATA.relics || []).filter(r => !(state.unlockedRelics || []).includes(r.id))
  if (!locked.length) return
  const pick = locked[0]
  state.unlockedRelics.push(pick.id)
  receipts.push('发掘稀世遗物：【' + pick.name + '】（可在车队遗物匣中镶嵌激活）')
}

function checkSecretUnlocks(state, receipts) {
  for (const c of getAliveCompanions(state)) {
    const def = WORLD_DATA.companions.find(d => d.id === c.id)
    for (const sec of def?.secrets || []) {
      if (sec.tier === (c.secretTier || 0) + 1 && state.day >= sec.minDay && c.trust >= sec.minTrust) {
        c.secretTier = sec.tier
        receipts.push('揭露了【' + (def?.name || c.id) + '】第 ' + sec.tier + ' 阶秘密：「' + sec.title + '」')
      }
    }
  }
}

function checkCompanionBreakOrDeath(state, c, receipts) {
  if (!c || !c.recruited || !c.alive || c.departed) return
  const def = WORLD_DATA.companions.find(d => d.id === c.id)
  const cname = def?.name || c.id
  if (c.hp <= 0) {
    c.hp = 0
    c.alive = false
    c.deathNote = '第 ' + state.day + ' 天在' + findNode(state.nodeId).name + '阵亡'
    receipts.push('永久失去：【' + cname + '】伤重不治，倒在了冰冷的泥泞里（全员压力 +18）')
    state.caravan.morale = clamp(state.caravan.morale - 18, 0, 100)
    state.playerStats.stress = clamp(state.playerStats.stress + 15, 0, 100)
    for (const other of getAliveCompanions(state)) {
      other.stress = clamp(other.stress + 18, 0, 100)
    }
    return
  }
  if (c.stress >= 100) {
    c.stress = 68
    const avail = QUIRK_POOL.filter(q => !(c.quirks || []).includes(q))
    if (avail.length > 0) {
      const quirk = avail[Math.floor(Math.random() * avail.length)]
      c.quirks = [...(c.quirks || []), quirk]
      receipts.push('精神崩溃：【' + cname + '】压力爆表，留下永久怪癖「' + quirk + '」')
    } else {
      c.trust = clamp(c.trust - 15, 0, 100)
      receipts.push('精神崩溃：【' + cname + '】情绪彻底失控，对队伍信任大幅下跌')
    }
  }
  if (c.trust <= 8) {
    c.departed = true
    c.deathNote = '第 ' + state.day + ' 天因彻底决裂脱离大篷车'
    receipts.push('永久离队：【' + cname + '】收拾行囊在暗夜里绝决而去，不再回头')
    state.caravan.morale = clamp(state.caravan.morale - 10, 0, 100)
  }
}

function maybeTriggerCampDilemma(state) {
  if (state.activeDilemma || state.activeEncounter) return null
  const alive = getAliveCompanions(state)
  const aldric = alive.find(c => c.id === 'aldric')
  const vespera = alive.find(c => c.id === 'vespera')
  if (!(state.triggeredDilemmas || []).includes('camp_friction_vial') && aldric && vespera && state.day >= 2) {
    return {
      id: 'camp_friction_vial',
      title: '篝火仲裁 · 禁忌灰烬血清',
      tag: '群像道德冲突',
      prompt: '半夜铁盆火苗微弱，奥德里克死死按住维斯佩拉的药箱——他在里面翻出了教会严禁的黑褐色魔物血清，后者冷笑称这东西救过伤兵的命。两人目光同时投向你。',
      choices: [
        { id: 'side_vespera', label: '默许保留：“活下去比圣座戒律值钱。”', consequenceHint: '维斯佩拉信任 +10 · 奥德里克信任 -10、压力 +10 · 获赠安神膏×1' },
        { id: 'side_aldric', label: '当场摔碎药瓶：“行会不留邪物。”', consequenceHint: '奥德里克信任 +10 · 维斯佩拉信任 -12、压力 +12 · 灰袍圣座 +8' },
        { id: 'compromise', label: '交由我封存保管，立下严令不得擅用', consequenceHint: '双方信任小幅波动，压住当前内讧（全员压力 +4）' },
      ],
    }
  }
  return null
}

function generateAutonomousCampDrift(state, receipts) {
  const alive = getAliveCompanions(state)
  if (alive.length < 2) return
  const aldric = alive.find(c => c.id === 'aldric')
  const vespera = alive.find(c => c.id === 'vespera')
  const kael = alive.find(c => c.id === 'kael')
  const mira = alive.find(c => c.id === 'mira')
  let driftText = ''
  if (aldric && vespera && Math.random() < 0.45) {
    aldric.stress = clamp(aldric.stress + 4, 0, 100)
    vespera.stress = clamp(vespera.stress + 3, 0, 100)
    driftText = '营地暗流：入夜时奥德里克发现维斯佩拉在私下清点未知来源的灰瓶，两人压低声音激烈争执了几句，谁也没能说服谁。'
  } else if (kael && mira) {
    mira.trust = clamp(mira.trust + 3, 0, 100)
    kael.ammo = clamp(kael.ammo + 1, 0, 10)
    driftText = '营地微光：米拉趁着铁盆余烬未熄，顺手替凯尔打磨了一支新箭簇；游侠难得道了声谢（箭矢 +1）。'
  } else {
    const pair = alive.slice(0, 2)
    const d0 = WORLD_DATA.companions.find(d => d.id === pair[0].id)?.name || pair[0].id
    const d1 = WORLD_DATA.companions.find(d => d.id === pair[1].id)?.name || pair[1].id
    pair[0].stress = clamp(pair[0].stress - 4, 0, 100)
    driftText = '营地夜话：' + d0 + '与' + d1 + '轮流守在篝火旁分食干粮，紧张的神经略微松弛了些。'
  }
  pushChronicle(state, { role: 'camp_drift', speaker: '营地暗流', text: driftText })
  receipts.push(driftText)
}

function processDailyRollover(state, receipts) {
  state.day = clamp((state.day || 1) + 1, 1, 999)
  state.weather = WEATHERS[Math.floor(Math.random() * WEATHERS.length)]
  state.worldTension = clamp((state.worldTension ?? 10) + 8, 0, 100)

  if (state.worldTension >= 40 && state.chapter === 1) {
    state.chapter = 2
    state.chapterTitle = '第二幕 · 税卡封锁与矿潮低语'
    receipts.push('世界局势推进至【第二幕 · 税卡封锁与矿潮低语】：沿途盘查收紧，委托悬赏暗流涌动。')
  } else if (state.worldTension >= 75 && state.chapter === 2) {
    state.chapter = 3
    state.chapterTitle = '第三幕 · 灰月血潮压境'
    receipts.push('世界局势推进至【第三幕 · 灰月血潮压境】：魔物巢穴躁动，舆图密约板已解锁高赏金「终局讨伐」委托！')
  }

  const alive = getAliveCompanions(state)
  const rationNeed = alive.length + 1
  let wageNeed = 0
  for (const c of alive) {
    const def = WORLD_DATA.companions.find(d => d.id === c.id)
    wageNeed += def?.dailyWage ?? 9
  }

  if ((state.caravan.rations ?? 0) >= rationNeed) {
    state.caravan.rations -= rationNeed
    receipts.push('跨入第 ' + state.day + ' 天（' + state.weather + '）：消耗口粮 ×' + rationNeed)
  } else {
    const deficit = rationNeed - (state.caravan.rations ?? 0)
    state.caravan.rations = 0
    state.playerStats.hp = clamp(state.playerStats.hp - deficit * 2, 0, state.playerStats.maxHp)
    state.playerStats.stress = clamp(state.playerStats.stress + 12, 0, 100)
    state.caravan.morale = clamp(state.caravan.morale - 14, 0, 100)
    for (const c of alive) {
      c.hp = clamp(c.hp - 3, 0, c.maxHp)
      c.stress = clamp(c.stress + 12, 0, 100)
    }
    receipts.push('断粮危机！口粮缺口 ' + deficit + ' 份，全员饥寒交迫（HP 下降，压力 +12，士气 -14）')
  }

  if ((state.caravan.gold ?? 0) >= wageNeed) {
    state.caravan.gold -= wageNeed
    receipts.push('结算今日同伴分红薪水 -' + wageNeed + ' 第纳尔')
  } else {
    state.caravan.morale = clamp(state.caravan.morale - 12, 0, 100)
    for (const c of alive) {
      c.trust = clamp(c.trust - 7, 0, 100)
      c.stress = clamp(c.stress + 8, 0, 100)
    }
    receipts.push('欠薪警告！钱袋不足以支付 ' + wageNeed + ' 第纳尔，全员信任度 -7，士气 -12')
  }

  const hasAnvil = (state.equippedRelics || []).includes('dwarf_anvil_core')
  const hasCenser = (state.equippedRelics || []).includes('saint_censer')
  for (const c of alive) {
    const def = WORLD_DATA.companions.find(d => d.id === c.id)
    if (def?.maxSpellSlots > 0) c.spellSlots = def.maxSpellSlots
    if ((c.injuries || []).includes('伤口化脓')) {
      c.hp = clamp(c.hp - 3, 0, c.maxHp)
    }
    if (hasCenser) c.stress = clamp(c.stress - 5, 0, 100)
    if (c.assignment === 'rest') {
      const heal = 6 + (state.caravan.infirmaryLevel || 1) * 3
      c.hp = clamp(c.hp + heal, 0, c.maxHp)
      c.stress = clamp(c.stress - 10, 0, 100)
    } else if (c.assignment === 'forge') {
      const fix = 6 + (state.caravan.forgeLevel || 1) * 4 + (hasAnvil ? 4 : 0)
      state.caravan.hull = clamp(state.caravan.hull + fix, 0, state.caravan.maxHull)
    } else if (c.assignment === 'forage') {
      const gained = Math.random() < 0.7 ? 2 : 1
      state.caravan.rations = clamp(state.caravan.rations + gained, 0, 999)
      receipts.push((def?.name || c.id) + ' 外出侦察搜刮归来：带回口粮 ×' + gained)
    }
  }

  if (state.sceneMode === 'camp') {
    state.playerStats.hp = clamp(state.playerStats.hp + 4, 0, state.playerStats.maxHp)
    state.playerStats.stress = clamp(state.playerStats.stress - (6 + (hasCenser ? 5 : 0)), 0, 100)
  } else if (hasCenser) {
    state.playerStats.stress = clamp(state.playerStats.stress - 5, 0, 100)
  }
  if (hasCenser) {
    receipts.push('圣堂青铜香炉余烟袅袅：全员过夜额外平复 -5 压力')
  }

  for (const r of state.ravens || []) {
    if (r.status === 'held_busy') {
      const sender = (state.companions || []).find(c => c.id === r.companionId)
      if (sender && sender.alive && !sender.departed) {
        const sDef = WORLD_DATA.companions.find(d => d.id === sender.id)
        r.status = 'delivered'
        r.reply = '“刚刚忙完回到安全处才看到你的信笺。' + String(r.text || '').slice(0, 14) + '……我记下了，营地汇合后再细谈。”'
        receipts.push('渡鸦回信送达：【' + (sDef?.name || sender.id) + '】补回了之前被扣押的传讯。')
      }
    }
  }

  if ((state.lastCampDriftDay || 0) < state.day) {
    state.lastCampDriftDay = state.day
    generateAutonomousCampDrift(state, receipts)
  }

  const dilemma = maybeTriggerCampDilemma(state)
  if (dilemma) {
    state.activeDilemma = dilemma
    state.triggeredDilemmas = [...(state.triggeredDilemmas || []), dilemma.id]
    receipts.push('触发营地事件：【' + dilemma.title + '】')
  }

  for (const ct of state.contracts || []) {
    if (ct.status === 'active' && state.day > ct.deadlineDay) {
      ct.status = 'failed'
      state.factions[ct.faction] = clamp((state.factions[ct.faction] ?? 0) - 15, -100, 100)
      state.caravan.morale = clamp(state.caravan.morale - 8, 0, 100)
      receipts.push('委托逾期失败：【' + ct.title + '】，' + ct.factionName + '声望 -15')
    }
  }

  for (const c of [...(state.companions || [])]) {
    checkCompanionBreakOrDeath(state, c, receipts)
  }
  checkSecretUnlocks(state, receipts)

  if (state.playerStats.hp <= 0) {
    state.screen = 'GAME_OVER'
    state.gameOverReason = '你在碎疆走廊的寒夜中伤重倒下，灰轮行会就此散伙。'
  }
}

function advanceHours(next, hours, receipts) {
  let total = (next.hour ?? 16) + Math.max(0, Math.round(hours))
  while (total >= 24) {
    total -= 24
    processDailyRollover(next, receipts)
    if (next.screen === 'GAME_OVER') break
  }
  next.hour = total
}

function createFromOrigin(originId, playerName, bonusStat) {
  const preset = WORLD_DATA.origins.find(o => o.id === originId) || WORLD_DATA.origins[0]
  const cleanName = String(playerName || '格雷文').trim().slice(0, 16) || '格雷文'
  const stats = {
    might: preset.stats.might + (bonusStat === 'might' ? 1 : 0),
    guile: preset.stats.guile + (bonusStat === 'guile' ? 1 : 0),
    lore: preset.stats.lore + (bonusStat === 'lore' ? 1 : 0),
  }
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
    secretTier: 0,
    injuries: [],
    quirks: [],
    deathNote: '',
  }))
  const startRelic = preset.id === 'liquidator' ? 'nightcrow_lantern' : preset.id === 'quartermaster' ? 'dwarf_anvil_core' : 'saint_censer'
  const openingNarration = '冷雾漫过苔石古堡的半截石门，三驾灰轮大篷车刚卸下铁链。铁盆里的松木刚点着火苗，奥德里克正在检查车轮暗榫，维斯佩拉摆弄着玻璃药瓶，凯尔站在断墙阴影里望向通往锈血矿坑的泥路——这支随时可能散伙的行会，今天起全凭你掌舵。'
  const aldricLine = '“天擦黑前得决定好明天的去向，队长。白银商会那单精铁箱虽然赏金厚，可矿坑里至少窝着两窝绿皮杂种。”'

  return {
    started: true,
    screen: 'PLAYING',
    gameOverReason: '',
    step: 1,
    chapter: 1,
    chapterTitle: '第一幕 · 碎疆初驻',
    chapterVictoryClaimed: false,
    day: 1,
    hour: 16,
    weather: '冷雾',
    nodeId: 'moss_watch',
    sceneMode: 'camp',
    threatLevel: 24,
    worldTension: 10,
    killsCount: 0,
    playerName: cleanName,
    originId: preset.id,
    originTitle: preset.title,
    playerStats: { ...stats, hp: 40, maxHp: 40, stress: 12 },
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
      silver_guild: 10 + (preset.factionBonus?.silver_guild ?? 0),
      ashen_see: preset.factionBonus?.ashen_see ?? 0,
      night_crows: 5 + (preset.factionBonus?.night_crows ?? 0),
    },
    inventory,
    companions,
    contracts: toCleanJson(WORLD_DATA.defaultContracts),
    ravens: [],
    activeEncounter: null,
    activeDilemma: null,
    triggeredDilemmas: [],
    unlockedPerks: [],
    renownPoints: 2,
    unlockedRelics: [startRelic],
    equippedRelics: [startRelic],
    campBuff: 'none',
    lastCampOrderDay: 0,
    lastCampActionDay: 0,
    lastCampDriftDay: 1,
    lastMarketRefreshDay: 0,
    lastMiraForgeDay: 0,
    discoveredBestiary: [],
    pendingEvents: [],
    chronicle: [
      { id: 'c_open_1', day: 1, hour: 16, role: 'narrator', speaker: '走廊纪事', text: openingNarration },
      { id: 'c_open_2', day: 1, hour: 16, role: 'companion', companionId: 'aldric', speaker: '奥德里克爵士', tone: '低沉警惕', text: aldricLine },
    ],
    suggestedChoices: [
      { label: '问清矿坑情报', intentText: '向凯尔和奥德里克打听锈血矿坑近期动向，并清点明早出发所需的火把与药剂。' },
      { label: '审视众人分歧', intentText: '趁着篝火刚燃起，挨个试探奥德里克与维斯佩拉对接下来行会路线的态度。' },
      { label: '即兴：检查车底夹层', intentText: '我假装检查车轴，实则借机留意这几名同伴各自的随身物件和破绽。' },
    ],
  }
}

function createInitialGameState(input) {
  if (WORLD_DATA.seededSave && !input?.forceOriginScreen) {
    return {
      ...toCleanJson(WORLD_DATA.seededSave),
      started: true,
      screen: WORLD_DATA.seededSave.screen || 'PLAYING',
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

function resolveContracts(next, nodeId, receipts, bossId) {
  for (const ct of next.contracts || []) {
    if (ct.status !== 'active' || ct.targetNodeId !== nodeId) continue
    if (ct.spawnsBossId && ct.spawnsBossId !== bossId) continue
    ct.status = 'completed'
    next.caravan.gold = clamp(next.caravan.gold + ct.rewardGold, 0, 99999)
    next.factions[ct.faction] = clamp((next.factions[ct.faction] ?? 0) + 18, -100, 100)
    next.worldTension = clamp((next.worldTension ?? 10) + 12, 0, 100)
    next.renownPoints = (next.renownPoints || 0) + (ct.spawnsBossId ? 3 : 2)
    receipts.push('完成委托【' + ct.title + '】！赏金 +' + ct.rewardGold + ' 第纳尔，历练点 +' + (ct.spawnsBossId ? 3 : 2) + '，' + ct.factionName + '声望 +18')
  }
}

function applyUiAction(prev, action, payload) {
  if (action === 'import_save') {
    const raw = payload?.saveData
    if (!raw || !raw.playerName || !Array.isArray(raw.companions)) throw new Error('存档文件格式无效')
    const merged = toCleanJson(raw)
    merged.started = true
    merged.screen = merged.screen || 'PLAYING'
    merged.step = (prev?.step || 0) + 1
    return merged
  }
  const next = toCleanJson(prev)
  next.step = (prev.step || 0) + 1
  const receipts = []
  let rollRecord = null
  const node = findNode(next.nodeId)
  const aliveTeam = getAliveCompanions(next)
  const presentTeam = getPresentCompanions(next)
  const fail = (msg) => { throw new Error(msg) }

  if (action === 'short_rest') {
    if (next.activeEncounter || next.activeDilemma) fail('当前危机或抉择未解除，无法短休')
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
    receipts.push(usedRation
      ? '原地短休喘息（2h · 口粮-1）：在场全员包扎喘息 +' + heal + ' HP、压力 -' + calm + '（未恢复法术位）'
      : '原地干坐短休（2h · 无口粮）：在场全员勉强恢复 +' + heal + ' HP、压力 -' + calm)
    advanceHours(next, 2, receipts)
  } else if (action === 'camp_rest') {
    if (next.activeEncounter || next.activeDilemma) fail('当前危机或抉择未解除，无法扎营长休')
    next.sceneMode = 'camp'
    receipts.push('在营地生起铁盆篝火长休整备（推进 8 小时，跨日恢复全部法术位）')
    advanceHours(next, 8, receipts)
  } else if (action === 'camp_feast') {
    if (next.sceneMode !== 'camp' || (next.lastCampActionDay || 0) >= next.day) fail('需在篝火营地且今日未分酒')
    if (next.caravan.rations < 2) fail('口粮不足 2 份')
    next.caravan.rations -= 2
    next.lastCampActionDay = next.day
    next.caravan.morale = clamp(next.caravan.morale + 12, 0, 100)
    next.playerStats.stress = clamp(next.playerStats.stress - 10, 0, 100)
    receipts.push('营地热汤分酒（消耗口粮 ×2）：队伍士气 +12，全员压力 -10')
    for (const c of presentTeam) {
      c.stress = clamp(c.stress - 10, 0, 100)
      c.trust = clamp(c.trust + 3, 0, 100)
    }
    checkSecretUnlocks(next, receipts)
  } else if (action === 'camp_counsel') {
    if (next.activeEncounter || next.activeDilemma) fail('当前危机或抉择中无法夜谈点验')
    if ((next.lastCampOrderDay || 0) >= next.day) fail('今日已完成过战备点验')
    const compId = String(payload?.companionId || '')
    const comp = presentTeam.find(c => c.id === compId || WORLD_DATA.companions.find(d => d.id === c.id)?.name === payload?.companionName)
    if (!comp) fail('该同伴当前不在场')
    const def = WORLD_DATA.companions.find(d => d.id === comp.id)
    next.lastCampOrderDay = next.day
    comp.trust = clamp(comp.trust + 5, 0, 100)
    comp.stress = clamp(comp.stress - 6, 0, 100)
    next.playerStats.stress = clamp(next.playerStats.stress - 4, 0, 100)
    let counselLine = '“放心，今晚我的眼睛和刀都不会离开营地外围。”'
    let counselTone = '沉稳回应'
    let bonusReceipt = ''
    if (comp.id === 'aldric' || comp.id === 'baron') {
      next.campBuff = 'sharpened_blades'
      counselLine = comp.id === 'aldric'
        ? '“盾沿刚刚重新敲紧了铜铆钉。下一仗不管谁拦路，我替大伙顶住第一下。”'
        : '“铁锹锋口刚在石头上磨出白刃——活人死人来一个我拍扁一个。”'
      counselTone = '战前砥砺'
      bonusReceipt = '获得战术整备【锋锐擦刃】（下场战斗首击伤害 +4）'
    } else if (comp.id === 'mira') {
      next.campBuff = 'sharpened_blades'
      next.caravan.hull = clamp(next.caravan.hull + 6, 0, next.caravan.maxHull)
      counselLine = '“车轴暗榫我顺手又加固了一遍，顺便替你们磨亮了兵器锋口！”'
      counselTone = '炉火笃定'
      bonusReceipt = '车体耐久 +6，并获得【锋锐擦刃】（下场战斗首击伤害 +4）'
    } else if (comp.id === 'kael') {
      next.campBuff = 'watchful_eyes'
      counselLine = '“半里外的风声我都听过了，明天往前探路时看我手势，别踩进暗桩。”'
      counselTone = '低声预警'
      bonusReceipt = '获得战术整备【哨戒预警】（下次探索搜刮检定 +2）'
    } else {
      next.campBuff = 'blessed_wards'
      next.playerStats.hp = clamp(next.playerStats.hp + 4, 0, next.playerStats.maxHp)
      for (const c of aliveTeam) c.hp = clamp(c.hp + 4, 0, c.maxHp)
      counselLine = comp.id === 'vespera'
        ? '“别用那种眼神看我，只是替诸位换了一遍干净绷带与止痛药粉——记账上的。”'
        : '“愿微光照看这支残破的车队……先把旧伤重新包扎妥当吧。”'
      counselTone = comp.id === 'vespera' ? '克制务实' : '温柔祈祝'
      bonusReceipt = '全员即时清创包扎（HP +4）'
    }
    receipts.push('篝火夜谈 · 与【' + (def?.name || comp.id) + '】点验战备（信任 +5、压力 -6）', bonusReceipt)
    checkSecretUnlocks(next, receipts)
    pushChronicle(next, {
      role: 'companion',
      companionId: comp.id,
      speaker: def?.name || comp.id,
      tone: counselTone,
      text: counselLine.replace(/^“|”$/g, ''),
    })
  } else if (action === 'mira_forge') {
    if (next.activeEncounter || next.activeDilemma) fail('当前危机或抉择中无法锻造弩矢')
    const mira = presentTeam.find(c => c.id === 'mira')
    const kael = presentTeam.find(c => c.id === 'kael')
    if (!mira || !kael) fail('需要米拉与凯尔同时在场')
    if (kael.ammo >= 10) fail('凯尔弩矢已满')
    if (getItemQty(next, 'iron_scrap') < 1) fail('缺少 粗炼铁锭×1')
    addItemQty(next, 'iron_scrap', -1)
    kael.ammo = clamp(kael.ammo + 4, 0, 10)
    mira.trust = clamp(mira.trust + 3, 0, 100)
    kael.trust = clamp(kael.trust + 2, 0, 100)
    receipts.push('羁绊锻造【炉火与银羽】：消耗粗炼铁锭 ×1，米拉随车替凯尔打磨镀银弩矢 +4（当前 ' + kael.ammo + '/10）')
  } else if (action === 'assign') {
    const cid = String(payload?.companionId || '')
    const assignKey = String(payload?.assignment || 'escort')
    const comp = (next.companions || []).find(c => c.id === cid || WORLD_DATA.companions.find(d => d.id === c.id)?.name === payload?.companionName)
    if (!comp || !comp.recruited || !comp.alive || comp.departed) fail('未找到可用同伴')
    comp.assignment = ['escort', 'guard', 'forage', 'forge', 'rest'].includes(assignKey) ? assignKey : 'escort'
    const def = WORLD_DATA.companions.find(d => d.id === comp.id)
    receipts.push('排班调整：【' + (def?.name || cid) + '】改为「' + (ASSIGN_TO_LABEL[comp.assignment] || '随行') + '」')
  } else if (action === 'travel') {
    if (next.sceneMode === 'crisis' || next.activeEncounter || next.activeDilemma) fail('危机或抉择未解除，无法拔营迁徙')
    const target = findNode(payload?.nodeId)
    if (target.id === node.id) return next
    const hours = getTravelHours(node.id, target.id)
    const hasForced = (next.unlockedPerks || []).includes('forced_march')
    const hasAstrolabe = (next.equippedRelics || []).includes('bronze_astrolabe')
    const baseFuel = hasForced ? 1 : Math.max(1, Math.ceil(hours / 3))
    const fuelNeed = hasAstrolabe ? Math.max(1, baseFuel - 1) : baseFuel
    if (next.caravan.fuel < fuelNeed) fail('迁徙受阻：前往【' + target.name + '】需燃料 ×' + fuelNeed + '（当前仅剩 ' + next.caravan.fuel + '）')
    next.caravan.fuel -= fuelNeed
    const rawWear = target.danger * 3
    const wear = hasForced ? Math.max(1, Math.floor(rawWear / 2)) : rawWear
    next.caravan.hull = clamp(next.caravan.hull - wear, 10, next.caravan.maxHull)
    next.nodeId = target.id
    next.sceneMode = target.hasMarket ? 'town' : target.danger >= 2 ? 'explore' : 'camp'
    next.threatLevel = Math.min(100, target.danger * 28 + (next.chapter - 1) * 8)
    receipts.push('车队拔营启程：从【' + node.name + '】行军 ' + hours + ' 小时抵达【' + target.name + '】（燃料 -' + fuelNeed + '，车体磨损 -' + wear + '）')
    advanceHours(next, hours, receipts)

    const saltQty = getItemQty(next, 'ashen_salt')
    const kaelAlive = aliveTeam.some(c => c.id === 'kael')
    if (target.id === 'ash_crossroads' && saltQty > 0 && !next.activeDilemma && ((next.factions?.iron_crown ?? 0) < 15 || Math.random() < 0.7)) {
      next.activeDilemma = {
        id: 'checkpoint_contraband',
        title: '铁冠税卡 · 走私盘查',
        tag: '违禁货物危机',
        prompt: '你车厢里藏着禁忌灰烬盐（×' + saltQty + '）。灰烬十字驿东门的两名铁冠税务官正拎着长矛敲打车厢木板，要求开箱逐一核验货单。',
        choices: [
          { id: 'hide_contraband', label: '暗格藏匿并口头敷衍（机巧检定' + ((next.unlockedPerks || []).includes('hidden_compartments') ? ' +2暗格' : '') + '）', consequenceHint: '成功可保住全数违禁盐；失败将被罚没并降低铁冠声望' },
          { id: 'bribe_guard', label: '塞进掌心 28 第纳尔买通关防', consequenceHint: '金币 -28 · 安全放行保住货物（奥德里克信任 -4）' },
          { id: 'fight_checkpoint', label: '直接掀翻货梯！硬闯杀出税卡', consequenceHint: '立刻进入【贪婪铁冠缉私小队】遭遇战，铁冠议会声望 -25' },
        ],
      }
    } else if (!next.activeDilemma && (target.id === 'mist_ferry' || target.id === 'crow_chapel') && !(next.triggeredDilemmas || []).includes('night_crow_courier') && Math.random() < 0.65) {
      next.triggeredDilemmas = [...(next.triggeredDilemmas || []), 'night_crow_courier']
      next.activeDilemma = {
        id: 'night_crow_courier',
        title: '芦苇血迹 · 垂死的夜鸦信使',
        tag: '阵营站队抉择',
        prompt: '官道旁芦苇丛倒着一名身中铁冠制式弩矢的黑衣信使，怀里抱着一个打上夜鸦火漆的铅封铁匣，远方马蹄声正在逼近。',
        choices: [
          { id: 'shelter_courier', label: '拖上药车救走信使并替他隐匿密匣', consequenceHint: '夜鸦兄弟会 +15 · 铁冠议会 -10 · 获得禁忌灰烬盐×1与维斯佩拉信任 +6' },
          { id: 'turn_in_ledger', label: '摘下密匣交给随后赶到的铁冠追兵领赏', consequenceHint: '第纳尔 +45 · 铁冠议会 +15 · 夜鸦兄弟会 -18 · 维斯佩拉信任 -6' },
        ],
      }
    } else if (!next.activeDilemma && target.id !== 'ash_crossroads' && !(next.triggeredDilemmas || []).includes('plague_cart') && next.day >= 2 && Math.random() < 0.55) {
      next.triggeredDilemmas = [...(next.triggeredDilemmas || []), 'plague_cart']
      next.activeDilemma = {
        id: 'plague_cart',
        title: '泥道拦路 · 染疫难民断轴马车',
        tag: '人道与生存权衡',
        prompt: '半辆陷进泥坑的难民马车堵住了路口。几名满脸灰斑的流民举着空水袋乞求一点口粮，而灰袍圣座的隔离木牌就钉在十步之外。',
        choices: [
          { id: 'share_rations', label: '分出 2 份口粮并让米拉帮他们撬开泥潭', consequenceHint: '口粮 -2 · 队伍士气 +8 · 奥德里克信任 +8 · 获赠裂纹旧银徽×1' },
          { id: 'drive_away', label: '拉响车铃鸣矢警告，逼他们让开道路绕行', consequenceHint: '省下补给 · 全员压力 +6 · 奥德里克信任 -6' },
        ],
      }
    } else if (!next.activeDilemma && kaelAlive && (target.id === 'slaughter_mine' || target.id === 'moss_watch') && !(next.triggeredDilemmas || []).includes('kael_sister_clue') && next.day >= 2) {
      next.triggeredDilemmas = [...(next.triggeredDilemmas || []), 'kael_sister_clue']
      next.activeDilemma = {
        id: 'kael_sister_clue',
        title: '矿路枯桩 · 褪色的绿羽箭穗',
        tag: '同伴个人线',
        prompt: '凯尔突然勒停了马缰，死死盯着路标木桩上挂着的一截沾血麻布绳——那是两年前他亲手编给妹妹的箭袋穗。远处矿坑方向飘来刺鼻烟味。',
        choices: [
          { id: 'promise_search', label: '拍拍他肩膀：“下一次进矿坑，我们一起查个水落石出。”', consequenceHint: '凯尔信任 +12 · 压力 -6 · 获得镀银弩矢×2（若达标将推进秘密）' },
          { id: 'cold_focus', label: '提醒他先顾眼前活路，别把私人执念带进险境', consequenceHint: '凯尔压力 +8、信任 -4 · 全队警觉（历练点 +1）' },
        ],
      }
    }

    pushChronicle(next, { role: 'rule', speaker: '程序账本', text: receipts.join(' · ') })
    pushChronicle(next, { role: 'narrator', speaker: '走廊纪事', text: target.desc })
    next.suggestedChoices = target.hasMarket
      ? [
          { label: '去黑市打听行情', intentText: '我带着在场同伴穿过泥泞石板路，去地下酒馆打听最新悬赏与货物差价。' },
          { label: '打探当地替补雇佣兵', intentText: '我扫视酒馆角落里孤身坐着的流浪好手，打听最近有没有人急需一份车队饭碗。' },
          { label: '原地整顿歇脚', intentText: '让同伴留在篷车附近看守货物，各自吃点干粮喘口气。' },
        ]
      : [
          { label: '潜行侦察周边', intentText: '派在场同伴保持队形贴近掩体，借着微光探查前方动静。' },
          { label: '点起火把推进', intentText: '我点亮一支松脂火把走在最前，命令随行者戒备四周陷阱。' },
          { label: '即兴：布设绊索预警', intentText: '趁着还没惊动敌人，我利用手头的绳索和铁钉在退路上架设简易绊索陷阱。' },
        ]
    next.pendingEvents = [...(next.pendingEvents || []), ...receipts].slice(-6)
    return next
  } else if (action === 'explore') {
    if (next.activeEncounter || next.activeDilemma) fail('正处于敌我交锋或事件抉择，请先处理当前局势')
    const hasTorch = getItemQty(next, 'torch') > 0
    if (node.danger >= 2 && hasTorch) {
      addItemQty(next, 'torch', -1)
      receipts.push('点亮松脂火把 ×1 照亮幽暗通道')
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
        receipts.push('终局强敌现身：【' + tpl.name + '】（HP ' + tpl.maxHp + '）截断退路！')
        advanceHours(next, 2, receipts)
        pushChronicle(next, { role: 'rule', speaker: '程序账本', text: receipts.join('；') })
        next.pendingEvents = [...(next.pendingEvents || []), ...receipts].slice(-6)
        next.suggestedChoices = [
          { label: '火攻破除其护甲/再生', intentText: '我盯着' + tpl.name + '的破绽，企图借火油与地形配合撕开它的防线！' },
          { label: '全员集中神术与冷箭', intentText: '我下令前排死咬半步，掩护后排把法术位和镀银箭矢一口气倾泻出去。' },
          { label: '尝试高阶言辞动摇', intentText: '我在血战间隙厉声质问' + tpl.name + '背后的旧案真相，试图扰乱其战意！' },
        ]
        return next
      }
    }
    const kaelScout = presentTeam.find(c => c.id === 'kael' && c.ammo > 0)
    const hasWatch = next.campBuff === 'watchful_eyes'
    if (hasWatch) next.campBuff = 'none'
    const hasLantern = (next.equippedRelics || []).includes('nightcrow_lantern')
    const hasAstrolabe = (next.equippedRelics || []).includes('bronze_astrolabe')
    const lightPenalty = node.danger >= 2 && !hasTorch && !hasLantern ? -1 : 0
    const mod = clamp(next.playerStats.guile, 0, 10) + (kaelScout ? 1 : 0) + lightPenalty + (hasAstrolabe ? 1 : 0) + (hasWatch ? 2 : 0)
    const dc = 6 + node.danger * 2
    const adv = node.danger >= 2 ? ((hasTorch || hasLantern) ? 'advantage' : 'disadvantage') : (kaelScout ? 'advantage' : 'normal')
    rollRecord = roll2d6(mod, dc, adv, 'guile', hasTorch && node.danger >= 2 ? '松脂火把' : hasWatch ? '哨戒预警(+2)' : null)
    if (rollRecord.outcome === 'CRITICAL' || rollRecord.outcome === 'SUCCESS') {
      const goldGain = 24 + node.danger * 16 + (rollRecord.outcome === 'CRITICAL' ? 20 : 0)
      next.caravan.gold = clamp(next.caravan.gold + goldGain, 0, 99999)
      const pool = node.lootPool || ['iron_scrap']
      const lootId = pool[Math.floor(Math.random() * pool.length)]
      if (lootId === 'rations') {
        next.caravan.rations = clamp(next.caravan.rations + 2, 0, 999)
        receipts.push('搜索获利：第纳尔 +' + goldGain + '，口粮 +2')
      } else {
        addItemQty(next, lootId, 1)
        const itemDef = WORLD_DATA.items.find(i => i.id === lootId)
        receipts.push('搜索获利：第纳尔 +' + goldGain + '，缴获【' + (itemDef?.name || lootId) + ' ×1】')
      }
      next.renownPoints = (next.renownPoints || 0) + 1
      next.caravan.morale = clamp(next.caravan.morale + 4, 0, 100)
      if ((rollRecord.outcome === 'CRITICAL' || (node.danger >= 2 && Math.random() < 0.35)) && next.unlockedRelics.length < (WORLD_DATA.relics || []).length) {
        tryUnlockNextRelic(next, receipts)
      }
      resolveContracts(next, node.id, receipts)
      if (node.danger >= 2 && !(next.triggeredDilemmas || []).includes('dying_miner') && getItemQty(next, 'bandage') > 0 && Math.random() < 0.55) {
        next.triggeredDilemmas = [...(next.triggeredDilemmas || []), 'dying_miner']
        next.activeDilemma = {
          id: 'dying_miner',
          title: '深处喘息 · 垂死的旧矿工',
          tag: '黑暗实用主义抉择',
          prompt: '乱石堆后倒着一名腿骨外露的幸存者，手里死死攥着半张密道手绘图。他哀求你分给他一卷止血绷带——而身后通道随时可能塌方或引来追兵。',
          choices: [
            { id: 'save_miner', label: '消耗止血亚麻绷带 ×1 包扎拖出', consequenceHint: '绷带 -1 · 奥德里克信任 +8 · 获赠 45G 密道藏货与白银商会 +10' },
            { id: 'loot_miner', label: '冷酷拔走他怀里的铁锭与地图，任其自生自灭', consequenceHint: '粗炼铁锭 +1、第纳尔 +30 · 队伍士气 -8、奥德里克信任 -10、全员压力 +6' },
          ],
        }
      }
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
      const dmg = rollRecord.outcome === 'FAILURE' ? 5 : 2
      next.playerStats.hp = clamp(next.playerStats.hp - dmg, 0, next.playerStats.maxHp)
      next.playerStats.stress = clamp(next.playerStats.stress + 10, 0, 100)
      next.sceneMode = 'crisis'
      receipts.push('遭遇强敌【' + tpl.name + '】（HP ' + tpl.maxHp + '）！先手擦伤 -' + dmg + ' HP')
      next.suggestedChoices = tpl.negotiable
        ? [
            { label: '掏钱买路或议和试探', intentText: '我举起一只手示意停火，主动向' + tpl.name + '开价尝试花钱消灾或谈判放行。' },
            { label: '即兴：利用地形破敌', intentText: '我观察' + tpl.name + '的站位，试图利用随身道具和地形制造致命破绽！' },
            { label: '掩护重点施法/齐射', intentText: '我下令近战死守半步，给后排的维斯佩拉和凯尔腾出清晰射界。' },
          ]
        : [
            { label: '即兴：利用地形破敌', intentText: '我观察' + tpl.name + '的站位，试图利用随身道具和地形制造致命破绽！' },
            { label: '大声喝问威慑试探', intentText: '我让奥德里克举盾压阵，自己厉声喝问以试探' + tpl.name + '的反应。' },
            { label: '掩护重点施法/齐射', intentText: '我下令近战死守半步，给后排的维斯佩拉和凯尔腾出清晰射界。' },
          ]
    }
    advanceHours(next, 2, receipts)
    for (const c of [...(next.companions || [])]) checkCompanionBreakOrDeath(next, c, receipts)
    checkSecretUnlocks(next, receipts)
    if (next.playerStats.hp <= 0) {
      next.screen = 'GAME_OVER'
      next.gameOverReason = '在【' + node.name + '】的探索中伤重身亡。'
    }
    pushChronicle(next, { role: 'dice', speaker: '2d6 裁判账本', text: '探索【' + node.name + '】：' + receipts.join('；'), roll: rollRecord })
    next.pendingEvents = [...(next.pendingEvents || []), ...receipts].slice(-6)
    return next
  } else if (action === 'skirmish') {
    const enc = next.activeEncounter
    if (!enc) fail('当前没有活跃敌情')
    const kind = String(payload?.kind || 'strike')
    const silver = ((next.unlockedPerks || []).includes('silver_forging') ? 3 : 0) + ((next.equippedRelics || []).includes('dwarf_anvil_core') ? 2 : 0)
    const sharp = next.campBuff === 'sharpened_blades' ? 4 : 0
    const censerBonus = (next.equippedRelics || []).includes('saint_censer') ? 3 : 0
    if (kind === 'fire_oil') {
      if (getItemQty(next, 'fire_oil') <= 0) fail('封蜡火油瓶已耗尽')
      addItemQty(next, 'fire_oil', -1)
      const dmg = enc.weaknessTag === 'fire_oil' ? 18 : 13
      enc.hp = Math.max(0, enc.hp - dmg)
      enc.suppressed = true
      receipts.push('投掷封蜡火油瓶！烈焰吞没【' + enc.name + '】造成 ' + dmg + ' 点灼烧，并彻底压制敌方特性')
    } else if (kind === 'smoke_powder') {
      if (getItemQty(next, 'smoke_powder') <= 0) fail('致盲石灰粉已耗尽')
      addItemQty(next, 'smoke_powder', -1)
      enc.hp = Math.max(0, enc.hp - 6)
      enc.suppressed = true
      enc.guarded = true
      receipts.push('撒出致盲石灰粉！敌方视野受阻（压制+护阵生效，造成 6 点混乱伤害）')
    } else if (kind === 'scroll_fireball') {
      if (getItemQty(next, 'scroll_fireball') <= 0) fail('火球术残卷已耗尽')
      addItemQty(next, 'scroll_fireball', -1)
      const dmg = 24 + Math.floor(next.playerStats.lore / 2)
      enc.hp = Math.max(0, enc.hp - dmg)
      enc.suppressed = true
      receipts.push('撕开三环残卷【火球术】！爆裂火海吞没【' + enc.name + '】造成 ' + dmg + ' 点巨额烈焰伤害并彻底压制敌势')
    } else if (kind === 'shield_wall') {
      const ald = presentTeam.find(c => c.id === 'aldric')
      if (!ald) fail('奥德里克当前不在场')
      enc.guarded = true
      const bash = 7 + silver + sharp
      if (sharp > 0) next.campBuff = 'none'
      enc.hp = Math.max(0, enc.hp - bash)
      ald.trust = clamp(ald.trust + 2, 0, 100)
      receipts.push('奥德里克重盾顶前护阵！反击盾击造成 ' + bash + ' 伤害，本轮大幅减免全队所受反扑')
    } else if (kind === 'snipe') {
      const kael = presentTeam.find(c => c.id === 'kael')
      if (!kael || kael.ammo <= 0) fail('凯尔不在场或弩矢已耗尽')
      kael.ammo -= 1
      rollRecord = roll2d6(next.playerStats.guile + 2 + (enc.suppressed ? 1 : 0), 8, 'normal', 'guile', '凯尔弩矢×1')
      const wm = enc.weaknessTag === 'silver_bolts' ? 5 : 0
      if (rollRecord.outcome === 'CRITICAL') {
        const dmg = 18 + silver + wm + sharp
        if (sharp > 0) next.campBuff = 'none'
        enc.hp = Math.max(0, enc.hp - dmg)
        receipts.push('凯尔穿眼狙杀暴击！【' + enc.name + '】-' + dmg + ' HP')
      } else if (rollRecord.outcome === 'SUCCESS' || rollRecord.outcome === 'COSTLY') {
        const dmg = 12 + silver + wm + sharp
        if (sharp > 0) next.campBuff = 'none'
        enc.hp = Math.max(0, enc.hp - dmg)
        receipts.push('凯尔冷箭点射命中：【' + enc.name + '】-' + dmg + ' HP')
      } else {
        receipts.push('凯尔冷箭擦肩掠过，未能命中要害')
      }
    } else if (kind === 'anvil_smash') {
      const mira = presentTeam.find(c => c.id === 'mira')
      if (!mira) fail('米拉当前不在场')
      rollRecord = roll2d6(next.playerStats.might + 1, 8, 'normal', 'might')
      const armored = (enc.templateId === 'corrupt_taxmen' || enc.templateId === 'renegade_deserters' || enc.templateId === 'iron_warlord') ? 5 : 0
      if (rollRecord.outcome === 'CRITICAL' || rollRecord.outcome === 'SUCCESS') {
        const dmg = 11 + silver + armored + sharp + (rollRecord.outcome === 'CRITICAL' ? 4 : 0)
        if (sharp > 0) next.campBuff = 'none'
        enc.hp = Math.max(0, enc.hp - dmg)
        enc.suppressed = true
        receipts.push('米拉铁锤震甲重击！【' + enc.name + '】-' + dmg + ' HP 并破除其凶焰压制')
      } else {
        enc.hp = Math.max(0, enc.hp - 5)
        receipts.push('米拉重锤震退半步，仍擦伤【' + enc.name + '】-5 HP')
      }
    } else if (kind === 'shovel_rend') {
      const baron = presentTeam.find(c => c.id === 'baron')
      if (!baron) fail('巴隆当前不在场')
      const dmg = 10 + silver + sharp + Math.floor((next.playerStats.stress || 0) / 15)
      if (sharp > 0) next.campBuff = 'none'
      enc.hp = Math.max(0, enc.hp - dmg)
      receipts.push('巴隆挥舞包铁掘墓铲狠狠劈落！造成 ' + dmg + ' 点破防痛击')
    } else if (kind === 'cantrip') {
      const caster = presentTeam.find(c => (WORLD_DATA.companions.find(d => d.id === c.id)?.maxSpellSlots || 0) > 0)
      if (!caster) fail('当前没有在场施法者')
      const def = WORLD_DATA.companions.find(d => d.id === caster.id)
      const dmg = 6 + Math.floor(next.playerStats.lore / 2) + (enc.weaknessTag === 'spell' ? 3 : 0)
      enc.hp = Math.max(0, enc.hp - dmg)
      receipts.push('【' + (def?.name || caster.id) + '】吟唱 0 环戏法（不耗法术位）：酸火/圣焰射线命中造成 ' + dmg + ' 点稳定伤害')
    } else if (kind === 'spell') {
      const caster = presentTeam.find(c => c.spellSlots > 0)
      if (!caster) fail('当前在场施法者法术位已耗尽')
      caster.spellSlots -= 1
      const def = WORLD_DATA.companions.find(d => d.id === caster.id)
      const dmg = (enc.weaknessTag === 'spell' ? 19 : 14) + Math.floor(next.playerStats.lore / 2)
      enc.hp = Math.max(0, enc.hp - dmg)
      enc.suppressed = true
      receipts.push('【' + (def?.name || caster.id) + '】消耗 1 个 1 环法术位（余 ' + caster.spellSlots + '/' + (def?.maxSpellSlots || 3) + '）施放「曳光圣击」：轰出 ' + dmg + ' 伤害并压制敌方特性')
    } else if (kind === 'spell_heal') {
      const caster = presentTeam.find(c => c.spellSlots > 0)
      if (!caster) fail('当前在场施法者法术位已耗尽')
      caster.spellSlots -= 1
      const def = WORLD_DATA.companions.find(d => d.id === caster.id)
      const heal = 11 + next.playerStats.lore + censerBonus
      next.playerStats.hp = clamp(next.playerStats.hp + heal, 0, next.playerStats.maxHp)
      next.playerStats.stress = clamp(next.playerStats.stress - 8, 0, 100)
      for (const c of presentTeam) {
        c.hp = clamp(c.hp + heal, 0, c.maxHp)
        c.stress = clamp(c.stress - 8, 0, 100)
      }
      enc.guarded = true
      receipts.push('【' + (def?.name || caster.id) + '】消耗 1 个 1 环法术位吟唱「疗伤真言」：全队回复 +' + heal + ' HP、压力 -8 并稳住防线')
    } else if (kind === 'combo_shield_alchemist') {
      const ves = presentTeam.find(c => c.id === 'vespera')
      const ald = presentTeam.find(c => c.id === 'aldric')
      if (!ald || !ves || ves.spellSlots <= 0) fail('需要奥德里克与有法术位的维斯佩拉在场')
      ves.spellSlots -= 1
      const dmg = 16 + next.playerStats.lore + sharp
      if (sharp > 0) next.campBuff = 'none'
      enc.hp = Math.max(0, enc.hp - dmg)
      enc.suppressed = true
      enc.guarded = true
      next.caravan.morale = clamp(next.caravan.morale + 4, 0, 100)
      receipts.push('羁绊合击【盾护淬火】！奥德里克举盾掩护，维斯佩拉引爆炼金圣火轰出 ' + dmg + ' 伤害（压制+护阵+士气 +4）')
    } else if (kind === 'combo_forge_silver') {
      const mira = presentTeam.find(c => c.id === 'mira')
      const kael = presentTeam.find(c => c.id === 'kael')
      if (!mira || !kael || kael.ammo <= 0) fail('需要米拉与有弩矢的凯尔在场')
      kael.ammo -= 1
      const dmg = 18 + next.playerStats.might + silver + sharp
      if (sharp > 0) next.campBuff = 'none'
      enc.hp = Math.max(0, enc.hp - dmg)
      enc.suppressed = true
      receipts.push('羁绊合击【破甲穿心矢】！米拉重锤震碎护甲，凯尔镀银弩矢直贯要害造成 ' + dmg + ' 点穿透伤害并压制敌阵')
    } else if (kind === 'combo_vigil_spade') {
      const sera = presentTeam.find(c => c.id === 'seraphina')
      const baron = presentTeam.find(c => c.id === 'baron')
      if (!sera || !baron) fail('需要瑟拉修女与巴隆同时在场')
      const dmg = 15 + next.playerStats.lore + silver + sharp
      if (sharp > 0) next.campBuff = 'none'
      enc.hp = Math.max(0, enc.hp - dmg)
      next.playerStats.stress = clamp(next.playerStats.stress - 5, 0, 100)
      for (const c of presentTeam) {
        c.hp = clamp(c.hp + 6, 0, c.maxHp)
        c.stress = clamp(c.stress - 5, 0, 100)
      }
      receipts.push('羁绊合击【安魂净葬】！瑟拉钉锤与巴隆铁锹夹击造成 ' + dmg + ' 伤害，在场全员回血 +6、压力 -5')
    } else if (kind === 'retreat') {
      const bonus = (enc.suppressed ? 3 : 0) + (enc.guarded ? 1 : 0)
      rollRecord = roll2d6(next.playerStats.guile + bonus, 8, 'normal', 'guile')
      if (rollRecord.outcome === 'CRITICAL' || rollRecord.outcome === 'SUCCESS' || rollRecord.outcome === 'COSTLY') {
        next.activeEncounter = null
        next.sceneMode = node.hasMarket ? 'town' : 'camp'
        if (rollRecord.outcome === 'COSTLY') {
          next.caravan.rations = Math.max(0, next.caravan.rations - 1)
          receipts.push('成功甩开追兵脱离险境（慌乱中遗落口粮 ×1）')
        } else {
          receipts.push('有序掩护撤离成功，彻底脱离战场')
        }
        pushChronicle(next, { role: 'dice', speaker: '2d6 战术撤退', text: receipts.join('；'), roll: rollRecord })
        next.pendingEvents = [...(next.pendingEvents || []), ...receipts].slice(-6)
        return next
      } else {
        receipts.push('撤退缺口被封死！敌军趁隙扑击')
      }
    } else {
      const ald = presentTeam.find(c => c.id === 'aldric')
      const kael = presentTeam.find(c => c.id === 'kael')
      const arrowUsed = Boolean(kael && kael.ammo > 0)
      if (arrowUsed && kael) kael.ammo -= 1
      const mod = next.playerStats.might + (ald ? 1 : 0) + (arrowUsed ? 1 : 0) + (enc.suppressed ? 1 : 0)
      rollRecord = roll2d6(mod, 8, 'normal', 'might', arrowUsed ? '凯尔弩矢×1' : null)
      if (rollRecord.outcome === 'CRITICAL') {
        const dmg = 16 + silver + sharp + (arrowUsed && enc.weaknessTag === 'silver_bolts' ? 5 : 0)
        if (sharp > 0) next.campBuff = 'none'
        enc.hp = Math.max(0, enc.hp - dmg)
        enc.suppressed = true
        receipts.push('致命合击！重创【' + enc.name + '】-' + dmg + ' HP')
      } else if (rollRecord.outcome === 'SUCCESS') {
        const dmg = 11 + silver + sharp + (arrowUsed && enc.weaknessTag === 'silver_bolts' ? 4 : 0)
        if (sharp > 0) next.campBuff = 'none'
        enc.hp = Math.max(0, enc.hp - dmg)
        receipts.push('稳健斩击与箭雨压制：【' + enc.name + '】-' + dmg + ' HP')
      } else if (rollRecord.outcome === 'COSTLY') {
        const dmg = 7 + Math.floor(silver / 2)
        enc.hp = Math.max(0, enc.hp - dmg)
        receipts.push('互换拼杀：击伤【' + enc.name + '】-' + dmg + ' HP，但自身门户大开')
      } else {
        receipts.push('招架落空！未能伤及【' + enc.name + '】要害')
      }
    }

    if (enc.hp <= 0) {
      const tpl = WORLD_DATA.enemies.find(e => e.id === enc.templateId) || WORLD_DATA.enemies[0]
      const lo = tpl?.lootGold?.[0] ?? 24
      const hi = tpl?.lootGold?.[1] ?? 42
      const goldGain = lo + Math.floor(Math.random() * Math.max(1, hi - lo + 1))
      next.caravan.gold = clamp(next.caravan.gold + goldGain, 0, 99999)
      if (tpl?.lootItem) addItemQty(next, tpl.lootItem, 1)
      const itemDef = WORLD_DATA.items.find(i => i.id === tpl?.lootItem)
      next.killsCount = (next.killsCount || 0) + 1
      next.renownPoints = (next.renownPoints || 0) + (enc.isBoss ? 3 : 1)
      next.caravan.morale = clamp(next.caravan.morale + (enc.isBoss ? 18 : 6), 0, 100)
      receipts.push('击溃【' + enc.name + '】！搜刮第纳尔 +' + goldGain + (itemDef ? '、战利品【' + itemDef.name + ' ×1】' : '') + '，历练点 +' + (enc.isBoss ? 3 : 1))
      if (enc.isBoss) {
        tryUnlockNextRelic(next, receipts)
        if (!next.chapterVictoryClaimed) {
          next.chapterVictoryClaimed = true
          receipts.push('行会功业达成：你已斩断灰月血潮核心威胁，灰轮行会将在无尽沙盒中继续书写传奇！')
        }
      }
      resolveContracts(next, node.id, receipts, enc.isBoss ? enc.templateId : undefined)
      next.activeEncounter = null
      next.sceneMode = node.hasMarket ? 'town' : 'camp'
    } else {
      enc.round += 1
      let baseAtk = enc.suppressed ? Math.max(2, Math.floor(enc.attackPower * 0.45)) : enc.attackPower
      if (enc.guarded) baseAtk = Math.max(1, Math.floor(baseAtk * 0.4))
      const hitSelf = Math.max(1, baseAtk - (presentTeam.some(c => c.id === 'aldric') ? 2 : 0))
      next.playerStats.hp = clamp(next.playerStats.hp - hitSelf, 0, next.playerStats.maxHp)
      next.playerStats.stress = clamp(next.playerStats.stress + (enc.suppressed ? 3 : 7), 0, 100)
      if (presentTeam.length > 0) {
        const target = presentTeam[Math.floor(Math.random() * presentTeam.length)]
        const tDef = WORLD_DATA.companions.find(d => d.id === target.id)
        target.hp = clamp(target.hp - baseAtk, 0, target.maxHp)
        target.stress = clamp(target.stress + (enc.suppressed ? 4 : 8), 0, 100)
        if (!enc.suppressed && !enc.guarded && Math.random() < 0.28 && (target.injuries || []).length < 2) {
          const inj = INJURY_POOL.find(x => !(target.injuries || []).includes(x))
          if (inj) target.injuries = [...(target.injuries || []), inj]
        }
        receipts.push('敌方反扑：你 -' + hitSelf + ' HP，【' + (tDef?.name || target.id) + '】-' + baseAtk + ' HP')
      } else {
        receipts.push('敌方反扑：孤军受创 -' + hitSelf + ' HP')
      }
      enc.suppressed = false
      enc.guarded = false
    }

    for (const c of [...(next.companions || [])]) checkCompanionBreakOrDeath(next, c, receipts)
    if (next.playerStats.hp <= 0) {
      next.screen = 'GAME_OVER'
      next.gameOverReason = '死战于【' + enc.name + '】的围攻之下。'
    }
    pushChronicle(next, { role: rollRecord ? 'dice' : 'rule', speaker: rollRecord ? '2d6 裁判账本' : '程序账本', text: receipts.join('；'), roll: rollRecord || undefined })
    next.pendingEvents = [...(next.pendingEvents || []), ...receipts].slice(-6)
    return next
  } else if (action === 'resolve_dilemma') {
    const d = next.activeDilemma
    if (!d) fail('当前没有待裁决的事件')
    const choiceId = String(payload?.choiceId || '')
    const aldric = (next.companions || []).find(c => c.id === 'aldric' && c.alive && !c.departed)
    const vespera = (next.companions || []).find(c => c.id === 'vespera' && c.alive && !c.departed)
    const kael = (next.companions || []).find(c => c.id === 'kael' && c.alive && !c.departed)

    if (d.id === 'camp_friction_vial') {
      if (choiceId === 'side_vespera') {
        if (vespera) vespera.trust = clamp(vespera.trust + 10, 0, 100)
        if (aldric) { aldric.trust = clamp(aldric.trust - 10, 0, 100); aldric.stress = clamp(aldric.stress + 10, 0, 100) }
        addItemQty(next, 'herb_poultice', 1)
        receipts.push('抉择【默许保留血清】：维斯佩拉信任 +10（赠予安神苦艾膏×1），奥德里克冷着脸退回暗处（信任 -10，压力 +10）')
      } else if (choiceId === 'side_aldric') {
        if (aldric) aldric.trust = clamp(aldric.trust + 10, 0, 100)
        if (vespera) { vespera.trust = clamp(vespera.trust - 12, 0, 100); vespera.stress = clamp(vespera.stress + 12, 0, 100) }
        next.factions.ashen_see = clamp((next.factions.ashen_see ?? 0) + 8, -100, 100)
        receipts.push('抉择【摔碎血清】：奥德里克郑重颔首（信任 +10），维斯佩拉盯着碎玻璃一言不发（信任 -12，压力 +12）')
      } else {
        next.playerStats.stress = clamp(next.playerStats.stress + 4, 0, 100)
        for (const c of aliveTeam) c.stress = clamp(c.stress + 4, 0, 100)
        receipts.push('抉择【强行收缴封存】：暂时压住了营地冲突，但彼此间的裂痕仍在暗火下滋长（全员压力 +4）')
      }
      next.activeDilemma = null
    } else if (d.id === 'checkpoint_contraband') {
      if (choiceId === 'bribe_guard') {
        if (next.caravan.gold >= 28) {
          next.caravan.gold -= 28
          if (aldric) aldric.trust = clamp(aldric.trust - 4, 0, 100)
          receipts.push('税卡贿赂：塞出 28 第纳尔买通铁冠哨兵，违禁灰烬盐安全过关')
        } else {
          const sq = getItemQty(next, 'ashen_salt')
          if (sq > 0) addItemQty(next, 'ashen_salt', -sq)
          next.factions.iron_crown = clamp((next.factions.iron_crown ?? 0) - 12, -100, 100)
          receipts.push('钱袋不足 28 第纳尔！哨兵翻脸扣走全部禁忌灰烬盐（铁冠声望 -12）')
        }
        next.activeDilemma = null
      } else if (choiceId === 'hide_contraband') {
        const perkBonus = (next.unlockedPerks || []).includes('hidden_compartments') ? 2 : 0
        rollRecord = roll2d6(next.playerStats.guile + perkBonus, 9, 'normal', 'guile')
        if (rollRecord.outcome === 'CRITICAL' || rollRecord.outcome === 'SUCCESS') {
          receipts.push('暗格藏匿成功！税务官翻检半天一无所获，挥手放行')
        } else {
          const sq = getItemQty(next, 'ashen_salt')
          if (sq > 0) addItemQty(next, 'ashen_salt', -sq)
          next.factions.iron_crown = clamp((next.factions.iron_crown ?? 0) - 18, -100, 100)
          next.caravan.morale = clamp(next.caravan.morale - 8, 0, 100)
          receipts.push('税卡查获违禁灰烬盐！货物被当场没收，铁冠议会声望 -18')
        }
        next.activeDilemma = null
      } else {
        const tpl = WORLD_DATA.enemies.find(e => e.id === 'corrupt_taxmen') || WORLD_DATA.enemies[0]
        next.factions.iron_crown = clamp((next.factions.iron_crown ?? 0) - 25, -100, 100)
        next.sceneMode = 'crisis'
        next.activeEncounter = {
          templateId: tpl.id, name: tpl.name, subtitle: tpl.subtitle,
          hp: tpl.maxHp, maxHp: tpl.maxHp, attackPower: tpl.attackPower,
          trait: tpl.trait, weaknessTag: tpl.weaknessTag, weaknessHint: tpl.weaknessHint,
          suppressed: false, guarded: false, round: 1, negotiable: Boolean(tpl.negotiable),
        }
        if (!next.discoveredBestiary.includes(tpl.id)) next.discoveredBestiary.push(tpl.id)
        next.activeDilemma = null
        receipts.push('掀翻税卡硬闯！与【贪婪铁冠缉私小队】爆发武装冲突（铁冠声望 -25）')
      }
    } else if (d.id === 'dying_miner') {
      if (choiceId === 'save_miner' && getItemQty(next, 'bandage') > 0) {
        addItemQty(next, 'bandage', -1)
        next.caravan.gold += 45
        next.factions.silver_guild = clamp((next.factions.silver_guild ?? 0) + 10, -100, 100)
        if (aldric) aldric.trust = clamp(aldric.trust + 8, 0, 100)
        receipts.push('救出伤残矿工：消耗绷带×1，对方临别指明藏金暗道（第纳尔 +45，商会 +10，奥德里克信任 +8）')
      } else {
        addItemQty(next, 'iron_scrap', 1)
        next.caravan.gold += 30
        next.caravan.morale = clamp(next.caravan.morale - 8, 0, 100)
        if (aldric) aldric.trust = clamp(aldric.trust - 10, 0, 100)
        for (const c of aliveTeam) c.stress = clamp(c.stress + 6, 0, 100)
        receipts.push('冷酷搜身取财：粗炼铁锭 +1、第纳尔 +30，但沉默与寒意压在每名队员心头（士气 -8，压力 +6）')
      }
      next.activeDilemma = null
    } else if (d.id === 'night_crow_courier') {
      if (choiceId === 'shelter_courier') {
        next.factions.night_crows = clamp((next.factions.night_crows ?? 0) + 15, -100, 100)
        next.factions.iron_crown = clamp((next.factions.iron_crown ?? 0) - 10, -100, 100)
        addItemQty(next, 'ashen_salt', 1)
        if (vespera) vespera.trust = clamp(vespera.trust + 6, 0, 100)
        receipts.push('隐匿夜鸦信使：夜鸦兄弟会 +15，铁冠 -10，获得谢礼禁忌灰烬盐 ×1（维斯佩拉信任 +6）')
      } else {
        next.caravan.gold += 45
        next.factions.iron_crown = clamp((next.factions.iron_crown ?? 0) + 15, -100, 100)
        next.factions.night_crows = clamp((next.factions.night_crows ?? 0) - 18, -100, 100)
        if (vespera) vespera.trust = clamp(vespera.trust - 6, 0, 100)
        receipts.push('交出铅封密匣：第纳尔 +45，铁冠议会 +15，夜鸦兄弟会 -18（维斯佩拉冷笑记账，信任 -6）')
      }
      next.activeDilemma = null
    } else if (d.id === 'plague_cart') {
      if (choiceId === 'share_rations' && next.caravan.rations >= 2) {
        next.caravan.rations -= 2
        next.caravan.morale = clamp(next.caravan.morale + 8, 0, 100)
        if (aldric) aldric.trust = clamp(aldric.trust + 8, 0, 100)
        addItemQty(next, 'ancient_relic', 1)
        receipts.push('分粮相助难民：口粮 -2，士气 +8，奥德里克信任 +8，获赠流民祖传旧银徽 ×1')
      } else {
        for (const c of aliveTeam) c.stress = clamp(c.stress + 6, 0, 100)
        if (aldric) aldric.trust = clamp(aldric.trust - 6, 0, 100)
        receipts.push('强行驱离难民车队：守住了干粮，但身后嘶哑哭声让全队压力 +6')
      }
      next.activeDilemma = null
    } else if (d.id === 'kael_sister_clue') {
      if (choiceId === 'promise_search') {
        if (kael) { kael.trust = clamp(kael.trust + 12, 0, 100); kael.stress = clamp(kael.stress - 6, 0, 100); kael.ammo = clamp(kael.ammo + 2, 0, 10) }
        receipts.push('向凯尔立下同行追查之诺：凯尔信任 +12、压力 -6、箭矢 +2')
      } else {
        if (kael) { kael.trust = clamp(kael.trust - 4, 0, 100); kael.stress = clamp(kael.stress + 8, 0, 100) }
        next.renownPoints = (next.renownPoints || 0) + 1
        receipts.push('强令凯尔压下私人执念：凯尔沉默点头（信任 -4、压力 +8，历练点 +1）')
      }
      next.activeDilemma = null
    } else {
      next.activeDilemma = null
    }
    for (const c of [...(next.companions || [])]) checkCompanionBreakOrDeath(next, c, receipts)
    checkSecretUnlocks(next, receipts)
    pushChronicle(next, { role: rollRecord ? 'dice' : 'rule', speaker: rollRecord ? '2d6 裁判账本' : '程序账本', text: receipts.join('；'), roll: rollRecord || undefined })
    next.pendingEvents = [...(next.pendingEvents || []), ...receipts].slice(-6)
    return next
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
        comp.injuries = (comp.injuries || []).filter(i => i !== '臂部撕裂(-1武力)')
        comp.trust = clamp(comp.trust + 4, 0, 100)
        receipts.push('为【' + (cDef?.name || comp.id) + '】包扎止血亚麻绷带（HP +' + amt + '，信任 +4）')
      } else {
        next.playerStats.hp = clamp(next.playerStats.hp + amt, 0, next.playerStats.maxHp)
        receipts.push('为自己包扎止血亚麻绷带（HP +' + amt + '）')
      }
    } else if (itemId === 'herb_poultice') {
      addItemQty(next, 'herb_poultice', -1)
      const calm = 18 + (triage ? 5 : 0)
      if (comp) {
        comp.stress = clamp(comp.stress - calm, 0, 100)
        comp.injuries = (comp.injuries || []).filter(i => i !== '伤口化脓')
        comp.trust = clamp(comp.trust + 5, 0, 100)
        receipts.push('让【' + (cDef?.name || comp.id) + '】敷上安神苦艾膏（压力 -' + calm + '，清除化脓，信任 +5）')
      } else {
        next.playerStats.stress = clamp(next.playerStats.stress - calm, 0, 100)
        receipts.push('服下安神苦艾膏（压力 -' + calm + '）')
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
      receipts.push('点燃灰烬祈祷熏香：【' + (tcDef?.name || targetCaster.id) + '】恢复 1 个法术位（' + targetCaster.spellSlots + '/' + (tcDef?.maxSpellSlots || 3) + '）')
    } else if (itemId === 'silver_bolts') {
      const kael = aliveTeam.find(c => c.id === 'kael')
      if (!kael) fail('凯尔不在队伍中')
      addItemQty(next, 'silver_bolts', -1)
      kael.ammo = clamp(kael.ammo + 4, 0, 10)
      receipts.push('向凯尔补充镀银弩矢（箭矢 +4 → ' + kael.ammo + '/10）')
    } else if (itemId === 'repair_kit') {
      if (next.caravan.hull >= next.caravan.maxHull) fail('车体耐久已满')
      addItemQty(next, 'repair_kit', -1)
      next.caravan.hull = clamp(next.caravan.hull + 20, 0, next.caravan.maxHull)
      receipts.push('动用修补包加固轮轴与木板（车体耐久 +20 → ' + next.caravan.hull + '/' + next.caravan.maxHull + '）')
    }
  } else if (action === 'buy_supply') {
    if (!node.hasMarket) fail('仅在集镇或黑市才可采购物资')
    const kind = String(payload?.kind || '')
    if (kind === 'rations') {
      if (next.caravan.gold < 18) fail('第纳尔不足 18G')
      next.caravan.gold -= 18
      next.caravan.rations = clamp(next.caravan.rations + 4, 0, 999)
      receipts.push('集镇采买：口粮 ×4（-18 第纳尔）')
    } else if (kind === 'fuel') {
      if (next.caravan.gold < 16) fail('第纳尔不足 16G')
      next.caravan.gold -= 16
      next.caravan.fuel = clamp(next.caravan.fuel + 3, 0, 999)
      receipts.push('集镇采买：灯油与干草料 ×3（-16 第纳尔）')
    } else {
      const item = WORLD_DATA.items.find(i => i.id === kind)
      if (!item) fail('未知物品')
      const price = getBuyPrice(next, kind)
      if (next.caravan.gold < price) fail('第纳尔不足 ' + price + 'G')
      next.caravan.gold -= price
      addItemQty(next, kind, 1)
      receipts.push('集镇采买：【' + item.name + '】×1（-' + price + ' 第纳尔）')
    }
  } else if (action === 'sell_item') {
    if (!node.hasMarket) fail('仅在集镇或黑市才可出售货物')
    const itemId = String(payload?.itemId || '')
    if (getItemQty(next, itemId) <= 0) fail('库存为空')
    const price = getSellPrice(next, itemId)
    addItemQty(next, itemId, -1)
    next.caravan.gold = clamp(next.caravan.gold + price, 0, 99999)
    const item = WORLD_DATA.items.find(i => i.id === itemId)
    receipts.push('黑市出手：【' + (item?.name || itemId) + '】×1（+' + price + ' 第纳尔）')
  } else if (action === 'refresh_rumors') {
    if (!node.hasMarket) fail('仅在集镇/黑市酒馆才可打听风声')
    if ((next.lastMarketRefreshDay || 0) >= next.day) fail('今日已打探过酒馆风声')
    if (next.caravan.gold < 10) fail('打探风声需要 10 第纳尔买酒')
    next.caravan.gold -= 10
    next.lastMarketRefreshDay = next.day
    receipts.push('酒馆买酒打探风声（-10 第纳尔，推进 2 小时）')
    advanceHours(next, 2, receipts)
    const r = Math.random()
    if (r < 0.45) {
      next.renownPoints = (next.renownPoints || 0) + 1
      receipts.push('从醉酒商贩套出一条商路暗道：历练点 +1')
    } else if (r < 0.8) {
      addItemQty(next, 'torch', 2)
      receipts.push('顺手低价收了两把松脂火把（火把 +2）')
    } else {
      next.factions.night_crows = clamp((next.factions.night_crows ?? 0) + 6, -100, 100)
      receipts.push('替夜鸦眼线传了一句口信：夜鸦兄弟会声望 +6')
    }
  } else if (action === 'upgrade_facility') {
    const fac = String(payload?.facility || '')
    if (fac === 'wagonsLevel') {
      if (next.caravan.wagonsLevel >= 3 || next.caravan.gold < 75) fail('第纳尔不足或已满级')
      next.caravan.gold -= 75
      next.caravan.wagonsLevel += 1
      next.caravan.maxHull += 20
      next.caravan.hull += 20
      receipts.push('大篷车升级至 Lv.' + next.caravan.wagonsLevel + '（车体上限 +20）')
    } else if (fac === 'forgeLevel') {
      if (next.caravan.forgeLevel >= 2 || next.caravan.gold < 60 || getItemQty(next, 'iron_scrap') < 1) fail('需要 60G 与 粗炼铁锭×1')
      next.caravan.gold -= 60
      addItemQty(next, 'iron_scrap', -1)
      next.caravan.forgeLevel += 1
      receipts.push('随车铁匠炉升级至 Lv.2（每日修车效率提高）')
    } else if (fac === 'infirmaryLevel') {
      if (next.caravan.infirmaryLevel >= 2 || next.caravan.gold < 60) fail('需要 60G')
      next.caravan.gold -= 60
      next.caravan.infirmaryLevel += 1
      receipts.push('医疗篷车升级至 Lv.2（休整伤势恢复加速）')
    }
  } else if (action === 'accept_contract') {
    const ct = (next.contracts || []).find(c => c.id === payload?.contractId && c.status === 'available')
    if (!ct) fail('委托不可接取')
    if (ct.minChapter && next.chapter < ct.minChapter) fail('需世界推进至第 ' + ct.minChapter + ' 幕解锁')
    ct.status = 'active'
    receipts.push('接取委托：【' + ct.title + '】（限时第 ' + ct.deadlineDay + ' 天前完成）')
    if (ct.moralTag === 'dirty') {
      const aldric = aliveTeam.find(c => c.id === 'aldric')
      if (aldric) {
        aldric.trust = clamp(aldric.trust - 6, 0, 100)
        aldric.stress = clamp(aldric.stress + 6, 0, 100)
        receipts.push('奥德里克冷冷瞥了一眼暗单密函（信任 -6）')
      }
    }
  } else if (action === 'toggle_relic') {
    if (next.sceneMode === 'crisis' || next.activeDilemma) fail('危机或抉择中无法调整遗物匣')
    const rid = String(payload?.relicId || '')
    if (!(next.unlockedRelics || []).includes(rid)) fail('尚未发掘该遗物')
    const relicDef = (WORLD_DATA.relics || []).find(r => r.id === rid)
    if ((next.equippedRelics || []).includes(rid)) {
      next.equippedRelics = next.equippedRelics.filter(x => x !== rid)
      receipts.push('遗物匣调整：已卸下【' + (relicDef?.name || rid) + '】')
    } else {
      next.equippedRelics = (next.equippedRelics || []).length >= 2 ? [next.equippedRelics[1], rid] : [...(next.equippedRelics || []), rid]
      receipts.push('遗物匣镶嵌：【' + (relicDef?.name || rid) + '】已激活（' + (relicDef?.effectSummary || '') + '）')
    }
  } else if (action === 'unlock_perk') {
    const perk = WORLD_DATA.perks.find(p => p.id === payload?.perkId)
    if (!perk || (next.unlockedPerks || []).includes(perk.id) || (next.renownPoints || 0) < perk.cost) fail('历练点不足或已解锁')
    next.renownPoints -= perk.cost
    next.unlockedPerks.push(perk.id)
    receipts.push('解锁行会专精【' + perk.name + '】：' + perk.desc)
  } else if (action === 'recruit') {
    if (!node.hasMarket) fail('仅在集镇或黑市可招募新同伴')
    if (aliveTeam.length >= 4) fail('随行编制已达 4 人上限')
    const cid = String(payload?.companionId || '')
    const comp = (next.companions || []).find(c => c.id === cid || WORLD_DATA.companions.find(d => d.id === c.id)?.name === payload?.companionName)
    if (!comp || comp.recruited || !comp.alive) fail('不可招募该人物')
    const def = WORLD_DATA.companions.find(d => d.id === comp.id)
    const cost = def?.recruitCost || 60
    if (next.caravan.gold < cost) fail('第纳尔不足 ' + cost + 'G')
    next.caravan.gold -= cost
    comp.recruited = true
    comp.assignment = 'escort'
    receipts.push('酒馆招募新同伴：【' + (def?.name || comp.id) + '（' + (def?.title || '') + '）】签约入队（-' + cost + ' 第纳尔，日薪 ' + (def?.dailyWage || 9) + 'G）')
  } else if (action === 'send_companion_raven') {
    const cid = String(payload?.companionId || '')
    const text = String(payload?.text || '').trim()
    if (!text) fail('信笺内容不能为空')
    const comp = aliveTeam.find(c => c.id === cid)
    if (!comp) fail('未找到可用同伴')
    const def = WORLD_DATA.companions.find(d => d.id === comp.id)
    const isBusy = comp.assignment === 'forage' || next.sceneMode === 'crisis' || comp.hp < 12
    const msg = {
      id: 'raven_' + Date.now(),
      companionId: comp.id,
      companionName: def?.name || comp.id,
      sentAt: '第' + next.day + '天 ' + String(next.hour).padStart(2, '0') + ':00',
      text,
      status: isBusy ? 'held_busy' : 'delivered',
      reply: isBusy ? '' : '“信已收到。我正在按你吩咐行事——' + text.slice(0, 12) + '，回头见。”',
    }
    next.ravens = [msg, ...(next.ravens || [])].slice(0, 15)
    receipts.push(isBusy
      ? '渡鸦扣押（0 Token）：【' + (def?.name || comp.id) + '】当前外出探险或状态受阻，信笺暂存未读，待其安全归位后放行。'
      : '渡鸦送达：【' + (def?.name || comp.id) + '】已收到传讯并回信。')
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
    pushChronicle(next, { role: 'rule', speaker: '程序账本', text: receipts.join(' · ') })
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
    let computedTier = c.secretTier || 0
    const secrets = (def.secrets || []).map(s => {
      const unlocked = (s.tier <= computedTier) || ((state.day || 1) >= s.minDay && (c.trust || 0) >= s.minTrust && s.tier <= computedTier + 1)
      if (unlocked && s.tier > computedTier) computedTier = s.tier
      return {
        tier: s.tier,
        minDay: s.minDay,
        minTrust: s.minTrust,
        unlocked: s.tier <= computedTier,
        title: s.tier <= computedTier ? s.title : '封缄往事',
        text: s.tier <= computedTier ? s.text : '需第 ' + s.minDay + ' 天且信任 ≥ ' + s.minTrust + ' 后揭晓',
      }
    })
    return {
      ...c,
      secretTier: computedTier,
      name: def.name,
      title: def.title,
      role: def.role,
      idealTag: def.idealTag || 'order',
      factionTag: def.factionTag,
      dailyWage: def.dailyWage,
      maxSpellSlots: def.maxSpellSlots,
      maxAmmo: def.maxAmmo,
      recruitCost: def.recruitCost,
      personaPrompt: def.personaPrompt,
      portraitFile: def.portraitFile,
      present,
      assignmentLabel: ASSIGN_TO_LABEL[c.assignment] || '随行',
      actionLabel: !c.alive ? '已阵亡' : c.departed ? '已离队' : !c.recruited ? '酒馆待招募' : (ASSIGN_TO_ACTION[c.assignment] || '随行护卫'),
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
    absentCompanions: companions.filter(c => c.recruited && c.alive && !c.departed && !c.present),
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

  async function syncMirroredState(gameId, stateObj) {
    const cleanId = normalizeGameId(gameId)
    if (!cleanId || !stateObj) return
    const proj = buildPublicProjection(stateObj)
    if (typeof tavern.saveGameData === 'function') {
      try {
        const oldGd = typeof tavern.readGameData === 'function' ? await tavern.readGameData({ gameId: cleanId }).catch(() => ({})) : {}
        await tavern.saveGameData({ gameId: cleanId, data: { ...(oldGd || {}), ashenState: toCleanJson(stateObj) } })
      } catch {}
    }
    if (typeof tavern.publishState === 'function') {
      try { await tavern.publishState({ gameId: cleanId, name: 'caravan', data: proj }) } catch {}
    }
  }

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
                slot.rejectionText = '规则铁律拦截：' + String(args?.reason || '越权指令在现实约束前落空（压力 +6）')
                return { verdict: 'REJECTED_GODMODE', reason: args?.reason }
              }
              if (verdict === 'NEGOTIATE_TRUCE') {
                const offer = clamp(args?.offeredGold || 0, 0, 200)
                if (offer > 0 && st.caravan.gold < offer) {
                  st.playerStats.stress = clamp(st.playerStats.stress + 6, 0, 100)
                  slot.rejectionText = '规则铁律拦截：第纳尔不足以兑现 ' + offer + 'G 贿金！'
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
                const roll = roll2d6(mod, dc, 'normal', statKey)
                const ok = roll.outcome === 'CRITICAL' || roll.outcome === 'SUCCESS' || (roll.outcome === 'COSTLY' && offer > 0)
                if (ok) {
                  if (offer > 0) st.caravan.gold -= offer
                  st.activeEncounter = null
                  st.sceneMode = findNode(st.nodeId).hasMarket ? 'town' : 'camp'
                }
                slot.diceRecord = roll
                slot.diceReceipt = '【议和检定】' + (args?.reason || '交涉停火') + ' → ' + (ok ? '停火成立' : '谈判破裂')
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
                const roll = roll2d6(mod, dc, 'normal', statKey, consumedName)
                if (roll.outcome === 'FAILURE') {
                  st.playerStats.hp = clamp(st.playerStats.hp - 4, 1, st.playerStats.maxHp)
                  st.playerStats.stress = clamp(st.playerStats.stress + 5, 0, 100)
                }
                slot.diceRecord = roll
                slot.diceReceipt = '即兴裁定（' + String(args?.reason || '行动检定') + '）'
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
                    properties: { label: { type: 'string' }, intentText: { type: 'string' } },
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
              const rList = []
              checkSecretUnlocks(st, rList)
              if (rList.length) slot.extraReceipts.push(...rList)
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
        async create({ gameId, input }) {
          const st = createInitialGameState(input)
          await syncMirroredState(gameId, st)
          return toCleanJson({
            state: st,
            events: [{ type: 'game-created', at: Date.now() }],
          })
        },
        async advance({ gameId, state, input, signal, agent }) {
          const payload = input && typeof input === 'object' ? input : {}
          const kind = String(payload.kind || payload.type || 'ui-action')

          if (kind === 'start-origin') {
            const fresh = createFromOrigin(payload.originId, payload.playerName, payload.bonusStat)
            fresh.step = (state?.step || 0) + 1
            await syncMirroredState(gameId, fresh)
            return toCleanJson({ state: fresh, events: [{ type: 'origin-started', originId: fresh.originId }] })
          }

          if (kind === 'restart-origin') {
            const reset = createInitialGameState({ forceOriginScreen: true })
            reset.step = (state?.step || 0) + 1
            await syncMirroredState(gameId, reset)
            return toCleanJson({ state: reset, events: [{ type: 'origin-reset' }] })
          }

          if (kind === 'ui-action') {
            const next = applyUiAction(state, payload.action, payload.payload || {})
            await syncMirroredState(gameId, next)
            return toCleanJson({ state: next, events: [{ type: 'ui-action', action: payload.action }] })
          }

          if (kind === 'chat') {
            const text = String(payload.text || '').trim()
            if (!text) return toCleanJson({ state, events: [] })
            const next = toCleanJson(state)
            next.step = (state.step || 0) + 1

            const slot = { state: next, speeches: [], diceReceipt: '', diceRecord: null, rejectionText: '', extraReceipts: [], choices: [] }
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

            pushChronicle(next, { role: 'player', speaker: next.playerName, text })
            if (slot.rejectionText) {
              pushChronicle(next, { role: 'rejection', speaker: '铁律拦截', text: slot.rejectionText })
            }
            if (slot.diceReceipt) {
              pushChronicle(next, { role: 'dice', speaker: '2d6 裁判账本', text: slot.diceReceipt, roll: slot.diceRecord || undefined })
            }
            if (llmText) {
              pushChronicle(next, { role: 'narrator', speaker: '走廊纪事', text: llmText })
            } else if (!slot.speeches.length) {
              pushChronicle(next, { role: 'narrator', speaker: '走廊纪事', text: '风声掠过车篷帆布，在场众人交换了一个沉静的眼神，等待你接下来的号令。' })
            }
            for (let i = 0; i < slot.speeches.length; i++) {
              const sp = slot.speeches[i]
              pushChronicle(next, {
                role: 'companion',
                companionId: sp.companionId,
                speaker: sp.speaker,
                tone: sp.tone,
                text: sp.text,
              })
            }
            if (slot.extraReceipts.length) {
              pushChronicle(next, { role: 'rule', speaker: '程序账本', text: slot.extraReceipts.join(' · ') })
            }
            next.pendingEvents = []
            if (slot.choices.length) next.suggestedChoices = slot.choices
            await syncMirroredState(gameId, next)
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

  async function buildStatusFallbackSnapshot(rawGameId) {
    const cleanId = normalizeGameId(rawGameId)
    if (!cleanId) {
      return buildPublicProjection(createInitialGameState(null))
    }
    const gameSt = typeof tavern.getGameState === 'function'
      ? await tavern.getGameState({ gameId: cleanId }).catch(() => null)
      : null
    if (gameSt?.state?.caravan) {
      return buildPublicProjection(gameSt.state)
    }
    const head = typeof tavern.getTurnState === 'function'
      ? await tavern.getTurnState({ gameId: cleanId }).catch(() => null)
      : null
    const turnObj = head?.turn != null && typeof tavern.getTurn === 'function'
      ? await tavern.getTurn({ gameId: cleanId, turn: head.turn }).catch(() => null)
      : null
    const gd = typeof tavern.readGameData === 'function'
      ? await tavern.readGameData({ gameId: cleanId }).catch(() => null)
      : null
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
    tavern.handle('${DSH_PLUGIN_NAME}/caravan:state', async (req) => {
      return await buildStatusFallbackSnapshot(req?.gameId)
    })
    tavern.handle('${DSH_PLUGIN_NAME}/caravan:action', async (req) => {
      const cleanId = normalizeGameId(req?.gameId)
      if (!cleanId) return buildPublicProjection(createInitialGameState(null))
      const action = req?.action
      const payload = req?.payload || {}
      if (typeof tavern.advanceGame === 'function') {
        try {
          const res = await tavern.advanceGame({
            gameId: cleanId,
            input: { kind: 'ui-action', action, payload },
          })
          if (res?.state) return buildPublicProjection(res.state)
        } catch {}
      }
      const gd = typeof tavern.readGameData === 'function' ? await tavern.readGameData({ gameId: cleanId }).catch(() => ({})) : {}
      const cur = gd?.ashenState || createInitialGameState(null)
      const next = applyUiAction(cur, action, payload)
      await syncMirroredState(cleanId, next)
      return buildPublicProjection(next)
    })
  }
}
`;
}
