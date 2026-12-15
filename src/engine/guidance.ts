import { getActiveBondSynergies, getAliveCompanions, getNode, getPresentCompanions } from './reducer';
import { GameState, SkirmishActionType } from './types';

export interface GuidanceCta {
  kind:
    | 'open_tab_satchel'
    | 'open_tab_atlas'
    | 'open_tab_roster'
    | 'run_explore'
    | 'run_short_rest'
    | 'run_camp_rest'
    | 'run_skirmish';
  label: string;
  targetNodeId?: string;
  skirmishAction?: SkirmishActionType;
}

export interface GuidanceRecommendation {
  id: string;
  badge: string;
  tone: 'amber' | 'crimson' | 'emerald';
  title: string;
  detail: string;
  highlightKey?:
    | 'dilemma'
    | 'explore'
    | 'short_rest'
    | 'camp_rest'
    | SkirmishActionType;
  cta?: GuidanceCta;
}

export interface CombatActionItem {
  action: SkirmishActionType;
  label: string;
  hint: string;
  tone: 'crimson' | 'brass' | 'emerald' | 'azure' | 'flame' | 'neutral';
  sfx: 'sword' | 'click' | 'spell' | 'heal' | 'scroll' | 'dice';
  isWeaknessCounter: boolean;
  isEmergency?: boolean;
  itemIconId?: string;
  qtyBadge?: string;
}

export interface CombatActionGroups {
  pinned: CombatActionItem[];
  companionSkills: CombatActionItem[];
  combosAndItems: CombatActionItem[];
  retreatAction: CombatActionItem;
}

