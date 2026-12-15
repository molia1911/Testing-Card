import {
  ActiveDilemma,
  AssignmentType,
  BondSynergyDefinition,
  ChronicleEntry,
  Companion,
  DiceRollRecord,
  FactionId,
  GameState,
  OriginPreset,
  PerkId,
  RelicId,
  SkirmishActionType,
  StatKey,
  SuggestedChoice,
  WeatherType,
} from './types';
import {
  BOND_SYNERGIES,
  createInitialCompanions,
  createInitialContracts,
  createInitialInventory,
  ENEMY_TEMPLATES,
  ORIGIN_PRESETS,
  PERK_CATALOG,
  RELIC_CATALOG,
  WORLD_NODES,
} from './world';

const WEATHERS: WeatherType[] = ['冷雾', '细雨', '寒风', '阴霾'];

const QUIRK_POOL = [
  '惊弓之鸟（夜战易受惊）',
  '偏执多疑（质疑战利品分配）',
  '嗜血焦躁（倾向强攻）',
  '失眠麻木（休息回血减半）',
];

const INJURY_POOL = ['臂部撕裂(-1武力)', '骨裂滞行', '伤口化脓', '震荡耳鸣'];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getNode(nodeId: string) {
  return WORLD_NODES.find((n) => n.id === nodeId) || WORLD_NODES[0];
}

export function getTravelHours(fromId: string, toId: string): number {
  if (fromId === toId) return 0;
  const a = getNode(fromId);
  const b = getNode(toId);
  const dist = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1]);
  return Math.max(2, Math.round(dist / 12));
}

export function getAliveCompanions(state: GameState): Companion[] {
  return state.companions.filter((c) => c.recruited && c.alive && !c.departed);
}

export function getRecruitableCompanions(state: GameState): Companion[] {
  return state.companions.filter((c) => !c.recruited && c.alive && !c.departed);
}

export function getPresentCompanions(state: GameState): Companion[] {
  const alive = getAliveCompanions(state);
  if (state.sceneMode === 'camp') {
    return alive.filter((c) => c.assignment !== 'forage');
  }
  return alive.filter((c) => c.assignment === 'escort');
}

export function getAbsentCompanions(state: GameState): Companion[] {
  const presentIds = new Set(getPresentCompanions(state).map((c) => c.id));
  return getAliveCompanions(state).filter((c) => !presentIds.has(c.id));
}

export function getActiveBondSynergies(
  state: GameState,
  scope: 'combat' | 'camp' = 'combat'
): BondSynergyDefinition[] {
  const pool =
    scope === 'camp'
      ? getAliveCompanions(state).filter((c) => c.assignment !== 'forage')
      : getPresentCompanions(state);
  const byId = new Map(pool.map((c) => [c.id, c]));
  return BOND_SYNERGIES.filter((syn) => {
    const a = byId.get(syn.companionIds[0]);
    const b = byId.get(syn.companionIds[1]);
    return Boolean(a && b && a.trust >= syn.minTrust && b.trust >= syn.minTrust);
  });
}

function tryUnlockNextRelic(state: GameState, receipts: string[]) {
  const unowned = RELIC_CATALOG.filter((r) => !state.unlockedRelics.includes(r.id));
  if (unowned.length === 0) return;
  const relic = unowned[0];
  state.unlockedRelics = [...state.unlockedRelics, relic.id];
  if (state.equippedRelics.length < 2) {
    state.equippedRelics = [...state.equippedRelics, relic.id];
    receipts.push(`发掘车厢遗物【${relic.name}】并已自动镶嵌至主帅车匣！`);
  } else {
    receipts.push(`发掘车厢遗物【${relic.name}】（可在车队遗物匣中替换镶嵌）`);
  }
}

export function getItemSellPrice(state: GameState, itemId: string): number {
  const item = state.inventory.find((i) => i.id === itemId);
  if (!item) return 0;
  const node = getNode(state.nodeId);
  const mult = node.marketMultiplier?.[itemId] ?? 1;
  const guildRep = state.factions.silver_guild ?? 0;
  const repBonus = guildRep >= 25 ? 1.1 : guildRep <= -20 ? 0.85 : 1;
  const lanternBonus = state.equippedRelics.includes('nightcrow_lantern') ? 1.12 : 1;
  return Math.max(4, Math.round(item.price * mult * repBonus * lanternBonus));
}

export function getItemBuyPrice(state: GameState, itemId: string, basePrice: number): number {
  const node = getNode(state.nodeId);
  const mult = node.marketMultiplier?.[itemId] ?? 1;
  const guildRep = state.factions.silver_guild ?? 0;
  const repMult = guildRep >= 25 ? 0.9 : guildRep <= -20 ? 1.15 : 1;
  return Math.max(
    5,
    Math.round(basePrice * (itemId === 'fire_oil' && node.id === 'mist_ferry' ? 0.75 : mult) * repMult)
  );
}

function pushChronicle(
  state: GameState,
  entry: Omit<ChronicleEntry, 'id' | 'day' | 'hour'>
): ChronicleEntry {
  const full: ChronicleEntry = {
    id: uid('log'),
    day: state.day,
    hour: state.hour,
    ...entry,
  };
  state.chronicle = [...state.chronicle.slice(-75), full];
  return full;
}

function checkSecretUnlocks(state: GameState, receipts: string[]) {
  for (const c of getAliveCompanions(state)) {
    for (const sec of c.secrets) {
      if (sec.tier === c.secretTier + 1 && state.day >= sec.minDay && c.trust >= sec.minTrust) {
        c.secretTier = sec.tier;
        receipts.push(`揭露了【${c.name}】第 ${sec.tier} 阶秘密：「${sec.title}」`);
      }
    }
  }
}

function checkCompanionBreakOrDeath(state: GameState, c: Companion, receipts: string[]) {
  if (!c.recruited || !c.alive || c.departed) return;
  if (c.hp <= 0) {
    c.hp = 0;
    c.alive = false;
    c.deathNote = `第 ${state.day} 天在${getNode(state.nodeId).name}阵亡`;
    receipts.push(`永久失去：【${c.name}】伤重不治，倒在了冰冷的泥泞里（全员压力 +18）`);
    state.caravan.morale = clamp(state.caravan.morale - 18, 0, 100);
    state.playerStats.stress = clamp(state.playerStats.stress + 15, 0, 100);
    for (const other of getAliveCompanions(state)) {
      other.stress = clamp(other.stress + 18, 0, 100);
    }
    return;
  }
  if (c.stress >= 100) {
    c.stress = 68;
    const available = QUIRK_POOL.filter((q) => !c.quirks.includes(q));
    if (available.length > 0) {
      const quirk = available[Math.floor(Math.random() * available.length)];
      c.quirks = [...c.quirks, quirk];
      receipts.push(`精神崩溃：【${c.name}】压力爆表，留下永久怪癖「${quirk}」`);
    } else {
      c.trust = clamp(c.trust - 15, 0, 100);
      receipts.push(`精神崩溃：【${c.name}】情绪彻底失控，对队伍信任大幅下跌`);
    }
  }
  if (c.trust <= 8) {
    c.departed = true;
    c.deathNote = `第 ${state.day} 天因彻底决裂脱离大篷车`;
    receipts.push(`永久离队：【${c.name}】收拾行囊在暗夜里绝决而去，不再回头`);
    state.caravan.morale = clamp(state.caravan.morale - 10, 0, 100);
  }
}

function recordBestiary(state: GameState, templateId: string) {
  if (!state.discoveredBestiary.includes(templateId)) {
    state.discoveredBestiary = [...state.discoveredBestiary, templateId];
  }
}

function roll2d6(
  modifier: number,
  dc: number,
  statKey: StatKey,
  consumedItemName?: string | null,
  advantageState: 'advantage' | 'disadvantage' | 'normal' = 'normal'
): DiceRollRecord {
  const r1 = Math.floor(Math.random() * 6) + 1;
  const r2 = Math.floor(Math.random() * 6) + 1;
  let d1 = r1;
  let d2 = r2;
  let droppedDie: number | undefined;

  if (advantageState !== 'normal') {
    const r3 = Math.floor(Math.random() * 6) + 1;
    const sorted = [r1, r2, r3].sort((a, b) => a - b);
    if (advantageState === 'advantage') {
      droppedDie = sorted[0];
      d1 = sorted[1];
      d2 = sorted[2];
    } else {
      droppedDie = sorted[2];
      d1 = sorted[0];
      d2 = sorted[1];
    }
  }

  const total = d1 + d2 + modifier;
  let outcome: DiceRollRecord['outcome'] = 'FAILURE';
  if (d1 + d2 === 12 || total >= dc + 3) {
    outcome = 'CRITICAL';
  } else if (total >= dc) {
    outcome = 'SUCCESS';
  } else if (total >= dc - 2) {
    outcome = 'COSTLY';
  }
  const labels: Record<StatKey, string> = { might: '武力', guile: '机巧', lore: '学识' };
  return {
    statKey,
    statLabel: labels[statKey],
    dice: [d1, d2],
    droppedDie,
    advantageState,
    modifier,
    total,
    dc,
    outcome,
    consumedItemName: consumedItemName ?? null,
  };
}

function maybeTriggerCampDilemma(state: GameState): ActiveDilemma | null {
  if (state.activeDilemma || state.activeEncounter) return null;
  const alive = getAliveCompanions(state);
  const aldric = alive.find((c) => c.id === 'aldric');
  const vespera = alive.find((c) => c.id === 'vespera');

  if (
    !state.triggeredDilemmas.includes('camp_friction_vial') &&
    aldric &&
    vespera &&
    state.day >= 2
  ) {
    return {
      id: 'camp_friction_vial',
      title: '篝火仲裁 · 禁忌灰烬血清',
      tag: '群像道德冲突',
      prompt:
        '半夜铁盆火苗微弱，奥德里克死死按住维斯佩拉的药箱——他在里面翻出了教会严禁的黑褐色魔物血清，后者冷笑称这东西救过伤兵的命。两人目光同时投向你。',
      choices: [
        {
          id: 'side_vespera',
          label: '默许保留：“活下去比圣座戒律值钱。”',
          consequenceHint: '维斯佩拉信任 +10 · 奥德里克信任 -10、压力 +10 · 获赠安神膏×1',
        },
        {
          id: 'side_aldric',
          label: '当场摔碎药瓶：“行会不留邪物。”',
          consequenceHint: '奥德里克信任 +10 · 维斯佩拉信任 -12、压力 +12 · 灰袍圣座 +8',
        },
        {
          id: 'compromise',
          label: '交由我封存保管，立下严令不得擅用',
          consequenceHint: '双方信任小幅波动，压住当前内讧（全员压力 +4）',
        },
      ],
    };
  }
  return null;
}

function generateAutonomousCampDrift(state: GameState, receipts: string[]) {
  const alive = getAliveCompanions(state);
  if (alive.length < 2) return;

  const aldric = alive.find((c) => c.id === 'aldric');
  const vespera = alive.find((c) => c.id === 'vespera');
  const kael = alive.find((c) => c.id === 'kael');
  const mira = alive.find((c) => c.id === 'mira');

  let driftText = '';
  if (aldric && vespera && Math.random() < 0.45) {
    aldric.stress = clamp(aldric.stress + 4, 0, 100);
    vespera.stress = clamp(vespera.stress + 3, 0, 100);
    driftText = `营地暗流：入夜时奥德里克发现维斯佩拉在私下清点未知来源的灰瓶，两人压低声音激烈争执了几句，谁也没能说服谁。`;
  } else if (kael && mira) {
    mira.trust = clamp(mira.trust + 3, 0, 100);
    kael.ammo = clamp(kael.ammo + 1, 0, kael.maxAmmo);
    driftText = `营地微光：米拉趁着铁盆余烬未熄，顺手替凯尔打磨了一支新箭簇；游侠难得道了声谢（箭矢 +1）。`;
  } else {
    const pair = alive.slice(0, 2);
    pair[0].stress = clamp(pair[0].stress - 4, 0, 100);
    driftText = `营地夜话：${pair[0].name}与${pair[1].name}轮流守在篝火旁分食干粮，紧张的神经略微松弛了些。`;
  }

  pushChronicle(state, { kind: 'camp_drift', text: driftText });
  receipts.push(driftText);
}

