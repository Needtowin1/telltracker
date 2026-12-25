export type MapId = 'ascent' | 'haven' | 'bind';
export type TeamId = 'nova' | 'vipers' | 'lotus';
export type Side = 'attack' | 'defense';
export type SiteId = 'A' | 'B' | 'C';
export type AbilityKind = 'smoke' | 'recon' | 'flash' | 'molly';
export type BuyType = 'PISTOL' | 'ECO' | 'FORCE_BUY' | 'BONUS' | 'FULL_BUY';
export type RoundOutcome = 'WIN' | 'LOSS';
export type RoundCall = 'A_EXEC' | 'B_EXEC' | 'FAKE_ROTATE' | 'OP_TRAP';
export type DataOrigin = 'SYNTHETIC_GRID' | 'LIVE_GRID_JSONL';

export interface Vec2 {
  x: number; // normalized 0..1000 map space
  y: number; // normalized 0..1000 map space
}

export interface AbilityEvent {
  id: string;
  roundNumber: number;
  timeSec: number; // seconds elapsed since barrier drop (0..100)
  playerName: string;
  agent: string;
  abilityName: string;
  kind: AbilityKind;
  origin: Vec2;
  target: Vec2;
  /** Direction vector in degrees (0 = east, 90 = south) mirroring GRID 5Hz aim supplements */
  yawDeg: number;
  zone: string;
  isFakeUtility?: boolean;
}

export interface OpSightline {
  id: string;
  roundNumber: number;
  playerName: string;
  timeSec: number;
  origin: Vec2;
  aimEnd: Vec2;
  angleName: string;
  firstKill: boolean;
  wonDuel: boolean;
}

export interface PlayerPath {
  playerName: string;
  role: 'Duelist' | 'Controller' | 'Initiator' | 'Sentinel' | 'IGL';
  points: Array<Vec2 & { timeSec: number }>;
  aliveAtEnd: boolean;
}

export interface RoundRecord {
  roundNumber: number;
  side: Side;
  buyType: BuyType;
  teamBankCredits: number;
  opponentBankCredits: number;
  hasOperator: boolean;
  operatorPlayer?: string;
  operatorSavedFromPrev?: boolean;
  firstBloodWon: boolean;
  firstBloodTimeSec: number;
  plantSite?: SiteId;
  execSite: SiteId;
  isFake: boolean;
  /** Primary pre-exec tell marker for pattern miner */
  triggerSignature?: string;
  callLabel: RoundCall;
  execTimeSec: number;
  outcome: RoundOutcome;
  abilities: AbilityEvent[];
  opSightlines: OpSightline[];
  paths: PlayerPath[];
  /** Post-plant or key round summary */
  summary: string;
}

export interface TeamProfile {
  id: TeamId;
  name: string;
  shortTag: string;
  region: string;
  league: string;
  accentHex: string;
  archetype: string;
  roster: Array<{ name: string; role: 'Duelist' | 'Controller' | 'Initiator' | 'Sentinel' | 'IGL'; signatureAgent: string }>;
}

export interface MatchSeries {
  id: string;
  teamId: TeamId;
  opponentName: string;
  mapId: MapId;
  origin: DataOrigin;
  patch: string;
  eventName: string;
  dateIso: string;
  finalScore: [number, number];
  rounds: RoundRecord[];
}

export interface ScoutingTell {
  id: string;
  title: string;
  category: 'FAKE_EXEC' | 'OP_HABIT' | 'ECONOMY_FORCE' | 'UTILITY_TIMING' | 'LURK_WINDOW';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  side: Side;
  zone: string;
  trigger: string;
  prediction: string;
  /** Sample hits / total observed trigger instances */
  hits: number;
  trials: number;
  probabilityPct: number;
  /** Conservative Wilson 95% lower confidence bound */
  wilsonLowerPct: number;
  /** Lift over team baseline rate (percentage points) */
  liftPctPts: number;
  /** Average round win-rate swing when counter-played */
  winProbImpactPct: number;
  /** Exact round numbers proving this tell (click to jump replay!) */
  evidenceRounds: number[];
  /** Exact ability/sightline IDs to highlight on the map */
  focusZones: Vec2[];
  counterPlay: string;
  /** False positive warning if sample size < 4 */
  lowSampleWarning: boolean;
}

export interface OpProfile {
  operatorPlayer: string;
  opRoundsCount: number;
  opPickRatePct: number;
  opThreatIndex: number; // 0..100
  firstKillRatePct: number;
  duelWinRatePct: number;
  saveRatePct: number;
  avgPeekTimeSec: number;
  favoriteAngles: Array<{
    angleName: string;
    count: number;
    winRatePct: number;
    origin: Vec2;
    aimEnd: Vec2;
  }>;
  peekHistogram: Array<{ bucket: string; count: number }>;
  economyAlert: string;
}

export interface EconomyStats {
  pistolLossForceRatePct: number;
  pistolLossForceHits: number;
  pistolLossForceTrials: number;
  forceBuyWinRatePct: number;
  fullBuyWinRatePct: number;
  ecoWinRatePct: number;
  timeline: Array<{
    round: string;
    roundNumber: number;
    bank: number;
    oppBank: number;
    buyType: BuyType;
    hasOp: boolean;
    outcome: RoundOutcome;
  }>;
}

export interface SeriesAnalysis {
  series: MatchSeries;
  tells: ScoutingTell[];
  opProfile: OpProfile;
  economy: EconomyStats;
  avgExecTimeSec: number;
  attackWinRatePct: number;
  defenseWinRatePct: number;
  fakeRatePct: number;
  topTellConfidencePct: number;
  /** Naive K/D-only baseline comparison metrics */
  naiveMetrics: {
    firstBloodWinRatePct: number;
    overallWinRatePct: number;
    tellsSurfaced: number;
  };
  computeLatencyMs: number;
}

export interface MapWall {
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
}

export interface MapSite {
  id: SiteId;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MapBlueprint {
  id: MapId;
  name: string;
  calloutSubtitle: string;
  sites: MapSite[];
  lanes: Array<{ x1: number; y1: number; x2: number; y2: number; width: number }>;
  walls: MapWall[];
  labels: Array<{ text: string; x: number; y: number; subtle?: boolean }>;
  spawnAtk: Vec2;
  spawnDef: Vec2;
  /** Key map coordinates used by the deterministic series generator */
  anchors: Record<string, Vec2>;
}