export function getCombatActionGroups(state: GameState): CombatActionGroups {
  const encounter = state.activeEncounter;
  const weakness = encounter?.weaknessTag;
  const present = getPresentCompanions(state);

  const fireOilQty = state.inventory.find((i) => i.id === 'fire_oil')?.qty ?? 0;
  const smokeQty = state.inventory.find((i) => i.id === 'smoke_powder')?.qty ?? 0;
  const scrollQty = state.inventory.find((i) => i.id === 'scroll_fireball')?.qty ?? 0;

  const aldricPresent = present.find((c) => c.id === 'aldric');
  const kaelPresent = present.find((c) => c.id === 'kael' && c.ammo > 0);
  const miraPresent = present.find((c) => c.id === 'mira');
  const baronPresent = present.find((c) => c.id === 'baron');
  const anyCaster = present.find((c) => c.maxSpellSlots > 0);
  const readyCaster = present.find((c) => c.spellSlots > 0);
  const vesperaReady = present.find((c) => c.id === 'vespera' && c.spellSlots > 0);

  const synergies = getActiveBondSynergies(state, 'combat');
  const hasShieldAlchemist =
    synergies.some((s) => s.id === 'shield_and_alchemist') && Boolean(vesperaReady);
  const hasForgeSilver =
    synergies.some((s) => s.id === 'forge_and_silver') && Boolean(kaelPresent);
  const hasVigilSpade = synergies.some((s) => s.id === 'vigil_and_spade');

  const criticallyHurt =
    state.playerStats.hp <= state.playerStats.maxHp * 0.4 ||
    present.some((c) => c.hp <= c.maxHp * 0.4);

  const strike: CombatActionItem = {
    action: 'strike',
    label: '协同强攻（2d6武力）',
    hint: '2d6 武力协同强攻 · 命中造成 6~11 点伤害；大成功可顺势压制敌人',
    tone: 'crimson',
    sfx: 'sword',
    isWeaknessCounter: false,
  };

  const companionSkills: CombatActionItem[] = [];
  if (aldricPresent) {
    companionSkills.push({
      action: 'shield_wall',
      label: '奥德里克·重盾护阵',
      hint: '奥德里克架起塔盾 · 本回合获得守备减伤并压制敌方攻势',
      tone: 'brass',
      sfx: 'click',
      isWeaknessCounter: false,
    });
  }
  if (kaelPresent) {
    companionSkills.push({
      action: 'snipe',
      label: `凯尔·冷箭狙杀（矢 ${kaelPresent.ammo}）`,
      hint: '消耗 1 枚镀银弩矢 · 高精度远程穿透打击（克制怕银弱点目标）',
      tone: 'emerald',
      sfx: 'sword',
      isWeaknessCounter: weakness === 'silver_bolts',
    });
  }
  if (miraPresent) {
    companionSkills.push({
      action: 'anvil_smash',
      label: '米拉·铁锤破甲',
      hint: '米拉挥动重锻锤猛击 · 震碎护甲并强制压制敌方一回合',
      tone: 'flame',
      sfx: 'sword',
      isWeaknessCounter: false,
    });
  }
  if (baronPresent) {
    companionSkills.push({
      action: 'shovel_rend',
      label: '巴隆·铁锹破防',
      hint: '巴隆掘墓铁锹重劈 · 专攻尸鬼与不死族关节要害',
      tone: 'neutral',
      sfx: 'sword',
      isWeaknessCounter: false,
    });
  }
  if (anyCaster) {
    companionSkills.push({
      action: 'cantrip',
      label: `${anyCaster.name}·0环戏法`,
      hint: '0 环戏法不消耗法术位 · 稳定造成轻度奥术/圣光伤害',
      tone: 'azure',
      sfx: 'spell',
      isWeaknessCounter: weakness === 'spell' && !readyCaster,
    });
  }
  if (readyCaster) {
    companionSkills.push({
      action: 'spell',
      label: `1环曳光圣击（位 ${readyCaster.spellSlots}）`,
      hint: '消耗 1 个 1 环法术位 · 爆发奥术/圣火重创并克制灵体目标',
      tone: 'azure',
      sfx: 'spell',
      isWeaknessCounter: weakness === 'spell',
    });
    companionSkills.push({
      action: 'spell_heal',
      label: '1环疗伤真言',
      hint: '消耗 1 个 1 环法术位 · 立即治疗主角与重伤同伴',
      tone: 'emerald',
      sfx: 'heal',
      isWeaknessCounter: false,
      isEmergency: criticallyHurt,
    });
  }

  const combosAndItems: CombatActionItem[] = [];
  if (hasShieldAlchemist) {
    combosAndItems.push({
      action: 'combo_shield_alchemist',
      label: '合击·盾护淬火',
      hint: '合击·盾护淬火：消耗维斯佩拉 1 法术位，造成 16+学识 高额伤害并护阵+压制',
      tone: 'brass',
      sfx: 'spell',
      isWeaknessCounter: weakness === 'spell',
    });
  }
  if (hasForgeSilver) {
    combosAndItems.push({
      action: 'combo_forge_silver',
      label: '合击·破甲穿心矢',
      hint: '合击·破甲穿心矢：消耗 1 枚弩矢，米拉震甲配合凯尔穿透射击造成 18+武力 伤害并压制',
      tone: 'emerald',
      sfx: 'sword',
      isWeaknessCounter: weakness === 'silver_bolts',
    });
  }
  if (hasVigilSpade) {
    combosAndItems.push({
      action: 'combo_vigil_spade',
      label: '合击·安魂净葬',
      hint: '合击·安魂净葬（0消耗）：瑟拉与巴隆夹击敌阵，同时在场全员回血 +6、压力 -5',
      tone: 'azure',
      sfx: 'heal',
      isWeaknessCounter: false,
    });
  }
  if (scrollQty > 0) {
    combosAndItems.push({
      action: 'scroll_fireball',
      label: `火球术残卷（×${scrollQty}）`,
      hint: '焚毁 1 张火球术残卷 · 造成巨额烈焰范围伤害并压制首领',
      tone: 'flame',
      sfx: 'scroll',
      isWeaknessCounter: weakness === 'fire_oil',
      itemIconId: 'scroll_fireball',
    });
  }
  if (fireOilQty > 0) {
    combosAndItems.push({
      action: 'fire_oil',
      label: `投掷火油（×${fireOilQty}）`,
      hint: '消耗 1 瓶火油 · 灼烧敌人并触发畏火弱点双倍压制',
      tone: 'flame',
      sfx: 'scroll',
      isWeaknessCounter: weakness === 'fire_oil',
      itemIconId: 'fire_oil',
    });
  }
  if (smokeQty > 0) {
    combosAndItems.push({
      action: 'smoke_powder',
      label: `撒石灰粉（×${smokeQty}）`,
      hint: '消耗 1 袋石灰粉 · 致盲敌人并压制其本回合攻势',
      tone: 'neutral',
      sfx: 'click',
      isWeaknessCounter: weakness === 'smoke_powder',
      itemIconId: 'smoke_powder',
    });
  }

  const retreatAction: CombatActionItem = {
    action: 'retreat',
    label: '掩护撤退',
    hint: '2d6 机巧掩护撤离 · 脱离本次遭遇战（可能擦伤大篷车）',
    tone: 'neutral',
    sfx: 'dice',
    isWeaknessCounter: false,
  };

  // Pin Strike + auto-promoted weakness counters (up to 2) + emergency heal if wounded
  const pinned: CombatActionItem[] = [strike];
  const weaknessPromos = [...combosAndItems, ...companionSkills].filter((x) => x.isWeaknessCounter);
  for (const promo of weaknessPromos.slice(0, 2)) {
    if (!pinned.some((p) => p.action === promo.action)) {
      pinned.push(promo);
    }
  }
  const emergencyHeal = companionSkills.find((x) => x.action === 'spell_heal' && x.isEmergency);
  if (emergencyHeal && !pinned.some((p) => p.action === 'spell_heal')) {
    pinned.push(emergencyHeal);
  }

  return {
    pinned,
    companionSkills,
    combosAndItems,
    retreatAction,
  };
}