function processDailyRollover(state: GameState, receipts: string[]) {
  state.day += 1;
  state.weather = WEATHERS[Math.floor(Math.random() * WEATHERS.length)];
  state.worldTension = clamp(state.worldTension + 8, 0, 100);

  if (state.worldTension >= 40 && state.chapter === 1) {
    state.chapter = 2;
    state.chapterTitle = '第二幕 · 税卡封锁与矿潮低语';
    receipts.push('世界局势推进至【第二幕 · 税卡封锁与矿潮低语】：沿途盘查收紧，委托悬赏暗流涌动。');
  } else if (state.worldTension >= 75 && state.chapter === 2) {
    state.chapter = 3;
    state.chapterTitle = '第三幕 · 灰月血潮压境';
    receipts.push(
      '世界局势推进至【第三幕 · 灰月血潮压境】：魔物巢穴躁动，舆图密约板已解锁高赏金「终局讨伐」委托！'
    );
  }

  const alive = getAliveCompanions(state);
  const rationNeed = alive.length + 1;
  const wageNeed = alive.reduce((sum, c) => sum + c.dailyWage, 0);

  if (state.caravan.rations >= rationNeed) {
    state.caravan.rations -= rationNeed;
    receipts.push(`跨入第 ${state.day} 天（${state.weather}）：消耗口粮 ×${rationNeed}`);
  } else {
    const deficit = rationNeed - state.caravan.rations;
    state.caravan.rations = 0;
    state.playerStats.hp = clamp(state.playerStats.hp - deficit * 2, 0, state.playerStats.maxHp);
    state.playerStats.stress = clamp(state.playerStats.stress + 12, 0, 100);
    state.caravan.morale = clamp(state.caravan.morale - 14, 0, 100);
    for (const c of alive) {
      c.hp = clamp(c.hp - 3, 0, c.maxHp);
      c.stress = clamp(c.stress + 12, 0, 100);
    }
    receipts.push(`断粮危机！口粮缺口 ${deficit} 份，全员饥寒交迫（HP 下降，压力 +12，士气 -14）`);
  }

  if (state.caravan.gold >= wageNeed) {
    state.caravan.gold -= wageNeed;
    receipts.push(`结算今日同伴分红薪水 -${wageNeed} 第纳尔`);
  } else {
    state.caravan.morale = clamp(state.caravan.morale - 12, 0, 100);
    for (const c of alive) {
      c.trust = clamp(c.trust - 7, 0, 100);
      c.stress = clamp(c.stress + 8, 0, 100);
    }
    receipts.push(`欠薪警告！钱袋不足以支付 ${wageNeed} 第纳尔，全员信任度 -7，士气 -12`);
  }

  const hasAnvilCore = state.equippedRelics.includes('dwarf_anvil_core');
  const hasSaintCenser = state.equippedRelics.includes('saint_censer');

  for (const c of alive) {
    c.spellSlots = c.maxSpellSlots;
    if (c.injuries.includes('伤口化脓')) {
      c.hp = clamp(c.hp - 3, 0, c.maxHp);
    }
    if (hasSaintCenser) {
      c.stress = clamp(c.stress - 5, 0, 100);
    }
    if (c.assignment === 'rest') {
      const heal = 6 + state.caravan.infirmaryLevel * 3;
      c.hp = clamp(c.hp + heal, 0, c.maxHp);
      c.stress = clamp(c.stress - 10, 0, 100);
    } else if (c.assignment === 'forge') {
      const fix = 6 + state.caravan.forgeLevel * 4 + (hasAnvilCore ? 4 : 0);
      state.caravan.hull = clamp(state.caravan.hull + fix, 0, state.caravan.maxHull);
    } else if (c.assignment === 'forage') {
      const gainedRations = Math.random() < 0.7 ? 2 : 1;
      state.caravan.rations += gainedRations;
      receipts.push(`${c.name}外出侦察搜刮归来：带回口粮 ×${gainedRations}`);
    }
  }

  if (state.sceneMode === 'camp') {
    state.playerStats.hp = clamp(state.playerStats.hp + 4, 0, state.playerStats.maxHp);
    state.playerStats.stress = clamp(
      state.playerStats.stress - (6 + (hasSaintCenser ? 5 : 0)),
      0,
      100
    );
  } else if (hasSaintCenser) {
    state.playerStats.stress = clamp(state.playerStats.stress - 5, 0, 100);
  }
  if (hasSaintCenser) {
    receipts.push('圣堂青铜香炉余烟袅袅：全员过夜额外平复 -5 压力');
  }

  for (const r of state.ravens) {
    if (r.status === 'held_busy') {
      const sender = state.companions.find((c) => c.id === r.companionId);
      if (sender && sender.alive && !sender.departed) {
        r.status = 'delivered';
        r.reply = `“刚刚忙完回到安全处才看到你的信笺。${r.text.slice(0, 14)}……我记下了，营地汇合后再细谈。”`;
        receipts.push(`渡鸦回信送达：【${sender.name}】补回了之前被扣押的传讯。`);
      }
    }
  }

  if (state.lastCampDriftDay < state.day) {
    state.lastCampDriftDay = state.day;
    generateAutonomousCampDrift(state, receipts);
  }

  const dilemma = maybeTriggerCampDilemma(state);
  if (dilemma) {
    state.activeDilemma = dilemma;
    state.triggeredDilemmas.push(dilemma.id);
    receipts.push(`触发营地事件：【${dilemma.title}】`);
  }

  for (const ct of state.contracts) {
    if (ct.status === 'active' && state.day > ct.deadlineDay) {
      ct.status = 'failed';
      state.factions[ct.faction] = clamp(state.factions[ct.faction] - 15, -100, 100);
      state.caravan.morale = clamp(state.caravan.morale - 8, 0, 100);
      receipts.push(`委托逾期失败：【${ct.title}】，${ct.factionName}声望 -15`);
    }
  }

  for (const c of [...state.companions]) {
    checkCompanionBreakOrDeath(state, c, receipts);
  }
  checkSecretUnlocks(state, receipts);

  if (state.playerStats.hp <= 0) {
    state.screen = 'GAME_OVER';
    state.gameOverReason = '你在碎疆走廊的寒夜中伤重倒下，灰轮行会就此散伙。';
  }
}

export function advanceHours(state: GameState, hours: number, receipts: string[]) {
  let total = state.hour + hours;
  while (total >= 24) {
    total -= 24;
    processDailyRollover(state, receipts);
    if (state.screen === 'GAME_OVER') break;
  }
  state.hour = total;
}

export function createInitialState(
  originId: OriginPreset['id'],
  playerNameInput: string,
  bonusStat: StatKey
): GameState {
  const preset = ORIGIN_PRESETS.find((o) => o.id === originId) || ORIGIN_PRESETS[0];
  const stats = { ...preset.stats };
  stats[bonusStat] += 1;

  const playerName = playerNameInput.trim() || '格雷文';
  const startNode = getNode('moss_watch');

  const factions: Record<FactionId, number> = {
    iron_crown: 0 + (preset.factionBonus.iron_crown ?? 0),
    silver_guild: 10 + (preset.factionBonus.silver_guild ?? 0),
    ashen_see: 0 + (preset.factionBonus.ashen_see ?? 0),
    night_crows: 5 + (preset.factionBonus.night_crows ?? 0),
  };

  const starterRelic: RelicId =
    preset.id === 'liquidator'
      ? 'nightcrow_lantern'
      : preset.id === 'quartermaster'
      ? 'dwarf_anvil_core'
      : 'saint_censer';

  return {
    screen: 'PLAYING',
    chapter: 1,
    chapterTitle: '第一幕 · 碎疆初驻',
    chapterVictoryClaimed: false,
    day: 1,
    hour: 16,
    weather: '冷雾',
    nodeId: startNode.id,
    sceneMode: 'camp',
    threatLevel: 24,
    worldTension: 10,
    renownPoints: 2,
    unlockedPerks: [],
    unlockedRelics: [starterRelic],
    equippedRelics: [starterRelic],
    campBuff: 'none',
    lastCampOrderDay: 0,
    discoveredBestiary: [],
    killsCount: 0,
    playerName,
    originId: preset.id,
    originTitle: preset.title,
    playerStats: {
      ...stats,
      hp: 40,
      maxHp: 40,
      stress: 12,
    },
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
    factions,
    inventory: createInitialInventory(preset.extraItems),
    companions: createInitialCompanions(),
    contracts: createInitialContracts(),
    ravens: [],
    activeEncounter: null,
    activeDilemma: null,
    triggeredDilemmas: [],
    lastCampActionDay: 0,
    lastMarketRefreshDay: 0,
    chronicle: [
      {
        id: uid('log'),
        day: 1,
        hour: 16,
        kind: 'narration',
        text: `冷雾漫过苔石古堡的半截石门，三驾灰轮大篷车刚卸下铁链。铁盆里的松木刚点着火苗，奥德里克正在检查车轮暗榫，维斯佩拉摆弄着玻璃药瓶，凯尔站在断墙阴影里望向通往锈血矿坑的泥路——这支随时可能散伙的行会，今天起全凭你掌舵。`,
      },
      {
        id: uid('log'),
        day: 1,
        hour: 16,
        kind: 'speech',
        speakerId: 'aldric',
        speakerName: '奥德里克爵士',
        speakerPortrait: '/src/assets/images/companion_ser_aldric_1797273411838.jpg',
        tone: '低沉警惕',
        text: '“天擦黑前得决定好明天的去向，队长。白银商会那单精铁箱虽然赏金厚，可矿坑里至少窝着两窝绿皮杂种。”',
      },
    ],
    pendingEvents: [],
    suggestedChoices: [
      { label: '问清矿坑情报', intentText: '向凯尔和奥德里克打听锈血矿坑近期动向，并清点明早出发所需的火把与药剂。' },
      { label: '审视众人分歧', intentText: '趁着篝火刚燃起，挨个试探奥德里克与维斯佩拉对接下来行会路线的态度。' },
      { label: '即兴：检查车底夹层', intentText: '我假装检查车轴，实则借机留意这几名同伴各自的随身物件和破绽。' },
    ],
    lastCampDriftDay: 1,
  };
}

