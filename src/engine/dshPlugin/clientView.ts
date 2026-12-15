// Pure-ES5 Main Views (TitleOriginScreen, GameView, Lobby, AshenStatusFallback, Plugin Export)

export const PLUGIN_VIEW_JS = `
    function normalizeClientGameId(raw) {
      if (typeof raw === 'string') return raw.trim();
      if (raw && typeof raw === 'object') {
        if (typeof raw.gameId === 'string') return raw.gameId.trim();
        if (typeof raw.id === 'string') return raw.id.trim();
      }
      return '';
    }

    var SCENE_MODE_LABEL = {
      camp: '篝火驻扎',
      town: '集镇交涉',
      explore: '荒野潜行',
      crisis: '遭遇危机'
    };

    var CAMP_BUFF_LABEL = {
      none: { title: '未整备', detail: '每日可点验 1 位在场同伴获取战备增益' },
      sharpened_blades: { title: '锋锐擦刃', detail: '下场战斗首击伤害 +4' },
      watchful_eyes: { title: '哨戒预警', detail: '下次探索搜刮检定 +2' },
      blessed_wards: { title: '清创祈祝', detail: '今日全队已完成战前清创包扎' }
    };

    var OUTCOME_META = {
      CRITICAL: { label: '大成功', color: '#f0cb7f', border: 'rgba(214,169,94,0.7)', bg: '#241e16' },
      SUCCESS: { label: '成功', color: '#8bc897', border: '#4a7054', bg: '#17211a' },
      COSTLY: { label: '代价成功', color: '#e5b066', border: '#785c35', bg: '#211b15' },
      FAILURE: { label: '失利', color: '#e07670', border: '#7a3c40', bg: '#24171a' }
    };

    function getOrderList(world) {
      return (world && world.origins) || [];
    }

    function getCombatActionGroupsClient(st, present, combatSynergyIds, invMap) {
      var enc = st && st.activeEncounter;
      var weakness = enc ? enc.weaknessTag : '';
      var fireOilQty = invMap.fire_oil || 0;
      var smokeQty = invMap.smoke_powder || 0;
      var scrollQty = invMap.scroll_fireball || 0;

      var aldricPres = present.find(function (c) { return c.id === 'aldric'; });
      var kaelPres = present.find(function (c) { return c.id === 'kael' && c.ammo > 0; });
      var miraPres = present.find(function (c) { return c.id === 'mira'; });
      var baronPres = present.find(function (c) { return c.id === 'baron'; });
      var anyCaster = present.find(function (c) { return (c.maxSpellSlots || 0) > 0; });
      var readyCaster = present.find(function (c) { return c.spellSlots > 0; });
      var vesperaReady = present.find(function (c) { return c.id === 'vespera' && c.spellSlots > 0; });

      var hasShieldAlch = combatSynergyIds.indexOf('shield_and_alchemist') >= 0 && Boolean(vesperaReady);
      var hasForgeSilver = combatSynergyIds.indexOf('forge_and_silver') >= 0 && Boolean(kaelPres);
      var hasVigilSpade = combatSynergyIds.indexOf('vigil_and_spade') >= 0;

      var criticallyHurt = (st.playerStats && st.playerStats.hp <= st.playerStats.maxHp * 0.4) ||
        present.some(function (c) { return c.hp <= c.maxHp * 0.4; });

      var strike = {
        action: 'strike',
        label: '协同强攻（2d6武力）',
        hint: '2d6 武力协同强攻 · 命中造成 6~11 点伤害；大成功可顺势压制敌人',
        btnCls: 'ac-btn-danger',
        sfx: 'sword',
        isWeaknessCounter: false
      };

      var companionSkills = [];
      if (aldricPres) {
        companionSkills.push({
          action: 'shield_wall',
          label: '🛡 奥德里克·重盾护阵',
          hint: '奥德里克架起塔盾 · 本回合获得守备减伤并压制敌方攻势',
          btnCls: 'ac-btn-gold',
          sfx: 'click',
          isWeaknessCounter: false
        });
      }
      if (kaelPres) {
        companionSkills.push({
          action: 'snipe',
          label: '🎯 凯尔·冷箭狙杀（矢 ' + kaelPres.ammo + '）',
          hint: '消耗 1 枚镀银弩矢 · 高精度远程穿透打击（克制怕银弱点目标）',
          btnCls: 'ac-btn-emerald',
          sfx: 'sword',
          isWeaknessCounter: weakness === 'silver_bolts'
        });
      }
      if (miraPres) {
        companionSkills.push({
          action: 'anvil_smash',
          label: '🔨 米拉·铁锤破甲',
          hint: '米拉挥动重锻锤猛击 · 震碎护甲并强制压制敌方一回合',
          btnCls: '',
          btnStyle: { borderColor: '#69483b', background: '#241814', color: '#f4dec8' },
          sfx: 'sword',
          isWeaknessCounter: false
        });
      }
      if (baronPres) {
        companionSkills.push({
          action: 'shovel_rend',
          label: '巴隆·铁锹破防',
          hint: '巴隆掘墓铁锹重劈 · 专攻尸鬼与不死族关节要害',
          btnCls: '',
          btnStyle: { borderColor: '#524942', background: '#1d1a17', color: '#e8dfd2' },
          sfx: 'sword',
          isWeaknessCounter: false
        });
      }
      if (anyCaster) {
        companionSkills.push({
          action: 'cantrip',
          label: anyCaster.name + '·0环戏法',
          hint: '0 环戏法不消耗法术位 · 稳定造成轻度奥术/圣光伤害',
          btnCls: 'ac-btn-azure',
          sfx: 'spell',
          isWeaknessCounter: weakness === 'spell' && !readyCaster
        });
      }
      if (readyCaster) {
        companionSkills.push({
          action: 'spell',
          label: '✦ 1环曳光圣击（位 ' + readyCaster.spellSlots + '）',
          hint: '消耗 1 个 1 环法术位 · 爆发奥术/圣火重创并克制灵体目标',
          btnCls: 'ac-btn-azure',
          sfx: 'spell',
          isWeaknessCounter: weakness === 'spell'
        });
        companionSkills.push({
          action: 'spell_heal',
          label: '💚 1环疗伤真言',
          hint: '消耗 1 个 1 环法术位 · 立即治疗主角与重伤同伴',
          btnCls: 'ac-btn-emerald',
          sfx: 'heal',
          isWeaknessCounter: false,
          isEmergency: criticallyHurt
        });
      }

      var combosAndItems = [];
      if (hasShieldAlch) {
        combosAndItems.push({
          action: 'combo_shield_alchemist',
          label: '✦ 合击·盾护淬火',
          hint: '合击·盾护淬火：消耗维斯佩拉 1 法术位，造成 16+学识 高额伤害并同时护阵+压制+士气 +4',
          btnCls: 'ac-btn-gold',
          sfx: 'spell',
          isWeaknessCounter: weakness === 'spell'
        });
      }
      if (hasForgeSilver) {
        combosAndItems.push({
          action: 'combo_forge_silver',
          label: '🎯 合击·破甲穿心矢',
          hint: '合击·破甲穿心矢：消耗 1 枚弩矢，米拉震开甲胄配合凯尔穿透点射造成 18+武力 伤害并压制',
          btnCls: 'ac-btn-emerald',
          sfx: 'sword',
          isWeaknessCounter: weakness === 'silver_bolts'
        });
      }
      if (hasVigilSpade) {
        combosAndItems.push({
          action: 'combo_vigil_spade',
          label: '💚 合击·安魂净葬',
          hint: '合击·安魂净葬（0消耗）：瑟拉与巴隆夹击敌阵，同时在场全员回血 +6、压力 -5',
          btnCls: 'ac-btn-azure',
          sfx: 'heal',
          isWeaknessCounter: false
        });
      }
      if (scrollQty > 0) {
        combosAndItems.push({
          action: 'scroll_fireball',
          label: '火球术残卷（×' + scrollQty + '）',
          hint: '焚毁 1 张火球术残卷 · 造成巨额烈焰范围伤害并压制首领',
          btnCls: '',
          btnStyle: { borderColor: '#9e532b', background: '#2e180e', color: '#fce0c7' },
          sfx: 'scroll',
          isWeaknessCounter: weakness === 'fire_oil',
          itemIconId: 'scroll_fireball',
          itemName: '火球术残卷'
        });
      }
      if (fireOilQty > 0) {
        combosAndItems.push({
          action: 'fire_oil',
          label: '投掷火油（×' + fireOilQty + '）',
          hint: '消耗 1 瓶火油 · 灼烧敌人并触发畏火弱点双倍压制',
          btnCls: '',
          btnStyle: { borderColor: '#6e4a2b', background: '#261a12', color: '#f4dfb6' },
          sfx: 'scroll',
          isWeaknessCounter: weakness === 'fire_oil',
          itemIconId: 'fire_oil',
          itemName: '封蜡火油瓶'
        });
      }
      if (smokeQty > 0) {
        combosAndItems.push({
          action: 'smoke_powder',
          label: '撒石灰粉（×' + smokeQty + '）',
          hint: '消耗 1 袋石灰粉 · 致盲敌人并压制其本回合攻势',
          btnCls: '',
          sfx: 'click',
          isWeaknessCounter: weakness === 'smoke_powder',
          itemIconId: 'smoke_powder',
          itemName: '致盲石灰粉'
        });
      }

      var retreatAction = {
        action: 'retreat',
        label: '掩护撤退',
        hint: '2d6 机巧掩护撤离 · 脱离本次遭遇战（可能擦伤大篷车）',
        btnCls: '',
        sfx: 'dice',
        isWeaknessCounter: false
      };

      var pinned = [strike];
      var promos = combosAndItems.concat(companionSkills).filter(function (x) { return x.isWeaknessCounter; });
      promos.slice(0, 2).forEach(function (promo) {
        if (!pinned.some(function (p) { return p.action === promo.action; })) {
          pinned.push(promo);
        }
      });
      var emergencyHeal = companionSkills.find(function (x) { return x.action === 'spell_heal' && x.isEmergency; });
      if (emergencyHeal && !pinned.some(function (p) { return p.action === 'spell_heal'; })) {
        pinned.push(emergencyHeal);
      }

      return {
        pinned: pinned,
        companionSkills: companionSkills,
        combosAndItems: combosAndItems,
        retreatAction: retreatAction
      };
    }

    function computeNextGuidanceClient(st, node, aliveRecruited, present, combatSynergyIds, invMap) {
      if (!st || !st.started || st.screen === 'GAME_OVER') return null;

      if (st.activeDilemma) {
        return {
          id: 'dilemma_' + st.activeDilemma.id,
          badge: '道路抉择',
          tone: 'amber',
          title: '当前有分歧需要你拿主意：' + st.activeDilemma.title,
          detail: '从下方择一方案拍板即可推进，不同选择会影响同伴信任与势力风评。',
          highlightKey: 'dilemma'
        };
      }

      if (st.activeEncounter) {
        var groups = getCombatActionGroupsClient(st, present, combatSynergyIds, invMap);
        var bestCounter = groups.pinned.find(function (item) { return item.isWeaknessCounter; });
        if (bestCounter) {
          return {
            id: 'combat_counter_' + st.activeEncounter.templateId,
            badge: '克制弱点',
            tone: 'crimson',
            title: '手头正好有克制「' + st.activeEncounter.name + '」的手段：推荐先用【' + bestCounter.label + '】',
            detail: '敌方弱点：' + st.activeEncounter.weaknessHint,
            highlightKey: bestCounter.action,
            cta: { kind: 'run_skirmish', label: '立即使用：' + bestCounter.label, skirmishAction: bestCounter.action, sfx: bestCounter.sfx }
          };
        }
        return {
          id: 'combat_strike_' + st.activeEncounter.templateId,
          badge: '遭遇交锋',
          tone: 'crimson',
          title: '正与「' + st.activeEncounter.name + '」交锋，可用【协同强攻】或从分组菜单挑同伴战技',
          detail: '敌方弱点提示：' + st.activeEncounter.weaknessHint + (st.activeEncounter.negotiable ? '（也可在输入框尝试出钱议和）' : ''),
          highlightKey: 'strike',
          cta: { kind: 'run_skirmish', label: '协同强攻（2d6武力）', skirmishAction: 'strike', sfx: 'sword' }
        };
      }

      var hasMedical = (invMap.bandage || 0) > 0 || (invMap.herb_poultice || 0) > 0;
      var injured = (st.playerStats && st.playerStats.hp <= st.playerStats.maxHp * 0.38) ||
        aliveRecruited.some(function (c) { return c.hp <= c.maxHp * 0.38; });

      if (injured) {
        if (hasMedical) {
          return {
            id: 'heal_crit',
            badge: '伤势告急',
            tone: 'crimson',
            title: '队内有人重伤垂危，建议先去「行囊」用绷带或草药膏救治',
            detail: '带重伤强行探索极易减员；包扎会直接生效且不额外耗费时辰。',
            highlightKey: 'short_rest',
            cta: { kind: 'open_tab_satchel', label: '打开行囊施药' }
          };
        }
        return {
          id: 'rest_crit',
          badge: '伤势告急',
          tone: 'crimson',
          title: '队内有人生命偏低且暂缺伤药，先「原地短休（2h）」喘口气更稳妥',
          detail: '短休不消耗口粮，可稳定回血与缓解部分精神压力。',
          highlightKey: 'short_rest',
          cta: { kind: 'run_short_rest', label: '原地短休（2h）' }
        };
      }

      var dailyRationsNeed = aliveRecruited.length + 1;
      var rationRunwayDays = Math.floor(((st.caravan && st.caravan.rations) || 0) / Math.max(1, dailyRationsNeed));
      if (rationRunwayDays <= 1) {
        if (node && node.hasMarket && st.caravan && st.caravan.gold >= 18) {
          return {
            id: 'buy_rations',
            badge: '口粮紧缺',
            tone: 'amber',
            title: '口粮只够支撑约 ' + rationRunwayDays + ' 天，当前驻地有商市，先去「行囊」买口粮',
            detail: '队伍每天过夜需消耗 ' + dailyRationsNeed + ' 份口粮，断粮会大跌士气。',
            cta: { kind: 'open_tab_satchel', label: '去行囊补给' }
          };
        }
        return {
          id: 'forage_rations',
          badge: '口粮紧缺',
          tone: 'amber',
          title: '口粮只够不到 2 天，建议「探索搜刮」寻物资或去商市据点补给',
          detail: '也可以在左侧将一位闲置同伴排班为「踩点」，每天搜回额外口粮。',
          highlightKey: 'explore',
          cta: { kind: 'run_explore', label: '探索搜刮（2h）' }
        };
      }

      if (Number(st.hour || 0) >= 21) {
        return {
          id: 'night_camp_rest',
          badge: '夜幕降临',
          tone: 'amber',
          title: '已近深夜，建议「扎营长休（8h）」恢复体力与 1 环法术位',
          detail: '提醒：每日 24:00 会结算全队口粮消耗与同伴日薪，修车或养伤排班也会生效。',
          highlightKey: 'camp_rest',
          cta: { kind: 'run_camp_rest', label: '扎营长休（8h）' }
        };
      }

      var activeCons = (st.contracts || []).filter(function (c) { return c.status === 'active'; });
      var remoteCon = activeCons.find(function (c) { return c.targetNodeId !== st.nodeId; });
      var localCon = activeCons.find(function (c) { return c.targetNodeId === st.nodeId; });

      if ((st.day || 1) === 1 && (st.killsCount || 0) === 0 && activeCons.length === 0) {
        return {
          id: 'day1_start',
          badge: '首日启程',
          tone: 'emerald',
          title: '第 1 步：点「探索搜刮（2h）」碰碰运气，或去右侧「舆图」接一份悬赏委托',
          detail: '点左侧同伴名片还能看详档与调换分工；有空记得先点一下免费的「夜谈点验」。',
          highlightKey: 'explore',
          cta: { kind: 'open_tab_atlas', label: '看舆图与委托' }
        };
      }

      if (localCon) {
        return {
          id: 'contract_here_' + localCon.id,
          badge: '悬赏在即',
          tone: 'emerald',
          title: '正处于委托「' + localCon.title + '」目标地，点「探索搜刮（2h）」即可推进任务',
          detail: '完成后可得 ' + localCon.rewardGold + ' 第纳尔，限第 ' + localCon.deadlineDay + ' 天前交差。',
          highlightKey: 'explore',
          cta: { kind: 'run_explore', label: '立即探索搜刮' }
        };
      }

      if (remoteCon) {
        return {
          id: 'contract_travel_' + remoteCon.id,
          badge: '悬赏行程',
          tone: 'emerald',
          title: '已接委托指向「' + remoteCon.targetNodeName + '」，可切到「舆图」拔营赶路',
          detail: '赏金 ' + remoteCon.rewardGold + 'G · 限第 ' + remoteCon.deadlineDay + ' 天前完成。',
          cta: { kind: 'open_tab_atlas', label: '定位 ' + remoteCon.targetNodeName, targetNodeId: remoteCon.targetNodeId }
        };
      }

      var availCons = (st.contracts || []).filter(function (c) { return c.status === 'available' && (!c.minChapter || (st.chapter || 1) >= c.minChapter); });
      if (availCons.length > 0) {
        return {
          id: 'pick_contract',
          badge: '赚取赏金',
          tone: 'amber',
          title: '当前暂无接取中的委托，建议去「舆图 → 密约委托板」接一单稳定赚第纳尔',
          detail: '手头也可以直接点「探索搜刮（2h）」在当前驻地摸索战利品。',
          highlightKey: 'explore',
          cta: { kind: 'open_tab_atlas', label: '查看可接委托' }
        };
      }

      return {
        id: 'explore_default',
        badge: '行会巡游',
        tone: 'emerald',
        title: '点「探索搜刮（2h）」搜寻碎疆物资与线索，或切到「舆图」迁徙到下一个据点',
        detail: '遇到自由想尝试的奇谋或对话，直接在底部输入框发话即可。',
        highlightKey: 'explore',
        cta: { kind: 'run_explore', label: '探索搜刮（2h）' }
      };
    }

    function TitleOriginScreen(props) {
      var ui = props.ui;
      var st = props.st || {};
      var data = props.data || {};
      var world = data.world || {};
      var origins = getOrderList(world);
      var allComps = data.companions || [];

      var stOrig = useState(st.originId || (origins[0] && origins[0].id) || 'liquidator');
      var selectedOrigin = stOrig[0], setSelectedOrigin = stOrig[1];
      var stName = useState(st.playerName || '格雷文');
      var playerName = stName[0], setPlayerName = stName[1];
      var stBonus = useState('guile');
      var bonusStat = stBonus[0], setBonusStat = stBonus[1];
      var stCaravan = useState(false);
      var showCaravan = stCaravan[0], setShowCaravan = stCaravan[1];
      var stCodex = useState(false);
      var showCodex = stCodex[0], setShowCodex = stCodex[1];

      var activePreset = origins.find(function (o) { return o.id === selectedOrigin; }) || origins[0] || {
        id: 'liquidator',
        title: '被除名的公会清算人',
        subtitle: '精于交涉与黑市周旋',
        desc: '',
        burden: '',
        stats: { might: 1, guile: 3, lore: 2 },
        startGold: 155,
        startRations: 9,
        startFuel: 6,
        startHull: 78
      };

      var previewComps = allComps.slice(0, 4);
      var previewCaravan = {
        hull: activePreset.startHull || 78,
        maxHull: 100,
        wagonsLevel: 1,
        forgeLevel: 1,
        infirmaryLevel: 1
      };

      return h('div', { className: 'ac-fs-root' },
        h('div', { className: 'ac-origin-scroll ac-parchment' },
          // Hero Banner
          h('div', { className: 'ac-vignette', style: { position: 'relative', width: '100%', height: 290, overflow: 'hidden', borderBottom: '1px solid #4a3e34' } },
            h('img', {
              src: ui.assetUrl('backdrops/camp.jpg'),
              alt: '灰轮行会营地',
              className: 'ac-anim-drift',
              style: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(1.15) contrast(1.05) saturate(1.06)' }
            }),
            h('div', { style: { position: 'absolute', inset: 0, background: 'linear-gradient(to top, #16131d, rgba(22,19,29,0.32), rgba(22,19,29,0.12))' } }),
            h(StageAtmosphereCanvas, { sceneMode: 'camp', weather: '冷雾', paused: showCaravan || showCodex }),
            h('div', {
              style: {
                position: 'relative', zIndex: 2, maxWidth: 1180, height: '100%', margin: '0 auto', padding: '18px 20px 26px',
                display: 'flex', flexDirection: 'column', justifyContent: 'space-between'
              }
            },
              h('div', { className: 'ac-row', style: { flexWrap: 'wrap' } },
                h('span', { className: 'ac-badge ac-gold', style: { letterSpacing: '0.08em' } }, '碎疆走廊 · 移动地下行会 · 沉浸式战棋沙盘'),
                h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
                  h('button', { type: 'button', className: 'ac-btn', onClick: function () { setShowCodex(true); } }, '📖 见闻录'),
                  h('button', { type: 'button', className: 'ac-btn', onClick: function () { setShowCaravan(true); } }, '🚐 预览车队绘卷'),
                  h('button', { type: 'button', className: 'ac-btn', onClick: exitToTavern }, '返回酒馆')
                )
              ),
              h('div', null,
                h('h1', { className: 'ac-disp', style: { margin: 0, fontSize: 36, fontWeight: 700, color: '#faf3e2', textShadow: '0 2px 12px rgba(10,8,14,0.75)' } }, '灰轮行会 · The Ashen Caravan'),
                h('p', { style: { margin: '8px 0 0', maxWidth: 700, fontSize: 15, color: '#e6dec8', lineHeight: 1.68, textShadow: '0 1px 6px rgba(10,8,14,0.8)' } },
                  '三驾改造马车就是你全部的领地与生路。时钟流转、口粮薪水、行军耗时、2d6 骰子与同伴秘密由程序铁律结算；而在篝火旁的每一句试探与险境里的即兴奇谋，由你亲自推动。'
                )
              )
            )
          ),

          // Setup Container
          h('div', { className: 'ac-origin-wrap' },
            // 3-step beginner orientation strip
            h('div', { style: { gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, padding: '12px 14px', borderRadius: 8, background: '#1d1826', border: '1px solid #4b3e34' } },
              h('div', { style: { display: 'flex', gap: 9, alignItems: 'flex-start' } },
                h('span', { className: 'ac-mono ac-gold', style: { fontSize: 12, fontWeight: 700, padding: '2px 7px', borderRadius: 4, background: '#2d2419', border: '1px solid #6e5638', flexShrink: 0 } }, '01'),
                h('div', null,
                  h('div', { style: { fontSize: 13, fontWeight: 700, color: '#faf3e2' } }, '选出身直接启程'),
                  h('div', { style: { fontSize: 12, color: '#b8ae9c', marginTop: 2 } }, '推荐「被除名的公会清算人」，自带夜鸦灯与均衡家底。')
                )
              ),
              h('div', { style: { display: 'flex', gap: 9, alignItems: 'flex-start' } },
                h('span', { className: 'ac-mono ac-gold', style: { fontSize: 12, fontWeight: 700, padding: '2px 7px', borderRadius: 4, background: '#2d2419', border: '1px solid #6e5638', flexShrink: 0 } }, '02'),
                h('div', null,
                  h('div', { style: { fontSize: 13, fontWeight: 700, color: '#faf3e2' } }, '搜刮、接单赚第纳尔'),
                  h('div', { style: { fontSize: 12, color: '#b8ae9c', marginTop: 2 } }, '按右下「舆图」挑悬赏委托，用行动按钮就能直接推完一整局。')
                )
              ),
              h('div', { style: { display: 'flex', gap: 9, alignItems: 'flex-start' } },
                h('span', { className: 'ac-mono ac-gold', style: { fontSize: 12, fontWeight: 700, padding: '2px 7px', borderRadius: 4, background: '#2d2419', border: '1px solid #6e5638', flexShrink: 0 } }, '03'),
                h('div', null,
                  h('div', { style: { fontSize: 13, fontWeight: 700, color: '#faf3e2' } }, '留神每夜 24:00 结算'),
                  h('div', { style: { fontSize: 12, color: '#b8ae9c', marginTop: 2 } }, '每天午夜自动扣全队口粮与日薪，进城别忘了补足粮草。')
                )
              )
            ),

            // Left: Origins + Companion Showcase
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 18 } },
              h('div', { className: 'ac-row', style: { borderBottom: '1px solid #3a3242', paddingBottom: 10 } },
                h('h2', { className: 'ac-disp', style: { margin: 0, fontSize: 19, color: '#f8f0dc' } }, '01. 选择你的行会起源'),
                h('span', { className: 'ac-muted', style: { fontSize: 13 } }, '决定初始物资、通缉处境与阵营声望')
              ),
              h('div', { className: 'ac-origin-cards' },
                origins.map(function (o) {
                  var active = o.id === selectedOrigin;
                  var recommended = o.id === 'liquidator';
                  return h('button', {
                    key: o.id,
                    type: 'button',
                    onClick: function () { playTone('click', false); setSelectedOrigin(o.id); },
                    className: 'ac-card ' + (active ? 'ac-card-gold' : ''),
                    style: {
                      textAlign: 'left',
                      padding: 18,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 12,
                      borderColor: active ? '#e0b86b' : '#383042',
                      background: active ? '#25202f' : '#1e1a26',
                      boxShadow: active ? '0 0 0 1px rgba(224,184,107,0.34)' : 'none',
                      fontFamily: 'inherit',
                      color: '#f4ecda'
                    }
                  },
                    active ? BrassCornerFiligree('brass') : null,
                    h('div', null,
                      h('div', { style: { display: 'flex', alignItems: 'flex-start', gap: 10 } },
                        OriginCrestSvg(o.id),
                        h('div', { style: { minWidth: 0, flex: 1 } },
                          h('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 } },
                            h('span', { style: { fontSize: 16, fontWeight: 700, color: '#f8f1e0', lineHeight: 1.3 } }, o.title),
                            recommended ? h('span', { className: 'ac-mono', style: { fontSize: 11, fontWeight: 700, padding: '1px 6px', borderRadius: 4, background: '#17271c', border: '1px solid #4c7557', color: '#9ed7ab' } }, '均衡推荐上手') : null
                          ),
                          h('div', { className: 'ac-gold', style: { fontSize: 12.5, marginTop: 3 } }, o.subtitle)
                        )
                      ),
                      h('p', { style: { margin: '10px 0 0', fontSize: 13.5, color: '#cfc5b0', lineHeight: 1.6 } }, o.desc)
                    ),
                    h('div', { style: { paddingTop: 10, borderTop: '1px solid #322b3b', display: 'flex', flexDirection: 'column', gap: 5 } },
                      AttributePipSeal('武力', o.stats.might, 5),
                      AttributePipSeal('机巧', o.stats.guile, 5),
                      AttributePipSeal('学识', o.stats.lore, 5),
                      h('div', { className: 'ac-mono ac-muted', style: { paddingTop: 4, fontSize: 12 } },
                        '金币 ' + o.startGold + ' · 口粮 ' + o.startRations + ' · 车体 ' + o.startHull
                      )
                    )
                  );
                })
              ),

              h('div', { className: 'ac-card', style: { padding: '12px 14px', fontSize: 13.5, color: '#dfd5be' } },
                h('strong', { className: 'ac-gold' }, '起始代价：'),
                activePreset.burden
              ),

              EngravedDivider('首发随行成员群像'),

              h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: 10 } },
                previewComps.map(function (c) {
                  return h('div', { key: c.id, className: 'ac-card', style: { padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 9 } },
                    h('div', { style: { display: 'flex', alignItems: 'center', gap: 9 } },
                      h('img', { src: ui.assetUrl(c.portraitFile), alt: c.name, className: 'ac-portrait', style: { width: 46, height: 46 } }),
                      h('div', { style: { minWidth: 0 } },
                        h('div', { style: { fontSize: 13.5, fontWeight: 700, color: '#f8f1e0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, c.name),
                        h('div', { className: 'ac-gold', style: { fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, c.title),
                        h('div', { className: 'ac-muted', style: { fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, c.factionTag)
                      )
                    ),
                    h('div', { style: { fontSize: 12, color: '#c7bba7' } }, c.role),
                    StatGaugeBar('初始生命', c.hp, c.maxHp, 4, 'emerald', null, true)
                  );
                })
              )
            ),

            // Right: Ensemble Card Cover + Launch Form
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 16 } },
              h('div', { className: 'ac-card ac-card-gold', style: { padding: 0, overflow: 'hidden', position: 'relative' } },
                BrassCornerFiligree('brass'),
                h('div', { style: { position: 'relative', aspectRatio: '3 / 4', maxHeight: 255, width: '100%', overflow: 'hidden' } },
                  h('img', { src: ui.assetUrl('cover/ensemble.jpg'), alt: '灰轮行会群像篝火绘卷封面', style: { width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 22%', filter: 'brightness(1.1) contrast(1.05)' } }),
                  h('div', { style: { position: 'absolute', inset: 0, background: 'linear-gradient(to top, #1a1522, transparent 55%)' } }),
                  h('div', { className: 'ac-row', style: { position: 'absolute', left: 12, right: 12, bottom: 10, alignItems: 'flex-end' } },
                    h('div', null,
                      h('div', { className: 'ac-mono ac-gold', style: { fontSize: 11 } }, '手绘典藏卡面 · 篝火群像'),
                      h('div', { style: { fontSize: 13.5, fontWeight: 700, color: '#faf3e2' } }, '奥德里克 · 维斯佩拉 · 凯尔 · 米拉')
                    )
                  )
                )
              ),

              h('div', { className: 'ac-card', style: { padding: 18, display: 'flex', flexDirection: 'column', gap: 14, borderColor: '#4c3f36' } },
                BrassCornerFiligree('brass'),
                h('h2', { className: 'ac-disp', style: { margin: 0, fontSize: 19, color: '#f8f0dc', borderBottom: '1px solid #3a3242', paddingBottom: 10 } }, '02. 签署行会契约'),
                h('div', null,
                  h('label', { htmlFor: 'ac-captain-input', style: { display: 'block', fontSize: 13, color: '#cfc5b0', marginBottom: 6 } }, '队长名讳'),
                  h('input', {
                    id: 'ac-captain-input',
                    type: 'text',
                    maxLength: 16,
                    className: 'ac-input',
                    style: { width: '100%' },
                    value: playerName,
                    onChange: function (e) { setPlayerName(e.target.value); },
                    placeholder: '输入你的名字'
                  })
                ),
                h('div', null,
                  h('div', { style: { fontSize: 13, color: '#cfc5b0', marginBottom: 6 } }, '额外专长倾斜（+1 点）'),
                  h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 } },
                    [['might', '🛡 武力'], ['guile', '🧭 机巧'], ['lore', '✦ 学识']].map(function (b) {
                      var sel = bonusStat === b[0];
                      return h('button', {
                        key: b[0],
                        type: 'button',
                        className: 'ac-btn' + (sel ? ' ac-btn-gold' : ''),
                        style: { padding: '8px 6px' },
                        onClick: function () { setBonusStat(b[0]); }
                      }, b[1]);
                    })
                  )
                ),
                h('button', {
                  type: 'button',
                  disabled: props.busy,
                  className: 'ac-btn ac-btn-primary',
                  style: { width: '100%', padding: '12px 16px', fontSize: 14.5 },
                  onClick: function () {
                    playTone('coin', false);
                    props.advance({ kind: 'start-origin', originId: selectedOrigin, playerName: playerName, bonusStat: bonusStat });
                  }
                }, props.busy ? '正在签署契约…' : '开始旅程（第 1 天）')
              )
            )
          )
        ),

        showCaravan
          ? h(CaravanOverlayModal, {
              ui: ui,
              state: { caravan: previewCaravan, hour: 20, weather: '冷雾' },
              node: { name: '苔石古堡暗桩（车队绘卷）', backdropFile: 'backdrops/camp.jpg' },
              initialFocus: 'overview',
              onClose: function () { setShowCaravan(false); }
            })
          : null,

        showCodex
          ? h(CodexOverlayModal, {
              ui: ui,
              state: null,
              world: world,
              companions: allComps,
              onClose: function () { setShowCodex(false); }
            })
          : null
      );
    }

    function GameView(props) {
      var ui = props.ui;
      var data = props.data;
      var st = data && data.state;

      useEffect(function () { ensureStyles(); }, []);

      var stBusy = useState(false);
      var localBusy = stBusy[0], setLocalBusy = stBusy[1];
      var busy = Boolean(props.busy || localBusy);

      var stErr = useState('');
      var err = stErr[0], setErr = stErr[1];
      var stTab = useState('caravan');
      var tab = stTab[0], setTab = stTab[1];
      var stMobile = useState(false);
      var mobileOpen = stMobile[0], setMobileOpen = stMobile[1];
      var stFilter = useState('all');
      var chronicleFilter = stFilter[0], setChronicleFilter = stFilter[1];
      var stSfx = useState(true);
      var sfxEnabled = stSfx[0], setSfxEnabled = stSfx[1];
      var stDraft = useState('');
      var draft = stDraft[0], setDraft = stDraft[1];
      var stHint = useState('');
      var hoverHint = stHint[0], setHoverHint = stHint[1];
      var stHeal = useState('self');
      var healTarget = stHeal[0], setHealTarget = stHeal[1];
      var stRavenTo = useState('');
      var ravenTarget = stRavenTo[0], setRavenTarget = stRavenTo[1];
      var stRavenMsg = useState('');
      var ravenDraft = stRavenMsg[0], setRavenDraft = stRavenMsg[1];
      var stAtlasSub = useState('map');
      var atlasSubView = stAtlasSub[0], setAtlasSubView = stAtlasSub[1];
      var stMapNode = useState((st && st.nodeId) || 'moss_watch');
      var mapNodeId = stMapNode[0], setMapNodeId = stMapNode[1];
      var stResetConfirm = useState(false);
      var confirmReset = stResetConfirm[0], setConfirmReset = stResetConfirm[1];
      var stScrollBottom = useState(false);
      var showScrollBottom = stScrollBottom[0], setShowScrollBottom = stScrollBottom[1];
      var stTransit = useState(null);
      var travelTransition = stTransit[0], setTravelTransition = stTransit[1];

      // UX Onboarding, Popovers & Collapsible Section State
      var stGuideDismiss = useState(function () {
        try { return localStorage.getItem('ashen_caravan_guidance_hidden') === '1'; } catch (e) { return false; }
      });
      var guidanceDismissed = stGuideDismiss[0], setGuidanceDismissed = stGuideDismiss[1];
      var stSysMenu = useState(false);
      var sysMenuOpen = stSysMenu[0], setSysMenuOpen = stSysMenu[1];
      var stDockGroup = useState(null);
      var openDockGroup = stDockGroup[0], setOpenDockGroup = stDockGroup[1];
      var stSynExp = useState(false);
      var synergiesExpanded = stSynExp[0], setSynergiesExpanded = stSynExp[1];
      var stLockedRel = useState(false);
      var showLockedRelics = stLockedRel[0], setShowLockedRelics = stLockedRel[1];
      var stRelHi = useState(false);
      var relicHighlight = stRelHi[0], setRelicHighlight = stRelHi[1];

      // Overlays
      var stCaravanModal = useState(null);
      var dioramaFocus = stCaravanModal[0], setDioramaFocus = stCaravanModal[1];
      var stAtlasModal = useState(null);
      var warTableNodeId = stAtlasModal[0], setWarTableNodeId = stAtlasModal[1];
      var stCodexModal = useState(false);
      var showCodexModal = stCodexModal[0], setShowCodexModal = stCodexModal[1];
      var stInspectId = useState(null);
      var inspectedCompId = stInspectId[0], setInspectedCompId = stInspectId[1];

      var inputRef = useRef(null);
      var importFileRef = useRef(null);
      var chronicleScrollRef = useRef(null);
      var chronicleEndRef = useRef(null);
      var relicShrineRef = useRef(null);
      var prevNodeRef = useRef(st && st.nodeId ? st.nodeId : '');

      useEffect(function () {
        if (!confirmReset) return;
        var t = setTimeout(function () { setConfirmReset(false); }, 4000);
        return function () { clearTimeout(t); };
      }, [confirmReset]);

      useEffect(function () {
        if (!sysMenuOpen && !openDockGroup) return;
        function onKey(e) {
          if (e.key === 'Escape') {
            setSysMenuOpen(false);
            setOpenDockGroup(null);
          }
        }
        function onDown(e) {
          var t = e.target;
          if (!t || typeof t.closest !== 'function' || !t.closest('.ac-popover-wrap')) {
            setSysMenuOpen(false);
            setOpenDockGroup(null);
          }
        }
        document.addEventListener('keydown', onKey);
        document.addEventListener('mousedown', onDown);
        return function () {
          document.removeEventListener('keydown', onKey);
          document.removeEventListener('mousedown', onDown);
        };
      }, [sysMenuOpen, openDockGroup]);

      useEffect(function () {
        if (!travelTransition) return;
        var reduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        var t = setTimeout(function () { setTravelTransition(null); }, reduced ? 400 : 1200);
        return function () { clearTimeout(t); };
      }, [travelTransition]);

      useEffect(function () {
        if (!st || !st.started) {
          prevNodeRef.current = '';
          return;
        }
        if (prevNodeRef.current && st.nodeId && st.nodeId !== prevNodeRef.current) {
          var worldNodes = (data && data.world && data.world.nodes) || [];
          var fromN = worldNodes.find(function (n) { return n.id === prevNodeRef.current; }) || { name: prevNodeRef.current };
          var toN = worldNodes.find(function (n) { return n.id === st.nodeId; }) || (data && data.node) || { name: st.nodeId };
          var hrs = (data && data.travelHours && data.travelHours[st.nodeId]) || 4;
          setTravelTransition({ fromName: fromN.name, toName: toN.name, hours: hrs });
        }
        prevNodeRef.current = st.nodeId || '';
      }, [st && st.started, st && st.nodeId]);

      useEffect(function () {
        if (chronicleEndRef.current && chronicleEndRef.current.scrollIntoView) {
          try { chronicleEndRef.current.scrollIntoView({ behavior: 'smooth' }); } catch (e) {}
        }
        setShowScrollBottom(false);
      }, [st && st.chronicle && st.chronicle.length, st && st.activeDilemma && st.activeDilemma.id, st && st.activeEncounter && st.activeEncounter.round]);

      function runAdvance(input) {
        if (busy) return Promise.resolve();
        setErr('');
        setLocalBusy(true);
        return Promise.resolve(props.advance(input))
          .catch(function (e) {
            playTone('warning', !sfxEnabled);
            setErr(String((e && e.message) || e || '操作失败'));
          })
          .finally(function () { setLocalBusy(false); });
      }

      function act(action, payload, tone) {
        if (tone) playTone(tone, !sfxEnabled);
        return runAdvance({ kind: 'ui-action', action: action, payload: payload || {} });
      }

      function sendChat(overrideText) {
        var text = String(overrideText != null ? overrideText : draft).trim();
        if (!text || busy || (st && st.activeDilemma)) return;
        playTone('click', !sfxEnabled);
        if (overrideText == null) setDraft('');
        runAdvance({ kind: 'chat', text: text });
      }

      function focusCompanion(name) {
        playTone('click', !sfxEnabled);
        setDraft(function (prev) {
          var prefix = '@' + name;
          return prev && prev.indexOf(prefix) === 0 ? prev : prefix + ' ' + (prev || '');
        });
        setMobileOpen(false);
        setTimeout(function () { if (inputRef.current) inputRef.current.focus(); }, 40);
      }

      function handleExportJson() {
        if (!st) return;
        playTone('click', !sfxEnabled);
        try {
          var blob = new Blob([JSON.stringify(st, null, 2)], { type: 'application/json' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = 'ashen-caravan-day' + (st.day || 1) + '.json';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        } catch (e) {
          setErr('导出存档失败');
        }
      }

      function handleImportJson(e) {
        var files = e.target && e.target.files;
        var file = files && files[0];
        if (e.target) e.target.value = '';
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var parsed = JSON.parse(String(reader.result || ''));
            if (!parsed || !parsed.playerName || !Array.isArray(parsed.companions)) {
              throw new Error('存档文件格式无效，无法载入。');
            }
            playTone('coin', !sfxEnabled);
            runAdvance({ kind: 'ui-action', action: 'import_save', payload: { saveData: parsed } });
          } catch (errObj) {
            playTone('warning', !sfxEnabled);
            setErr(String((errObj && errObj.message) || '存档文件格式无效，无法载入。'));
          }
        };
        reader.readAsText(file);
      }

      if (!st || !st.started) {
        return h(TitleOriginScreen, { ui: ui, st: st, data: data, busy: busy, advance: runAdvance });
      }

      var node = data.node || {};
      var world = data.world || {};
      var comps = data.companions || [];
      var recruited = comps.filter(function (c) { return c.recruited; });
      var present = data.presentCompanions || [];
      var presentMap = {};
      present.forEach(function (c) { presentMap[c.id] = true; });
      var aliveRecruited = recruited.filter(function (c) { return c.alive && !c.departed; });
      var recruitable = comps.filter(function (c) { return !c.recruited && c.alive && !c.departed; });
      var invList = st.inventory || [];
      var invMap = {};
      invList.forEach(function (i) { invMap[i.id] = i.qty; });
      var itemsCatalog = world.items || [];
      var itemDefMap = {};
      itemsCatalog.forEach(function (it) { itemDefMap[it.id] = it; });

      var activeHealTarget = (healTarget === 'self' || aliveRecruited.some(function (c) { return c.id === healTarget; })) ? healTarget : 'self';
      var activeRavenTarget = aliveRecruited.some(function (c) { return c.id === ravenTarget; }) ? ravenTarget : (aliveRecruited[0] ? aliveRecruited[0].id : '');

      var enc = st.activeEncounter;
      var dilemma = st.activeDilemma;
      var canCounselToday = st.sceneMode !== 'crisis' && !dilemma && (st.lastCampOrderDay || 0) < (st.day || 1);
      var miraInCamp = recruited.some(function (c) { return c.id === 'mira' && c.alive && !c.departed && c.assignment !== 'forage'; });
      var kaelInCamp = recruited.find(function (c) { return c.id === 'kael' && c.alive && !c.departed && c.assignment !== 'forage'; });
      var canForgeBolts = st.sceneMode !== 'crisis' && !dilemma && miraInCamp && Boolean(kaelInCamp && kaelInCamp.ammo < (kaelInCamp.maxAmmo || 10)) && (invMap.iron_scrap || 0) >= 1;

      var sortedCompanions = recruited.slice().sort(function (a, b) {
        var aDead = !a.alive || a.departed ? 1 : 0;
        var bDead = !b.alive || b.departed ? 1 : 0;
        if (aDead !== bDead) return aDead - bDead;
        var aPres = presentMap[a.id] ? 0 : 1;
        var bPres = presentMap[b.id] ? 0 : 1;
        return aPres - bPres;
      });

      var allSynergies = world.synergies || [];
      var combatSynergyIds = data.synergies || [];
      var campSynergies = allSynergies.filter(function (syn) {
        return (syn.companionIds || []).every(function (cid) {
          var c = recruited.find(function (x) { return x.id === cid; });
          return c && c.alive && !c.departed && c.assignment !== 'forage' && (c.trust || 0) >= (syn.minTrust || 35);
        });
      });

      var aldricPres = present.find(function (c) { return c.id === 'aldric'; });
      var kaelPres = present.find(function (c) { return c.id === 'kael' && c.ammo > 0; });
      var miraPres = present.find(function (c) { return c.id === 'mira'; });
      var baronPres = present.find(function (c) { return c.id === 'baron'; });
      var anyCasterPres = present.find(function (c) { return (c.maxSpellSlots || 0) > 0; });
      var readyCaster = present.find(function (c) { return c.spellSlots > 0; });
      var vesperaReady = present.find(function (c) { return c.id === 'vespera' && c.spellSlots > 0; });
      var hasShieldAlch = combatSynergyIds.indexOf('shield_and_alchemist') >= 0 && Boolean(vesperaReady);
      var hasForgeSilver = combatSynergyIds.indexOf('forge_and_silver') >= 0 && Boolean(kaelPres);
      var hasVigilSpade = combatSynergyIds.indexOf('vigil_and_spade') >= 0;

      var equippedRelics = st.equippedRelics || [];
      var unlockedRelics = st.unlockedRelics || [];
      var relicCatalog = world.relics || [];
      var equippedRelicNames = equippedRelics.map(function (rid) {
        var rf = relicCatalog.find(function (r) { return r.id === rid; });
        return rf ? rf.name : rid;
      }).filter(Boolean);

      var buffMeta = CAMP_BUFF_LABEL[st.campBuff || 'none'] || CAMP_BUFF_LABEL.none;
      var inspectedComp = inspectedCompId ? recruited.find(function (c) { return c.id === inspectedCompId; }) : null;

      var travelHours = data.travelHours || {};
      var activeCons = (st.contracts || []).filter(function (c) { return c.status === 'active'; });
      var activeConNodeIds = activeCons.map(function (c) { return c.targetNodeId; });
      var bossNodeIds = activeCons.filter(function (c) { return Boolean(c.spawnsBossId); }).map(function (c) { return c.targetNodeId; });
      var sortedNodes = (world.nodes || []).slice().sort(function (a, b) {
        if (a.id === mapNodeId) return -1;
        if (b.id === mapNodeId) return 1;
        return 0;
      });

      var dailyRationsNeed = data.dailyRationNeed || (aliveRecruited.length + 1);
      var dailyWageNeed = data.dailyWageNeed || 0;
      var rationRunwayDays = Math.floor((st.caravan.rations || 0) / Math.max(1, dailyRationsNeed));
      var wageRunwayDays = dailyWageNeed > 0 ? Math.floor((st.caravan.gold || 0) / dailyWageNeed) : 99;
      var moraleTier = st.caravan.morale >= 75 ? '高昂' : st.caravan.morale >= 45 ? '稳妥' : st.caravan.morale >= 25 ? '动摇' : '溃散';
      var tensionVal = st.worldTension || 0;
      var tensionTier = tensionVal >= 70 ? '血潮迫近' : tensionVal >= 35 ? '躁动' : '潜流';

      var rawChronicle = st.chronicle || [];
      var visibleChronicle = rawChronicle.filter(function (c) {
        var r = c.role || (c.kind === 'narration' ? 'narrator' : c.kind === 'speech' ? 'companion' : c.kind === 'dice_check' ? 'dice' : c.kind === 'system_receipt' ? 'rule' : c.kind) || 'narrator';
        if (chronicleFilter === 'narrative') return r === 'narrator' || r === 'companion' || r === 'player';
        if (chronicleFilter === 'ledger') return r === 'dice' || r === 'rule' || r === 'camp_drift' || r === 'rejection';
        return true;
      });

      var stageOverlayActive = Boolean(dioramaFocus || warTableNodeId || showCodexModal || inspectedComp || travelTransition);
      var hrNum = Number(st.hour == null ? 16 : st.hour);
      var timeTintBg = (hrNum >= 5 && hrNum < 8)
        ? 'rgba(69, 43, 21, 0.14)'
        : (hrNum >= 8 && hrNum < 17)
        ? 'rgba(23, 25, 32, 0.06)'
        : (hrNum >= 17 && hrNum < 20)
        ? 'rgba(61, 28, 22, 0.12)'
        : 'rgba(16, 20, 36, 0.10)';

      var enemyEntries = world.enemies || [];
      var seenBestiary = st.discoveredBestiary || [];
      var factionIds = ['iron_crown', 'silver_guild', 'ashen_see', 'night_crows'];
      var hasForced = (st.unlockedPerks || []).indexOf('forced_march') >= 0;
      var hasAstro = equippedRelics.indexOf('bronze_astrolabe') >= 0;

      function hoverBind(hintText) {
        return {
          onMouseEnter: function () { setHoverHint(hintText); },
          onFocus: function () { setHoverHint(hintText); },
          onMouseLeave: function () { setHoverHint(''); },
          onBlur: function () { setHoverHint(''); }
        };
      }

      function toggleGuidanceBar() {
        setGuidanceDismissed(function (prev) {
          var next = !prev;
          try { localStorage.setItem('ashen_caravan_guidance_hidden', next ? '1' : '0'); } catch (e) {}
          return next;
        });
      }

      function jumpToRelicShrine() {
        playTone('click', !sfxEnabled);
        setTab('caravan');
        setRelicHighlight(true);
        if (typeof window !== 'undefined' && window.innerWidth <= 980) {
          setMobileOpen(true);
        }
        setTimeout(function () {
          if (relicShrineRef.current && relicShrineRef.current.scrollIntoView) {
            try { relicShrineRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
          }
        }, 120);
        setTimeout(function () { setRelicHighlight(false); }, 2600);
      }

      function handleGuidanceCta(cta) {
        if (!cta) return;
        setOpenDockGroup(null);
        setSysMenuOpen(false);
        if (cta.kind === 'open_tab_satchel') {
          playTone('click', !sfxEnabled);
          setTab('satchel');
          if (typeof window !== 'undefined' && window.innerWidth <= 980) setMobileOpen(true);
          return;
        }
        if (cta.kind === 'open_tab_atlas') {
          playTone('click', !sfxEnabled);
          setTab('atlas');
          setAtlasSubView('map');
          if (cta.targetNodeId) setMapNodeId(cta.targetNodeId);
          if (typeof window !== 'undefined' && window.innerWidth <= 980) setMobileOpen(true);
          return;
        }
        if (cta.kind === 'open_tab_roster') {
          playTone('click', !sfxEnabled);
          setTab('roster');
          if (typeof window !== 'undefined' && window.innerWidth <= 980) setMobileOpen(true);
          return;
        }
        if (cta.kind === 'run_explore') {
          act('explore', {}, 'dice');
          return;
        }
        if (cta.kind === 'run_short_rest') {
          act('short_rest', {}, 'heal');
          return;
        }
        if (cta.kind === 'run_camp_rest') {
          act('camp_rest', {}, 'coin');
          return;
        }
        if (cta.kind === 'run_skirmish' && cta.skirmishAction) {
          act('skirmish', { kind: cta.skirmishAction }, cta.sfx || 'sword');
        }
      }

      var unlockedRelicItems = relicCatalog.filter(function (rel) { return unlockedRelics.indexOf(rel.id) >= 0; });
      var lockedRelicItems = relicCatalog.filter(function (rel) { return unlockedRelics.indexOf(rel.id) < 0; });
      var visibleRelicItems = showLockedRelics ? unlockedRelicItems.concat(lockedRelicItems) : unlockedRelicItems;
      var guidance = computeNextGuidanceClient(st, node, aliveRecruited, present, combatSynergyIds, invMap);
      var combatGroups = enc ? getCombatActionGroupsClient(st, present, combatSynergyIds, invMap) : null;
      var preferCampRest = hrNum >= 20 || st.sceneMode === 'camp';
      var campFeastAvailable = st.sceneMode === 'camp' && (st.lastCampActionDay || 0) < (st.day || 1) && (st.caravan.rations || 0) >= 2;
      var sugChoices = st.suggestedChoices || [];
      var primarySuggested = sugChoices[0] || null;
      var extraSuggested = sugChoices.slice(1);

      // Reusable Right Drawer Scroll Content (Desktop + Mobile Sheet)
      function renderRightDrawerBody() {
        return h('div', { className: 'ac-scroll', style: { gap: 13, paddingBottom: 24 } },
          tab === 'caravan' ? [
            h(CaravanCompactCard, {
              key: 'diorama',
              ui: ui,
              caravan: st.caravan,
              hour: st.hour,
              weather: st.weather,
              nodeName: node.name,
              nodeBackdropFile: node.backdropFile,
              onExpand: function (focus) { playTone('click', !sfxEnabled); setDioramaFocus(focus || 'overview'); }
            }),

            // Daily Hard Consumption Ledger
            h('div', { key: 'ledger', style: { display: 'flex', flexDirection: 'column', gap: 9 } },
              h('div', { className: 'ac-row', style: { fontSize: 11.5 } },
                h('span', { className: 'ac-muted' }, '每日硬消耗账本'),
                h('span', { className: 'ac-mono ac-gold' }, '口粮 ' + dailyRationsNeed + '/日 · 薪水 ' + dailyWageNeed + 'G/日')
              ),
              h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 } },
                h('div', { className: 'ac-card', style: { padding: 10 } },
                  h('div', { className: 'ac-row', style: { fontSize: 11 } },
                    h('span', { className: 'ac-muted' }, '第纳尔钱袋'),
                    h('span', { className: 'ac-mono ac-gold', style: { fontSize: 10 } }, '可支薪 ' + (wageRunwayDays >= 99 ? '充裕' : (wageRunwayDays + ' 日')))
                  ),
                  h('div', { className: 'ac-mono ac-gold', style: { fontSize: 17, fontWeight: 700, marginTop: 4 } }, st.caravan.gold + ' G')
                ),
                h('div', { className: 'ac-card', style: { padding: 10 } },
                  h('div', { className: 'ac-row', style: { fontSize: 11 } },
                    h('span', { className: 'ac-muted' }, '口粮 · 燃料'),
                    h('span', { className: 'ac-mono ' + (rationRunwayDays <= 1 ? 'ac-red' : 'ac-green'), style: { fontSize: 10 } }, '续航 ' + rationRunwayDays + ' 日')
                  ),
                  h('div', { className: 'ac-mono', style: { fontSize: 17, fontWeight: 700, marginTop: 4, color: '#f4ecda' } },
                    st.caravan.rations + ' · ' + st.caravan.fuel
                  )
                ),
                h('div', { className: 'ac-card', style: { padding: 10 } },
                  StatGaugeBar('队伍士气', st.caravan.morale, 100, 4, st.caravan.morale < 30 ? 'crimson' : 'emerald', moraleTier, true)
                ),
                h('div', { className: 'ac-card', style: { padding: 10 } },
                  StatGaugeBar('灰月动荡', tensionVal, 100, 5, tensionVal >= 65 ? 'crimson' : 'brass', tensionTier, true)
                )
              ),

              // Captain Stat Showcase
              h('div', { className: 'ac-card', style: { background: '#1f1a24', display: 'flex', flexDirection: 'column', gap: 9 } },
                h('div', { className: 'ac-row', style: { fontSize: 11.5 } },
                  h('strong', null, '队长 ' + st.playerName + ' · ' + st.originTitle),
                  h('span', { className: 'ac-mono ac-gold' }, (st.unlockedPerks ? st.unlockedPerks.length : 0) + ' 专精')
                ),
                h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 } },
                  StatGaugeBar('生命状态', st.playerStats.hp, st.playerStats.maxHp, 4, st.playerStats.hp <= st.playerStats.maxHp * 0.35 ? 'crimson' : 'emerald', st.playerStats.hp <= st.playerStats.maxHp * 0.35 ? '危急' : '稳健', true),
                  StatGaugeBar('精神压力', st.playerStats.stress, 100, 4, st.playerStats.stress >= 70 ? 'crimson' : 'brass', st.playerStats.stress >= 75 ? '濒溃' : st.playerStats.stress >= 45 ? '紧绷' : '清醒', true)
                ),
                h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 } },
                  AttributePipSeal('武力', st.playerStats.might, 5),
                  AttributePipSeal('机巧', st.playerStats.guile, 5),
                  AttributePipSeal('学识', st.playerStats.lore, 5)
                )
              ),

              st.chapterVictoryClaimed
                ? h('div', { className: 'ac-card ac-card-gold', style: { background: '#1e1a12', borderColor: '#785e32', fontSize: 11, color: '#e6c27a', padding: '9px 11px' } },
                    '已斩断灰月血潮核心威胁 · 讨伐战绩 ' + (st.killsCount || 0) + ' 场（无尽沙盒继续中）'
                  )
                : null
            ),

            // Caravan Facilities
            h('div', { key: 'fac', style: { paddingTop: 10, borderTop: '1px solid #322b36', display: 'flex', flexDirection: 'column', gap: 8 } },
              h('div', { style: { fontSize: 13, fontWeight: 700, color: '#e6dec8' } }, '移动据点设施'),
              h('div', { className: 'ac-card ac-row' },
                h('div', null,
                  h('div', { style: { fontWeight: 700, fontSize: 13 } }, '重型厢车 · Lv.' + st.caravan.wagonsLevel + '/3'),
                  h('div', { className: 'ac-muted' }, '提升车体上限 +20')
                ),
                h('button', { type: 'button', disabled: busy || st.caravan.wagonsLevel >= 3 || st.caravan.gold < 75, className: 'ac-btn ac-mono', onClick: function () { act('upgrade_facility', { facility: 'wagonsLevel' }, 'coin'); } }, st.caravan.wagonsLevel >= 3 ? '已满级' : '升级 75G')
              ),
              h('div', { className: 'ac-card ac-row' },
                h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 } },
                  h(ItemArtPlate, { ui: ui, itemId: 'iron_scrap', name: '粗炼铁锭', size: 'sm', category: 'trade' }),
                  h('div', { style: { minWidth: 0 } },
                    h('div', { style: { fontWeight: 700, fontSize: 13 } }, '随车铁匠炉 · Lv.' + st.caravan.forgeLevel + '/2'),
                    h('div', { className: 'ac-muted' }, '每日修车恢复量提升（需铁锭×1）')
                  )
                ),
                h('button', { type: 'button', disabled: busy || st.caravan.forgeLevel >= 2 || st.caravan.gold < 60 || (invMap.iron_scrap || 0) < 1, className: 'ac-btn ac-mono', onClick: function () { act('upgrade_facility', { facility: 'forgeLevel' }, 'coin'); } }, st.caravan.forgeLevel >= 2 ? '已满级' : '升级 60G')
              ),
              h('div', { className: 'ac-card ac-row' },
                h('div', null,
                  h('div', { style: { fontWeight: 700, fontSize: 13 } }, '医疗篷车 · Lv.' + st.caravan.infirmaryLevel + '/2'),
                  h('div', { className: 'ac-muted' }, '提高养伤同伴的过夜回血')
                ),
                h('button', { type: 'button', disabled: busy || st.caravan.infirmaryLevel >= 2 || st.caravan.gold < 60, className: 'ac-btn ac-mono', onClick: function () { act('upgrade_facility', { facility: 'infirmaryLevel' }, 'coin'); } }, st.caravan.infirmaryLevel >= 2 ? '已满级' : '升级 60G')
              )
            ),

            // Caravan Relic Shrine (With anchor target + collapsible undiscovered clues)
            h('div', {
              key: 'relics',
              id: 'ac-relic-shrine',
              ref: relicShrineRef,
              className: relicHighlight ? 'ac-anchor-highlight' : '',
              style: { paddingTop: 10, borderTop: '1px solid #322b36', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 8 }
            },
              h('div', { className: 'ac-row', style: { fontSize: 13 } },
                h('strong', { style: { color: '#e6dec8' } }, '车厢遗物匣（最多激活 2 件）'),
                h('span', { className: 'ac-mono ac-gold' }, '已激活 ' + equippedRelics.length + '/2 · 收录 ' + unlockedRelics.length + '/' + relicCatalog.length)
              ),
              visibleRelicItems.length === 0
                ? h('div', { className: 'ac-card ac-muted', style: { fontSize: 12.5 } }, '暂未发掘任何车厢遗物，可点下方线索查看获取途径。')
                : visibleRelicItems.map(function (rel) {
                    var unlocked = unlockedRelics.indexOf(rel.id) >= 0;
                    var equipped = equippedRelics.indexOf(rel.id) >= 0;
                    var blocked = st.sceneMode === 'crisis' || Boolean(dilemma);
                    return h('div', {
                      key: rel.id,
                      className: 'ac-card ' + (equipped ? 'ac-card-gold' : ''),
                      style: {
                        background: equipped ? '#28211b' : unlocked ? '#211c26' : '#1a171f',
                        borderColor: equipped ? '#d8aa60' : unlocked ? '#3d3442' : '#2e2833',
                        opacity: unlocked ? 1 : 0.82,
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: 10
                      }
                    },
                      h('div', { style: { minWidth: 0 } },
                        h('div', { style: { fontSize: 13, fontWeight: 700, color: '#f5eddb' } },
                          rel.name,
                          equipped ? h('span', { className: 'ac-mono ac-green', style: { fontSize: 11.5, marginLeft: 7 } }, '· 已镶嵌') : null
                        ),
                        h('div', { style: { fontSize: 12, color: '#cbbd9f', marginTop: 2 } }, rel.subtitle),
                        h('div', { style: { fontSize: 12, color: '#cfc5b0', marginTop: 4, lineHeight: 1.5 } },
                          unlocked ? rel.effectSummary : ('线索：' + rel.originHint)
                        )
                      ),
                      unlocked
                        ? h('button', {
                            type: 'button',
                            disabled: busy || blocked,
                            className: 'ac-btn ac-mono' + (equipped ? ' ac-btn-gold' : ''),
                            onClick: function () { act('toggle_relic', { relicId: rel.id }, 'coin'); }
                          }, equipped ? '卸下' : '镶嵌')
                        : h('span', { className: 'ac-mono ac-muted', style: { padding: '4px 8px', borderRadius: 4, border: '1px solid #342d38', background: '#16131a', fontSize: 11.5, whiteSpace: 'nowrap' } }, '未发掘')
                    );
                  }),
              lockedRelicItems.length > 0
                ? h('button', {
                    type: 'button',
                    className: 'ac-btn ac-btn-sm',
                    style: { width: '100%', justifyContent: 'space-between', color: '#cfc5b0' },
                    onClick: function () { setShowLockedRelics(function (v) { return !v; }); }
                  },
                    h('span', null, showLockedRelics ? '收起未发掘遗物线索' : ('查看未发掘遗物线索（' + lockedRelicItems.length + ' 件）')),
                    h('span', null, showLockedRelics ? '▴' : '▾')
                  )
                : null
            ),

            // Guild Perks
            h('div', { key: 'perks', style: { paddingTop: 10, borderTop: '1px solid #322b36', display: 'flex', flexDirection: 'column', gap: 8 } },
              h('div', { className: 'ac-row', style: { fontSize: 13 } },
                h('strong', { style: { color: '#e6dec8' } }, '🎖 行会历练专精'),
                h('span', { className: 'ac-mono ac-gold' }, '历练点 ' + (st.renownPoints || 0))
              ),
              (world.perks || []).map(function (pk) {
                var unlocked = (st.unlockedPerks || []).indexOf(pk.id) >= 0;
                return h('div', { key: pk.id, className: 'ac-card ac-row', style: { alignItems: 'flex-start', gap: 10 } },
                  h('div', { style: { minWidth: 0 } },
                    h('div', { style: { fontSize: 13, fontWeight: 700, color: '#f5eddb' } }, pk.name),
                    h('div', { className: 'ac-muted', style: { marginTop: 3, lineHeight: 1.5 } }, pk.desc)
                  ),
                  h('button', {
                    type: 'button',
                    disabled: busy || unlocked || (st.renownPoints || 0) < pk.cost,
                    className: 'ac-btn ac-mono' + (unlocked ? ' ac-btn-gold' : ''),
                    onClick: function () { act('unlock_perk', { perkId: pk.id }, 'coin'); }
                  }, unlocked ? '已掌握' : (pk.cost + ' 点解锁'))
                );
              })
            ),

            // 4 Factions Standing
            h('div', { key: 'factions', style: { paddingTop: 10, borderTop: '1px solid #322b36', display: 'flex', flexDirection: 'column', gap: 8 } },
              h('div', { style: { fontSize: 13, fontWeight: 700, color: '#d7ccb8' } }, '碎疆四方势力声望'),
              factionIds.map(function (fid) {
                var fm = (world.factions && world.factions[fid]) || { name: fid, desc: '' };
                var val = Number((st.factions && st.factions[fid]) || 0);
                var stance = val >= 20 ? '友善' : val <= -15 ? '敌对' : '观望';
                var cls = val >= 20 ? 'ac-green' : val <= -15 ? 'ac-red' : 'ac-gold';
                return h('div', { key: fid, className: 'ac-row', style: { padding: '4px 0', fontSize: 12.5 } },
                  h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 } },
                    FactionSigilSvg(fid),
                    h('div', { style: { minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } },
                      h('span', { style: { color: '#e6dec8' } }, fm.name),
                      h('span', { style: { color: '#8b8172', marginLeft: 7 } }, fm.desc)
                    )
                  ),
                  h('span', { className: 'ac-mono ' + cls, style: { flexShrink: 0, whiteSpace: 'nowrap' } },
                    (val > 0 ? '+' + val : val) + ' · ' + stance
                  )
                );
              })
            )
          ] : tab === 'satchel' ? [
            h('div', { key: 'target', className: 'ac-card' },
              h('div', { className: 'ac-muted', style: { marginBottom: 6, fontSize: 12.5 } }, '药物 / 熏香施用对象（即时生效）'),
              h('select', { className: 'ac-input', style: { width: '100%', padding: '8px 10px', fontSize: 13 }, value: activeHealTarget, onChange: function (e) { setHealTarget(e.target.value); } },
                h('option', { value: 'self' }, st.playerName + '（HP ' + st.playerStats.hp + '/' + st.playerStats.maxHp + ' · 压力 ' + st.playerStats.stress + '）'),
                aliveRecruited.map(function (c) { return h('option', { key: c.id, value: c.id }, c.name + '（HP ' + c.hp + '/' + c.maxHp + ' · 压力 ' + c.stress + '）'); })
              )
            ),
            h('div', { key: 'items-hdr', style: { fontSize: 13, fontWeight: 700, color: '#e6dec8' } }, '行囊物资与战利品'),
            invList.map(function (it) {
              var def = itemDefMap[it.id] || { id: it.id, name: it.id, category: 'supply', desc: '' };
              var canUse = it.qty > 0 && ['bandage', 'herb_poultice', 'incense', 'silver_bolts', 'repair_kit'].indexOf(it.id) >= 0;
              var canSell = node.hasMarket && def.category === 'trade' && it.qty > 0;
              var sellVal = (data.sellPrices && data.sellPrices[it.id]) || 10;
              return h('div', { key: it.id, className: 'ac-card ac-row', style: { alignItems: 'flex-start', opacity: it.qty > 0 ? 1 : 0.65 } },
                h('div', { style: { display: 'flex', gap: 9, minWidth: 0 } },
                  h(ItemArtPlate, { ui: ui, itemId: it.id, name: def.name, artFile: def.art, size: 'md', category: def.category }),
                  h('div', { style: { minWidth: 0 } },
                    h('div', { style: { fontWeight: 700, fontSize: 13 } },
                      def.name,
                      h('span', { className: 'ac-gold ac-mono', style: { marginLeft: 7 } }, '×' + it.qty),
                      def.contraband ? h('span', { className: 'ac-red', style: { marginLeft: 7, fontSize: 11.5 } }, '· 违禁品') : null
                    ),
                    h('div', { className: 'ac-muted', style: { marginTop: 3, lineHeight: 1.45 } }, def.desc)
                  )
                ),
                h('div', { style: { display: 'flex', flexDirection: 'column', gap: 5, flexShrink: 0 } },
                  canUse
                    ? h('button', {
                        type: 'button',
                        disabled: busy,
                        className: 'ac-btn ac-btn-gold ac-btn-sm',
                        onClick: function () {
                          var t = it.id === 'incense' ? 'spell' : (it.id === 'bandage' || it.id === 'herb_poultice') ? 'heal' : 'coin';
                          act('use_item', { itemId: it.id, targetId: activeHealTarget }, t);
                        }
                      }, '使用')
                    : null,
                  canSell
                    ? h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-mono ac-gold', onClick: function () { act('sell_item', { itemId: it.id }, 'coin'); } }, '出售 +' + sellVal + 'G')
                    : null
                )
              );
            }),
            h('div', { key: 'mkt', style: { paddingTop: 10, borderTop: '1px solid #2b2432', display: 'flex', flexDirection: 'column', gap: 8 } },
              h('div', { className: 'ac-row', style: { fontSize: 12 } },
                h('strong', { style: { color: '#d7ccb8' } }, '黑市与行商补给'),
                h('span', { className: 'ac-muted' }, node.hasMarket ? (node.name + '开市') : '需迁徙至集镇/黑市码头')
              ),
              node.hasMarket
                ? [
                    h('div', { key: 'grid', style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 } },
                      h('button', { type: 'button', disabled: busy || st.caravan.gold < 18, className: 'ac-btn', style: { justifyContent: 'flex-start', padding: 7, textAlign: 'left' }, onClick: function () { act('buy_supply', { kind: 'rations' }, 'coin'); } },
                        h(ItemArtPlate, { ui: ui, itemId: 'rations', name: '口粮', size: 'sm', category: 'supply' }),
                        h('div', null, h('div', null, '口粮 ×4'), h('div', { className: 'ac-gold ac-mono' }, '18 第纳尔'))
                      ),
                      h('button', { type: 'button', disabled: busy || st.caravan.gold < 16, className: 'ac-btn', style: { justifyContent: 'flex-start', padding: 7, textAlign: 'left' }, onClick: function () { act('buy_supply', { kind: 'fuel' }, 'coin'); } },
                        h(ItemArtPlate, { ui: ui, itemId: 'fuel', name: '燃料草料', size: 'sm', category: 'supply' }),
                        h('div', null, h('div', null, '燃料草料 ×3'), h('div', { className: 'ac-gold ac-mono' }, '16 第纳尔'))
                      ),
                      ['torch', 'bandage', 'herb_poultice', 'fire_oil', 'smoke_powder', 'incense', 'scroll_fireball', 'ashen_salt'].map(function (id) {
                        var it = itemDefMap[id];
                        if (!it) return null;
                        if (id === 'ashen_salt' && node.id !== 'mist_ferry') return null;
                        if (id === 'scroll_fireball' && (st.chapter || 1) < 2 && node.id !== 'mist_ferry') return null;
                        var p = (data.buyPrices && data.buyPrices[id]) || it.price;
                        return h('button', { key: id, type: 'button', disabled: busy || st.caravan.gold < p, className: 'ac-btn', style: { justifyContent: 'flex-start', padding: 7, textAlign: 'left' }, onClick: function () { act('buy_supply', { kind: id }, 'coin'); } },
                          h(ItemArtPlate, { ui: ui, itemId: id, name: it.name, artFile: it.art, size: 'sm', category: it.category }),
                          h('div', { style: { minWidth: 0 } },
                            h('div', { style: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, it.name),
                            h('div', { className: 'ac-gold ac-mono' }, p + ' 第纳尔')
                          )
                        );
                      })
                    ),
                    h('button', {
                      key: 'rumor',
                      type: 'button',
                      disabled: busy || (st.lastMarketRefreshDay || 0) >= (st.day || 1) || st.caravan.gold < 10,
                      className: 'ac-btn',
                      style: { width: '100%', padding: '8px 10px' },
                      onClick: function () { act('refresh_rumors', {}, 'coin'); }
                    }, (st.lastMarketRefreshDay || 0) >= (st.day || 1) ? '今日已打探过酒馆风声' : '酒馆买酒套情报（-10G · 2h · 获线索/物资）')
                  ]
                : null
            )
          ] : tab === 'roster' ? [
            recruited.map(function (c) {
              var deadOrGone = !c.alive || c.departed;
              var idealLabel = (IDEAL_ZH[c.idealTag || 'order'] || IDEAL_ZH.order).label;
              return h('div', { key: c.id, className: 'ac-card ' + (deadOrGone ? 'ac-card-crimson' : ''), style: { display: 'flex', flexDirection: 'column', gap: 9, opacity: deadOrGone ? 0.72 : 1 } },
                h('div', {
                  role: 'button',
                  tabIndex: 0,
                  title: '点击查看详细人物档案',
                  style: { display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer' },
                  onClick: function () { playTone('click', !sfxEnabled); setInspectedCompId(c.id); },
                  onKeyDown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setInspectedCompId(c.id); } }
                },
                  h('img', { src: ui.assetUrl(c.portraitFile), alt: c.name, className: 'ac-portrait', style: { width: 54, height: 54, filter: deadOrGone ? 'grayscale(1)' : 'none' } }),
                  h('div', { style: { flex: 1, minWidth: 0 } },
                    h('div', { className: 'ac-row' },
                      h('strong', { style: { fontSize: 14, color: '#faf3e2' } }, c.name),
                      h('span', { className: 'ac-mono ac-gold', style: { fontSize: 12 } }, deadOrGone ? (c.alive ? '已决裂离队' : '已阵亡') : c.present ? '当前在场' : '不在现场')
                    ),
                    h('div', { className: 'ac-muted', style: { color: '#cfc5b0', marginTop: 2 } }, c.title + ' · ' + c.factionTag + ' · ' + idealLabel),
                    h('div', { className: 'ac-muted', style: { marginTop: 2 } }, c.role + ' · 日薪 ' + c.dailyWage + 'G · 点名片看详档'),
                    deadOrGone && c.deathNote ? h('div', { className: 'ac-red', style: { fontSize: 12, marginTop: 4 } }, c.deathNote) : null
                  )
                ),
                !deadOrGone
                  ? [
                      h('div', { key: 'bars', className: 'ac-card', style: { background: '#191520', padding: 9, display: 'flex', flexDirection: 'column', gap: 6 } },
                        StatGaugeBar('生命', c.hp, c.maxHp, 4, c.hp <= c.maxHp * 0.35 ? 'crimson' : 'emerald', c.hp <= c.maxHp * 0.35 ? '重伤' : '稳健', true),
                        h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 } },
                          StatGaugeBar('压力', c.stress, 100, 4, c.stress >= 70 ? 'crimson' : 'brass', c.stress >= 75 ? '紧绷' : '安定', true),
                          StatGaugeBar('信任', c.trust, 100, 4, 'azure', c.trust >= 70 ? '死忠' : c.trust >= 45 ? '可靠' : '戒备', true)
                        )
                      ),
                      (c.maxSpellSlots > 0 || c.maxAmmo > 0 || (c.injuries && c.injuries.length) || (c.quirks && c.quirks.length))
                        ? h('div', { key: 'res', style: { fontSize: 12, display: 'flex', flexDirection: 'column', gap: 3 } },
                            c.maxSpellSlots > 0 ? h('div', { className: 'ac-mono ac-azure' }, '每日 1 环法术位：' + c.spellSlots + '/' + c.maxSpellSlots + '（含 0 环戏法）') : null,
                            c.maxAmmo > 0 ? h('div', { className: 'ac-mono ac-gold' }, '剩余弩矢：' + c.ammo + '/' + c.maxAmmo) : null,
                            (c.injuries && c.injuries.length) ? h('div', { className: 'ac-red' }, '❤ 伤势：' + c.injuries.join(' / ')) : null,
                            (c.quirks && c.quirks.length) ? h('div', { style: { color: '#d69a5c' } }, '⚠ 怪癖：' + c.quirks.join(' / ')) : null
                          )
                        : null,
                      h('div', { key: 'assign', style: { display: 'flex', flexDirection: 'column', gap: 5 } },
                        h('div', { className: 'ac-row', style: { fontSize: 12 } },
                          h('span', { className: 'ac-muted' }, '排班分工（切换在场状态）'),
                          c.present
                            ? h('button', { type: 'button', className: 'ac-btn ac-btn-gold ac-btn-sm', onClick: function () { focusCompanion(c.name); } }, '💬 当面交谈')
                            : null
                        ),
                        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 } },
                          ASSIGN_FULL.map(function (a) {
                            return h('button', {
                              key: a.id,
                              type: 'button',
                              disabled: busy,
                              className: 'ac-btn' + (c.assignment === a.id ? ' ac-btn-gold' : ''),
                              style: { padding: '6px 2px', minHeight: 32, fontSize: 12 },
                              onClick: function () { act('assign', { companionId: c.id, assignment: a.id }, 'click'); }
                            }, a.label);
                          })
                        )
                      ),
                      h('div', { key: 'sec', style: { paddingTop: 7, borderTop: '1px solid #2b2432', display: 'flex', flexDirection: 'column', gap: 3 } },
                        h('div', { className: 'ac-row', style: { fontSize: 12 } },
                          h('span', { className: 'ac-muted' }, '个人秘密阶梯'),
                          h('span', { className: 'ac-mono ac-gold' }, '已揭露 ' + (c.secretTier || 0) + '/3')
                        ),
                        (c.secretTier || 0) === 0
                          ? h('div', { className: 'ac-muted', style: { fontSize: 12 } }, '🔒 秘密尚未对行会敞开（需存活天数与信任达标）')
                          : (c.secrets || []).filter(function (s) { return s.unlocked; }).map(function (s) {
                              return h('div', { key: s.tier, style: { fontSize: 12, color: '#d9cfb9', lineHeight: 1.5 } },
                                h('span', { className: 'ac-gold' }, '[' + s.title + '] '),
                                s.text
                              );
                            })
                      )
                    ]
                  : null
              );
            }),

            node.hasMarket && aliveRecruited.length < 4 && recruitable.length > 0
              ? h('div', { key: 'recruit', className: 'ac-card ac-card-gold', style: { display: 'flex', flexDirection: 'column', gap: 8 } },
                  h('div', { className: 'ac-gold', style: { fontSize: 13, fontWeight: 700 } }, '酒馆替补招募（车队空出 ' + (4 - aliveRecruited.length) + ' 席）'),
                  recruitable.map(function (rc) {
                    var cost = rc.recruitCost || 60;
                    return h('div', { key: rc.id, className: 'ac-row', style: { padding: 8, borderRadius: 6, background: '#141118', border: '1px solid #2f2836' } },
                      h('div', { style: { display: 'flex', gap: 9, alignItems: 'center', minWidth: 0 } },
                        h('img', { src: ui.assetUrl(rc.portraitFile), alt: rc.name, className: 'ac-portrait', style: { width: 42, height: 42 } }),
                        h('div', { style: { minWidth: 0 } },
                          h('div', { style: { fontWeight: 700, fontSize: 13 } }, rc.name + ' · ' + rc.title),
                          h('div', { className: 'ac-muted' }, rc.role + ' · 日薪 ' + rc.dailyWage + 'G')
                        )
                      ),
                      h('button', { type: 'button', disabled: busy || st.caravan.gold < cost, className: 'ac-btn ac-btn-gold ac-mono', onClick: function () { act('recruit', { companionId: rc.id }, 'coin'); } }, '招募 ' + cost + 'G')
                    );
                  })
                )
              : null,

            // Companion Raven Dispatch
            h('div', { key: 'craven', className: 'ac-card', style: { background: '#161419', display: 'flex', flexDirection: 'column', gap: 8 } },
              h('div', { style: { fontSize: 12.5, fontWeight: 700, color: '#d7ccb8' } }, '🪶 渡鸦传讯（外出踩点或危机期将暂存待复）'),
              h('div', { style: { display: 'flex', gap: 6 } },
                h('select', {
                  className: 'ac-input',
                  style: { width: 96, flex: 'none', padding: '7px 8px', fontSize: 12.5 },
                  value: activeRavenTarget,
                  onChange: function (e) { setRavenTarget(e.target.value); }
                },
                  aliveRecruited.map(function (c) { return h('option', { key: c.id, value: c.id }, c.name); })
                ),
                h('input', {
                  type: 'text',
                  className: 'ac-input',
                  style: { padding: '7px 10px', fontSize: 13 },
                  value: ravenDraft,
                  onChange: function (e) { setRavenDraft(e.target.value); },
                  placeholder: '发送简短指令...'
                }),
                h('button', {
                  type: 'button',
                  disabled: busy || !activeRavenTarget || !ravenDraft.trim(),
                  className: 'ac-btn ac-btn-gold',
                  onClick: function () {
                    var msg = ravenDraft.trim();
                    if (!activeRavenTarget || !msg) return;
                    setRavenDraft('');
                    act('send_companion_raven', { companionId: activeRavenTarget, text: msg }, 'click');
                  }
                }, '✈')
              ),
              (st.ravens || []).slice(0, 3).map(function (r) {
                return h('div', { key: r.id, style: { padding: 8, borderRadius: 5, background: '#100e12', border: '1px solid #241f27', fontSize: 11 } },
                  h('div', { className: 'ac-row ac-muted' },
                    h('span', null, '致 ' + r.companionName + ' · ' + r.sentAt),
                    h('span', { className: r.status === 'held_busy' ? 'ac-gold' : 'ac-green' }, r.status === 'held_busy' ? '未读扣押中' : '已送达')
                  ),
                  h('div', { style: { color: '#dcd2bd', marginTop: 4 } }, r.text),
                  r.reply ? h('div', { style: { color: '#b6ab96', marginTop: 3 } }, r.reply) : null
                );
              })
            ),

            // 4 Factions Diplomacy
            h('div', { key: 'facs', className: 'ac-card', style: { display: 'flex', flexDirection: 'column', gap: 8 } },
              h('div', { style: { fontSize: 12, fontWeight: 700, color: '#d7ccb8' } }, '碎疆四方势力外交（12G 传书乌鸦）'),
              factionIds.map(function (fid) {
                var fm = (world.factions && world.factions[fid]) || { name: fid, desc: '' };
                var val = Number((st.factions && st.factions[fid]) || 0);
                return h('div', { key: fid, className: 'ac-row', style: { padding: '5px 0', borderBottom: '1px solid #2c2533' } },
                  h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 } },
                    FactionSigilSvg(fid),
                    h('div', { style: { minWidth: 0 } },
                      h('div', { style: { fontWeight: 700, fontSize: 12 } }, fm.name),
                      h('div', { className: 'ac-muted', style: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, fm.desc)
                    )
                  ),
                  h('div', { style: { display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0 } },
                    h('span', { className: 'ac-mono ' + (val >= 20 ? 'ac-green' : val <= -15 ? 'ac-red' : 'ac-gold') }, (val > 0 ? '+' + val : val)),
                    h('button', { type: 'button', disabled: busy || st.caravan.gold < 12, className: 'ac-btn ac-btn-gold', onClick: function () { act('send_raven', { factionId: fid }, 'coin'); } }, '传书')
                  )
                );
              })
            )
          ] : [
            // Atlas Tab Sub-bar (Map vs Bestiary — Restored from standalone!)
            h('div', { key: 'subtabs', style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, padding: 4, borderRadius: 6, background: '#110e16', border: '1px solid #2e2736' } },
              h('button', {
                type: 'button',
                className: 'ac-btn' + (atlasSubView === 'map' ? ' ac-btn-gold' : ''),
                style: { borderColor: atlasSubView === 'map' ? '#8c6e42' : 'transparent', background: atlasSubView === 'map' ? '#25202e' : 'transparent' },
                onClick: function () { setAtlasSubView('map'); }
              }, '📍 走廊舆图与委托'),
              h('button', {
                type: 'button',
                className: 'ac-btn' + (atlasSubView === 'bestiary' ? ' ac-btn-gold' : ''),
                style: { borderColor: atlasSubView === 'bestiary' ? '#8c6e42' : 'transparent', background: atlasSubView === 'bestiary' ? '#25202e' : 'transparent' },
                onClick: function () { setAtlasSubView('bestiary'); }
              }, '📖 怪物图鉴 (' + seenBestiary.length + '/' + enemyEntries.length + ')')
            ),

            atlasSubView === 'map'
              ? [
                  h('div', { key: 'mapcard', style: { display: 'flex', flexDirection: 'column', gap: 7 } },
                    h(InteractiveParchmentMap, {
                      ui: ui, world: world, currentNodeId: st.nodeId, selectedNodeId: mapNodeId,
                      travelHours: travelHours, activeContractNodeIds: activeConNodeIds, bossNodeIds: bossNodeIds,
                      onSelectNode: setMapNodeId, large: false
                    }),
                    (function () {
                      var selN = (world.nodes || []).find(function (n) { return n.id === mapNodeId; }) || node;
                      var hrs = travelHours[selN.id] || 0;
                      var bFuel = selN.id === st.nodeId ? 0 : hasForced ? 1 : Math.max(1, Math.ceil(hrs / 3));
                      var fCost = selN.id === st.nodeId ? 0 : (hasAstro ? Math.max(1, bFuel - 1) : bFuel);
                      var canTr = st.sceneMode !== 'crisis' && !dilemma;
                      return h('div', { className: 'ac-card ac-row', style: { padding: '9px 11px' } },
                        h('div', { style: { minWidth: 0 } },
                          h('div', { style: { fontWeight: 700, fontSize: 13 } }, selN.name),
                          h('div', { className: 'ac-muted' }, selN.id === st.nodeId ? '当前驻扎据点' : ('预计耗时 ' + hrs + 'h · 燃料 ×' + fCost))
                        ),
                        h('div', { style: { display: 'flex', gap: 6, flexShrink: 0 } },
                          selN.id !== st.nodeId
                            ? h('button', { type: 'button', disabled: busy || !canTr || st.caravan.fuel < fCost, className: 'ac-btn ac-btn-primary ac-btn-sm', onClick: function () { act('travel', { nodeId: selN.id }, 'travel'); } }, '拔营前往')
                            : null,
                          h('button', { type: 'button', className: 'ac-btn ac-btn-gold ac-btn-sm', onClick: function () { setWarTableNodeId(selN.id); } }, '放大舆图')
                        )
                      );
                    })()
                  ),
                  h('div', { key: 'nodes-hdr', className: 'ac-row', style: { fontSize: 13 } },
                    h('strong', { style: { color: '#d7ccb8' } }, '碎疆走廊节点详单'),
                    st.sceneMode === 'crisis' ? h('span', { className: 'ac-red' }, '危机对峙中 · 无法迁徙') : null
                  ),
                  sortedNodes.map(function (n) {
                    var isHere = n.id === st.nodeId;
                    var isSel = n.id === mapNodeId;
                    var hrs = travelHours[n.id] || 0;
                    var bFuel = isHere ? 0 : hasForced ? 1 : Math.max(1, Math.ceil(hrs / 3));
                    var fCost = isHere ? 0 : (hasAstro ? Math.max(1, bFuel - 1) : bFuel);
                    var dangerLabel = n.danger === 1 ? '低危' : n.danger === 2 ? '中危' : '高危巢穴';
                    return h('div', { key: n.id, className: 'ac-card ' + (isHere ? 'ac-card-gold' : ''), style: { borderColor: isHere ? '#c89b54' : isSel ? '#665b4c' : '#2a252c' } },
                      h('div', { className: 'ac-row', style: { alignItems: 'flex-start' } },
                        h('div', null,
                          h('div', { style: { fontSize: 14, fontWeight: 700, color: '#f4ecda' } }, n.name),
                          h('div', { className: 'ac-muted', style: { marginTop: 2 } }, n.subtitle + ' · ' + dangerLabel)
                        ),
                        isHere
                          ? h('span', { className: 'ac-mono ac-gold', style: { fontSize: 12 } }, '当前驻扎')
                          : h('button', { type: 'button', disabled: busy || st.sceneMode === 'crisis' || Boolean(dilemma) || st.caravan.fuel < fCost, className: 'ac-btn ac-btn-sm', onClick: function () { act('travel', { nodeId: n.id }, 'travel'); } }, '迁徙 · ' + hrs + 'h / ' + fCost + '燃料')
                      ),
                      h('div', { className: 'ac-muted', style: { marginTop: 6, lineHeight: 1.55, color: '#aea493' } }, n.desc)
                    );
                  }),
                  h('div', { key: 'cts-hdr', style: { paddingTop: 10, borderTop: '1px solid #2b2432', fontSize: 13, fontWeight: 700, color: '#d7ccb8' } }, '📜 密约委托板'),
                  (st.contracts || []).map(function (ct) {
                    var lockedCh = Boolean(ct.minChapter && (st.chapter || 1) < ct.minChapter);
                    return h('div', { key: ct.id, className: 'ac-card ' + (ct.spawnsBossId ? 'ac-card-crimson' : ''), style: { display: 'flex', flexDirection: 'column', gap: 5 } },
                      ct.spawnsBossId ? BrassCornerFiligree('crimson') : null,
                      h('div', { className: 'ac-row' },
                        h('strong', { style: { fontSize: 13 } }, ct.title),
                        h('span', { className: 'ac-gold ac-mono' }, ct.rewardGold + 'G')
                      ),
                      h('div', { className: 'ac-muted' }, ct.factionName + ' · 目标 ' + ct.targetNodeName + ' · 限第 ' + ct.deadlineDay + ' 天'),
                      h('div', { style: { fontSize: 12, color: '#b8ae9c', lineHeight: 1.5 } }, ct.summary),
                      h('div', { className: 'ac-row', style: { paddingTop: 3 } },
                        h('span', { className: 'ac-mono ac-gold', style: { fontSize: 12 } },
                          ct.status === 'active'
                            ? (ct.spawnsBossId ? '进行中（前往目标探索将迎战首领）' : '进行中（前往目标探索/破敌完成）')
                            : ct.status === 'completed'
                            ? '已结清赏金'
                            : ct.status === 'failed'
                            ? '已逾期失败'
                            : lockedCh
                            ? ('需世界推进至第 ' + ct.minChapter + ' 幕解锁')
                            : '可接取'
                        ),
                        ct.status === 'available' && !lockedCh
                          ? h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-btn-gold ac-btn-sm', onClick: function () { act('accept_contract', { contractId: ct.id }, 'coin'); } }, '接取委托')
                          : null
                      )
                    );
                  })
                ]
              : [
                  h('div', { key: 'b-intro', className: 'ac-muted', style: { fontSize: 12.5, lineHeight: 1.55 } }, '行会遭遇或听闻的碎疆异怪与劲敌记录，记载着破防弱点与生态习性。'),
                  enemyEntries.map(function (en) {
                    var seen = seenBestiary.indexOf(en.id) >= 0;
                    return h('div', { key: en.id, className: 'ac-card', style: { display: 'flex', gap: 10, alignItems: 'flex-start' } },
                      seen
                        ? h(EnemyArtPlate, { ui: ui, templateId: en.id, name: en.name, isBoss: en.isBoss, size: 'sm' })
                        : h('div', { className: 'ac-disp', style: { width: 44, height: 44, borderRadius: 6, border: '1px solid #2c2730', background: '#110f13', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#5e5549', flexShrink: 0 } }, '?'),
                      h('div', { style: { minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 3 } },
                        h('div', { className: 'ac-row' },
                          h('strong', { style: { fontSize: 13 } }, seen ? en.name : '？？？ · 未遭遇档案'),
                          h('span', { className: 'ac-mono ac-gold', style: { fontSize: 11.5 } }, seen ? ('HP ' + en.maxHp + ' · 攻 ' + en.attackPower) : (en.isBoss ? '终局首领' : '潜伏未知'))
                        ),
                        seen
                          ? [
                              h('div', { key: 's', className: 'ac-muted' }, en.subtitle),
                              h('div', { key: 't', className: 'ac-red', style: { fontSize: 12 } }, en.trait),
                              h('div', { key: 'w', className: 'ac-green', style: { fontSize: 12 } }, '克制弱点：' + en.weaknessHint)
                            ]
                          : h('div', { className: 'ac-muted', style: { fontSize: 12 } }, '尚未在战斗中正面交锋，遭遇后自动补全弱点与特性笔记。')
                      )
                    );
                  })
                ]
          ]
        );
      }

      // Overlays stack
      var overlayNode = null;
      if (dioramaFocus) {
        overlayNode = h(CaravanOverlayModal, { ui: ui, state: st, node: node, initialFocus: dioramaFocus, onClose: function () { setDioramaFocus(null); } });
      } else if (warTableNodeId) {
        overlayNode = h(AtlasOverlayModal, {
          ui: ui, state: st, world: world, travelHours: travelHours, initialNodeId: warTableNodeId, busy: busy,
          onTravel: function (nid) { act('travel', { nodeId: nid }, 'travel'); },
          onClose: function () { setWarTableNodeId(null); }
        });
      } else if (showCodexModal) {
        overlayNode = h(CodexOverlayModal, {
          ui: ui, state: st, world: world, companions: comps,
          onSelectMapNode: function (nid) { setShowCodexModal(false); setWarTableNodeId(nid); },
          onClose: function () { setShowCodexModal(false); }
        });
      } else if (inspectedComp) {
        overlayNode = h(CompanionOverlayModal, {
          ui: ui, comp: inspectedComp, state: st, invMap: invMap, busy: busy,
          onUseItem: function (itemId, cid) {
            var t = itemId === 'incense' ? 'spell' : (itemId === 'bandage' || itemId === 'herb_poultice') ? 'heal' : 'coin';
            act('use_item', { itemId: itemId, targetId: cid }, t);
          },
          onAssign: function (cid, aId) { act('assign', { companionId: cid, assignment: aId }, 'click'); },
          onTalk: function (prefix) { focusCompanion(inspectedComp.name); },
          onClose: function () { setInspectedCompId(null); }
        });
      }

      return h('div', { className: 'ac-fs-root' },
        // TopBar
        h('header', { className: 'ac-topbar' },
          h('div', { className: 'ac-topbar-group' },
            h('span', { className: 'ac-disp', style: { fontSize: 17, fontWeight: 700, color: '#f4ecda', whiteSpace: 'nowrap' } }, '灰轮行会'),
            !confirmReset
              ? h('button', { type: 'button', disabled: busy, className: 'ac-btn', onClick: function () { playTone('click', !sfxEnabled); setConfirmReset(true); } }, '返回开局')
              : h('div', { style: { display: 'flex', gap: 5 } },
                  h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-btn-danger', onClick: function () { setConfirmReset(false); runAdvance({ kind: 'restart-origin' }); } }, '确认返回？'),
                  h('button', { type: 'button', className: 'ac-btn', onClick: function () { setConfirmReset(false); } }, '取消')
                )
          ),
          h('div', { className: 'ac-telemetry ac-mono' },
            h('span', { style: { color: '#f0e7d5' } }, st.chapterTitle || '第一幕 · 碎疆初驻'),
            h('span', null, '·'),
            h('span', null, '第 ' + st.day + ' 天 ' + pad2(st.hour) + ':00'),
            h('span', null, '·'),
            h('span', null, st.weather || '冷雾'),
            h('span', null, '·'),
            h('span', { className: 'ac-gold' }, '钱袋 ' + st.caravan.gold + 'G'),
            h('span', null, '·'),
            h('span', null, '口粮 ' + st.caravan.rations)
          ),
          h('div', { className: 'ac-topbar-group' },
            h('input', { ref: importFileRef, type: 'file', accept: 'application/json,.json', style: { display: 'none' }, onChange: handleImportJson }),
            h('button', { type: 'button', className: 'ac-btn ac-btn-gold ac-desktop-only', onClick: function () { setShowCodexModal(true); } }, '📖 见闻录'),
            h('div', { className: 'ac-popover-wrap' },
              h('button', {
                type: 'button',
                className: 'ac-btn',
                onClick: function () {
                  playTone('click', !sfxEnabled);
                  setOpenDockGroup(null);
                  setSysMenuOpen(function (v) { return !v; });
                }
              }, '⚙ 系统 ▾'),
              sysMenuOpen
                ? h('div', { className: 'ac-popover-menu top-right ac-anim-pop' },
                    h('button', {
                      type: 'button',
                      className: 'ac-popover-item',
                      onClick: function () { setSfxEnabled(function (v) { return !v; }); setSysMenuOpen(false); }
                    },
                      h('span', null, (sfxEnabled ? '🔊' : '🔇') + ' 音效与提示音'),
                      h('span', { className: 'ac-mono ac-gold', style: { fontSize: 12 } }, sfxEnabled ? '开启' : '静音')
                    ),
                    h('button', {
                      type: 'button',
                      disabled: busy,
                      className: 'ac-popover-item',
                      onClick: function () { setSysMenuOpen(false); if (importFileRef.current) importFileRef.current.click(); }
                    }, h('span', null, '📤 导入 JSON 存档')),
                    h('button', {
                      type: 'button',
                      className: 'ac-popover-item',
                      onClick: function () { setSysMenuOpen(false); handleExportJson(); }
                    }, h('span', null, '📥 导出 JSON 存档')),
                    h('div', { style: { borderTop: '1px solid #322b3b', margin: '3px 0' } }),
                    h('button', {
                      type: 'button',
                      className: 'ac-popover-item',
                      onClick: function () { toggleGuidanceBar(); setSysMenuOpen(false); }
                    },
                      h('span', null, '💡 当下指引条'),
                      h('span', { className: 'ac-mono ac-gold', style: { fontSize: 12 } }, guidanceDismissed ? '已收起' : '显示中')
                    )
                  )
                : null
            ),
            h('button', { type: 'button', className: 'ac-btn ac-btn-gold ac-mobile-only', onClick: function () { setMobileOpen(true); } }, '📋 战术面板'),
            h('button', { type: 'button', className: 'ac-btn', onClick: exitToTavern }, '返回酒馆')
          )
        ),

        // 3-Column Workbench
        h('div', { className: 'ac-fs-grid' },
          // Left Party Rail
          h('div', { className: 'ac-col ac-col-left' },
            h('div', { className: 'ac-row', style: { padding: '11px 13px', borderBottom: '1px solid #3a3142', background: '#201b29', flexShrink: 0 } },
              h('strong', { className: 'ac-disp', style: { fontSize: 13.5, color: '#faf3e2' } }, '👥 行会队伍纵列'),
              h('span', { className: 'ac-mono ac-gold', style: { fontSize: 12 } }, '在场 ' + present.length + ' · 存活 ' + aliveRecruited.length + '/4')
            ),
            h('div', { className: 'ac-scroll', style: { paddingBottom: 16 } },
              sortedCompanions.map(function (c) {
                var deadOrGone = !c.alive || c.departed;
                var isInCamp = !deadOrGone && c.assignment !== 'forage';
                var hpPct = Math.max(0, Math.min(100, Math.round((c.hp / Math.max(1, c.maxHp)) * 100)));
                var stressPct = Math.max(0, Math.min(100, c.stress || 0));
                return h('div', {
                  key: c.id,
                  className: 'ac-card',
                  style: {
                    padding: 0,
                    overflow: 'hidden',
                    background: deadOrGone ? '#1b1620' : c.present ? '#241f2d' : '#1e1a26',
                    borderColor: deadOrGone ? '#452c32' : c.present ? '#5d4f58' : '#423a4a',
                    opacity: deadOrGone ? 0.68 : 1
                  }
                },
                  h('div', {
                    role: 'button',
                    tabIndex: 0,
                    title: '点击查看详细档案与排班',
                    style: { padding: 10, display: 'flex', gap: 10, cursor: 'pointer' },
                    onClick: function () { playTone('click', !sfxEnabled); setInspectedCompId(c.id); },
                    onKeyDown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setInspectedCompId(c.id); } }
                  },
                    h('img', { src: ui.assetUrl(c.portraitFile), alt: c.name, className: 'ac-portrait', style: { width: 48, height: 48, filter: deadOrGone ? 'grayscale(1)' : 'none', borderColor: c.present ? '#a88248' : '#4a414e' } }),
                    h('div', { style: { flex: 1, minWidth: 0 } },
                      h('div', { className: 'ac-row' },
                        h('strong', { style: { fontSize: 14, color: '#f8f1e0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, c.name),
                        h('span', { className: 'ac-mono ' + (deadOrGone ? 'ac-red' : c.present ? 'ac-green' : 'ac-muted'), style: { fontSize: 12, flexShrink: 0 } }, deadOrGone ? (c.alive ? '已离队' : '已阵亡') : (c.assignmentLabel || '随行') + '出战')
                      ),
                      h('div', { className: 'ac-muted', style: { fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 2 } },
                        c.title + ' · 信 ' + c.trust + (c.maxSpellSlots > 0 ? (' · 术 ' + c.spellSlots + '/' + c.maxSpellSlots) : '') + (c.maxAmmo > 0 ? (' · 矢 ' + c.ammo + '/' + c.maxAmmo) : '')
                      ),
                      !deadOrGone
                        ? h('div', { style: { marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 } },
                            h('div', { className: 'ac-row', style: { fontSize: 12 } },
                              h('span', { className: 'ac-mono ac-muted' }, 'HP ' + c.hp + '/' + c.maxHp),
                              h('span', { className: 'ac-mono ac-muted' }, '压 ' + c.stress)
                            ),
                            h('div', { style: { height: 5, borderRadius: 3, background: '#131016', border: '1px solid #342d37', overflow: 'hidden' } },
                              h('div', { style: { height: '100%', width: hpPct + '%', background: hpPct <= 35 ? '#e06b65' : '#85c492' } })
                            ),
                            h('div', { style: { height: 4, borderRadius: 3, background: '#131016', border: '1px solid #342d37', overflow: 'hidden' } },
                              h('div', { style: { height: '100%', width: stressPct + '%', background: stressPct >= 72 ? '#e06b65' : '#ddb061' } })
                            )
                          )
                        : null
                    )
                  ),
                  !deadOrGone
                    ? h('div', { className: 'ac-row', style: { padding: '7px 10px', borderTop: '1px solid #2f2934', background: 'rgba(18,15,24,0.35)' } },
                        h('button', { type: 'button', disabled: !c.present, className: 'ac-btn ac-btn-sm', onClick: function () { focusCompanion(c.name); } }, '💬 @对话'),
                        canCounselToday && isInCamp
                          ? h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-btn-gold ac-btn-sm', onClick: function () { act('camp_counsel', { companionId: c.id }, 'heal'); } }, '🔥 夜谈点验')
                          : h('span', { className: 'ac-muted', style: { fontSize: 12 } }, '点击名片看详档')
                      )
                    : null
                );
              }),

              // Camp Readiness Buff + Mira Forge
              h('div', { className: 'ac-card', style: { background: '#221d28', borderColor: '#3d3442', padding: 11, display: 'flex', flexDirection: 'column', gap: 6 } },
                h('div', { className: 'ac-row' },
                  h('span', { className: 'ac-gold', style: { fontSize: 13, fontWeight: 700 } }, '✦ 战备整备 · ' + buffMeta.title)
                ),
                h('div', { className: 'ac-muted', style: { fontSize: 12, lineHeight: 1.5 } }, buffMeta.detail),
                canForgeBolts
                  ? h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-btn-gold ac-btn-sm', style: { width: '100%', marginTop: 4 }, onClick: function () { act('mira_forge', {}, 'coin'); } }, '🔨 米拉随车锻箭 (-1铁锭 → +4弩矢)')
                  : null
              ),

              // Collapsible Bond Synergies
              h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
                h('button', {
                  type: 'button',
                  className: 'ac-card ac-row',
                  style: { width: '100%', padding: '9px 11px', cursor: 'pointer', color: '#f4ecda', fontFamily: 'inherit' },
                  onClick: function () { setSynergiesExpanded(function (v) { return !v; }); }
                },
                  h('span', { style: { fontSize: 13, fontWeight: 700, color: '#e6dec8' } }, '🛡 战术共鸣 (' + combatSynergyIds.length + '/3)'),
                  h('span', { className: 'ac-mono ac-gold', style: { fontSize: 12 } }, synergiesExpanded ? '收起 ▴' : '展开详情 ▾')
                ),
                synergiesExpanded
                  ? (campSynergies.length === 0
                      ? h('div', { className: 'ac-card', style: { padding: '8px 10px', fontSize: 12, color: '#9b9181' } }, '暂无成对共鸣（安排搭档随行并保持信任）')
                      : campSynergies.map(function (syn) {
                          var ready = combatSynergyIds.indexOf(syn.id) >= 0;
                          return h('div', {
                            key: syn.id,
                            style: {
                              padding: '8px 10px',
                              borderRadius: 6,
                              background: '#211c26',
                              border: '1px solid #38303d',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 3
                            }
                          },
                            h('div', { className: 'ac-row', style: { fontSize: 12.5 } },
                              h('span', { style: { color: '#f4ecda', fontWeight: 600 } }, syn.name),
                              h('span', { className: 'ac-mono ' + (ready ? 'ac-green' : 'ac-gold'), style: { fontSize: 12 } }, ready ? '合击就绪' : '营地生效')
                            ),
                            h('div', { style: { fontSize: 12, color: '#b8ae9c', lineHeight: 1.45 } }, syn.comboDesc || syn.passiveDesc)
                          );
                        }))
                  : null
              ),

              // Relic Shrine Summary Card (Scrolls & highlights right drawer relic shrine)
              h('button', {
                type: 'button',
                className: 'ac-card',
                style: {
                  width: '100%', textAlign: 'left', cursor: 'pointer', background: '#201b25', borderColor: '#4a3d2e',
                  padding: '10px 11px', color: '#f4ecda', fontFamily: 'inherit'
                },
                onClick: jumpToRelicShrine
              },
                h('div', { className: 'ac-row', style: { fontSize: 12.5 } },
                  h('span', { className: 'ac-gold', style: { fontWeight: 700 } }, '车厢遗物匣 (' + equippedRelics.length + '/2 激活)'),
                  h('span', { className: 'ac-mono ac-muted', style: { fontSize: 12 } }, '定位管理 →')
                ),
                h('div', { style: { fontSize: 12, color: '#dfd5bf', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } },
                  equippedRelicNames.length === 0 ? '尚未镶嵌遗物' : equippedRelicNames.join(' · ')
                )
              )
            )
          ),

          // Center Stage + Encounter + Chronicle + Command Dock
          h('div', { className: 'ac-col ac-col-center ac-parchment' },
            // Stage Hero
            h('div', { className: 'ac-stage-hero ac-vignette' },
              node.backdropFile ? h('img', { src: ui.assetUrl(node.backdropFile), alt: node.name || '', className: 'ac-stage-img ac-anim-drift' }) : null,
              h('div', { style: { position: 'absolute', inset: 0, background: timeTintBg, transition: 'background-color 700ms ease', pointerEvents: 'none' } }),
              h('div', { className: 'ac-stage-scrim' }),
              h(StageAtmosphereCanvas, { sceneMode: st.sceneMode || 'camp', weather: st.weather || '冷雾', paused: stageOverlayActive }),
              h('div', { className: 'ac-stage-inner' },
                h('div', { className: 'ac-row', style: { flexWrap: 'wrap' } },
                  h('div', { className: 'ac-badge' },
                    h('strong', { className: 'ac-disp', style: { fontSize: 18, color: '#faf3e2' } }, node.name || '苔石古堡暗桩'),
                    h('span', { className: 'ac-muted' }, '·'),
                    h('span', { className: st.sceneMode === 'crisis' ? 'ac-red' : 'ac-gold', style: { fontWeight: 700 } }, SCENE_MODE_LABEL[st.sceneMode] || data.sceneZh || '篝火驻扎'),
                    h('span', { className: 'ac-muted' }, '·'),
                    h('span', { className: 'ac-mono' }, '威胁 ' + (st.threatLevel != null ? st.threatLevel : ((node.danger || 1) * 10)) + '%')
                  ),
                  h('div', { className: 'ac-badge ac-mono' },
                    st.playerName + ' · HP ' + st.playerStats.hp + '/' + st.playerStats.maxHp + ' · 压力 ' + st.playerStats.stress + '/100'
                  )
                ),
                h('div', { className: 'ac-row', style: { flexWrap: 'wrap', alignItems: 'flex-end' } },
                  h('div', { className: 'ac-badge', style: { fontSize: 12, background: 'rgba(20, 17, 24, 0.82)', borderColor: 'rgba(61, 53, 64, 0.85)' } },
                    h('span', { className: 'ac-gold' }, node.subtitle || ''),
                    equippedRelicNames.length > 0 ? h('span', { style: { color: '#7c7365' } }, '·') : null,
                    equippedRelicNames.length > 0 ? h('span', { className: 'ac-mono', style: { color: '#cfc5b0' } }, '遗物：' + equippedRelicNames.join(' / ')) : null
                  ),
                  h('div', { className: 'ac-mobile-only', style: { gap: 6, flexShrink: 0 } },
                    h('button', { type: 'button', className: 'ac-btn ac-btn-sm', onClick: function () { playTone('click', !sfxEnabled); setWarTableNodeId(st.nodeId); } }, '🗺 舆图'),
                    h('button', { type: 'button', className: 'ac-btn ac-btn-sm', onClick: function () { playTone('click', !sfxEnabled); setShowCodexModal(true); } }, '📖 见闻'),
                    h('button', { type: 'button', className: 'ac-btn ac-btn-gold ac-btn-sm', onClick: function () { playTone('click', !sfxEnabled); setDioramaFocus('overview'); } }, '🚐 绘卷')
                  )
                )
              )
            ),

            // Active Encounter Strip
            enc
              ? h('div', {
                  style: {
                    position: 'relative', padding: '11px 20px',
                    background: enc.isBoss ? '#221014' : '#1d1114',
                    borderBottom: '1px solid ' + (enc.isBoss ? '#8c383d' : '#632f33'),
                    flexShrink: 0
                  }
                },
                  BrassCornerFiligree('crimson'),
                  h('div', {
                    key: enc.templateId + '_' + enc.round + '_' + enc.hp,
                    className: (enc.round > 1 || enc.hp < enc.maxHp) ? 'ac-anim-shake' : 'ac-anim-enter',
                    style: { maxWidth: 760, margin: '0 auto', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }
                  },
                    h('div', { style: { display: 'flex', alignItems: 'flex-start', gap: 11, minWidth: 0, flex: '1 1 320px' } },
                      h(EnemyArtPlate, { ui: ui, templateId: enc.templateId, name: enc.name, isBoss: enc.isBoss, size: 'md' }),
                      h('div', { style: { minWidth: 0 } },
                        h('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 700, color: '#f3cbc8' } },
                          h('span', null, '第 ' + enc.round + ' 回合 · ' + enc.name),
                          h('span', { style: { fontWeight: 400, color: '#b99694', fontSize: 13 } }, '(' + enc.subtitle + ')'),
                          enc.suppressed ? h('span', { className: 'ac-mono ac-green', style: { fontSize: 12 } }, '· 已受压制') : null,
                          enc.negotiable ? h('span', { className: 'ac-mono ac-gold', style: { fontSize: 12 } }, '· 可输入文本议和/贿赂') : null
                        ),
                        h('div', { style: { fontSize: 12.5, color: '#cba9a6', marginTop: 4 } }, enc.trait + ' · 弱点提示：' + enc.weaknessHint)
                      )
                    ),
                    h('div', { style: { width: 196, flexShrink: 0 } },
                      StatGaugeBar('敌方战力生命', enc.hp, enc.maxHp, 5, 'crimson', enc.hp <= enc.maxHp * 0.35 ? '垂死' : enc.suppressed ? '受压' : '凶悍', true)
                    )
                  )
                )
              : null,

            // Chronicle Sub-header Filter Bar
            h('div', { style: { padding: '8px 20px', borderBottom: '1px solid #3a3242', background: '#1c1826', flexShrink: 0 } },
              h('div', { className: 'ac-row', style: { maxWidth: 760, margin: '0 auto' } },
                h('span', { className: 'ac-muted', style: { fontSize: 12.5 } }, '行会编年史 · 共 ' + rawChronicle.length + ' 条记录'),
                h('div', { style: { display: 'flex', gap: 4, padding: 3, borderRadius: 6, background: '#241f2f', border: '1px solid #433a4c' } },
                  [['all', '全部'], ['narrative', '叙事对话'], ['ledger', '骰点账本']].map(function (f) {
                    var actF = chronicleFilter === f[0];
                    return h('button', {
                      key: f[0],
                      type: 'button',
                      className: 'ac-btn ac-btn-sm',
                      style: {
                        borderColor: 'transparent',
                        background: actF ? '#362e42' : 'transparent',
                        color: actF ? '#faf3e2' : '#bfb4a2'
                      },
                      onClick: function () { setChronicleFilter(f[0]); }
                    }, f[1]);
                  })
                )
              )
            ),

            err
              ? h('div', { className: 'ac-err' },
                  h('span', null, '⚠ ' + err),
                  h('button', { type: 'button', className: 'ac-btn ac-btn-sm', onClick: function () { setErr(''); } }, '关闭')
                )
              : null,

            // Chronicle Stream + Scroll-to-bottom floating pill
            h('div', { style: { position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' } },
              h('div', {
                ref: chronicleScrollRef,
                className: 'ac-chronicle',
                onScroll: function () {
                  var el = chronicleScrollRef.current;
                  if (!el) return;
                  var dist = el.scrollHeight - el.scrollTop - el.clientHeight;
                  setShowScrollBottom(dist > 140);
                }
              },
                h('div', { className: 'ac-chronicle-inner' },
                  visibleChronicle.length === 0 && !busy
                    ? h('div', { className: 'ac-muted', style: { textAlign: 'center', padding: '40px 0', fontSize: 13.5 } }, '🧭 当前筛选条件下暂无编年史记录。')
                    : visibleChronicle.map(function (c, idx) {
                        var role = c.role || (c.kind === 'narration' ? 'narrator' : c.kind === 'speech' ? 'companion' : c.kind === 'dice_check' ? 'dice' : c.kind === 'system_receipt' ? 'rule' : c.kind) || 'narrator';
                        var spk = c.speaker || c.speakerName;
                        var prevEntry = idx > 0 ? visibleChronicle[idx - 1] : null;
                        var showDayBreak = Boolean(prevEntry && prevEntry.day !== c.day);
                        var ts = '第 ' + c.day + ' 天 ' + pad2(c.hour) + ':00';

                        var cardEl = null;
                        if (role === 'player') {
                          cardEl = h('div', { className: 'ac-entry ac-entry-player ac-anim-enter' },
                            h('div', { className: 'ac-mono', style: { fontSize: 12, color: '#c4b49a', textAlign: 'right', marginBottom: 4 } }, '团长令谕 · ' + ts),
                            h('div', { style: { fontSize: 15, color: '#faf3e2', lineHeight: 1.65, whiteSpace: 'pre-wrap' } }, c.text)
                          );
                        } else if (role === 'companion') {
                          var compObj = comps.find(function (x) { return x.id === c.companionId || x.name === spk; });
                          var pSrc = compObj ? ui.assetUrl(compObj.portraitFile) : (c.speakerPortrait || '');
                          cardEl = h('div', { className: 'ac-entry ac-entry-comp ac-anim-enter' },
                            pSrc
                              ? h('img', { src: pSrc, alt: spk || '同伴', className: 'ac-portrait', style: { width: 44, height: 44 } })
                              : h('div', { className: 'ac-disp ac-gold', style: { width: 44, height: 44, borderRadius: 6, border: '1px solid #4a4152', background: '#241f2c', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 } }, String(spk || '?').slice(0, 1)),
                            h('div', { style: { minWidth: 0, flex: 1 } },
                              h('div', { className: 'ac-row' },
                                h('span', null,
                                  h('strong', { style: { color: '#faf3e2', fontSize: 14 } }, spk || '同行者'),
                                  c.tone ? h('span', { className: 'ac-gold', style: { marginLeft: 7, fontSize: 12 } }, '· ' + c.tone) : null
                                ),
                                h('span', { className: 'ac-mono ac-muted', style: { fontSize: 12 } }, ts)
                              ),
                              h('div', { className: 'ac-chronicle-font', style: { marginTop: 6, fontSize: 15.5, color: '#efe7d6', lineHeight: 1.7, whiteSpace: 'pre-wrap' } }, '“' + c.text + '”')
                            )
                          );
                        } else if (role === 'dice' && c.roll) {
                          var roll = c.roll;
                          var om = OUTCOME_META[roll.outcome] || OUTCOME_META.SUCCESS;
                          var d0 = roll.dice && roll.dice[0] != null ? roll.dice[0] : 1;
                          var d1 = roll.dice && roll.dice[1] != null ? roll.dice[1] : 1;
                          cardEl = h('div', {
                            className: 'ac-entry ac-anim-enter',
                            style: { background: om.bg, borderColor: om.border, display: 'flex', flexDirection: 'column', gap: 7 }
                          },
                            h('div', { className: 'ac-row', style: { flexWrap: 'wrap' } },
                              h('div', { style: { display: 'flex', alignItems: 'center', gap: 9 } },
                                h('div', { style: { display: 'flex', alignItems: 'center', gap: 5 } },
                                  DieFaceSvg(d0, false, roll.outcome === 'CRITICAL', true),
                                  DieFaceSvg(d1, false, roll.outcome === 'CRITICAL', true),
                                  typeof roll.droppedDie === 'number' ? DieFaceSvg(roll.droppedDie, true, false, false) : null
                                ),
                                h('div', { style: { fontSize: 13.5 } },
                                  h('strong', { style: { color: '#faf3e2' } }, (roll.statLabel || '机巧') + '检定'),
                                  h('span', { className: 'ac-mono', style: { marginLeft: 8, color: '#dfd5be' } },
                                    '(' + d0 + '+' + d1 + (roll.modifier >= 0 ? '+' + roll.modifier : roll.modifier) + ' = ' + roll.total + ' / 难度 ' + roll.dc + ')'
                                  )
                                )
                              ),
                              h('div', { className: 'ac-mono', style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 } },
                                h('strong', { style: { color: om.color } }, om.label),
                                h('span', { className: 'ac-muted', style: { fontSize: 12 } }, ts)
                              )
                            ),
                            roll.consumedItemName
                              ? h('div', { className: 'ac-mono ac-gold', style: { fontSize: 12 } }, '战术加成物品消耗：' + roll.consumedItemName)
                              : null,
                            c.text ? h('div', { style: { fontSize: 13.5, color: '#e6dec8', lineHeight: 1.65, whiteSpace: 'pre-wrap' } }, c.text) : null
                          );
                        } else if (role === 'rejection') {
                          cardEl = h('div', { className: 'ac-entry ac-entry-reject ac-anim-enter' },
                            h('div', { className: 'ac-row ac-mono ac-red', style: { fontSize: 12, marginBottom: 4 } },
                              h('span', null, '⚠ 规则裁判驳回'),
                              h('span', null, ts)
                            ),
                            h('div', { style: { fontSize: 13.5, lineHeight: 1.65, whiteSpace: 'pre-wrap' } }, c.text)
                          );
                        } else if (role === 'camp_drift') {
                          cardEl = h('div', { className: 'ac-entry ac-entry-drift ac-anim-enter' },
                            h('div', { className: 'ac-row ac-mono ac-gold', style: { fontSize: 12, marginBottom: 4 } },
                              h('span', null, '🔥 营地暗流与过夜演化'),
                              h('span', null, ts)
                            ),
                            h('div', { style: { fontSize: 13.5, color: '#e6dec8', lineHeight: 1.65, whiteSpace: 'pre-wrap' } }, c.text)
                          );
                        } else if (role === 'rule' || role === 'dice') {
                          cardEl = h('div', { className: 'ac-entry ac-entry-rule ac-anim-enter ac-row', style: { alignItems: 'baseline' } },
                            h('span', { style: { fontSize: 13.5, lineHeight: 1.65, whiteSpace: 'pre-wrap', color: '#e3dac6' } }, '🧾 ' + c.text),
                            h('span', { className: 'ac-mono ac-muted', style: { fontSize: 12, flexShrink: 0 } }, ts)
                          );
                        } else {
                          cardEl = h('article', { className: 'ac-entry ac-entry-narr ac-anim-enter' },
                            h('div', { className: 'ac-row ac-mono', style: { fontSize: 12, color: '#b5aa98', marginBottom: 6 } },
                              h('span', { className: 'ac-gold' }, '📖 ' + (spk || '走廊纪事')),
                              h('span', null, ts)
                            ),
                            h('div', { className: 'ac-chronicle-font', style: { fontSize: 15.5, color: '#f5eddb', lineHeight: 1.72, whiteSpace: 'pre-wrap' } }, c.text)
                          );
                        }

                        return h('div', { key: c.id || ('ce_' + idx), style: { display: 'flex', flexDirection: 'column', gap: 10 } },
                          showDayBreak ? EngravedDivider('第 ' + c.day + ' 天 · 新的晨昏') : null,
                          cardEl
                        );
                      }),
                  busy
                    ? h('div', { className: 'ac-entry', style: { borderColor: '#61503b', background: '#1e1a26', display: 'flex', alignItems: 'center', gap: 10, color: '#e0b86b', fontSize: 12 } },
                        h('span', { className: 'ac-anim-spin', style: { display: 'inline-block' } }, '🧭'),
                        h('span', null, '灰轮书记官正在记录行动后果与同伴回应……')
                      )
                    : null,
                  h('div', { ref: chronicleEndRef })
                )
              ),
              showScrollBottom
                ? h('button', {
                    type: 'button',
                    className: 'ac-btn ac-btn-gold ac-anim-enter',
                    style: { position: 'absolute', right: 20, bottom: 12, boxShadow: '0 6px 18px rgba(0,0,0,0.55)', zIndex: 5 },
                    onClick: function () {
                      if (chronicleEndRef.current && chronicleEndRef.current.scrollIntoView) {
                        try { chronicleEndRef.current.scrollIntoView({ behavior: 'smooth' }); } catch (e) {}
                      }
                      setShowScrollBottom(false);
                    }
                  }, '↓ 回到底部')
                : null
            ),

            // Collapsible Beginner Onboarding / Next-Step Guidance Bar
            guidance && !guidanceDismissed
              ? h('div', { className: 'ac-guidance-bar' },
                  h('div', { className: 'ac-guidance-inner' },
                    h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '1 1 260px' } },
                      h('span', {
                        className: 'ac-badge',
                        style: {
                          padding: '3px 8px',
                          fontSize: 12,
                          fontWeight: 700,
                          flexShrink: 0,
                          background: guidance.tone === 'crimson' ? '#2c1518' : guidance.tone === 'emerald' ? '#142319' : '#2a2013',
                          borderColor: guidance.tone === 'crimson' ? '#8c3d41' : guidance.tone === 'emerald' ? '#446b50' : '#785e36',
                          color: guidance.tone === 'crimson' ? '#f5c7c4' : guidance.tone === 'emerald' ? '#bce3c4' : '#f0cb7f'
                        }
                      }, '💡 当下指引 · ' + guidance.badge),
                      h('div', { style: { minWidth: 0 } },
                        h('div', { style: { fontSize: 13.5, fontWeight: 600, color: '#f8f1e0', lineHeight: 1.4 } }, guidance.title),
                        h('div', { style: { fontSize: 12, color: '#bdb19d', lineHeight: 1.4, marginTop: 2 } }, guidance.detail)
                      )
                    ),
                    h('div', { style: { display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0 } },
                      guidance.cta
                        ? h('button', {
                            type: 'button',
                            disabled: busy,
                            className: 'ac-btn ac-btn-primary ac-btn-sm',
                            onClick: function () { handleGuidanceCta(guidance.cta); }
                          }, guidance.cta.label)
                        : null,
                      h('button', {
                        type: 'button',
                        title: '收起当下指引条（可在右上角系统菜单中重新打开）',
                        className: 'ac-btn ac-btn-sm',
                        onClick: toggleGuidanceBar
                      }, '收起')
                    )
                  )
                )
              : null,

            // Active Dilemma Card OR Grouped Command Dock
            dilemma
              ? h('div', { style: { position: 'relative', borderTop: '1px solid rgba(216,170,96,0.6)', background: '#1d1923', padding: '14px 20px', flexShrink: 0 } },
                  BrassCornerFiligree('brass'),
                  h('div', { style: { maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 10 } },
                    h('div', { className: 'ac-row', style: { fontSize: 13 } },
                      h('strong', { className: 'ac-gold' }, '⚖ ' + dilemma.title),
                      h('span', { className: 'ac-muted' }, dilemma.tag)
                    ),
                    h('div', { style: { fontSize: 15, color: '#f4ecda', lineHeight: 1.65 } }, dilemma.prompt),
                    h('div', { style: { display: 'flex', flexDirection: 'column', gap: 7 } },
                      (dilemma.choices || []).map(function (ch) {
                        return h('button', {
                          key: ch.id,
                          type: 'button',
                          disabled: busy,
                          className: 'ac-card',
                          style: { width: '100%', textAlign: 'left', cursor: 'pointer', background: '#16131b', borderColor: '#4a404c', padding: '11px 13px', color: '#f8f1e0', fontFamily: 'inherit' },
                          onClick: function () { act('resolve_dilemma', { choiceId: ch.id }, 'dice'); }
                        },
                          h('div', { style: { fontSize: 14, fontWeight: 700 } }, ch.label),
                          h('div', { className: 'ac-mono ac-muted', style: { marginTop: 3 } }, ch.consequenceHint)
                        );
                      })
                    )
                  )
                )
              : h('div', { className: 'ac-composer-dock' },
                  h('div', { className: 'ac-dock-inner' },
                    (hoverHint || enc)
                      ? h('div', { className: 'ac-mono', style: { fontSize: 12, color: '#b8ae9c', minHeight: 20, display: 'flex', alignItems: 'center', gap: 6 } },
                          h('span', { className: 'ac-gold', style: { flexShrink: 0 } }, '战术预判:'),
                          h('span', { style: { color: '#dcd2bd', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } },
                            hoverHint || '悬停或聚焦下方行动按钮，查看伤害、法术位或物资消耗细节'
                          )
                        )
                      : null,

                    h('div', { className: 'ac-popover-wrap', style: { display: 'flex', flexWrap: 'wrap', gap: 7, width: '100%' } },
                      combatGroups
                        ? [
                            combatGroups.pinned.map(function (item) {
                              var isRec = item.isWeaknessCounter || Boolean(guidance && guidance.highlightKey === item.action);
                              var cls = 'ac-btn ' + (item.btnCls || '') + (isRec ? ' ac-btn-recommended' : '');
                              return h('button', Object.assign({
                                key: item.action,
                                type: 'button',
                                disabled: busy,
                                className: cls,
                                style: item.btnStyle || undefined,
                                onClick: function () { setOpenDockGroup(null); act('skirmish', { kind: item.action }, item.sfx); }
                              }, hoverBind(item.hint)),
                                item.itemIconId ? h(ItemArtPlate, { ui: ui, itemId: item.itemIconId, name: item.itemName || item.label, size: 'xs', category: 'tactical' }) : null,
                                h('span', null, item.action === 'strike' ? '⚔ 协同强攻（2d6武力）' : item.label),
                                item.isWeaknessCounter ? h('span', { className: 'ac-weakness-badge' }, '克制弱点') : null
                              );
                            }),

                            combatGroups.companionSkills.length > 0
                              ? h('div', { key: 'grp_skills', className: 'ac-popover-wrap' },
                                  h('button', {
                                    type: 'button',
                                    className: 'ac-btn',
                                    onClick: function () {
                                      playTone('click', !sfxEnabled);
                                      setSysMenuOpen(false);
                                      setOpenDockGroup(function (v) { return v === 'skills' ? null : 'skills'; });
                                    }
                                  }, '同伴战技 (' + combatGroups.companionSkills.length + ') ▾'),
                                  openDockGroup === 'skills'
                                    ? h('div', { className: 'ac-popover-menu ac-anim-pop' },
                                        combatGroups.companionSkills.map(function (item) {
                                          return h('button', Object.assign({
                                            key: item.action,
                                            type: 'button',
                                            disabled: busy,
                                            className: 'ac-popover-item',
                                            onClick: function () { setOpenDockGroup(null); act('skirmish', { kind: item.action }, item.sfx); }
                                          }, hoverBind(item.hint)),
                                            h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, item.label),
                                            item.isWeaknessCounter ? h('span', { className: 'ac-weakness-badge' }, '克制') : null
                                          );
                                        })
                                      )
                                    : null
                                )
                              : null,

                            combatGroups.combosAndItems.length > 0
                              ? h('div', { key: 'grp_items', className: 'ac-popover-wrap' },
                                  h('button', {
                                    type: 'button',
                                    className: 'ac-btn ac-btn-gold',
                                    onClick: function () {
                                      playTone('click', !sfxEnabled);
                                      setSysMenuOpen(false);
                                      setOpenDockGroup(function (v) { return v === 'items' ? null : 'items'; });
                                    }
                                  }, '道具与合击 (' + combatGroups.combosAndItems.length + ') ▾'),
                                  openDockGroup === 'items'
                                    ? h('div', { className: 'ac-popover-menu ac-anim-pop' },
                                        combatGroups.combosAndItems.map(function (item) {
                                          return h('button', Object.assign({
                                            key: item.action,
                                            type: 'button',
                                            disabled: busy,
                                            className: 'ac-popover-item',
                                            onClick: function () { setOpenDockGroup(null); act('skirmish', { kind: item.action }, item.sfx); }
                                          }, hoverBind(item.hint)),
                                            h('span', { style: { display: 'flex', alignItems: 'center', gap: 7, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                                              item.itemIconId ? h(ItemArtPlate, { ui: ui, itemId: item.itemIconId, name: item.itemName || item.label, size: 'xs', category: 'tactical' }) : null,
                                              item.label
                                            ),
                                            item.isWeaknessCounter ? h('span', { className: 'ac-weakness-badge' }, '克制') : null
                                          );
                                        })
                                      )
                                    : null
                                )
                              : null,

                            h('div', { key: 'grp_retreat', className: 'ac-popover-wrap' },
                              h('button', {
                                type: 'button',
                                className: 'ac-btn',
                                onClick: function () {
                                  playTone('click', !sfxEnabled);
                                  setSysMenuOpen(false);
                                  setOpenDockGroup(function (v) { return v === 'retreat' ? null : 'retreat'; });
                                }
                              }, '撤退与议和 ▾'),
                              openDockGroup === 'retreat'
                                ? h('div', { className: 'ac-popover-menu ac-anim-pop' },
                                    h('button', Object.assign({
                                      type: 'button',
                                      disabled: busy,
                                      className: 'ac-popover-item',
                                      onClick: function () { setOpenDockGroup(null); act('skirmish', { kind: 'retreat' }, 'dice'); }
                                    }, hoverBind(combatGroups.retreatAction.hint)),
                                      h('span', null, '掩护撤退')
                                    ),
                                    sugChoices.length > 0 ? h('div', { style: { borderTop: '1px solid #322b3b', margin: '3px 0' } }) : null,
                                    sugChoices.map(function (ch, idx) {
                                      return h('button', Object.assign({
                                        key: 'csug_' + idx,
                                        type: 'button',
                                        disabled: busy,
                                        className: 'ac-popover-item',
                                        onClick: function () { setOpenDockGroup(null); sendChat(ch.intentText || ch.label); }
                                      }, hoverBind('自由叙事建议：' + (ch.intentText || ch.label))),
                                        h('span', null, ch.label)
                                      );
                                    })
                                  )
                                : null
                            )
                          ]
                        : [
                            h('button', Object.assign({
                              key: 'exp',
                              type: 'button',
                              disabled: busy,
                              className: 'ac-btn ac-btn-gold' + (guidance && guidance.highlightKey === 'explore' ? ' ac-btn-recommended' : ''),
                              onClick: function () { setOpenDockGroup(null); act('explore', {}, 'dice'); }
                            }, hoverBind('消耗 2 小时 · 搜寻当地战利品或触发道路抉择与伏击遭遇')), '🧭 探索搜刮（2h）'),

                            preferCampRest
                              ? h('button', Object.assign({
                                  key: 'cr_pri',
                                  type: 'button',
                                  disabled: busy,
                                  className: 'ac-btn' + (guidance && guidance.highlightKey === 'camp_rest' ? ' ac-btn-recommended' : ''),
                                  onClick: function () { setOpenDockGroup(null); act('camp_rest', {}, 'coin'); }
                                }, hoverBind('消耗 8 小时及每日口粮薪水 · 重置法术位、修车并触发营地异动')), '🔥 扎营长休（8h）')
                              : h('button', Object.assign({
                                  key: 'sr_pri',
                                  type: 'button',
                                  disabled: busy,
                                  className: 'ac-btn' + (guidance && guidance.highlightKey === 'short_rest' ? ' ac-btn-recommended' : ''),
                                  onClick: function () { setOpenDockGroup(null); act('short_rest', {}, 'heal'); }
                                }, hoverBind('消耗 2 小时 · 优先使用 1 份口粮，全队恢复生命并舒缓压力')), '☕ 原地短休（2h）'),

                            primarySuggested
                              ? h('button', Object.assign({
                                  key: 'sug0',
                                  type: 'button',
                                  disabled: busy || st.screen === 'GAME_OVER',
                                  className: 'ac-btn',
                                  style: { borderColor: '#453b50', background: '#221d2b' },
                                  onClick: function () { setOpenDockGroup(null); sendChat(primarySuggested.intentText || primarySuggested.label); }
                                }, hoverBind('剧情建议：' + (primarySuggested.intentText || primarySuggested.label))), primarySuggested.label)
                              : null,

                            h('div', { key: 'grp_more', className: 'ac-popover-wrap' },
                              h('button', {
                                type: 'button',
                                className: 'ac-btn',
                                onClick: function () {
                                  playTone('click', !sfxEnabled);
                                  setSysMenuOpen(false);
                                  setOpenDockGroup(function (v) { return v === 'more' ? null : 'more'; });
                                }
                              }, '更多行动 ▾'),
                              openDockGroup === 'more'
                                ? h('div', { className: 'ac-popover-menu ac-anim-pop' },
                                    !preferCampRest
                                      ? h('button', Object.assign({
                                          type: 'button',
                                          disabled: busy,
                                          className: 'ac-popover-item',
                                          onClick: function () { setOpenDockGroup(null); act('camp_rest', {}, 'coin'); }
                                        }, hoverBind('消耗 8 小时及每日口粮薪水 · 重置法术位、修车并触发营地异动')), h('span', null, '🔥 扎营长休（8h）'))
                                      : h('button', Object.assign({
                                          type: 'button',
                                          disabled: busy,
                                          className: 'ac-popover-item',
                                          onClick: function () { setOpenDockGroup(null); act('short_rest', {}, 'heal'); }
                                        }, hoverBind('消耗 2 小时 · 优先使用 1 份口粮，全队恢复生命并舒缓压力')), h('span', null, '☕ 原地短休（2h）')),
                                    campFeastAvailable
                                      ? h('button', Object.assign({
                                          type: 'button',
                                          disabled: busy,
                                          className: 'ac-popover-item',
                                          style: { color: '#f5dfb4' },
                                          onClick: function () { setOpenDockGroup(null); act('camp_feast', {}, 'coin'); }
                                        }, hoverBind('消耗 2 份口粮 · 提振士气、降低压力并增进全体同伴信任')), h('span', null, '🍷 篝火分酒（-2口粮）'))
                                      : null,
                                    extraSuggested.length > 0 ? h('div', { style: { borderTop: '1px solid #322b3b', margin: '3px 0' } }) : null,
                                    extraSuggested.map(function (ch, idx) {
                                      return h('button', Object.assign({
                                        key: 'msug_' + idx,
                                        type: 'button',
                                        disabled: busy || st.screen === 'GAME_OVER',
                                        className: 'ac-popover-item',
                                        onClick: function () { setOpenDockGroup(null); sendChat(ch.intentText || ch.label); }
                                      }, hoverBind('剧情建议：' + (ch.intentText || ch.label))), h('span', null, ch.label));
                                    })
                                  )
                                : null
                            )
                          ]
                    ),

                    h('div', { className: 'ac-input-row' },
                      h('input', {
                        ref: inputRef,
                        type: 'text',
                        disabled: busy || st.screen === 'GAME_OVER',
                        className: 'ac-input',
                        placeholder: '输入自由行动、@同伴试探，或向可议和敌人开价买路……',
                        value: draft,
                        onChange: function (e) { setDraft(e.target.value); },
                        onKeyDown: function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); } }
                      }),
                      h('button', { type: 'button', disabled: busy || !draft.trim() || st.screen === 'GAME_OVER', className: 'ac-btn ac-btn-primary', style: { padding: '9px 15px' }, onClick: function () { sendChat(); } }, busy ? '推演中…' : '✈ 执行')
                    )
                  )
                )
          ),

          // Desktop Right Tactical Drawer
          h('div', { className: 'ac-col ac-col-right' },
            h('div', { className: 'ac-tabs' },
              [['caravan', '🔧 车队'], ['satchel', '🎒 行囊'], ['roster', '👥 群像'], ['atlas', '🗺 舆图']].map(function (t) {
                return h('button', {
                  key: t[0],
                  type: 'button',
                  className: 'ac-tab' + (tab === t[0] ? ' active' : ''),
                  onClick: function () { playTone('click', !sfxEnabled); setTab(t[0]); }
                }, t[1]);
              })
            ),
            renderRightDrawerBody()
          )
        ),

        // Mobile Tactical Drawer Sheet
        mobileOpen
          ? h('div', { className: 'ac-drawer-backdrop ac-mobile-only', onClick: function () { setMobileOpen(false); } },
              h('div', { className: 'ac-drawer-sheet ac-anim-pop', onClick: function (e) { e.stopPropagation(); } },
                h('div', { className: 'ac-row', style: { padding: '10px 14px', borderBottom: '1px solid #3a3142', background: '#17131e' } },
                  h('strong', { className: 'ac-disp', style: { fontSize: 14, color: '#f4ecda' } }, '行会战术账本'),
                  h('button', { type: 'button', className: 'ac-btn', onClick: function () { setMobileOpen(false); } }, '关闭')
                ),
                h('div', { className: 'ac-tabs' },
                  [['caravan', '🔧 车队'], ['satchel', '🎒 行囊'], ['roster', '👥 群像'], ['atlas', '🗺 舆图']].map(function (t) {
                    return h('button', {
                      key: t[0],
                      type: 'button',
                      className: 'ac-tab' + (tab === t[0] ? ' active' : ''),
                      onClick: function () { playTone('click', !sfxEnabled); setTab(t[0]); }
                    }, t[1]);
                  })
                ),
                renderRightDrawerBody()
              )
            )
          : null,

        // Travel Transit Vignette
        travelTransition
          ? h('div', {
              role: 'status',
              className: 'ac-overlay ac-anim-enter',
              style: { zIndex: 95, cursor: 'pointer', background: 'rgba(11, 9, 12, 0.90)' },
              onClick: function () { setTravelTransition(null); }
            },
              h('div', { className: 'ac-card', style: { maxWidth: 680, width: '100%', padding: 0, overflow: 'hidden', borderColor: '#5a4831', background: '#120f14' } },
                BrassCornerFiligree('brass'),
                h('div', { style: { position: 'relative', aspectRatio: '16 / 9', overflow: 'hidden' } },
                  h('img', { src: ui.assetUrl('backdrops/travel.jpg'), alt: '车队拔营启程', className: 'ac-anim-drift', style: { width: '100%', height: '100%', objectFit: 'cover' } }),
                  h('div', { style: { position: 'absolute', inset: 0, background: 'linear-gradient(to top, #120f14, rgba(18,15,20,0.25), transparent)' } }),
                  h('div', { className: 'ac-row', style: { position: 'absolute', left: 18, right: 18, bottom: 16, alignItems: 'flex-end' } },
                    h('div', null,
                      h('div', { className: 'ac-mono ac-gold', style: { fontSize: 11 } }, '车队拔营迁徙 · 行军 ' + travelTransition.hours + ' 小时'),
                      h('div', { className: 'ac-disp', style: { fontSize: 22, fontWeight: 700, color: '#f4ecda', marginTop: 4 } }, travelTransition.fromName + ' → ' + travelTransition.toName)
                    ),
                    h('span', { className: 'ac-muted' }, '点击跳过')
                  )
                )
              )
            )
          : null,

        overlayNode,

        // Game Over Modal
        st.screen === 'GAME_OVER'
          ? h('div', { className: 'ac-overlay', style: { zIndex: 98 } },
              h('div', { className: 'ac-card ac-anim-pop', style: { maxWidth: 440, width: '100%', padding: 22, background: '#151317', borderColor: '#6e3539', display: 'flex', flexDirection: 'column', gap: 14 } },
                h('div', { className: 'ac-disp ac-red', style: { fontSize: 22, fontWeight: 700 } }, '行会覆灭'),
                h('p', { style: { margin: 0, fontSize: 13.5, color: '#e6dec8', lineHeight: 1.65 } }, st.gameOverReason || '你在碎疆走廊走到了尽头。'),
                h('div', { className: 'ac-mono ac-muted' }, '存活至第 ' + st.day + ' 天 · 击溃 ' + (st.killsCount || 0) + ' 批强敌 · 最终钱袋 ' + st.caravan.gold + ' 第纳尔'),
                h('button', {
                  type: 'button',
                  disabled: busy,
                  className: 'ac-btn ac-btn-primary',
                  style: { width: '100%', padding: '10px 14px', fontSize: 13.5 },
                  onClick: function () { runAdvance({ kind: 'restart-origin' }); }
                }, '↺ 重开一局')
              )
            )
          : null
      );
    }

    function Lobby(props) {
      ensureStyles();
      return h('div', { className: 'ac-lobby' },
        h('div', { className: 'ac-card ac-card-gold', style: { maxWidth: 500, width: '100%', padding: 24, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' } },
          BrassCornerFiligree('brass'),
          h('img', { src: props.ui.assetUrl('cover/ensemble.jpg'), alt: '灰轮行会封面', style: { width: 170, aspectRatio: '3 / 4', objectFit: 'cover', borderRadius: 8, border: '1px solid #8a6c40' } }),
          h('div', { className: 'ac-disp ac-gold', style: { fontSize: 21, fontWeight: 700 } }, '灰轮行会 · THE ASHEN CARAVAN'),
          h('div', { className: 'ac-muted', style: { lineHeight: 1.65, fontSize: 13.5 } }, '暗黑奇幻车载生存 RPG：全屏三栏战棋沙盘、2.5D 大篷车绘卷、6 位同伴排班与秘密阶梯、手绘大舆图与 2d6 规则引擎。'),
          h('div', { style: { display: 'flex', gap: 10, width: '100%' } },
            h('button', { type: 'button', className: 'ac-btn', style: { flex: 1 }, onClick: exitToTavern }, '返回酒馆'),
            h('button', { type: 'button', disabled: props.busy, className: 'ac-btn ac-btn-primary', style: { flex: 2, padding: '11px 14px' }, onClick: function () { props.start(); } }, props.busy ? '正在启程…' : '进入灰轮行会沙盘')
          )
        )
      );
    }

    // Compact Fallback Status Section if user switches back to native Tavern chat view
    function AshenStatusFallback(props) {
      var ui = props.ui;
      var gameId = normalizeClientGameId(props.gameId);
      var stProj = useState(null);
      var proj = stProj[0], setProj = stProj[1];
      var stErr = useState('');
      var errText = stErr[0], setErrText = stErr[1];
      var stBusy = useState(false);
      var busy = stBusy[0], setBusy = stBusy[1];

      useEffect(function () {
        ensureStyles();
        if (!gameId || typeof ui.callHost !== 'function') return;
        var alive = true;
        function load() {
          ui.callHost(PLUGIN_NAME + '/caravan:state', { gameId: gameId })
            .then(function (res) { if (alive && res) { setProj(res); setErrText(''); } })
            .catch(function (e) {
              var msg = String((e && e.message) || e || '');
              if (alive && msg && msg.indexOf('gameId') < 0) setErrText(msg);
            });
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

      if (!gameId) {
        return h('div', { className: 'ac-root ac-card', style: { padding: 12 } },
          h('span', { className: 'ac-muted' }, '灰轮行会 · 等待会话就绪…')
        );
      }
      if (errText) {
        return h('div', { className: 'ac-root ac-err' }, '状态同步异常：' + errText);
      }
      if (!proj || !proj.state) {
        return h('div', { className: 'ac-root ac-card', style: { padding: 12 } },
          h('span', { className: 'ac-gold' }, '灰轮行会正在同步最新车队快照…')
        );
      }
      var st = proj.state;
      var node = proj.node || { name: '碎疆走廊' };
      function quickAct(action, payload) {
        if (busy || !gameId || typeof ui.callHost !== 'function') return;
        setBusy(true);
        ui.callHost(PLUGIN_NAME + '/caravan:action', { gameId: gameId, action: action, payload: payload || {} })
          .then(function (r) { if (r) setProj(r); })
          .catch(function () {})
          .finally(function () { setBusy(false); });
      }
      return h('div', { className: 'ac-root ac-card', style: { padding: 12, display: 'flex', flexDirection: 'column', gap: 9 } },
        h('div', { className: 'ac-row' },
          h('strong', { className: 'ac-gold', style: { fontSize: 13.5 } }, '灰轮行会 · ' + node.name),
          h('span', { className: 'ac-mono ac-muted' }, '第 ' + st.day + ' 天 ' + pad2(st.hour) + ':00')
        ),
        h('div', { className: 'ac-mono', style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 12.5 } },
          h('div', null, '钱袋: ' + st.caravan.gold + 'G'),
          h('div', null, '口粮/燃料: ' + st.caravan.rations + ' / ' + st.caravan.fuel),
          h('div', null, '车体: ' + st.caravan.hull + '/' + st.caravan.maxHull),
          h('div', null, '士气: ' + st.caravan.morale + '/100')
        ),
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
          h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-btn-gold ac-btn-sm', onClick: function () { quickAct('explore'); } }, '🧭 探索 (2h)'),
          h('button', { type: 'button', disabled: busy, className: 'ac-btn ac-btn-sm', onClick: function () { quickAct('camp_rest'); } }, '🔥 扎营长休')
        )
      );
    }

    return {
      name: PLUGIN_NAME,
      inject: ['tavernUi'],
      apply: function (ctx) {
        var ui = ctx && ctx.tavernUi;
        if (!ui) return;
        ensureStyles();
        if (typeof ui.registerGameModeView === 'function') {
          try {
            ui.registerGameModeView({
              name: GAMEMODE_NAME,
              presentation: 'page',
              lobby: function (p) { return h(Lobby, Object.assign({}, p, { ui: ui })); },
              render: function (p) { return h(GameView, Object.assign({}, p, { ui: ui })); }
            });
          } catch (e) {}
        }
        if (typeof ui.registerStatusSection === 'function') {
          try {
            ui.registerStatusSection({
              id: 'ashen-caravan-hud',
              title: '灰轮行会 · 战术沙盘',
              render: function (args) {
                var gid = normalizeClientGameId(args && args.gameId ? args.gameId : args);
                return h(AshenStatusFallback, { ui: ui, gameId: gid });
              }
            });
          } catch (e) {}
        }
      }
    };
`;
