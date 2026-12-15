import 'dotenv/config';
import express from 'express';
import fs from 'node:fs/promises';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import * as zlib from 'node:zlib';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '4mb' }));

const IMAGES_DIR = path.resolve(__dirname, 'src/assets/images');
const imageAssetCache = new Map<string, { data: Buffer; crc: number }>();

function fastCrc32(buf: Buffer): number {
  if (typeof zlib.crc32 === 'function') {
    return zlib.crc32(buf) >>> 0;
  }
  return 0;
}

async function getCachedImageAsset(fileName: string): Promise<{ data: Buffer; crc: number } | null> {
  const safeName = path.basename(String(fileName || '').trim());
  if (!safeName || !/^[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(safeName)) {
    return null;
  }
  const hit = imageAssetCache.get(safeName);
  if (hit) return hit;

  const resolved = path.resolve(IMAGES_DIR, safeName);
  if (!resolved.startsWith(IMAGES_DIR + path.sep)) {
    return null;
  }
  try {
    const data = await fs.readFile(resolved);
    if (data.length === 0) return null;
    const entry = { data, crc: fastCrc32(data) };
    imageAssetCache.set(safeName, entry);
    return entry;
  } catch {
    return null;
  }
}

async function prewarmImageAssets(): Promise<void> {
  try {
    const files = await fs.readdir(IMAGES_DIR);
    await Promise.all(
      files
        .filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f))
        .map((f) => getCachedImageAsset(f))
    );
  } catch {
    // Ignore prewarm failure if directory unavailable
  }
}

interface ServerZipEntry {
  path: string;
  data: Buffer;
  crc: number;
  method: 0 | 8;
  uncompressedSize: number;
}