export function travelToNode(prev: GameState, targetNodeId: string): GameState {
  if (prev.nodeId === targetNodeId) return prev;
  if (prev.sceneMode === 'crisis' || prev.activeDilemma) return prev;

  const state: GameState = structuredClone(prev);
  const fromNode = getNode(state.nodeId);
  const toNode = getNode(targetNodeId);
  const hours = getTravelHours(fromNode.id, toNode.id);
  const hasForcedMarch = state.unlockedPerks.includes('forced_march');
  const hasAstrolabe = state.equippedRelics.includes('bronze_astrolabe');
  const baseFuel = hasForcedMarch ? 1 : Math.max(1, Math.ceil(hours / 3));
  const fuelNeed = hasAstrolabe ? Math.max(1, baseFuel - 1) : baseFuel;

  if (state.caravan.fuel < fuelNeed) {
    pushChronicle(state, {
      kind: 'system_receipt',
      text: `迁徙受阻：前往【${toNode.name}】需燃料 ×${fuelNeed}（当前仅剩 ${state.caravan.fuel}），请先在集镇或黑市补给。`,
    });
    return state;
  }

  state.caravan.fuel -= fuelNeed;
  const rawWear = toNode.danger * 3;
  const wear = hasForcedMarch ? Math.max(1, Math.floor(rawWear / 2)) : rawWear;
  state.caravan.hull = clamp(state.caravan.hull - wear, 10, state.caravan.maxHull);
  state.nodeId = toNode.id;
  state.sceneMode = toNode.hasMarket ? 'town' : toNode.danger >= 2 ? 'explore' : 'camp';
  state.threatLevel = Math.min(100, toNode.danger * 28 + (state.chapter - 1) * 8);

  const receipts = [
    `车队拔营启程：从【${fromNode.name}】行军 ${hours} 小时抵达【${toNode.name}】（燃料 -${fuelNeed}，车体磨损 -${wear}）`,
  ];
  advanceHours(state, hours, receipts);

  const salt = state.inventory.find((i) => i.id === 'ashen_salt');
  const kaelAlive = getAliveCompanions(state).some((c) => c.id === 'kael');

  // 1. Contraband checkpoint at Ash Crossroads
  if (
    toNode.id === 'ash_crossroads' &&
    salt &&
    salt.qty > 0 &&
    !state.activeDilemma &&
    (state.factions.iron_crown < 15 || Math.random() < 0.7)
  ) {
    state.activeDilemma = {
      id: 'checkpoint_contraband',
      title: '铁冠税卡 · 走私盘查',
      tag: '违禁货物危机',
      prompt: `你车厢里藏着禁忌灰烬盐（×${salt.qty}）。灰烬十字驿东门的两名铁冠税务官正拎着长矛敲打车厢木板，要求开箱逐一核验货单。`,
      choices: [
        {
          id: 'hide_contraband',
          label: `暗格藏匿并口头敷衍（机巧检定${state.unlockedPerks.includes('hidden_compartments') ? ' +2暗格' : ''}）`,
          consequenceHint: '成功可保住全数违禁盐；失败将被罚没并降低铁冠声望',
        },
        {
          id: 'bribe_guard',
          label: '塞进掌心 28 第纳尔买通关防',
          consequenceHint: '金币 -28 · 安全放行保住货物（奥德里克信任 -4）',
        },
        {
          id: 'fight_checkpoint',
          label: '直接掀翻货梯！硬闯杀出税卡',
          consequenceHint: '立刻进入【贪婪铁冠缉私小队】遭遇战，铁冠议会声望 -25',
        },
      ],
    };
  }
  // 2. Road Dilemma: Dying Night Crow Courier near Mist Ferry or Crow Chapel
  else if (
    !state.activeDilemma &&
    (toNode.id === 'mist_ferry' || toNode.id === 'crow_chapel') &&
    !state.triggeredDilemmas.includes('night_crow_courier') &&
    Math.random() < 0.65
  ) {
    state.triggeredDilemmas.push('night_crow_courier');
    state.activeDilemma = {
      id: 'night_crow_courier',
      title: '芦苇血迹 · 垂死的夜鸦信使',
      tag: '阵营站队抉择',
      prompt:
        '官道旁芦苇丛倒着一名身中铁冠制式弩矢的黑衣信使，怀里抱着一个打上夜鸦火漆的铅封铁匣，远方马蹄声正在逼近。',
      choices: [
        {
          id: 'shelter_courier',
          label: '拖上药车救走信使并替他隐匿密匣',
          consequenceHint: '夜鸦兄弟会 +15 · 铁冠议会 -10 · 获得禁忌灰烬盐×1与维斯佩拉信任 +6',
        },
        {
          id: 'turn_in_ledger',
          label: '摘下密匣交给随后赶到的铁冠追兵领赏',
          consequenceHint: '第纳尔 +45 · 铁冠议会 +15 · 夜鸦兄弟会 -18 · 维斯佩拉信任 -6',
        },
      ],
    };
  }
  // 3. Road Dilemma: Plague Refugee Cart
  else if (
    !state.activeDilemma &&
    toNode.id !== 'ash_crossroads' &&
    !state.triggeredDilemmas.includes('plague_cart') &&
    state.day >= 2 &&
    Math.random() < 0.55
  ) {
    state.triggeredDilemmas.push('plague_cart');
    state.activeDilemma = {
      id: 'plague_cart',
      title: '泥道拦路 · 染疫难民断轴马车',
      tag: '人道与生存权衡',
      prompt:
        '半辆陷进泥坑的难民马车堵住了路口。几名满脸灰斑的流民举着空水袋乞求一点口粮，而灰袍圣座的隔离木牌就钉在十步之外。',
      choices: [
        {
          id: 'share_rations',
          label: '分出 2 份口粮并让米拉帮他们撬开泥潭',
          consequenceHint: '口粮 -2 · 队伍士气 +8 · 奥德里克信任 +8 · 获赠裂纹旧银徽×1',
        },
        {
          id: 'drive_away',
          label: '拉响车铃鸣矢警告，逼他们让开道路绕行',
          consequenceHint: '省下补给 · 全员压力 +6 · 奥德里克信任 -6',
        },
      ],
    };
  }
  // 4. Kael's Sister Arrow-Ribbon Clue
  else if (
    !state.activeDilemma &&
    kaelAlive &&
    (toNode.id === 'slaughter_mine' || toNode.id === 'moss_watch') &&
    !state.triggeredDilemmas.includes('kael_sister_clue') &&
    state.day >= 2
  ) {
    state.triggeredDilemmas.push('kael_sister_clue');
    state.activeDilemma = {
      id: 'kael_sister_clue',
      title: '矿路枯桩 · 褪色的绿羽箭穗',
      tag: '同伴个人线',
      prompt:
        '凯尔突然勒停了马缰，死死盯着路标木桩上挂着的一截沾血麻布绳——那是两年前他亲手编给妹妹的箭袋穗。远处矿坑方向飘来刺鼻烟味。',
      choices: [
        {
          id: 'promise_search',
          label: '拍拍他肩膀：“下一次进矿坑，我们一起查个水落石出。”',
          consequenceHint: '凯尔信任 +12 · 压力 -6 · 获得镀银弩矢×2（若达标将推进秘密）',
        },
        {
          id: 'cold_focus',
          label: '提醒他先顾眼前活路，别把私人执念带进险境',
          consequenceHint: '凯尔压力 +8、信任 -4 · 全队警觉（历练点 +1）',
        },
      ],
    };
  }

  state.pendingEvents = [...state.pendingEvents, ...receipts].slice(-5);
  pushChronicle(state, { kind: 'system_receipt', text: receipts.join(' · ') });
  pushChronicle(state, { kind: 'narration', text: toNode.desc });

  state.suggestedChoices = toNode.hasMarket
    ? [
        { label: '去黑市打听行情', intentText: '我带着在场同伴穿过泥泞石板路，去地下酒馆打听最新悬赏与货物差价。' },
        { label: '打探当地替补雇佣兵', intentText: '我扫视酒馆角落里孤身坐着的流浪好手，打听最近有没有人急需一份车队饭碗。' },
        { label: '原地整顿歇脚', intentText: '让同伴留在篷车附近看守货物，各自吃点干粮喘口气。' },
      ]
    : [
        { label: '潜行侦察周边', intentText: '派在场同伴保持队形贴近掩体，借着微光探查前方动静。' },
        { label: '点起火把推进', intentText: '我点亮一支松脂火把走在最前，命令随行者戒备四周陷阱。' },
        { label: '即兴：布设绊索预警', intentText: '趁着还没惊动敌人，我利用手头的绳索和铁钉在退路上架设简易绊索陷阱。' },
      ];

  return state;
}

function resolveContractCompletion(state: GameState, nodeId: string, receipts: string[], bossKilledId?: string) {
  for (const ct of state.contracts) {
    if (ct.status !== 'active' || ct.targetNodeId !== nodeId) continue;
    if (ct.spawnsBossId && ct.spawnsBossId !== bossKilledId) continue;
    ct.status = 'completed';
    state.caravan.gold += ct.rewardGold;
    state.factions[ct.faction] = clamp(state.factions[ct.faction] + 18, -100, 100);
    state.worldTension = clamp(state.worldTension + 12, 0, 100);
    state.renownPoints += ct.spawnsBossId ? 3 : 2;
    receipts.push(
      `完成委托【${ct.title}】！赏金 +${ct.rewardGold} 第纳尔，历练点 +${ct.spawnsBossId ? 3 : 2}，${ct.factionName}声望 +18`
    );
  }
}

export function performDeterministicExplore(prev: GameState): GameState {
  if (prev.sceneMode === 'crisis' || prev.activeDilemma) return prev;
  const state: GameState = structuredClone(prev);
  const node = getNode(state.nodeId);
  const escort = getPresentCompanions(state);
  const torch = state.inventory.find((i) => i.id === 'torch');
  const hasTorch = Boolean(torch && torch.qty > 0);
  const receipts: string[] = [];

  if (node.danger >= 2 && hasTorch && torch) {
    torch.qty -= 1;
    receipts.push('点亮松脂火把 ×1 照亮幽暗通道');
  }

  // Check if an active Boss Contract targets this node!
  const activeBossContract = state.contracts.find(
    (ct) => ct.status === 'active' && ct.targetNodeId === node.id && Boolean(ct.spawnsBossId)
  );
  if (activeBossContract?.spawnsBossId) {
    const bossTpl = ENEMY_TEMPLATES[activeBossContract.spawnsBossId];
    if (bossTpl) {
      state.sceneMode = 'crisis';
      state.activeEncounter = {
        templateId: bossTpl.id,
        name: bossTpl.name,
        subtitle: bossTpl.subtitle,
        hp: bossTpl.maxHp,
        maxHp: bossTpl.maxHp,
        attackPower: bossTpl.attackPower,
        trait: bossTpl.trait,
        weaknessTag: bossTpl.weaknessTag,
        weaknessHint: bossTpl.weaknessHint,
        suppressed: false,
        guarded: false,
        round: 1,
        isBoss: true,
      };
      recordBestiary(state, bossTpl.id);
      receipts.push(`终局强敌现身：【${bossTpl.name}】（HP ${bossTpl.maxHp}）截断退路！`);
      advanceHours(state, 2, receipts);
      state.pendingEvents = [...state.pendingEvents, ...receipts].slice(-5);
      pushChronicle(state, { kind: 'system_receipt', text: receipts.join('；') });
      state.suggestedChoices = [
        { label: '火攻破除其护甲/再生', intentText: `我盯着${bossTpl.name}的破绽，企图借火油与地形配合撕开它的防线！` },
        { label: '全员集中神术与冷箭', intentText: '我下令前排死咬半步，掩护后排把法术位和镀银箭矢一口气倾泻出去。' },
        { label: '尝试高阶言辞动摇', intentText: `我在血战间隙厉声质问${bossTpl.name}背后的旧案真相，试图扰乱其战意！` },
      ];
      return state;
    }
  }

  const kael = escort.find((c) => c.id === 'kael');
  const scoutBonus = kael && kael.ammo > 0 ? 1 : 0;
  const hasLantern = state.equippedRelics.includes('nightcrow_lantern');
  const hasAstrolabe = state.equippedRelics.includes('bronze_astrolabe');
  const hasWatchfulBuff = state.campBuff === 'watchful_eyes';
  if (hasWatchfulBuff) state.campBuff = 'none';
  const lightPenalty = node.danger >= 2 && !hasTorch && !hasLantern ? -1 : 0;
  const advState: 'advantage' | 'disadvantage' | 'normal' =
    node.danger >= 2
      ? hasTorch || hasLantern
        ? 'advantage'
        : 'disadvantage'
      : kael
      ? 'advantage'
      : 'normal';
  const modifier =
    state.playerStats.guile +
    scoutBonus +
    lightPenalty +
    (hasAstrolabe ? 1 : 0) +
    (hasWatchfulBuff ? 2 : 0);
  const dc = 6 + node.danger * 2;
  const roll = roll2d6(
    modifier,
    dc,
    'guile',
    hasTorch && node.danger >= 2
      ? '松脂火把'
      : hasWatchfulBuff
      ? '哨戒预警(+2)'
      : null,
    advState
  );

  if (roll.outcome === 'CRITICAL' || roll.outcome === 'SUCCESS') {
    const goldGain = 24 + node.danger * 16 + (roll.outcome === 'CRITICAL' ? 20 : 0);
    state.caravan.gold += goldGain;
    const lootId = node.lootPool[Math.floor(Math.random() * node.lootPool.length)];
    if (lootId === 'rations') {
      state.caravan.rations += 2;
      receipts.push(`搜索获利：第纳尔 +${goldGain}，口粮 +2`);
    } else {
      const targetItem = state.inventory.find((i) => i.id === lootId);
      if (targetItem) targetItem.qty += 1;
      receipts.push(`搜索获利：第纳尔 +${goldGain}，缴获【${targetItem?.name || lootId} ×1】`);
    }
    state.caravan.morale = clamp(state.caravan.morale + 4, 0, 100);
    state.renownPoints += 1;
    if (
      (roll.outcome === 'CRITICAL' || (node.danger >= 2 && Math.random() < 0.35)) &&
      state.unlockedRelics.length < RELIC_CATALOG.length
    ) {
      tryUnlockNextRelic(state, receipts);
    }
    resolveContractCompletion(state, node.id, receipts);

    const bandage = state.inventory.find((i) => i.id === 'bandage');
    if (
      node.danger >= 2 &&
      !state.triggeredDilemmas.includes('dying_miner') &&
      bandage &&
      bandage.qty > 0 &&
      Math.random() < 0.55
    ) {
      state.triggeredDilemmas.push('dying_miner');
      state.activeDilemma = {
        id: 'dying_miner',
        title: '深处喘息 · 垂死的旧矿工',
        tag: '黑暗实用主义抉择',
        prompt:
          '乱石堆后倒着一名腿骨外露的幸存者，手里死死攥着半张密道手绘图。他哀求你分给他一卷止血绷带——而身后通道随时可能塌方或引来追兵。',
        choices: [
          {
            id: 'save_miner',
            label: '消耗止血亚麻绷带 ×1 包扎拖出',
            consequenceHint: '绷带 -1 · 奥德里克信任 +8 · 获赠 45G 密道藏货与白银商会 +10',
          },
          {
            id: 'loot_miner',
            label: '冷酷拔走他怀里的铁锭与地图，任其自生自灭',
            consequenceHint: '粗炼铁锭 +1、第纳尔 +30 · 队伍士气 -8、奥德里克信任 -10、全员压力 +6',
          },
        ],
      };
    }
  } else {
    const enemyId =
      node.encounterPool[Math.floor(Math.random() * node.encounterPool.length)] || 'goblin_pack';
    const tpl = ENEMY_TEMPLATES[enemyId] || ENEMY_TEMPLATES.goblin_pack;
    state.sceneMode = 'crisis';
    state.activeEncounter = {
      templateId: tpl.id,
      name: tpl.name,
      subtitle: tpl.subtitle,
      hp: tpl.maxHp,
      maxHp: tpl.maxHp,
      attackPower: tpl.attackPower,
      trait: tpl.trait,
      weaknessTag: tpl.weaknessTag,
      weaknessHint: tpl.weaknessHint,
      suppressed: false,
      guarded: false,
      round: 1,
      negotiable: tpl.negotiable,
    };
    recordBestiary(state, tpl.id);
    const ambushDmg = roll.outcome === 'FAILURE' ? 5 : 2;
    state.playerStats.hp = clamp(state.playerStats.hp - ambushDmg, 0, state.playerStats.maxHp);
    state.playerStats.stress = clamp(state.playerStats.stress + 10, 0, 100);
    receipts.push(`遭遇强敌【${tpl.name}】（HP ${tpl.maxHp}）！先手擦伤 -${ambushDmg} HP`);

    state.suggestedChoices = tpl.negotiable
      ? [
          { label: '掏钱买路或议和试探', intentText: `我举起一只手示意停火，主动向${tpl.name}开价尝试花钱消灾或谈判放行。` },
          { label: '即兴：利用地形破敌', intentText: `我观察${tpl.name}的站位，试图利用随身道具和地形制造致命破绽！` },
          { label: '掩护重点施法/齐射', intentText: '我下令近战死守半步，给后排的维斯佩拉和凯尔腾出清晰射界。' },
        ]
      : [
          { label: '即兴：利用地形破敌', intentText: `我观察${tpl.name}的站位，试图利用随身道具和地形制造致命破绽！` },
          { label: '大声喝问威慑试探', intentText: `我让奥德里克举盾压阵，自己厉声喝问以试探${tpl.name}的反应。` },
          { label: '掩护重点施法/齐射', intentText: '我下令近战死守半步，给后排的维斯佩拉和凯尔腾出清晰射界。' },
        ];
  }

  advanceHours(state, 2, receipts);
  for (const c of [...state.companions]) {
    checkCompanionBreakOrDeath(state, c, receipts);
  }
  checkSecretUnlocks(state, receipts);

  if (state.playerStats.hp <= 0) {
    state.screen = 'GAME_OVER';
    state.gameOverReason = `在【${node.name}】的探索中伤重身亡。`;
  }

  state.pendingEvents = [...state.pendingEvents, ...receipts].slice(-5);
  pushChronicle(state, {
    kind: 'dice_check',
    text: `探索【${node.name}】：${receipts.join('；')}`,
    roll,
  });

  return state;
}

