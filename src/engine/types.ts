export type GameScreen = 'TITLE_ORIGIN' | 'PLAYING' | 'GAME_OVER';

export type SceneMode = 'camp' | 'town' | 'explore' | 'crisis';

export type WeatherType = '冷雾' | '细雨' | '寒风' | '阴霾';

export type AssignmentType = 'escort' | 'guard' | 'forage' | 'forge' | 'rest';

export type StatKey = 'might' | 'guile' | 'lore';

export type FactionId = 'iron_crown' | 'silver_guild' | 'ashen_see' | 'night_crows';

export interface OriginPreset {
  id: 'liquidator' | 'quartermaster' | 'apostate';
  title: string;
  subtitle: string;
  desc: string;
  burden: string;
  stats: Record<StatKey, number>;
  startGold: number;
  startRations: number;
  startFuel: number;
  startHull: number;
  factionBonus: Partial<Record<FactionId, number>>;
  extraItems: Record<string, number>;
}

export interface WorldNode {
  id: string;
  name: string;
  subtitle: string;
  pos: [number, number]; // SVG/coordinate grid [0..100, 0..100]
  danger: number; // 1..3
  hasMarket: boolean;
  marketMultiplier?: Record<string, number>;
  backdrop: string;
  desc: string;
  lootPool: string[];
  encounterPool: string[];
}

export interface EnemyTemplate {
  id: string;
  name: string;
  subtitle: string;
  maxHp: number;
  attackPower: number;
  trait: string;
  weaknessTag: 'fire_oil' | 'smoke_powder' | 'silver_bolts' | 'spell';
  weaknessHint: string;
  lootGold: [number, number];
  lootItem: string;
  isBoss?: boolean;
  negotiable?: boolean;
}

export interface ActiveEncounter {
  templateId: string;
  name: string;
  subtitle: string;
  hp: number;
  maxHp: number;
  attackPower: number;
  trait: string;
  weaknessTag: EnemyTemplate['weaknessTag'];
  weaknessHint: string;
  suppressed: boolean;
  guarded: boolean;
  round: number;
  isBoss?: boolean;
  negotiable?: boolean;
}

export interface DilemmaChoice {
  id: string;
  label: string;
  consequenceHint: string;
}

export interface ActiveDilemma {
  id: string;
  title: string;
  tag: string;
  prompt: string;
  choices: DilemmaChoice[];
}

export interface CompanionSecret {
  tier: 1 | 2 | 3;
  minDay: number;
  minTrust: number;
  title: string;
  text: string;
}

export interface Companion {
  id: string;
  name: string;
  title: string;
  role: string;
  factionTag: string;
  portrait: string;
  alive: boolean;
  departed: boolean;
  recruited: boolean;
  recruitCost?: number;
  deathNote?: string;
  assignment: AssignmentType;
  hp: number;
  maxHp: number;
  stress: number;
  trust: number;
  dailyWage: number;
  spellSlots: number;
  maxSpellSlots: number;
  ammo: number;
  maxAmmo: number;
  injuries: string[];
  quirks: string[];
  personaPrompt: string;
  secretTier: 0 | 1 | 2 | 3;
  secrets: CompanionSecret[];
  dislikedBy?: string;
  idealTag: 'order' | 'pragmatic' | 'outcast' | 'craft';
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'supply' | 'medical' | 'tactical' | 'trade';
  qty: number;
  price: number;
  desc: string;
  contraband?: boolean;
}

export interface Contract {
  id: string;
  title: string;
  faction: FactionId;
  factionName: string;
  targetNodeId: string;
  targetNodeName: string;
  rewardGold: number;
  deadlineDay: number;
  moralTag: 'lawful' | 'dirty' | 'occult';
  summary: string;
  minChapter?: number;
  spawnsBossId?: string;
  status: 'available' | 'active' | 'completed' | 'failed';
}

export interface RavenMessage {
  id: string;
  companionId: string;
  companionName: string;
  sentAt: string;
  text: string;
  status: 'held_busy' | 'delivered';
  reply?: string;
}

export interface DiceRollRecord {
  statKey: StatKey;
  statLabel: string;
  dice: [number, number];
  droppedDie?: number;
  advantageState?: 'advantage' | 'disadvantage' | 'normal';
  modifier: number;
  total: number;
  dc: number;
  outcome: 'CRITICAL' | 'SUCCESS' | 'COSTLY' | 'FAILURE';
  consumedItemName?: string | null;
}

export interface ChronicleEntry {
  id: string;
  day: number;
  hour: number;
  kind:
    | 'narration'
    | 'player'
    | 'speech'
    | 'dice_check'
    | 'system_receipt'
    | 'camp_drift'
    | 'rejection';
  speakerId?: string;
  speakerName?: string;
  speakerPortrait?: string;
  tone?: string;
  text: string;
  roll?: DiceRollRecord;
}

export interface SuggestedChoice {
  label: string;
  intentText: string;
}

export type PerkId =
  | 'hidden_compartments'
  | 'forced_march'
  | 'field_triage'
  | 'silver_forging';

export type RelicId =
  | 'bronze_astrolabe'
  | 'saint_censer'
  | 'dwarf_anvil_core'
  | 'nightcrow_lantern';

export interface RelicDefinition {
  id: RelicId;
  name: string;
  subtitle: string;
  effectSummary: string;
  originHint: string;
}

export type BondSynergyId =
  | 'shield_and_alchemist'
  | 'forge_and_silver'
  | 'vigil_and_spade';

export interface BondSynergyDefinition {
  id: BondSynergyId;
  name: string;
  companionIds: [string, string];
  minTrust: number;
  combatLabel: string;
  passiveDesc: string;
  comboDesc: string;
}

export type CampBuffType = 'none' | 'sharpened_blades' | 'watchful_eyes' | 'blessed_wards';

export type SkirmishActionType =
  | 'strike'
  | 'shield_wall'
  | 'snipe'
  | 'anvil_smash'
  | 'shovel_rend'
  | 'cantrip'
  | 'spell'
  | 'spell_heal'
  | 'fire_oil'
  | 'smoke_powder'
  | 'scroll_fireball'
  | 'combo_shield_alchemist'
  | 'combo_forge_silver'
  | 'combo_vigil_spade'
  | 'retreat';

export interface GameState {
  screen: GameScreen;
  chapter: number;
  chapterTitle: string;
  chapterVictoryClaimed: boolean;
  day: number;
  hour: number;
  weather: WeatherType;
  nodeId: string;
  sceneMode: SceneMode;
  threatLevel: number;
  worldTension: number;
  renownPoints: number;
  unlockedPerks: PerkId[];
  unlockedRelics: RelicId[];
  equippedRelics: RelicId[];
  campBuff: CampBuffType;
  lastCampOrderDay: number;
  discoveredBestiary: string[];
  killsCount: number;
  playerName: string;
  originId: OriginPreset['id'];
  originTitle: string;
  playerStats: Record<StatKey, number> & {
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
    wagonsLevel: number; // 1..3
    forgeLevel: number; // 1..2
    infirmaryLevel: number; // 1..2
  };
  factions: Record<FactionId, number>;
  inventory: InventoryItem[];
  companions: Companion[];
  contracts: Contract[];
  ravens: RavenMessage[];
  activeEncounter: ActiveEncounter | null;
  activeDilemma: ActiveDilemma | null;
  triggeredDilemmas: string[];
  lastCampActionDay: number;
  lastMarketRefreshDay: number;
  chronicle: ChronicleEntry[];
  pendingEvents: string[];
  suggestedChoices: SuggestedChoice[];
  lastCampDriftDay: number;
  gameOverReason?: string;
}