function assembleFastZip(entries: ServerZipEntry[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const cleanPath = entry.path.replace(/^\/+/, '').replace(/\\/g, '/');
    const nameBuf = Buffer.from(cleanPath, 'utf8');

    const localHeader = Buffer.allocUnsafe(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(entry.method, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0x0021, 12);
    localHeader.writeUInt32LE(entry.crc >>> 0, 14);
    localHeader.writeUInt32LE(entry.data.length, 18);
    localHeader.writeUInt32LE(entry.uncompressedSize, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    const centralHeader = Buffer.allocUnsafe(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    localHeader.copy(centralHeader, 6, 4, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    localParts.push(localHeader, nameBuf, entry.data);
    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + entry.data.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.allocUnsafe(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface CompanionBrief {
  id: string;
  name: string;
  role: string;
  hp: number;
  maxHp: number;
  stress: number;
  trust: number;
  spellSlots: number;
  maxSpellSlots: number;
  injuries: string[];
  quirks: string[];
  personaPrompt: string;
  unlockedSecretSummary: string;
}

interface WorldSnapshot {
  chapter?: number;
  chapterTitle?: string;
  day: number;
  hour: number;
  weather: string;
  nodeId: string;
  nodeName: string;
  nodeDesc: string;
  sceneMode: string;
  threatLevel: number;
  activeEncounter?: string | null;
  encounterNegotiable?: boolean;
  playerName: string;
  playerOrigin: string;
  playerStats: {
    might: number;
    guile: number;
    lore: number;
    hp: number;
    maxHp: number;
    stress: number;
  };
  caravan: {
    gold: number;
    rations: number;
    fuel: number;
    hull: number;
    maxHull: number;
    morale: number;
  };
  factions?: Record<string, number>;
  inventory: Array<{ id: string; name: string; qty: number; desc: string }>;
  presentCompanions: CompanionBrief[];
  absentCompanions: Array<{ name: string; locationLabel: string; activity: string }>;
  activeContractTitle: string | null;
  pendingEvents: string[];
  recentChronicle: Array<{ role: string; text: string }>;
}

const DC_MAP: Record<string, number> = {
  trivial: 6,
  moderate: 9,
  hard: 12,
};

const VALID_FACTIONS = ['iron_crown', 'silver_guild', 'ashen_see', 'night_crows'] as const;

function clampInt(val: unknown, min: number, max: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.round(val) : 0;
  return Math.max(min, Math.min(max, n));
}

app.get('/api/health', (_req, res) => {
  const configured = Boolean(getGeminiClient());
  res.json({ ok: true, geminiConfigured: configured });
});

app.post('/api/export-dshcard', async (req, res) => {
  const t0 = performance.now();
  try {
    const body = req.body as {
      entries?: Array<{ path: string; content: string }>;
      assets?: Array<{ zipPath: string; fileName: string }>;
    };

    const rawEntries = Array.isArray(body?.entries) ? body.entries : [];
    const rawAssets = Array.isArray(body?.assets) ? body.assets : [];
    if (rawEntries.length === 0 || rawEntries.length + rawAssets.length > 500) {
      res.status(400).json({ error: '无效的卡包条目列表' });
      return;
    }

    const zipEntries: ServerZipEntry[] = [];
    const validateZipPath = (p: string) => {
      const clean = String(p || '').replace(/^\/+/, '').replace(/\\/g, '/');
      if (!clean || clean.includes('..') || clean.startsWith('.')) return null;
      return clean;
    };

    for (const item of rawEntries) {
      const cleanPath = validateZipPath(item?.path);
      if (!cleanPath || typeof item?.content !== 'string') continue;
      const rawBuf = Buffer.from(item.content, 'utf8');
      const crc = fastCrc32(rawBuf);
      const deflated = zlib.deflateRawSync(rawBuf, { level: 6 });
      const useDeflate = deflated.length < rawBuf.length;
      zipEntries.push({
        path: cleanPath,
        data: useDeflate ? deflated : rawBuf,
        crc,
        method: useDeflate ? 8 : 0,
        uncompressedSize: rawBuf.length,
      });
    }

    let includedAssets = 0;
    let skippedAssets = 0;
    if (rawAssets.length > 0) {
      const loaded = await Promise.all(
        rawAssets.map(async (asset) => {
          const cleanPath = validateZipPath(asset?.zipPath);
          if (!cleanPath) return null;
          const cached = await getCachedImageAsset(asset?.fileName);
          if (!cached) return { cleanPath, cached: null };
          return { cleanPath, cached };
        })
      );

      for (const item of loaded) {
        if (item && item.cached) {
          zipEntries.push({
            path: item.cleanPath,
            data: item.cached.data,
            crc: item.cached.crc,
            method: 0,
            uncompressedSize: item.cached.data.length,
          });
          includedAssets++;
        } else {
          skippedAssets++;
        }
      }
    }

    const zipBuffer = assembleFastZip(zipEntries);
    const elapsedMs = Math.max(1, Math.round(performance.now() - t0));

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Length', String(zipBuffer.length));
    res.setHeader('X-Included-Assets', String(includedAssets));
    res.setHeader('X-Skipped-Assets', String(skippedAssets));
    res.setHeader('X-Build-Ms', String(elapsedMs));
    res.send(zipBuffer);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'ZIP 打包失败';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/turn', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      code: 'GEMINI_NOT_CONFIGURED',
      error: '未检测到有效的 GEMINI_API_KEY。请在右侧 Settings > Secrets 中配置密钥后重试自由叙事（面板内的 0 Token 经营、行军与本地骰子仍可正常游玩）。',
    });
    return;
  }

  const body = req.body as {
    playerInput?: string;
    worldSnapshot?: WorldSnapshot;
  };

  const playerInput = String(body?.playerInput || '').trim();
  const snap = body?.worldSnapshot;

  if (!playerInput || !snap) {
    res.status(400).json({ code: 'BAD_REQUEST', error: '缺少玩家指令或世界状态快照。' });
    return;
  }

  try {
    const ownedList =
      snap.inventory
        .filter((i) => i.qty > 0)
        .map((i) => `${i.id}(${i.name}×${i.qty})`)
        .join('、') || '无';

    const presentSummary =
      snap.presentCompanions
        .map(
          (c) =>
            `- ${c.name}（id:${c.id}，${c.role}，HP ${c.hp}/${c.maxHp}，压力 ${c.stress}/100，信任 ${c.trust}/100，剩余1环法术位 ${c.spellSlots}/${c.maxSpellSlots}，伤势:[${c.injuries.join(',') || '无'}]，怪癖:[${c.quirks.join(',') || '无'}]）\n  性格:${c.personaPrompt}${c.unlockedSecretSummary ? `\n  已揭露秘密:${c.unlockedSecretSummary}` : ''}`
        )
        .join('\n') || '（当前身边没有任何同伴）';

    const absentSummary =
      snap.absentCompanions
        .map((c) => `${c.name}(在${c.locationLabel}：${c.activity})`)
        .join('、') || '无';

    const factionSummary = snap.factions
      ? `铁冠议会 ${snap.factions.iron_crown ?? 0} · 白银商会 ${snap.factions.silver_guild ?? 0} · 灰袍圣座 ${snap.factions.ashen_see ?? 0} · 夜鸦兄弟会 ${snap.factions.night_crows ?? 0}`
      : '未知';

    // Stage 1: Intent Judge (Program-as-Harness Gatekeeper)
    const judgePrompt = [
      `【当前场景】${snap.chapterTitle || '碎疆走廊'} · 第${snap.day}天 ${String(snap.hour).padStart(2, '0')}:00 · ${snap.weather} · 地点：${snap.nodeName}（模式：${snap.sceneMode}）`,
      snap.activeEncounter ? `【当前敌情】${snap.activeEncounter}` : '',
      `【玩家身份】${snap.playerName}（${snap.playerOrigin}），武力${snap.playerStats.might}/机巧${snap.playerStats.guile}/学识${snap.playerStats.lore}，HP ${snap.playerStats.hp}/${snap.playerStats.maxHp}，持有第纳尔 ${snap.caravan.gold}`,
      `【当前携带道具】${ownedList}`,
      `【当前在场同伴】${snap.presentCompanions.map((c) => c.name).join('、') || '无'}`,
      `【最近发生】${snap.pendingEvents.join('；') || '无'}`,
      `【玩家输入】"${playerInput}"`,
    ]
      .filter(Boolean)
      .join('\n');

    const judgeRes = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: judgePrompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          '你是暗黑奇幻 RPG 的规则裁判（Intent Judge）。判断玩家输入属于哪一类：' +
          '1) ALLOWED_CONVERSATION：纯交谈、询问、观察或正常情绪互动；' +
          '2) IMPROVISED_CHECK：符合中魔写实世界观、利用现有道具/环境/能力的即兴战术企图，需要程序掷骰裁定；' +
          '3) NEGOTIATE_TRUCE：仅当【当前敌情】标注“可议和/贿赂”且玩家企图用钱买路、威慑或交涉停火时使用，若提及出钱买路请在 offeredGold 填整数金额（否则 0）；' +
          '4) REJECTED_GODMODE：企图凭空变出没有的道具/金币、无视伤害或强行指令“我一剑秒杀/我直接赢了/死去的同伴活过来/全员立刻爱上我”等越权作弊输入。' +
          '若选择 IMPROVISED_CHECK 或 NEGOTIATE_TRUCE，给出 difficultyTier（trivial/moderate/hard）、最贴合的属性 statKey（might/guile/lore），以及若明显用到背包里确实存在的道具则填 consumedItemId（否则空字符串）。',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            verdict: {
              type: Type.STRING,
              enum: ['ALLOWED_CONVERSATION', 'IMPROVISED_CHECK', 'NEGOTIATE_TRUCE', 'REJECTED_GODMODE'],
            },
            reason: { type: Type.STRING },
            difficultyTier: {
              type: Type.STRING,
              enum: ['trivial', 'moderate', 'hard'],
            },
            statKey: {
              type: Type.STRING,
              enum: ['might', 'guile', 'lore'],
            },
            consumedItemId: { type: Type.STRING },
            offeredGold: { type: Type.INTEGER },
            stressRisk: { type: Type.BOOLEAN },
          },
          required: [
            'verdict',
            'reason',
            'difficultyTier',
            'statKey',
            'consumedItemId',
            'offeredGold',
            'stressRisk',
          ],
        },
      },
    });

    const judgment = JSON.parse((judgeRes.text ?? '{}').trim()) as {
      verdict: 'ALLOWED_CONVERSATION' | 'IMPROVISED_CHECK' | 'NEGOTIATE_TRUCE' | 'REJECTED_GODMODE';
      reason: string;
      difficultyTier: 'trivial' | 'moderate' | 'hard';
      statKey: 'might' | 'guile' | 'lore';
      consumedItemId: string;
      offeredGold: number;
      stressRisk: boolean;
    };

    // Deterministic Program Resolution (LLM never decides roll outcome or gold!)
    let effectiveVerdict = judgment.verdict;
    let trucePaidGold = 0;
    let truceResolved = false;

    if (effectiveVerdict === 'NEGOTIATE_TRUCE' && (!snap.activeEncounter || !snap.encounterNegotiable)) {
      effectiveVerdict = 'IMPROVISED_CHECK';
    }

    let rollRecord: {
      statKey: 'might' | 'guile' | 'lore';
      statLabel: string;
      dice: [number, number];
      modifier: number;
      total: number;
      dc: number;
      outcome: 'CRITICAL' | 'SUCCESS' | 'COSTLY' | 'FAILURE';
      consumedItemName: string | null;
    } | null = null;

    let actualConsumedItemId: string | null = null;

    if (effectiveVerdict === 'NEGOTIATE_TRUCE') {
      const offer = clampInt(judgment.offeredGold, 0, 200);
      if (offer > 0 && snap.caravan.gold < offer) {
        effectiveVerdict = 'REJECTED_GODMODE';
        judgment.reason = `钱袋只有 ${snap.caravan.gold} 第纳尔，不足以兑现你口头许诺的 ${offer} 第纳尔贿金！`;
      } else if (offer >= 25) {
        trucePaidGold = offer;
        truceResolved = true;
      } else {
        const statKey = judgment.statKey || 'guile';
        const statVal = snap.playerStats[statKey] ?? 1;
        const d1 = Math.floor(Math.random() * 6) + 1;
        const d2 = Math.floor(Math.random() * 6) + 1;
        const bribeBonus = offer >= 12 ? 2 : offer > 0 ? 1 : 0;
        const dc = DC_MAP[judgment.difficultyTier] ?? 9;
        const modifier = statVal + bribeBonus;
        const total = d1 + d2 + modifier;
        let outcome: 'CRITICAL' | 'SUCCESS' | 'COSTLY' | 'FAILURE' = 'FAILURE';
        if (d1 + d2 === 12 || total >= dc + 3) {
          outcome = 'CRITICAL';
        } else if (total >= dc) {
          outcome = 'SUCCESS';
        } else if (total >= dc - 2) {
          outcome = 'COSTLY';
        }
        const statLabels = { might: '武力', guile: '机巧', lore: '学识' };
        rollRecord = {
          statKey,
          statLabel: statLabels[statKey],
          dice: [d1, d2],
          modifier,
          total,
          dc,
          outcome,
          consumedItemName: offer > 0 ? `${offer}第纳尔` : null,
        };
        if (outcome === 'CRITICAL' || outcome === 'SUCCESS' || (outcome === 'COSTLY' && offer > 0)) {
          trucePaidGold = offer;
          truceResolved = true;
        }
      }
    } else if (effectiveVerdict === 'IMPROVISED_CHECK') {
      const statKey = judgment.statKey || 'guile';
      const statVal = snap.playerStats[statKey] ?? 1;
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const dc = DC_MAP[judgment.difficultyTier] ?? 9;
      const itemMatch = judgment.consumedItemId
        ? snap.inventory.find((i) => i.id === judgment.consumedItemId && i.qty > 0)
        : undefined;
      if (itemMatch) {
        actualConsumedItemId = itemMatch.id;
      }
      const itemBonus = itemMatch ? 1 : 0;
      const modifier = statVal + itemBonus;
      const total = d1 + d2 + modifier;
      let outcome: 'CRITICAL' | 'SUCCESS' | 'COSTLY' | 'FAILURE' = 'FAILURE';
      if (d1 + d2 === 12 || total >= dc + 3) {
        outcome = 'CRITICAL';
      } else if (total >= dc) {
        outcome = 'SUCCESS';
      } else if (total >= dc - 2) {
        outcome = 'COSTLY';
      }
      const statLabels = { might: '武力', guile: '机巧', lore: '学识' };
      rollRecord = {
        statKey,
        statLabel: statLabels[statKey],
        dice: [d1, d2],
        modifier,
        total,
        dc,
        outcome,
        consumedItemName: itemMatch?.name || null,
      };
    }

    // Stage 2: Narrative Director (Presence-Isolated, Result-Bound)
    const historyBlock = snap.recentChronicle
      .slice(-8)
      .map((h) => `${h.role}: ${h.text}`)
      .join('\n');

    const rollBlock = rollRecord
      ? `【程序真骰裁定（不可违背）】属性:${rollRecord.statLabel}(+${rollRecord.modifier}) 2d6=[${rollRecord.dice[0]},${rollRecord.dice[1]}] 总计=${rollRecord.total} vs DC ${rollRecord.dc} → 结果：${rollRecord.outcome}${rollRecord.consumedItemName ? `（已消耗：${rollRecord.consumedItemName}）` : ''}`
      : '';

    const truceBlock =
      effectiveVerdict === 'NEGOTIATE_TRUCE'
        ? truceResolved
          ? `【交涉停火已成立】程序已扣款 ${trucePaidGold} 第纳尔，敌方决定收下财物或被说服放行，对峙正式结束！`
          : `【交涉失败】对方冷笑拒绝了你的提议，战斗对峙依然继续！`
        : '';

    const verdictBlock =
      effectiveVerdict === 'REJECTED_GODMODE'
        ? `【系统铁律驳回】原因：${judgment.reason}。请严格演成主角在黑暗高压下产生幻觉、虚张声势或狼狈落空，绝对不可让越权企图成真！`
        : `【裁判判定】${effectiveVerdict} · ${judgment.reason}`;

    const narratorPrompt = [
      `【世界时刻】${snap.chapterTitle || ''} · 第${snap.day}天 ${String(snap.hour).padStart(2, '0')}:00 · ${snap.weather} · 当前地点：${snap.nodeName}（${snap.nodeDesc}）· 场景模式：${snap.sceneMode} · 威胁度：${snap.threatLevel}/100`,
      `【阵营声望】${factionSummary}`,
      snap.activeEncounter ? `【当前对峙强敌】${snap.activeEncounter}` : '',
      `【大篷车状态】金币 ${snap.caravan.gold} · 口粮 ${snap.caravan.rations} · 燃料 ${snap.caravan.fuel} · 车体 ${snap.caravan.hull}/${snap.caravan.maxHull} · 士气 ${snap.caravan.morale}/100`,
      `【当前委托】${snap.activeContractTitle || '暂无在手委托'}`,
      `【在场同伴（仅这些人能听见并开口，严格禁止缺席者发言或读心）】\n${presentSummary}`,
      `【不在场同伴（严禁出场或知晓本轮对话）】${absentSummary}`,
      snap.pendingEvents.length ? `【刚刚由程序结算的硬事件】\n${snap.pendingEvents.map((e) => `- ${e}`).join('\n')}` : '',
      historyBlock ? `【近期编年史】\n${historyBlock}` : '',
      verdictBlock,
      rollBlock,
      truceBlock,
      `【玩家本轮输入】${playerInput}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const presentIds = snap.presentCompanions.map((c) => c.id);

    const narrRes = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: narratorPrompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          '你是暗黑西幻群像 RPG《灰轮行会》的叙事导演。文风参考《极乐迪斯科》的冷峻细腻与《暗黑地牢》的残酷实用主义，杜绝爽文套话。' +
          '核心铁律：' +
          '1) 绝对服从【程序真骰裁定】【交涉停火已成立】与【系统铁律驳回】，绝不私自篡改金钱、复活死者或让失败变成成功；' +
          '2) 严格遵守在场隔离：只有【在场同伴】里的角色可以说话或被描写在场，【不在场同伴】绝对不能突然插话或知道现场的事；' +
          '3) narration 控制在 90~180 字中文；speeches 挑选 0~2 名最该接话的在场同伴发言（companionId 必须在在场名单内），每句 15~55 字；' +
          '4) suggestedChoices 给出 3 条紧贴刚才剧情的下一步行动短句（label ≤ 10 字，intentText 为玩家发出的具体行动描述）；' +
          '5) suggestedDeltas 为小幅度提案（hpDelta 范围 -12~0，stressDelta -8~+12，trustDelta -8~+8，factionShiftDelta -5~+5）。',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            narration: { type: Type.STRING },
            speeches: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  companionId: { type: Type.STRING },
                  name: { type: Type.STRING },
                  line: { type: Type.STRING },
                  tone: { type: Type.STRING },
                },
                required: ['companionId', 'name', 'line', 'tone'],
              },
            },
            suggestedChoices: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  intentText: { type: Type.STRING },
                },
                required: ['label', 'intentText'],
              },
            },
            suggestedDeltas: {
              type: Type.OBJECT,
              properties: {
                playerHpDelta: { type: Type.INTEGER },
                playerStressDelta: { type: Type.INTEGER },
                moraleDelta: { type: Type.INTEGER },
                factionShiftId: { type: Type.STRING },
                factionShiftDelta: { type: Type.INTEGER },
                companionTrustDeltas: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      companionId: { type: Type.STRING },
                      trustDelta: { type: Type.INTEGER },
                      stressDelta: { type: Type.INTEGER },
                    },
                    required: ['companionId', 'trustDelta', 'stressDelta'],
                  },
                },
              },
              required: [
                'playerHpDelta',
                'playerStressDelta',
                'moraleDelta',
                'factionShiftId',
                'factionShiftDelta',
                'companionTrustDeltas',
              ],
            },
          },
          required: ['narration', 'speeches', 'suggestedChoices', 'suggestedDeltas'],
        },
      },
    });

    const parsed = JSON.parse((narrRes.text ?? '{}').trim()) as {
      narration: string;
      speeches: Array<{ companionId: string; name: string; line: string; tone: string }>;
      suggestedChoices: Array<{ label: string; intentText: string }>;
      suggestedDeltas: {
        playerHpDelta: number;
        playerStressDelta: number;
        moraleDelta: number;
        factionShiftId: string;
        factionShiftDelta: number;
        companionTrustDeltas: Array<{ companionId: string; trustDelta: number; stressDelta: number }>;
      };
    };

    // Server-side Presence Enforcement & Delta Clamping (Program as Harness!)
    const safeSpeeches = (parsed.speeches || [])
      .filter((s) => presentIds.includes(s.companionId))
      .slice(0, 2);

    let safeHpDelta = clampInt(parsed.suggestedDeltas?.playerHpDelta, -12, 0);
    let safeStressDelta = clampInt(parsed.suggestedDeltas?.playerStressDelta, -6, 12);
    if (effectiveVerdict === 'REJECTED_GODMODE') {
      safeStressDelta = Math.max(safeStressDelta, 6);
    }
    if (rollRecord?.outcome === 'FAILURE') {
      safeHpDelta = Math.min(safeHpDelta, -4);
      safeStressDelta = Math.max(safeStressDelta, 5);
    }

    const safeMoraleDelta = clampInt(parsed.suggestedDeltas?.moraleDelta, -6, 6);
    const rawFactionId = parsed.suggestedDeltas?.factionShiftId;
    const rawFactionDelta = clampInt(parsed.suggestedDeltas?.factionShiftDelta, -5, 5);
    const factionShift =
      VALID_FACTIONS.includes(rawFactionId as (typeof VALID_FACTIONS)[number]) && rawFactionDelta !== 0
        ? {
            factionId: rawFactionId as (typeof VALID_FACTIONS)[number],
            delta: rawFactionDelta,
          }
        : null;

    const safeCompanionDeltas = (parsed.suggestedDeltas?.companionTrustDeltas || [])
      .filter((d) => presentIds.includes(d.companionId))
      .map((d) => ({
        companionId: d.companionId,
        trustDelta: clampInt(d.trustDelta, -8, 8),
        stressDelta: clampInt(d.stressDelta, -6, 10),
      }));

    res.json({
      verdict: effectiveVerdict,
      judgeReason: judgment.reason,
      rollRecord,
      consumedItemId: actualConsumedItemId,
      trucePaidGold,
      truceResolved,
      narration: String(parsed.narration || '').trim(),
      speeches: safeSpeeches,
      suggestedChoices: (parsed.suggestedChoices || []).slice(0, 3),
      clampedDeltas: {
        playerHpDelta: safeHpDelta,
        playerStressDelta: safeStressDelta,
        moraleDelta: safeMoraleDelta,
        factionShift,
        companionDeltas: safeCompanionDeltas,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '未知服务错误';
    console.error('[/api/turn] Gemini error:', msg);
    res.status(502).json({
      code: 'GEMINI_UPSTREAM_ERROR',
      error: `叙事引擎调用失败：${msg}`,
    });
  }
});

async function startServer() {
  const httpServer = http.createServer(app);

  // Immutable browser cache for timestamped image plates & portraits
  app.use('/src/assets/images', (_req, res, next) => {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    next();
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('/{*splat}', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[Ashen Caravan] listening on http://localhost:${PORT}`);
    void prewarmImageAssets();
  });
}

startServer();