export function performSkirmishAction(
  prev: GameState,
  action: SkirmishActionType
): GameState {
  if (prev.sceneMode !== 'crisis' || !prev.activeEncounter) return prev;
  const state: GameState = structuredClone(prev);
  const enc = state.activeEncounter!;
  const escort = getPresentCompanions(state);
  const receipts: string[] = [];
  let roll: DiceRollRecord | undefined;
  const silverBonus =
    (state.unlockedPerks.includes('silver_forging') ? 3 : 0) +
    (state.equippedRelics.includes('dwarf_anvil_core') ? 2 : 0);
  const sharpBonus = state.campBuff === 'sharpened_blades' ? 4 : 0;
  const censerBonus = state.equippedRelics.includes('saint_censer') ? 3 : 0;

  if (action === 'fire_oil') {
    const oil = state.inventory.find((i) => i.id === 'fire_oil');
    if (!oil || oil.qty <= 0) return prev;
    oil.qty -= 1;
    const dmg = enc.weaknessTag === 'fire_oil' ? 18 : 13;
    enc.hp = Math.max(0, enc.hp - dmg);
    enc.suppressed = true;
    receipts.push(`投掷封蜡火油瓶！烈焰吞没【${enc.name}】造成 ${dmg} 点灼烧，并彻底压制敌方特性`);
  } else if (action === 'smoke_powder') {
    const smoke = state.inventory.find((i) => i.id === 'smoke_powder');
    if (!smoke || smoke.qty <= 0) return prev;
    smoke.qty -= 1;
    enc.suppressed = true;
    enc.guarded = true;
    enc.hp = Math.max(0, enc.hp - 6);
    receipts.push(`撒出致盲石灰粉！敌方视野受阻（压制+护阵生效，造成 6 点混乱伤害）`);
  } else if (action === 'scroll_fireball') {
    const scroll = state.inventory.find((i) => i.id === 'scroll_fireball');
    if (!scroll || scroll.qty <= 0) return prev;
    scroll.qty -= 1;
    const dmg = 24 + Math.floor(state.playerStats.lore / 2);
    enc.hp = Math.max(0, enc.hp - dmg);
    enc.suppressed = true;
    receipts.push(`撕开三环残卷【火球术】！爆裂火海吞没【${enc.name}】造成 ${dmg} 点巨额烈焰伤害并彻底压制敌势`);
  } else if (action === 'combo_shield_alchemist') {
    const aldric = escort.find((c) => c.id === 'aldric');
    const vespera = escort.find((c) => c.id === 'vespera' && c.spellSlots > 0);
    if (!aldric || !vespera) return prev;
    vespera.spellSlots -= 1;
    const dmg = 16 + state.playerStats.lore + sharpBonus;
    if (sharpBonus > 0) state.campBuff = 'none';
    enc.hp = Math.max(0, enc.hp - dmg);
    enc.guarded = true;
    enc.suppressed = true;
    state.caravan.morale = clamp(state.caravan.morale + 4, 0, 100);
    receipts.push(
      `羁绊合击【盾护淬火】！奥德里克举盾掩护，维斯佩拉引爆炼金圣火轰出 ${dmg} 伤害（压制+护阵+士气 +4）`
    );
  } else if (action === 'combo_forge_silver') {
    const mira = escort.find((c) => c.id === 'mira');
    const kael = escort.find((c) => c.id === 'kael' && c.ammo > 0);
    if (!mira || !kael) return prev;
    kael.ammo -= 1;
    const dmg = 18 + state.playerStats.might + silverBonus + sharpBonus;
    if (sharpBonus > 0) state.campBuff = 'none';
    enc.hp = Math.max(0, enc.hp - dmg);
    enc.suppressed = true;
    receipts.push(
      `羁绊合击【破甲穿心矢】！米拉重锤震碎护甲，凯尔镀银弩矢直贯要害造成 ${dmg} 点穿透伤害并压制敌阵`
    );
  } else if (action === 'combo_vigil_spade') {
    const seraphina = escort.find((c) => c.id === 'seraphina');
    const baron = escort.find((c) => c.id === 'baron');
    if (!seraphina || !baron) return prev;
    const dmg = 15 + state.playerStats.lore + silverBonus + sharpBonus;
    if (sharpBonus > 0) state.campBuff = 'none';
    enc.hp = Math.max(0, enc.hp - dmg);
    state.playerStats.stress = clamp(state.playerStats.stress - 5, 0, 100);
    for (const c of escort) {
      c.hp = clamp(c.hp + 6, 0, c.maxHp);
      c.stress = clamp(c.stress - 5, 0, 100);
    }
    receipts.push(
      `羁绊合击【安魂净葬】！瑟拉钉锤与巴隆铁锹夹击造成 ${dmg} 伤害，在场全员回血 +6、压力 -5`
    );
  } else if (action === 'cantrip') {
    const caster = escort.find((c) => c.maxSpellSlots > 0);
    if (!caster) return prev;
    const dmg = 6 + Math.floor(state.playerStats.lore / 2) + (enc.weaknessTag === 'spell' ? 3 : 0);
    enc.hp = Math.max(0, enc.hp - dmg);
    receipts.push(`【${caster.name}】吟唱 0 环戏法（不耗法术位）：酸火/圣焰射线命中造成 ${dmg} 点稳定伤害`);
  } else if (action === 'spell') {
    const caster = escort.find((c) => c.spellSlots > 0);
    if (!caster) return prev;
    caster.spellSlots -= 1;
    const dmg = (enc.weaknessTag === 'spell' ? 19 : 14) + Math.floor(state.playerStats.lore / 2);
    enc.hp = Math.max(0, enc.hp - dmg);
    enc.suppressed = true;
    receipts.push(
      `【${caster.name}】消耗 1 个 1 环法术位（余 ${caster.spellSlots}/${caster.maxSpellSlots}）施放「曳光圣击」：轰出 ${dmg} 伤害并压制敌方特性`
    );
  } else if (action === 'spell_heal') {
    const caster = escort.find((c) => c.spellSlots > 0);
    if (!caster) return prev;
    caster.spellSlots -= 1;
    const heal = 11 + state.playerStats.lore + censerBonus;
    state.playerStats.hp = clamp(state.playerStats.hp + heal, 0, state.playerStats.maxHp);
    state.playerStats.stress = clamp(state.playerStats.stress - 8, 0, 100);
    for (const c of escort) {
      c.hp = clamp(c.hp + heal, 0, c.maxHp);
      c.stress = clamp(c.stress - 8, 0, 100);
    }
    enc.guarded = true;
    receipts.push(
      `【${caster.name}】消耗 1 个 1 环法术位（余 ${caster.spellSlots}/${caster.maxSpellSlots}）吟唱「疗伤真言」：全队回复 +${heal} HP、压力 -8 并稳住防线`
    );
  } else if (action === 'shield_wall') {
    const aldric = escort.find((c) => c.id === 'aldric');
    if (!aldric) return prev;
    enc.guarded = true;
    const bash = 7 + silverBonus + sharpBonus;
    if (sharpBonus > 0) state.campBuff = 'none';
    enc.hp = Math.max(0, enc.hp - bash);
    aldric.trust = clamp(aldric.trust + 2, 0, 100);
    receipts.push(`奥德里克重盾顶前护阵！反击盾击造成 ${bash} 伤害，本轮大幅减免全队所受反扑`);
  } else if (action === 'snipe') {
    const kael = escort.find((c) => c.id === 'kael' && c.ammo > 0);
    if (!kael) return prev;
    kael.ammo -= 1;
    roll = roll2d6(state.playerStats.guile + 2 + (enc.suppressed ? 1 : 0), 8, 'guile', '凯尔弩矢×1');
    const weaknessMult = enc.weaknessTag === 'silver_bolts' ? 5 : 0;
    if (roll.outcome === 'CRITICAL') {
      const dmg = 18 + silverBonus + weaknessMult + sharpBonus;
      if (sharpBonus > 0) state.campBuff = 'none';
      enc.hp = Math.max(0, enc.hp - dmg);
      receipts.push(`凯尔穿眼狙杀暴击！【${enc.name}】-${dmg} HP`);
    } else if (roll.outcome === 'SUCCESS' || roll.outcome === 'COSTLY') {
      const dmg = 12 + silverBonus + weaknessMult + sharpBonus;
      if (sharpBonus > 0) state.campBuff = 'none';
      enc.hp = Math.max(0, enc.hp - dmg);
      receipts.push(`凯尔冷箭点射命中：【${enc.name}】-${dmg} HP`);
    } else {
      receipts.push(`凯尔冷箭擦肩掠过，未能命中要害`);
    }
  } else if (action === 'anvil_smash') {
    const mira = escort.find((c) => c.id === 'mira');
    if (!mira) return prev;
    roll = roll2d6(state.playerStats.might + 1, 8, 'might');
    const armoredBonus =
      enc.templateId === 'corrupt_taxmen' ||
      enc.templateId === 'renegade_deserters' ||
      enc.templateId === 'iron_warlord'
        ? 5
        : 0;
    if (roll.outcome === 'CRITICAL' || roll.outcome === 'SUCCESS') {
      const dmg = 11 + silverBonus + armoredBonus + sharpBonus + (roll.outcome === 'CRITICAL' ? 4 : 0);
      if (sharpBonus > 0) state.campBuff = 'none';
      enc.hp = Math.max(0, enc.hp - dmg);
      enc.suppressed = true;
      receipts.push(`米拉铁锤震甲重击！【${enc.name}】-${dmg} HP 并破除其凶焰压制`);
    } else {
      enc.hp = Math.max(0, enc.hp - 5);
      receipts.push(`米拉重锤震退半步，仍擦伤【${enc.name}】-5 HP`);
    }
  } else if (action === 'shovel_rend') {
    const baron = escort.find((c) => c.id === 'baron');
    if (!baron) return prev;
    const dmg = 10 + silverBonus + sharpBonus + Math.floor(state.playerStats.stress / 15);
    if (sharpBonus > 0) state.campBuff = 'none';
    enc.hp = Math.max(0, enc.hp - dmg);
    receipts.push(`巴隆挥舞包铁掘墓铲狠狠劈落！造成 ${dmg} 点破防痛击`);
  } else if (action === 'retreat') {
    const retreatBonus = (enc.suppressed ? 3 : 0) + (enc.guarded ? 1 : 0);
    roll = roll2d6(state.playerStats.guile + retreatBonus, 8, 'guile');
    if (roll.outcome === 'CRITICAL' || roll.outcome === 'SUCCESS' || roll.outcome === 'COSTLY') {
      state.activeEncounter = null;
      state.sceneMode = getNode(state.nodeId).hasMarket ? 'town' : 'camp';
      if (roll.outcome === 'COSTLY') {
        state.caravan.rations = Math.max(0, state.caravan.rations - 1);
        receipts.push('成功甩开追兵脱离险境（慌乱中遗落口粮 ×1）');
      } else {
        receipts.push('有序掩护撤离成功，彻底脱离战场');
      }
      pushChronicle(state, { kind: 'dice_check', text: receipts.join('；'), roll });
      return state;
    } else {
      receipts.push('撤退缺口被封死！敌军趁隙扑击');
    }
  } else {
    const aldric = escort.find((c) => c.id === 'aldric');
    const kael = escort.find((c) => c.id === 'kael');
    const arrowUsed = Boolean(kael && kael.ammo > 0);
    if (arrowUsed && kael) kael.ammo -= 1;

    const mod =
      state.playerStats.might +
      (aldric ? 1 : 0) +
      (arrowUsed ? 1 : 0) +
      (enc.suppressed ? 1 : 0);
    roll = roll2d6(mod, 8, 'might', arrowUsed ? '凯尔弩矢×1' : null);

    if (roll.outcome === 'CRITICAL') {
      const dmg = 16 + silverBonus + sharpBonus + (arrowUsed && enc.weaknessTag === 'silver_bolts' ? 5 : 0);
      if (sharpBonus > 0) state.campBuff = 'none';
      enc.hp = Math.max(0, enc.hp - dmg);
      receipts.push(`致命合击！重创【${enc.name}】-${dmg} HP`);
    } else if (roll.outcome === 'SUCCESS') {
      const dmg = 11 + silverBonus + sharpBonus + (arrowUsed && enc.weaknessTag === 'silver_bolts' ? 4 : 0);
      if (sharpBonus > 0) state.campBuff = 'none';
      enc.hp = Math.max(0, enc.hp - dmg);
      receipts.push(`稳健斩击与箭雨压制：【${enc.name}】-${dmg} HP`);
    } else if (roll.outcome === 'COSTLY') {
      const dmg = 7 + Math.floor(silverBonus / 2);
      enc.hp = Math.max(0, enc.hp - dmg);
      receipts.push(`互换拼杀：击伤【${enc.name}】-${dmg} HP，但自身门户大开`);
    } else {
      receipts.push(`招架落空！未能伤及【${enc.name}】要害`);
    }
  }

  // Victory or Enemy Counterattack
  if (enc.hp <= 0) {
    const tpl = ENEMY_TEMPLATES[enc.templateId] || ENEMY_TEMPLATES.goblin_pack;
    const goldGain =
      tpl.lootGold[0] + Math.floor(Math.random() * (tpl.lootGold[1] - tpl.lootGold[0] + 1));
    state.caravan.gold += goldGain;
    const loot = state.inventory.find((i) => i.id === tpl.lootItem);
    if (loot) loot.qty += 1;
    state.killsCount += 1;
    state.renownPoints += enc.isBoss ? 3 : 1;
    state.caravan.morale = clamp(state.caravan.morale + (enc.isBoss ? 18 : 6), 0, 100);
    receipts.push(
      `击溃【${enc.name}】！搜刮第纳尔 +${goldGain}、战利品【${loot?.name || tpl.lootItem} ×1】，历练点 +${enc.isBoss ? 3 : 1}`
    );
    if (enc.isBoss) {
      tryUnlockNextRelic(state, receipts);
      if (!state.chapterVictoryClaimed) {
        state.chapterVictoryClaimed = true;
        receipts.push('行会功业达成：你已斩断灰月血潮核心威胁，灰轮行会将在无尽沙盒中继续书写传奇！');
      }
    }
    resolveContractCompletion(state, state.nodeId, receipts, enc.isBoss ? enc.templateId : undefined);
    state.activeEncounter = null;
    state.sceneMode = getNode(state.nodeId).hasMarket ? 'town' : 'camp';
  } else {
    enc.round += 1;
    let baseAtk = enc.suppressed ? Math.max(2, Math.floor(enc.attackPower * 0.45)) : enc.attackPower;
    if (enc.guarded) {
      baseAtk = Math.max(1, Math.floor(baseAtk * 0.4));
    }
    const hitSelf = Math.max(1, baseAtk - (escort.some((c) => c.id === 'aldric') ? 2 : 0));
    state.playerStats.hp = clamp(state.playerStats.hp - hitSelf, 0, state.playerStats.maxHp);
    state.playerStats.stress = clamp(state.playerStats.stress + (enc.suppressed ? 3 : 7), 0, 100);

    if (escort.length > 0) {
      const target = escort[Math.floor(Math.random() * escort.length)];
      target.hp = clamp(target.hp - baseAtk, 0, target.maxHp);
      target.stress = clamp(target.stress + (enc.suppressed ? 4 : 8), 0, 100);
      if (!enc.suppressed && !enc.guarded && Math.random() < 0.28 && target.injuries.length < 2) {
        const inj = INJURY_POOL.find((x) => !target.injuries.includes(x));
        if (inj) target.injuries.push(inj);
      }
      receipts.push(`敌方反扑：你 -${hitSelf} HP，【${target.name}】-${baseAtk} HP`);
    } else {
      receipts.push(`敌方反扑：孤军受创 -${hitSelf} HP`);
    }
    enc.suppressed = false;
    enc.guarded = false;
  }

  for (const c of [...state.companions]) {
    checkCompanionBreakOrDeath(state, c, receipts);
  }
  if (state.playerStats.hp <= 0) {
    state.screen = 'GAME_OVER';
    state.gameOverReason = `死战于【${enc.name}】的围攻之下。`;
  }

  state.pendingEvents = [...state.pendingEvents, ...receipts].slice(-5);
  pushChronicle(state, {
    kind: roll ? 'dice_check' : 'system_receipt',
    text: receipts.join('；'),
    roll,
  });

  return state;
}