export function computeNextGuidance(state: GameState): GuidanceRecommendation | null {
  if (state.screen !== 'PLAYING') return null;

  if (state.activeDilemma) {
    return {
      id: `dilemma_${state.activeDilemma.id}`,
      badge: '道路抉择',
      tone: 'amber',
      title: `当前有分歧需要你拿主意：${state.activeDilemma.title}`,
      detail: '从下方择一方案拍板即可推进，不同选择会影响同伴信任与势力风评。',
      highlightKey: 'dilemma',
    };
  }

  if (state.activeEncounter) {
    const groups = getCombatActionGroups(state);
    const bestCounter = groups.pinned.find((item) => item.isWeaknessCounter);
    if (bestCounter) {
      return {
        id: `combat_counter_${state.activeEncounter.templateId}`,
        badge: '克制弱点',
        tone: 'crimson',
        title: `手头正好有克制「${state.activeEncounter.name}」的手段：推荐先用【${bestCounter.label}】`,
        detail: `敌方弱点：${state.activeEncounter.weaknessHint}`,
        highlightKey: bestCounter.action,
        cta: {
          kind: 'run_skirmish',
          label: `立即使用：${bestCounter.label}`,
          skirmishAction: bestCounter.action,
        },
      };
    }
    return {
      id: `combat_strike_${state.activeEncounter.templateId}`,
      badge: '遭遇交锋',
      tone: 'crimson',
      title: `正与「${state.activeEncounter.name}」交锋，可用【协同强攻】或从分组菜单挑同伴战技`,
      detail: `敌方弱点提示：${state.activeEncounter.weaknessHint}${
        state.activeEncounter.negotiable ? '（也可在输入框尝试出钱议和）' : ''
      }`,
      highlightKey: 'strike',
      cta: {
        kind: 'run_skirmish',
        label: '协同强攻（2d6武力）',
        skirmishAction: 'strike',
      },
    };
  }

  const alive = getAliveCompanions(state);
  const currentNode = getNode(state.nodeId);
  const bandageQty = state.inventory.find((i) => i.id === 'bandage')?.qty ?? 0;
  const herbQty = state.inventory.find((i) => i.id === 'herb_poultice')?.qty ?? 0;
  const hasMedical = bandageQty > 0 || herbQty > 0;
  const injuredMember =
    state.playerStats.hp <= state.playerStats.maxHp * 0.38 ||
    alive.some((c) => c.hp <= c.maxHp * 0.38);

  if (injuredMember) {
    if (hasMedical) {
      return {
        id: 'heal_crit',
        badge: '伤势告急',
        tone: 'crimson',
        title: '队内有人重伤垂危，建议先去「行囊」用绷带或草药膏救治',
        detail: '带重伤强行探索极易减员；包扎会直接生效且不额外耗费时辰。',
        highlightKey: 'short_rest',
        cta: {
          kind: 'open_tab_satchel',
          label: '打开行囊施药',
        },
      };
    }
    return {
      id: 'rest_crit',
      badge: '伤势告急',
      tone: 'crimson',
      title: '队内有人生命偏低且暂缺伤药，先「原地短休（2h）」喘口气更稳妥',
      detail: '短休不消耗口粮，可稳定回血与缓解部分精神压力。',
      highlightKey: 'short_rest',
      cta: {
        kind: 'run_short_rest',
        label: '原地短休（2h）',
      },
    };
  }

  const dailyRationsNeed = alive.length + 1;
  const rationRunwayDays = Math.floor(state.caravan.rations / Math.max(1, dailyRationsNeed));
  if (rationRunwayDays <= 1) {
    if (currentNode.hasMarket && state.caravan.gold >= 18) {
      return {
        id: 'buy_rations',
        badge: '口粮紧缺',
        tone: 'amber',
        title: `口粮只够支撑约 ${rationRunwayDays} 天，当前驻地有商市，先去「行囊」买口粮`,
        detail: `队伍每天过夜需消耗 ${dailyRationsNeed} 份口粮，断粮会大跌士气。`,
        cta: {
          kind: 'open_tab_satchel',
          label: '去行囊补给',
        },
      };
    }
    return {
      id: 'forage_rations',
      badge: '口粮紧缺',
      tone: 'amber',
      title: '口粮只够不到 2 天，建议「探索搜刮」寻物资或去商市据点补给',
      detail: '也可以在左侧将一位闲置同伴排班为「踩点」，每天搜回额外口粮。',
      highlightKey: 'explore',
      cta: {
        kind: 'run_explore',
        label: '探索搜刮（2h）',
      },
    };
  }

  if (state.hour >= 21) {
    return {
      id: 'night_camp_rest',
      badge: '夜幕降临',
      tone: 'amber',
      title: '已近深夜，建议「扎营长休（8h）」恢复体力与 1 环法术位',
      detail: '提醒：每日 24:00 会结算全队口粮消耗与同伴日薪，修车或养伤排班也会生效。',
      highlightKey: 'camp_rest',
      cta: {
        kind: 'run_camp_rest',
        label: '扎营长休（8h）',
      },
    };
  }

  const activeContracts = state.contracts.filter((c) => c.status === 'active');
  const remoteContract = activeContracts.find((c) => c.targetNodeId !== state.nodeId);
  const localContract = activeContracts.find((c) => c.targetNodeId === state.nodeId);

  if (state.day === 1 && state.killsCount === 0 && activeContracts.length === 0) {
    return {
      id: 'day1_start',
      badge: '首日启程',
      tone: 'emerald',
      title: '第 1 步：点「探索搜刮（2h）」碰碰运气，或去右侧「舆图」接一份悬赏委托',
      detail: '点左侧同伴名片还能看详档与调换分工；有空记得先点一下免费的「夜谈点验」。',
      highlightKey: 'explore',
      cta: {
        kind: 'open_tab_atlas',
        label: '看舆图与委托',
      },
    };
  }

  if (localContract) {
    return {
      id: `contract_here_${localContract.id}`,
      badge: '悬赏在即',
      tone: 'emerald',
      title: `正处于委托「${localContract.title}」目标地，点「探索搜刮（2h）」即可推进任务`,
      detail: `完成后可得 ${localContract.rewardGold} 第纳尔，限第 ${localContract.deadlineDay} 天前交差。`,
      highlightKey: 'explore',
      cta: {
        kind: 'run_explore',
        label: '立即探索搜刮',
      },
    };
  }

  if (remoteContract) {
    return {
      id: `contract_travel_${remoteContract.id}`,
      badge: '悬赏行程',
      tone: 'emerald',
      title: `已接委托指向「${remoteContract.targetNodeName}」，可切到「舆图」拔营赶路`,
      detail: `赏金 ${remoteContract.rewardGold}G · 限第 ${remoteContract.deadlineDay} 天前完成。`,
      cta: {
        kind: 'open_tab_atlas',
        label: `定位 ${remoteContract.targetNodeName}`,
        targetNodeId: remoteContract.targetNodeId,
      },
    };
  }

  const availableContracts = state.contracts.filter(
    (c) => c.status === 'available' && (!c.minChapter || state.chapter >= c.minChapter)
  );
  if (availableContracts.length > 0) {
    return {
      id: 'pick_contract',
      badge: '赚取赏金',
      tone: 'amber',
      title: '当前暂无接取中的委托，建议去「舆图 → 密约委托板」接一单稳定赚第纳尔',
      detail: '手头也可以直接点「探索搜刮（2h）」在当前驻地摸索战利品。',
      highlightKey: 'explore',
      cta: {
        kind: 'open_tab_atlas',
        label: '查看可接委托',
      },
    };
  }

  return {
    id: 'explore_default',
    badge: '行会巡游',
    tone: 'emerald',
    title: '点「探索搜刮（2h）」搜寻碎疆物资与线索，或切到「舆图」迁徙到下一个据点',
    detail: '遇到自由想尝试的奇谋或对话，直接在底部输入框发话即可。',
    highlightKey: 'explore',
    cta: {
      kind: 'run_explore',
      label: '探索搜刮（2h）',
    },
  };
}