export function resolveDilemmaChoice(prev: GameState, choiceId: string): GameState {
  if (!prev.activeDilemma) return prev;
  const state: GameState = structuredClone(prev);
  const d = state.activeDilemma!;
  const receipts: string[] = [];
  let roll: DiceRollRecord | undefined;

  const aldric = state.companions.find((c) => c.id === 'aldric' && c.alive && !c.departed);
  const vespera = state.companions.find((c) => c.id === 'vespera' && c.alive && !c.departed);
  const kael = state.companions.find((c) => c.id === 'kael' && c.alive && !c.departed);

  if (d.id === 'camp_friction_vial') {
    if (choiceId === 'side_vespera') {
      if (vespera) vespera.trust = clamp(vespera.trust + 10, 0, 100);
      if (aldric) {
        aldric.trust = clamp(aldric.trust - 10, 0, 100);
        aldric.stress = clamp(aldric.stress + 10, 0, 100);
      }
      const herb = state.inventory.find((i) => i.id === 'herb_poultice');
      if (herb) herb.qty += 1;
      receipts.push('抉择【默许保留血清】：维斯佩拉信任 +10（赠予安神苦艾膏×1），奥德里克冷着脸退回暗处（信任 -10，压力 +10）');
    } else if (choiceId === 'side_aldric') {
      if (aldric) aldric.trust = clamp(aldric.trust + 10, 0, 100);
      if (vespera) {
        vespera.trust = clamp(vespera.trust - 12, 0, 100);
        vespera.stress = clamp(vespera.stress + 12, 0, 100);
      }
      state.factions.ashen_see = clamp(state.factions.ashen_see + 8, -100, 100);
      receipts.push('抉择【摔碎血清】：奥德里克郑重颔首（信任 +10），维斯佩拉盯着碎玻璃一言不发（信任 -12，压力 +12）');
    } else {
      state.playerStats.stress = clamp(state.playerStats.stress + 4, 0, 100);
      for (const c of getAliveCompanions(state)) {
        c.stress = clamp(c.stress + 4, 0, 100);
      }
      receipts.push('抉择【强行收缴封存】：暂时压住了营地冲突，但彼此间的裂痕仍在暗火下滋长（全员压力 +4）');
    }
    state.activeDilemma = null;
  } else if (d.id === 'checkpoint_contraband') {
    const salt = state.inventory.find((i) => i.id === 'ashen_salt');
    if (choiceId === 'bribe_guard') {
      if (state.caravan.gold >= 28) {
        state.caravan.gold -= 28;
        if (aldric) aldric.trust = clamp(aldric.trust - 4, 0, 100);
        receipts.push('税卡贿赂：塞出 28 第纳尔买通铁冠哨兵，违禁灰烬盐安全过关');
      } else {
        receipts.push('钱袋不足 28 第纳尔！哨兵翻脸扣走全部禁忌灰烬盐（铁冠声望 -12）');
        if (salt) salt.qty = 0;
        state.factions.iron_crown = clamp(state.factions.iron_crown - 12, -100, 100);
      }
      state.activeDilemma = null;
    } else if (choiceId === 'hide_contraband') {
      const perkBonus = state.unlockedPerks.includes('hidden_compartments') ? 2 : 0;
      roll = roll2d6(state.playerStats.guile + perkBonus, 9, 'guile');
      if (roll.outcome === 'CRITICAL' || roll.outcome === 'SUCCESS') {
        receipts.push('暗格藏匿成功！税务官翻检半天一无所获，挥手放行');
      } else {
        if (salt) salt.qty = 0;
        state.factions.iron_crown = clamp(state.factions.iron_crown - 18, -100, 100);
        state.caravan.morale = clamp(state.caravan.morale - 8, 0, 100);
        receipts.push('税卡查获违禁灰烬盐！货物被当场没收，铁冠议会声望 -18');
      }
      state.activeDilemma = null;
    } else {
      const tpl = ENEMY_TEMPLATES.corrupt_taxmen;
      state.factions.iron_crown = clamp(state.factions.iron_crown - 25, -100, 100);
      state.sceneMode = 'crisis';
      state.activeEncounter = {
        templateId: tpl.id,
        name: tpl.name,
        subtitle: tpl.subtitle,
        hp: tpl.maxHp,
        maxHp: tpl.maxHp,
        attackPower: tpl.attackPower,
        trait: tpl.trait,
        weaknessTag: tpl.weaknessTag,
        weaknessHint: tpl.weaknessHint,
        suppressed: false,
        guarded: false,
        round: 1,
        negotiable: tpl.negotiable,
      };
      recordBestiary(state, tpl.id);
      state.activeDilemma = null;
      receipts.push('掀翻税卡硬闯！与【贪婪铁冠缉私小队】爆发武装冲突（铁冠声望 -25）');
    }
  } else if (d.id === 'dying_miner') {
    const bandage = state.inventory.find((i) => i.id === 'bandage');
    if (choiceId === 'save_miner' && bandage && bandage.qty > 0) {
      bandage.qty -= 1;
      state.caravan.gold += 45;
      state.factions.silver_guild = clamp(state.factions.silver_guild + 10, -100, 100);
      if (aldric) aldric.trust = clamp(aldric.trust + 8, 0, 100);
      receipts.push('救出伤残矿工：消耗绷带×1，对方临别指明藏金暗道（第纳尔 +45，商会 +10，奥德里克信任 +8）');
    } else {
      const scrap = state.inventory.find((i) => i.id === 'iron_scrap');
      if (scrap) scrap.qty += 1;
      state.caravan.gold += 30;
      state.caravan.morale = clamp(state.caravan.morale - 8, 0, 100);
      if (aldric) aldric.trust = clamp(aldric.trust - 10, 0, 100);
      for (const c of getAliveCompanions(state)) {
        c.stress = clamp(c.stress + 6, 0, 100);
      }
      receipts.push('冷酷搜身取财：粗炼铁锭 +1、第纳尔 +30，但沉默与寒意压在每名队员心头（士气 -8，压力 +6）');
    }
    state.activeDilemma = null;
  } else if (d.id === 'night_crow_courier') {
    if (choiceId === 'shelter_courier') {
      state.factions.night_crows = clamp(state.factions.night_crows + 15, -100, 100);
      state.factions.iron_crown = clamp(state.factions.iron_crown - 10, -100, 100);
      const salt = state.inventory.find((i) => i.id === 'ashen_salt');
      if (salt) salt.qty += 1;
      if (vespera) vespera.trust = clamp(vespera.trust + 6, 0, 100);
      receipts.push('隐匿夜鸦信使：夜鸦兄弟会 +15，铁冠 -10，获得谢礼禁忌灰烬盐 ×1（维斯佩拉信任 +6）');
    } else {
      state.caravan.gold += 45;
      state.factions.iron_crown = clamp(state.factions.iron_crown + 15, -100, 100);
      state.factions.night_crows = clamp(state.factions.night_crows - 18, -100, 100);
      if (vespera) vespera.trust = clamp(vespera.trust - 6, 0, 100);
      receipts.push('交出铅封密匣：第纳尔 +45，铁冠议会 +15，夜鸦兄弟会 -18（维斯佩拉冷笑记账，信任 -6）');
    }
    state.activeDilemma = null;
  } else if (d.id === 'plague_cart') {
    if (choiceId === 'share_rations' && state.caravan.rations >= 2) {
      state.caravan.rations -= 2;
      state.caravan.morale = clamp(state.caravan.morale + 8, 0, 100);
      if (aldric) aldric.trust = clamp(aldric.trust + 8, 0, 100);
      const relic = state.inventory.find((i) => i.id === 'ancient_relic');
      if (relic) relic.qty += 1;
      receipts.push('分粮相助难民：口粮 -2，士气 +8，奥德里克信任 +8，获赠流民祖传旧银徽 ×1');
    } else {
      for (const c of getAliveCompanions(state)) {
        c.stress = clamp(c.stress + 6, 0, 100);
      }
      if (aldric) aldric.trust = clamp(aldric.trust - 6, 0, 100);
      receipts.push('强行驱离难民车队：守住了干粮，但身后嘶哑哭声让全队压力 +6');
    }
    state.activeDilemma = null;
  } else if (d.id === 'kael_sister_clue') {
    if (choiceId === 'promise_search') {
      if (kael) {
        kael.trust = clamp(kael.trust + 12, 0, 100);
        kael.stress = clamp(kael.stress - 6, 0, 100);
        kael.ammo = clamp(kael.ammo + 2, 0, kael.maxAmmo);
      }
      receipts.push('向凯尔立下同行追查之诺：凯尔信任 +12、压力 -6、箭矢 +2');
    } else {
      if (kael) {
        kael.trust = clamp(kael.trust - 4, 0, 100);
        kael.stress = clamp(kael.stress + 8, 0, 100);
      }
      state.renownPoints += 1;
      receipts.push('强令凯尔压下私人执念：凯尔沉默点头（信任 -4、压力 +8，历练点 +1）');
    }
    state.activeDilemma = null;
  }

  for (const c of [...state.companions]) {
    checkCompanionBreakOrDeath(state, c, receipts);
  }
  checkSecretUnlocks(state, receipts);
  state.pendingEvents = [...state.pendingEvents, ...receipts].slice(-5);
  pushChronicle(state, { kind: roll ? 'dice_check' : 'system_receipt', text: receipts.join('；'), roll });
  return state;
}

export function restAtCamp(prev: GameState): GameState {
  if (prev.sceneMode === 'crisis' || prev.activeDilemma) return prev;
  const state: GameState = structuredClone(prev);
  state.sceneMode = 'camp';
  const receipts: string[] = ['在营地生起铁盆篝火长休整备（推进 8 小时，跨日恢复全部法术位）'];
  advanceHours(state, 8, receipts);
  state.pendingEvents = [...state.pendingEvents, ...receipts].slice(-5);
  pushChronicle(state, { kind: 'system_receipt', text: receipts.join(' · ') });
  return state;
}

export function shortRestDeterministic(prev: GameState): GameState {
  if (prev.sceneMode === 'crisis' || prev.activeDilemma) return prev;
  const state: GameState = structuredClone(prev);
  const usedRation = state.caravan.rations > 0;
  if (usedRation) state.caravan.rations -= 1;
  const heal = usedRation ? 7 : 4;
  const calm = usedRation ? 7 : 3;
  state.playerStats.hp = clamp(state.playerStats.hp + heal, 0, state.playerStats.maxHp);
  state.playerStats.stress = clamp(state.playerStats.stress - calm, 0, 100);
  for (const c of getPresentCompanions(state)) {
    c.hp = clamp(c.hp + heal, 0, c.maxHp);
    c.stress = clamp(c.stress - calm, 0, 100);
  }
  const receipts = [
    usedRation
      ? `原地短休喘息（2 小时，耗口粮 ×1）：在场全员包扎喘息 +${heal} HP、压力 -${calm}（未恢复法术位）`
      : `原地干坐短休（2 小时，无口粮）：在场全员勉强恢复 +${heal} HP、压力 -${calm}`,
  ];
  advanceHours(state, 2, receipts);
  state.pendingEvents = [...state.pendingEvents, ...receipts].slice(-5);
  pushChronicle(state, { kind: 'system_receipt', text: receipts.join(' · ') });
  return state;
}

export function performCampFeastDeterministic(prev: GameState): GameState {
  if (prev.sceneMode !== 'camp' || prev.lastCampActionDay >= prev.day) return prev;
  if (prev.caravan.rations < 2) return prev;
  const state: GameState = structuredClone(prev);
  state.caravan.rations -= 2;
  state.lastCampActionDay = state.day;
  state.caravan.morale = clamp(state.caravan.morale + 12, 0, 100);
  state.playerStats.stress = clamp(state.playerStats.stress - 10, 0, 100);
  const receipts: string[] = ['营地热汤分酒（消耗口粮 ×2）：队伍士气 +12，全员压力 -10'];
  for (const c of getPresentCompanions(state)) {
    c.stress = clamp(c.stress - 10, 0, 100);
    c.trust = clamp(c.trust + 3, 0, 100);
  }
  checkSecretUnlocks(state, receipts);
  state.pendingEvents = [...state.pendingEvents, ...receipts].slice(-5);
  pushChronicle(state, { kind: 'camp_drift', text: receipts.join(' · ') });
  return state;
}

export function refreshMarketRumorsDeterministic(prev: GameState): GameState {
  if (!getNode(prev.nodeId).hasMarket || prev.lastMarketRefreshDay >= prev.day) return prev;
  if (prev.caravan.gold < 10) return prev;
  const state: GameState = structuredClone(prev);
  state.caravan.gold -= 10;
  state.lastMarketRefreshDay = state.day;
  const receipts = ['酒馆买酒打探风声（-10 第纳尔，推进 2 小时）'];
  advanceHours(state, 2, receipts);

  const bonusRoll = Math.random();
  if (bonusRoll < 0.45) {
    state.renownPoints += 1;
    receipts.push('从醉酒商贩套出一条商路暗道：历练点 +1');
  } else if (bonusRoll < 0.8) {
    const torch = state.inventory.find((i) => i.id === 'torch');
    if (torch) torch.qty += 2;
    receipts.push('顺手低价收了两把松脂火把（火把 +2）');
  } else {
    state.factions.night_crows = clamp(state.factions.night_crows + 6, -100, 100);
    receipts.push('替夜鸦眼线传了一句口信：夜鸦兄弟会声望 +6');
  }

  state.pendingEvents = [...state.pendingEvents, ...receipts].slice(-5);
  pushChronicle(state, { kind: 'system_receipt', text: receipts.join(' · ') });
  return state;
}

export function useItemDeterministic(
  prev: GameState,
  itemId: string,
  targetCompanionId?: string
): GameState {
  const state: GameState = structuredClone(prev);
  const item = state.inventory.find((i) => i.id === itemId);
  if (!item || item.qty <= 0) return prev;

  const hasTriage = state.unlockedPerks.includes('field_triage');
  const bonusHeal = hasTriage ? 6 : 0;
  const bonusCalm = hasTriage ? 5 : 0;

  const target = targetCompanionId
    ? state.companions.find((c) => c.id === targetCompanionId && c.recruited && c.alive && !c.departed)
    : null;

  let msg = '';
  if (itemId === 'bandage') {
    item.qty -= 1;
    const healAmt = 14 + bonusHeal;
    if (target) {
      target.hp = clamp(target.hp + healAmt, 0, target.maxHp);
      target.injuries = target.injuries.filter((i) => i !== '臂部撕裂(-1武力)');
      target.trust = clamp(target.trust + 4, 0, 100);
      msg = `为【${target.name}】包扎止血亚麻绷带（HP +${healAmt}，信任 +4）`;
    } else {
      state.playerStats.hp = clamp(state.playerStats.hp + healAmt, 0, state.playerStats.maxHp);
      msg = `为自己包扎止血亚麻绷带（HP +${healAmt}）`;
    }
  } else if (itemId === 'herb_poultice') {
    item.qty -= 1;
    const calmAmt = 18 + bonusCalm;
    if (target) {
      target.stress = clamp(target.stress - calmAmt, 0, 100);
      target.injuries = target.injuries.filter((i) => i !== '伤口化脓');
      target.trust = clamp(target.trust + 5, 0, 100);
      msg = `让【${target.name}】敷上安神苦艾膏（压力 -${calmAmt}，清除化脓，信任 +5）`;
    } else {
      state.playerStats.stress = clamp(state.playerStats.stress - calmAmt, 0, 100);
      msg = `服下安神苦艾膏（压力 -${calmAmt}）`;
    }
  } else if (itemId === 'incense') {
    const caster =
      target && target.maxSpellSlots > 0
        ? target
        : state.companions.find((c) => c.recruited && c.alive && !c.departed && c.maxSpellSlots > 0);
    if (!caster || caster.spellSlots >= caster.maxSpellSlots) return prev;
    item.qty -= 1;
    caster.spellSlots = clamp(caster.spellSlots + 1, 0, caster.maxSpellSlots);
    msg = `点燃灰烬祈祷熏香：【${caster.name}】恢复 1 个法术位（${caster.spellSlots}/${caster.maxSpellSlots}）`;
  } else if (itemId === 'silver_bolts') {
    const ranger = state.companions.find((c) => c.id === 'kael' && c.recruited && c.alive && !c.departed);
    if (!ranger) return prev;
    item.qty -= 1;
    ranger.ammo = clamp(ranger.ammo + 4, 0, ranger.maxAmmo);
    msg = `向凯尔补充镀银弩矢（箭矢 +4 → ${ranger.ammo}/${ranger.maxAmmo}）`;
  } else if (itemId === 'repair_kit') {
    if (state.caravan.hull >= state.caravan.maxHull) return prev;
    item.qty -= 1;
    state.caravan.hull = clamp(state.caravan.hull + 20, 0, state.caravan.maxHull);
    msg = `动用修补包加固轮轴与木板（车体耐久 +20 → ${state.caravan.hull}/${state.caravan.maxHull}）`;
  } else {
    return prev;
  }

  state.pendingEvents = [...state.pendingEvents, msg].slice(-5);
  pushChronicle(state, { kind: 'system_receipt', text: msg });
  return state;
}

export function buySupplyDeterministic(prev: GameState, kind: 'rations' | 'fuel' | string): GameState {
  if (!getNode(prev.nodeId).hasMarket) return prev;
  const state: GameState = structuredClone(prev);
  let msg = '';
  if (kind === 'rations') {
    if (state.caravan.gold < 18) return prev;
    state.caravan.gold -= 18;
    state.caravan.rations += 4;
    msg = '集镇采买：口粮 ×4（-18 第纳尔）';
  } else if (kind === 'fuel') {
    if (state.caravan.gold < 16) return prev;
    state.caravan.gold -= 16;
    state.caravan.fuel += 3;
    msg = '集镇采买：灯油与干草料 ×3（-16 第纳尔）';
  } else {
    const item = state.inventory.find((i) => i.id === kind);
    if (!item) return prev;
    const price = getItemBuyPrice(state, item.id, item.price);
    if (state.caravan.gold < price) return prev;
    state.caravan.gold -= price;
    item.qty += 1;
    msg = `集镇采买：【${item.name}】×1（-${price} 第纳尔）`;
  }
  pushChronicle(state, { kind: 'system_receipt', text: msg });
  return state;
}

export function sellTradeItemDeterministic(prev: GameState, itemId: string): GameState {
  if (!getNode(prev.nodeId).hasMarket) return prev;
  const state: GameState = structuredClone(prev);
  const item = state.inventory.find((i) => i.id === itemId && i.category === 'trade');
  if (!item || item.qty <= 0) return prev;
  const sellPrice = getItemSellPrice(state, item.id);
  item.qty -= 1;
  state.caravan.gold += sellPrice;
  pushChronicle(state, {
    kind: 'system_receipt',
    text: `黑市出手：【${item.name}】×1（+${sellPrice} 第纳尔）`,
  });
  return state;
}

export function upgradeFacilityDeterministic(
  prev: GameState,
  facility: 'wagonsLevel' | 'forgeLevel' | 'infirmaryLevel'
): GameState {
  const state: GameState = structuredClone(prev);
  const scrap = state.inventory.find((i) => i.id === 'iron_scrap');
  if (facility === 'wagonsLevel') {
    if (state.caravan.wagonsLevel >= 3 || state.caravan.gold < 75) return prev;
    state.caravan.gold -= 75;
    state.caravan.wagonsLevel += 1;
    state.caravan.maxHull += 20;
    state.caravan.hull += 20;
    pushChronicle(state, {
      kind: 'system_receipt',
      text: `大篷车升级至 Lv.${state.caravan.wagonsLevel}（车体上限 +20）`,
    });
  } else if (facility === 'forgeLevel') {
    if (state.caravan.forgeLevel >= 2 || state.caravan.gold < 60 || !scrap || scrap.qty < 1) return prev;
    state.caravan.gold -= 60;
    scrap.qty -= 1;
    state.caravan.forgeLevel += 1;
    pushChronicle(state, {
      kind: 'system_receipt',
      text: '随车铁匠炉升级至 Lv.2（每日修车效率提高）',
    });
  } else if (facility === 'infirmaryLevel') {
    if (state.caravan.infirmaryLevel >= 2 || state.caravan.gold < 60) return prev;
    state.caravan.gold -= 60;
    state.caravan.infirmaryLevel += 1;
    pushChronicle(state, {
      kind: 'system_receipt',
      text: '医疗篷车升级至 Lv.2（休整伤势恢复加速）',
    });
  }
  return state;
}

export function unlockPerkDeterministic(prev: GameState, perkId: PerkId): GameState {
  const perk = PERK_CATALOG.find((p) => p.id === perkId);
  if (!perk || prev.unlockedPerks.includes(perkId) || prev.renownPoints < perk.cost) return prev;
  const state: GameState = structuredClone(prev);
  state.renownPoints -= perk.cost;
  state.unlockedPerks.push(perkId);
  pushChronicle(state, {
    kind: 'system_receipt',
    text: `解锁行会专精【${perk.name}】：${perk.desc}`,
  });
  return state;
}

export function toggleEquipRelicDeterministic(prev: GameState, relicId: RelicId): GameState {
  if (prev.sceneMode === 'crisis' || prev.activeDilemma) return prev;
  if (!prev.unlockedRelics.includes(relicId)) return prev;
  const relic = RELIC_CATALOG.find((r) => r.id === relicId);
  if (!relic) return prev;

  const state: GameState = structuredClone(prev);
  if (state.equippedRelics.includes(relicId)) {
    state.equippedRelics = state.equippedRelics.filter((id) => id !== relicId);
    pushChronicle(state, {
      kind: 'system_receipt',
      text: `遗物匣调整：已卸下【${relic.name}】`,
    });
    return state;
  }

  if (state.equippedRelics.length >= 2) {
    state.equippedRelics = [state.equippedRelics[1], relicId];
  } else {
    state.equippedRelics = [...state.equippedRelics, relicId];
  }
  pushChronicle(state, {
    kind: 'system_receipt',
    text: `遗物匣镶嵌：【${relic.name}】已激活（${relic.effectSummary}）`,
  });
  return state;
}

export function performCampCounselDeterministic(
  prev: GameState,
  companionId: string
): GameState {
  if (prev.sceneMode === 'crisis' || prev.activeDilemma) return prev;
  if (prev.lastCampOrderDay >= prev.day) return prev;
  const target = prev.companions.find(
    (c) => c.id === companionId && c.recruited && c.alive && !c.departed
  );
  if (!target || target.assignment === 'forage') return prev;

  const state: GameState = structuredClone(prev);
  const comp = state.companions.find((c) => c.id === companionId)!;
  state.lastCampOrderDay = state.day;
  comp.trust = clamp(comp.trust + 5, 0, 100);
  comp.stress = clamp(comp.stress - 6, 0, 100);
  state.playerStats.stress = clamp(state.playerStats.stress - 4, 0, 100);

  let counselLine = '“放心，今晚我的眼睛和刀都不会离开营地外围。”';
  let counselTone = '沉稳回应';
  let bonusReceipt = '';

  if (comp.id === 'aldric' || comp.id === 'baron') {
    state.campBuff = 'sharpened_blades';
    counselLine =
      comp.id === 'aldric'
        ? '“盾沿刚刚重新敲紧了铜铆钉。下一仗不管谁拦路，我替大伙顶住第一下。”'
        : '“铁锹锋口刚在石头上磨出白刃——活人死人来一个我拍扁一个。”';
    counselTone = '战前砥砺';
    bonusReceipt = '获得战术整备【锋锐擦刃】（下场战斗首击伤害 +4）';
  } else if (comp.id === 'mira') {
    state.campBuff = 'sharpened_blades';
    state.caravan.hull = clamp(state.caravan.hull + 6, 0, state.caravan.maxHull);
    counselLine = '“车轴暗榫我顺手又加固了一遍，顺便替你们磨亮了兵器锋口！”';
    counselTone = '炉火笃定';
    bonusReceipt = '车体耐久 +6，并获得【锋锐擦刃】（下场战斗首击伤害 +4）';
  } else if (comp.id === 'kael') {
    state.campBuff = 'watchful_eyes';
    counselLine = '“半里外的风声我都听过了，明天往前探路时看我手势，别踩进暗桩。”';
    counselTone = '低声预警';
    bonusReceipt = '获得战术整备【哨戒预警】（下次探索搜刮检定 +2）';
  } else {
    state.campBuff = 'blessed_wards';
    state.playerStats.hp = clamp(state.playerStats.hp + 4, 0, state.playerStats.maxHp);
    for (const c of getAliveCompanions(state)) {
      c.hp = clamp(c.hp + 4, 0, c.maxHp);
    }
    counselLine =
      comp.id === 'vespera'
        ? '“别用那种眼神看我，只是替诸位换了一遍干净绷带与止痛药粉——记账上的。”'
        : '“愿微光照看这支残破的车队……先把旧伤重新包扎妥当吧。”';
    counselTone = comp.id === 'vespera' ? '克制务实' : '温柔祈祝';
    bonusReceipt = '全员即时清创包扎（HP +4）';
  }

  const receipts = [
    `篝火夜谈 · 与【${comp.name}】点验战备（信任 +5、压力 -6）`,
    bonusReceipt,
  ];
  checkSecretUnlocks(state, receipts);
  pushChronicle(state, {
    kind: 'speech',
    speakerId: comp.id,
    speakerName: comp.name,
    speakerPortrait: comp.portrait,
    tone: counselTone,
    text: counselLine.replace(/^“|”$/g, ''),
  });
  pushChronicle(state, { kind: 'camp_drift', text: receipts.join(' · ') });
  state.pendingEvents = [...state.pendingEvents, ...receipts].slice(-5);
  return state;
}

export function craftSilverBoltsDeterministic(prev: GameState): GameState {
  if (prev.sceneMode === 'crisis' || prev.activeDilemma) return prev;
  const mira = prev.companions.find(
    (c) => c.id === 'mira' && c.recruited && c.alive && !c.departed && c.assignment !== 'forage'
  );
  const kael = prev.companions.find(
    (c) => c.id === 'kael' && c.recruited && c.alive && !c.departed && c.assignment !== 'forage'
  );
  const scrap = prev.inventory.find((i) => i.id === 'iron_scrap');
  if (!mira || !kael || !scrap || scrap.qty < 1 || kael.ammo >= kael.maxAmmo) return prev;

  const state: GameState = structuredClone(prev);
  const sItem = state.inventory.find((i) => i.id === 'iron_scrap')!;
  const sKael = state.companions.find((c) => c.id === 'kael')!;
  const sMira = state.companions.find((c) => c.id === 'mira')!;
  sItem.qty -= 1;
  sKael.ammo = clamp(sKael.ammo + 4, 0, sKael.maxAmmo);
  sMira.trust = clamp(sMira.trust + 3, 0, 100);
  sKael.trust = clamp(sKael.trust + 2, 0, 100);
  const msg = `羁绊锻造【炉火与银羽】：消耗粗炼铁锭 ×1，米拉随车替凯尔打磨镀银弩矢 +4（当前 ${sKael.ammo}/${sKael.maxAmmo}）`;
  state.pendingEvents = [...state.pendingEvents, msg].slice(-5);
  pushChronicle(state, { kind: 'system_receipt', text: msg });
  return state;
}

export function recruitCompanionDeterministic(prev: GameState, companionId: string): GameState {
  if (!getNode(prev.nodeId).hasMarket) return prev;
  if (getAliveCompanions(prev).length >= 4) return prev;
  const state: GameState = structuredClone(prev);
  const comp = state.companions.find((c) => c.id === companionId && !c.recruited && c.alive);
  if (!comp) return prev;
  const cost = comp.recruitCost ?? 60;
  if (state.caravan.gold < cost) return prev;
  state.caravan.gold -= cost;
  comp.recruited = true;
  comp.assignment = 'escort';
  const msg = `酒馆招募新同伴：【${comp.name}（${comp.title}）】签约入队（-${cost} 第纳尔，日薪 ${comp.dailyWage}G）`;
  state.pendingEvents = [...state.pendingEvents, msg].slice(-5);
  pushChronicle(state, { kind: 'system_receipt', text: msg });
  return state;
}

export function setCompanionAssignmentDeterministic(
  prev: GameState,
  companionId: string,
  assignment: AssignmentType
): GameState {
  const state: GameState = structuredClone(prev);
  const c = state.companions.find((x) => x.id === companionId && x.recruited && x.alive && !x.departed);
  if (!c) return prev;
  c.assignment = assignment;
  const labels: Record<AssignmentType, string> = {
    escort: '随队同行（在场）',
    guard: '留守哨戒',
    forage: '外出踩点搜刮',
    forge: '修车锻造',
    rest: '篷内养伤',
  };
  const msg = `排班调整：【${c.name}】改为「${labels[assignment]}」`;
  state.pendingEvents = [...state.pendingEvents, msg].slice(-5);
  pushChronicle(state, { kind: 'system_receipt', text: msg });
  return state;
}

export function acceptContractDeterministic(prev: GameState, contractId: string): GameState {
  const state: GameState = structuredClone(prev);
  const ct = state.contracts.find((c) => c.id === contractId && c.status === 'available');
  if (!ct) return prev;
  if (ct.minChapter && state.chapter < ct.minChapter) return prev;
  ct.status = 'active';
  const receipts = [`接取委托：【${ct.title}】（限时第 ${ct.deadlineDay} 天前完成）`];
  if (ct.moralTag === 'dirty') {
    const aldric = state.companions.find((c) => c.id === 'aldric' && c.recruited && c.alive && !c.departed);
    if (aldric) {
      aldric.trust = clamp(aldric.trust - 6, 0, 100);
      aldric.stress = clamp(aldric.stress + 6, 0, 100);
      receipts.push('奥德里克冷冷瞥了一眼暗单密函（信任 -6）');
    }
  }
  state.pendingEvents = [...state.pendingEvents, ...receipts].slice(-5);
  pushChronicle(state, { kind: 'system_receipt', text: receipts.join(' · ') });
  return state;
}

export function sendRavenDeterministic(prev: GameState, companionId: string, text: string): GameState {
  const trimmed = text.trim();
  if (!trimmed) return prev;
  const state: GameState = structuredClone(prev);
  const c = state.companions.find((x) => x.id === companionId && x.recruited && x.alive && !x.departed);
  if (!c) return prev;

  const isBusy = c.assignment === 'forage' || state.sceneMode === 'crisis' || c.hp < 12;
  const msg = {
    id: uid('raven'),
    companionId: c.id,
    companionName: c.name,
    sentAt: `第${state.day}天 ${String(state.hour).padStart(2, '0')}:00`,
    text: trimmed,
    status: isBusy ? ('held_busy' as const) : ('delivered' as const),
    reply: isBusy
      ? undefined
      : `“信已收到。我正在按你吩咐行事——${trimmed.slice(0, 12)}，回头见。”`,
  };
  state.ravens = [msg, ...state.ravens].slice(0, 15);
  pushChronicle(state, {
    kind: 'system_receipt',
    text: isBusy
      ? `渡鸦扣押（0 Token）：【${c.name}】当前外出探险或状态受阻，信笺暂存未读，待其安全归位后放行。`
      : `渡鸦送达：【${c.name}】已收到传讯并回信。`,
  });
  return state;
}

export interface AiTurnPayload {
  verdict: 'ALLOWED_CONVERSATION' | 'IMPROVISED_CHECK' | 'NEGOTIATE_TRUCE' | 'REJECTED_GODMODE';
  judgeReason: string;
  rollRecord: DiceRollRecord | null;
  consumedItemId: string | null;
  trucePaidGold?: number;
  truceResolved?: boolean;
  narration: string;
  speeches: Array<{ companionId: string; name: string; line: string; tone: string }>;
  suggestedChoices: SuggestedChoice[];
  clampedDeltas: {
    playerHpDelta: number;
    playerStressDelta: number;
    moraleDelta: number;
    factionShift?: { factionId: FactionId; delta: number } | null;
    companionDeltas: Array<{ companionId: string; trustDelta: number; stressDelta: number }>;
  };
}

export function applyAiTurnOutcome(
  prev: GameState,
  playerInput: string,
  res: AiTurnPayload
): GameState {
  const state: GameState = structuredClone(prev);

  pushChronicle(state, {
    kind: 'player',
    text: playerInput,
  });

  if (res.verdict === 'REJECTED_GODMODE') {
    pushChronicle(state, {
      kind: 'rejection',
      text: `规则铁律拦截：${res.judgeReason}`,
    });
  }

  if (res.consumedItemId) {
    const item = state.inventory.find((i) => i.id === res.consumedItemId && i.qty > 0);
    if (item) item.qty -= 1;
  }

  const receipts: string[] = [];

  if (res.trucePaidGold && res.trucePaidGold > 0 && state.caravan.gold >= res.trucePaidGold) {
    state.caravan.gold -= res.trucePaidGold;
    receipts.push(`交涉买路：支付 ${res.trucePaidGold} 第纳尔`);
  }

  if (res.truceResolved && state.activeEncounter) {
    const encName = state.activeEncounter.name;
    state.activeEncounter = null;
    state.sceneMode = getNode(state.nodeId).hasMarket ? 'town' : 'camp';
    state.renownPoints += 1;
    receipts.push(`谈判达成停火！成功化解与【${encName}】的对峙，历练点 +1`);
  }

  if (res.rollRecord) {
    pushChronicle(state, {
      kind: 'dice_check',
      text: `即兴裁定（${res.judgeReason}）`,
      roll: res.rollRecord,
    });
    if (res.rollRecord.outcome === 'CRITICAL' || res.rollRecord.outcome === 'SUCCESS') {
      if (state.activeEncounter) {
        const dmg = res.rollRecord.outcome === 'CRITICAL' ? 18 : 12;
        state.activeEncounter.hp = Math.max(0, state.activeEncounter.hp - dmg);
        state.activeEncounter.suppressed = true;
        receipts.push(`即兴战术重创【${state.activeEncounter.name}】-${dmg} HP 并压制敌势`);
        if (state.activeEncounter.hp <= 0) {
          const bossId = state.activeEncounter.isBoss ? state.activeEncounter.templateId : undefined;
          state.activeEncounter = null;
          state.sceneMode = getNode(state.nodeId).hasMarket ? 'town' : 'camp';
          state.killsCount += 1;
          state.renownPoints += bossId ? 3 : 1;
          if (bossId && !state.chapterVictoryClaimed) {
            state.chapterVictoryClaimed = true;
          }
          receipts.push('凭借奇谋直接瓦解了敌方战线！');
          resolveContractCompletion(state, state.nodeId, receipts, bossId);
        }
      } else if (state.sceneMode === 'crisis') {
        state.sceneMode = getNode(state.nodeId).hasMarket ? 'town' : 'camp';
      }
    }
  }

  if (res.narration) {
    pushChronicle(state, {
      kind: 'narration',
      text: res.narration,
    });
  }

  const presentIds = new Set(getPresentCompanions(state).map((c) => c.id));
  for (const sp of res.speeches || []) {
    if (!presentIds.has(sp.companionId)) continue;
    const comp = state.companions.find((c) => c.id === sp.companionId);
    pushChronicle(state, {
      kind: 'speech',
      speakerId: comp?.id || sp.companionId,
      speakerName: comp?.name || sp.name,
      speakerPortrait: comp?.portrait,
      tone: sp.tone,
      text: sp.line,
    });
  }

  state.playerStats.hp = clamp(state.playerStats.hp + res.clampedDeltas.playerHpDelta, 0, state.playerStats.maxHp);
  state.playerStats.stress = clamp(state.playerStats.stress + res.clampedDeltas.playerStressDelta, 0, 100);
  state.caravan.morale = clamp(state.caravan.morale + res.clampedDeltas.moraleDelta, 0, 100);

  if (res.clampedDeltas.factionShift && res.clampedDeltas.factionShift.delta !== 0) {
    const fs = res.clampedDeltas.factionShift;
    state.factions[fs.factionId] = clamp((state.factions[fs.factionId] ?? 0) + fs.delta, -100, 100);
  }

  for (const cd of res.clampedDeltas.companionDeltas || []) {
    if (!presentIds.has(cd.companionId)) continue;
    const c = state.companions.find((x) => x.id === cd.companionId);
    if (!c) continue;
    c.trust = clamp(c.trust + cd.trustDelta, 0, 100);
    c.stress = clamp(c.stress + cd.stressDelta, 0, 100);
    checkCompanionBreakOrDeath(state, c, receipts);
  }

  advanceHours(state, 1, receipts);
  checkSecretUnlocks(state, receipts);

  if (receipts.length > 0) {
    pushChronicle(state, { kind: 'system_receipt', text: receipts.join(' · ') });
  }

  if (state.playerStats.hp <= 0) {
    state.screen = 'GAME_OVER';
    state.gameOverReason = '你在残酷的边境旅程中流尽了最后一滴血。';
  }

  state.pendingEvents = [];
  if (res.suggestedChoices && res.suggestedChoices.length > 0) {
    state.suggestedChoices = res.suggestedChoices;
  }

  return state;
}

export function buildWorldSnapshot(state: GameState) {
  const node = getNode(state.nodeId);
  const activeContract = state.contracts.find((c) => c.status === 'active') || null;
  const present = getPresentCompanions(state);
  const absent = getAbsentCompanions(state);

  return {
    chapter: state.chapter,
    chapterTitle: state.chapterTitle,
    day: state.day,
    hour: state.hour,
    weather: state.weather,
    nodeId: node.id,
    nodeName: node.name,
    nodeDesc: node.desc,
    sceneMode: state.sceneMode,
    threatLevel: state.threatLevel,
    activeEncounter: state.activeEncounter
      ? `${state.activeEncounter.name}（HP ${state.activeEncounter.hp}/${state.activeEncounter.maxHp}${state.activeEncounter.negotiable ? ' · 可议和/贿赂' : ' · 死战不可谈判'} · 特性:${state.activeEncounter.trait}）`
      : null,
    encounterNegotiable: Boolean(state.activeEncounter?.negotiable),
    playerName: state.playerName,
    playerOrigin: state.originTitle,
    playerStats: state.playerStats,
    caravan: state.caravan,
    equippedRelics: state.equippedRelics.map(
      (id) => RELIC_CATALOG.find((r) => r.id === id)?.name || id
    ),
    activeBondSynergies: getActiveBondSynergies(state, 'combat').map((s) => s.name),
    factions: state.factions,
    inventory: state.inventory.map((i) => ({ id: i.id, name: i.name, qty: i.qty, desc: i.desc })),
    presentCompanions: present.map((c) => ({
      id: c.id,
      name: c.name,
      role: c.role,
      hp: c.hp,
      maxHp: c.maxHp,
      stress: c.stress,
      trust: c.trust,
      spellSlots: c.spellSlots,
      maxSpellSlots: c.maxSpellSlots,
      injuries: c.injuries,
      quirks: c.quirks,
      personaPrompt: c.personaPrompt,
      unlockedSecretSummary: c.secrets
        .filter((s) => s.tier <= c.secretTier)
        .map((s) => `${s.title}: ${s.text}`)
        .join('；'),
    })),
    absentCompanions: absent.map((c) => ({
      name: c.name,
      locationLabel: c.assignment === 'forage' ? '周边荒野踩点' : '车队营地内',
      activity: c.assignment,
    })),
    activeContractTitle: activeContract ? `${activeContract.title}（目标：${activeContract.targetNodeName}）` : null,
    pendingEvents: state.pendingEvents,
    recentChronicle: state.chronicle.slice(-8).map((h) => ({
      role: h.kind === 'player' ? state.playerName : h.speakerName || '旁白',
      text: h.text,
    })),
  };
}
