import { MAPS } from './maps.ts';
import {
  AbilityEvent,
  BuyType,
  MapId,
  MatchSeries,
  OpSightline,
  PlayerPath,
  RoundCall,
  RoundRecord,
  Side,
  SiteId,
  TeamId,
  TeamProfile,
} from './types.ts';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function jitter(rng: () => number, val: number, amt = 26): number {
  return Math.max(45, Math.min(955, Math.round(val + (rng() - 0.5) * amt * 2)));
}

function calcYaw(from: { x: number; y: number }, to: { x: number; y: number }): number {
  return Math.round(((Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI + 360) % 360);
}

export const TEAMS: Record<TeamId, TeamProfile> = {
  nova: {
    id: 'nova',
    name: 'Team Nova',
    shortTag: 'NVA',
    region: 'EMEA',
    league: 'VCT Tier-1 Profile',
    accentHex: '#ff4655',
    archetype: 'Fake-Heavy Controller Squad',
    roster: [
      { name: 'Vexx', role: 'Duelist', signatureAgent: 'Jett' },
      { name: 'Kestrel', role: 'Controller', signatureAgent: 'Omen' },
      { name: 'Sable', role: 'Initiator', signatureAgent: 'Sova' },
      { name: 'Orin', role: 'Sentinel', signatureAgent: 'Killjoy' },
      { name: 'Mako', role: 'IGL', signatureAgent: 'KAY/O' },
    ],
  },
  vipers: {
    id: 'vipers',
    name: 'Apex Vipers',
    shortTag: 'APX',
    region: 'AMERICAS',
    league: 'VCT Tier-1 Profile',
    accentHex: '#f59e0b',
    archetype: 'Operator-Centric Slow Defaults',
    roster: [
      { name: 'Kael', role: 'Duelist', signatureAgent: 'Chamber' },
      { name: 'Rina', role: 'Controller', signatureAgent: 'Viper' },
      { name: 'Dusk', role: 'Initiator', signatureAgent: 'Fade' },
      { name: 'Taro', role: 'Sentinel', signatureAgent: 'Cypher' },
      { name: 'Lyra', role: 'IGL', signatureAgent: 'Breach' },
    ],
  },
  lotus: {
    id: 'lotus',
    name: 'Iron Lotus GC',
    shortTag: 'ILG',
    region: 'AMERICAS GC',
    league: 'Game Changers Profile',
    accentHex: '#a855f7',
    archetype: 'Hyper-Tempo Site Executions',
    roster: [
      { name: 'Mina', role: 'Duelist', signatureAgent: 'Raze' },
      { name: 'Sora', role: 'Controller', signatureAgent: 'Brimstone' },
      { name: 'Zoe', role: 'Initiator', signatureAgent: 'Skye' },
      { name: 'Jules', role: 'Sentinel', signatureAgent: 'Sage' },
      { name: 'Nia', role: 'IGL', signatureAgent: 'Gekko' },
    ],
  },
};

export const TEAM_LIST: TeamProfile[] = [TEAMS.nova, TEAMS.vipers, TEAMS.lotus];

/**
 * Generates realistic synthetic GRID-schema match telemetry (24 rounds) embedding distinct,
 * discoverable tactical habits so TellTracker's deterministic pattern miner surfaces real,
 * statistically validated scouting tells (zero redistributed raw GRID files!).
 */
function generateSeries(teamId: TeamId, mapId: MapId, seed: number): MatchSeries {
  const rng = mulberry32(seed);
  const team = TEAMS[teamId];
  const map = MAPS[mapId];
  const a = map.anchors;
  const duelist = team.roster[0];
  const ctrl = team.roster[1];
  const init = team.roster[2];
  const igl = team.roster[4];

  const rounds: RoundRecord[] = [];
  let teamWins = 0;
  let oppWins = 0;
  let bank = 4000;
  let oppBank = 4000;
  let prevOutcome: 'WIN' | 'LOSS' = 'WIN';
  let prevOpAlive = false;

  for (let r = 1; r <= 24; r += 1) {
    const side: Side = r <= 12 ? 'attack' : 'defense';
    const isPistol = r === 1 || r === 13;

    // Economy / Buy state logic encoding each team's realistic habit
    let buyType: BuyType = 'FULL_BUY';
    if (isPistol) {
      bank = 4000;
      oppBank = 4000;
      buyType = 'PISTOL';
    } else if ((r === 2 || r === 14) && prevOutcome === 'LOSS') {
      // Nova force-buys heavily after pistol loss!
      buyType = teamId === 'nova' ? 'FORCE_BUY' : rng() < 0.35 ? 'FORCE_BUY' : 'ECO';
    } else if ((r === 2 || r === 14) && prevOutcome === 'WIN') {
      buyType = 'BONUS';
    } else if (bank < 11000) {
      buyType = rng() < 0.35 ? 'FORCE_BUY' : 'ECO';
    } else if (bank < 17500) {
      buyType = 'FORCE_BUY';
    }

    // Operator profiling habit
    const canAffordOp = buyType === 'FULL_BUY' || prevOpAlive;
    let hasOperator = false;
    let opSaved = false;
    if (canAffordOp && !isPistol) {
      if (side === 'defense') {
        const opChance = teamId === 'vipers' ? 0.86 : teamId === 'nova' ? 0.42 : 0.25;
        hasOperator = rng() < opChance || prevOpAlive;
      } else {
        const atkOpChance = teamId === 'vipers' ? 0.48 : 0.14;
        hasOperator = rng() < atkOpChance || (prevOpAlive && teamId === 'vipers');
      }
      opSaved = prevOpAlive;
    }

    // Tactical pattern embedding
    let triggerSignature: string | undefined;
    let isFake = false;
    let execSite: SiteId = rng() < 0.52 ? 'A' : 'B';
    let execTimeSec = 34 + Math.round(rng() * 38);
    let callLabel: RoundCall = execSite === 'A' ? 'A_EXEC' : 'B_EXEC';

    if (side === 'attack') {
      if (teamId === 'nova' && rng() < 0.72) {
        // Signature Nova Tell: Early A-Choke smoke + Mid recon before 22s -> fakes into B ~83%!
        triggerSignature = 'EARLY_A_SMOKE_MID_RECON';
        if (rng() < 0.84) {
          isFake = true;
          execSite = 'B';
          callLabel = 'FAKE_ROTATE';
          execTimeSec = 52 + Math.round(rng() * 24);
        } else {
          isFake = false;
          execSite = 'A';
          callLabel = 'A_EXEC';
          execTimeSec = 26 + Math.round(rng() * 14);
        }
      } else if (teamId === 'lotus' && rng() < 0.78) {
        // Signature Lotus GC Tell: Fast double-flash + dart burst under 22s -> heavy A commit!
        triggerSignature = 'FAST_BURST_EXEC';
        execSite = rng() < 0.8 ? 'A' : 'B';
        callLabel = execSite === 'A' ? 'A_EXEC' : 'B_EXEC';
        execTimeSec = 13 + Math.round(rng() * 10);
      } else if (teamId === 'vipers') {
        // Signature Vipers Tell: Slow default waiting for pick until >55s
        execTimeSec = 54 + Math.round(rng() * 28);
        if (rng() < 0.65) {
          triggerSignature = 'LATE_DEFAULT_LURK';
        }
        execSite = rng() < 0.58 ? 'B' : 'A';
        callLabel = hasOperator ? 'OP_TRAP' : execSite === 'A' ? 'A_EXEC' : 'B_EXEC';
      }
    } else if (hasOperator) {
      callLabel = 'OP_TRAP';
      triggerSignature = teamId === 'vipers' ? 'EARLY_MID_OP_HOLD' : 'STANDARD_OP_ANGLE';
    }

    // Build Ability Events
    const abilities: AbilityEvent[] = [];
    if (side === 'attack') {
      if (triggerSignature === 'EARLY_A_SMOKE_MID_RECON') {
        abilities.push({
          id: `r${r}-ab1`,
          roundNumber: r,
          timeSec: 9 + Math.round(rng() * 8),
          playerName: ctrl.name,
          agent: ctrl.signatureAgent,
          abilityName: 'Dark Cover',
          kind: 'smoke',
          origin: { x: jitter(rng, a.aMain.x), y: jitter(rng, a.aMain.y) },
          target: { x: jitter(rng, a.aChoke.x, 18), y: jitter(rng, a.aChoke.y, 18) },
          yawDeg: calcYaw(a.aMain, a.aChoke),
          zone: 'A Choke',
          isFakeUtility: isFake,
        });
        abilities.push({
          id: `r${r}-ab2`,
          roundNumber: r,
          timeSec: 12 + Math.round(rng() * 8),
          playerName: init.name,
          agent: init.signatureAgent,
          abilityName: 'Recon Bolt',
          kind: 'recon',
          origin: { x: jitter(rng, a.midCenter.x), y: jitter(rng, a.midCenter.y) },
          target: { x: jitter(rng, a.midTop.x, 22), y: jitter(rng, a.midTop.y, 20) },
          yawDeg: calcYaw(a.midCenter, a.midTop),
          zone: 'Mid Top',
          isFakeUtility: isFake,
        });
        abilities.push({
          id: `r${r}-ab3`,
          roundNumber: r,
          timeSec: execTimeSec - 4,
          playerName: ctrl.name,
          agent: ctrl.signatureAgent,
          abilityName: 'Dark Cover',
          kind: 'smoke',
          origin: { x: jitter(rng, a.bMain.x), y: jitter(rng, a.bMain.y) },
          target: { x: jitter(rng, execSite === 'B' ? a.bSpawn.x : a.aHeaven.x, 20), y: jitter(rng, execSite === 'B' ? a.bSpawn.y : a.aHeaven.y, 18) },
          yawDeg: calcYaw(a.bMain, execSite === 'B' ? a.bSpawn : a.aHeaven),
          zone: execSite === 'B' ? 'B Spawn' : 'A Heaven',
        });
      } else {
        const mainOrig = execSite === 'A' ? a.aMain : a.bMain;
        const chokeTgt = execSite === 'A' ? a.aHeaven : a.bSpawn;
        const siteTgt = execSite === 'A' ? a.aSite : a.bSite;
        abilities.push({
          id: `r${r}-ab1`,
          roundNumber: r,
          timeSec: Math.max(6, execTimeSec - 5),
          playerName: ctrl.name,
          agent: ctrl.signatureAgent,
          abilityName: 'Smoke',
          kind: 'smoke',
          origin: { x: jitter(rng, mainOrig.x), y: jitter(rng, mainOrig.y) },
          target: { x: jitter(rng, chokeTgt.x, 20), y: jitter(rng, chokeTgt.y, 20) },
          yawDeg: calcYaw(mainOrig, chokeTgt),
          zone: execSite === 'A' ? 'A Heaven' : 'B Spawn',
        });
        abilities.push({
          id: `r${r}-ab2`,
          roundNumber: r,
          timeSec: Math.max(8, execTimeSec - 2),
          playerName: init.name,
          agent: init.signatureAgent,
          abilityName: teamId === 'lotus' ? 'Guiding Light' : 'Haunt',
          kind: teamId === 'lotus' ? 'flash' : 'recon',
          origin: { x: jitter(rng, mainOrig.x), y: jitter(rng, mainOrig.y) },
          target: { x: jitter(rng, siteTgt.x, 25), y: jitter(rng, siteTgt.y, 25) },
          yawDeg: calcYaw(mainOrig, siteTgt),
          zone: `${execSite} Site`,
        });
        abilities.push({
          id: `r${r}-ab3`,
          roundNumber: r,
          timeSec: execTimeSec + 1,
          playerName: igl.name,
          agent: igl.signatureAgent,
          abilityName: 'Molly / Swarm',
          kind: 'molly',
          origin: { x: jitter(rng, mainOrig.x), y: jitter(rng, mainOrig.y) },
          target: { x: jitter(rng, execSite === 'A' ? a.aChoke.x : a.bChoke.x, 24), y: jitter(rng, execSite === 'A' ? a.aChoke.y : a.bChoke.y, 24) },
          yawDeg: calcYaw(mainOrig, siteTgt),
          zone: `${execSite} Entry`,
        });
      }
    } else {
      // Defense utility
      abilities.push({
        id: `r${r}-def1`,
        roundNumber: r,
        timeSec: 7 + Math.round(rng() * 8),
        playerName: ctrl.name,
        agent: ctrl.signatureAgent,
        abilityName: 'One-Way Smoke',
        kind: 'smoke',
        origin: { x: jitter(rng, a.defA.x), y: jitter(rng, a.defA.y) },
        target: { x: jitter(rng, a.aChoke.x, 18), y: jitter(rng, a.aChoke.y, 18) },
        yawDeg: calcYaw(a.defA, a.aChoke),
        zone: 'A Choke',
      });
      abilities.push({
        id: `r${r}-def2`,
        roundNumber: r,
        timeSec: 11 + Math.round(rng() * 14),
        playerName: init.name,
        agent: init.signatureAgent,
        abilityName: 'Info Dart',
        kind: 'recon',
        origin: { x: jitter(rng, a.defB.x), y: jitter(rng, a.defB.y) },
        target: { x: jitter(rng, a.bMain.x, 24), y: jitter(rng, a.bMain.y, 24) },
        yawDeg: calcYaw(a.defB, a.bMain),
        zone: 'B Main',
      });
    }

    // Operator Sightlines (OpWarn)
    const opSightlines: OpSightline[] = [];
    if (hasOperator) {
      let origin = a.midTop;
      let aimEnd = a.midLink;
      let angleName = 'Mid Arch → Tiles';
      if (teamId === 'vipers' && side === 'defense' && rng() < 0.78) {
        origin = { x: jitter(rng, a.midTop.x, 12), y: jitter(rng, a.midTop.y, 12) };
        aimEnd = { x: jitter(rng, a.midLink.x, 16), y: jitter(rng, a.midLink.y, 16) };
        angleName = 'Mid Window → Courtyard';
      } else if (rng() < 0.5) {
        origin = { x: jitter(rng, a.aHeaven.x, 14), y: jitter(rng, a.aHeaven.y, 12) };
        aimEnd = { x: jitter(rng, a.aMain.x, 16), y: jitter(rng, a.aMain.y, 16) };
        angleName = 'A Heaven → A Main';
      } else {
        origin = { x: jitter(rng, a.bSpawn.x, 14), y: jitter(rng, a.bSpawn.y, 12) };
        aimEnd = { x: jitter(rng, a.bMain.x, 16), y: jitter(rng, a.bMain.y, 16) };
        angleName = 'B Back → B Main';
      }
      const fk = rng() < (teamId === 'vipers' ? 0.62 : 0.38);
      opSightlines.push({
        id: `r${r}-op`,
        roundNumber: r,
        playerName: duelist.name,
        timeSec: teamId === 'vipers' ? 7 + Math.round(rng() * 8) : 14 + Math.round(rng() * 14),
        origin,
        aimEnd,
        angleName,
        firstKill: fk,
        wonDuel: fk || rng() < 0.55,
      });
    }

    // Outcome probabilities reflecting buy quality & habits
    const baseWinProb: number =
      buyType === 'FULL_BUY' ? 0.56 : buyType === 'BONUS' ? 0.48 : buyType === 'PISTOL' ? 0.52 : buyType === 'FORCE_BUY' ? 0.38 : 0.19;
    const opBonus: number = hasOperator && teamId === 'vipers' ? 0.12 : 0;
    const outcome: 'WIN' | 'LOSS' = rng() < baseWinProb + opBonus ? 'WIN' : 'LOSS';
    if (outcome === 'WIN') teamWins += 1;
    else oppWins += 1;

    const firstBloodWon = rng() < (outcome === 'WIN' ? 0.72 : 0.32);
    const firstBloodTimeSec = Math.max(5, Math.min(execTimeSec - 2, 10 + Math.round(rng() * 18)));
    prevOpAlive = hasOperator && (outcome === 'WIN' || rng() < (teamId === 'vipers' ? 0.6 : 0.25));

    // Player paths for live minimap replay animation
    const paths: PlayerPath[] = [
      {
        playerName: duelist.name,
        role: 'Duelist',
        aliveAtEnd: outcome === 'WIN' || rng() < 0.2,
        points:
          side === 'attack'
            ? [
                { ...a.atkMid, timeSec: 0 },
                { ...(isFake ? a.aMain : execSite === 'A' ? a.aMain : a.bMain), timeSec: 18 },
                { ...(execSite === 'A' ? a.aChoke : a.bChoke), timeSec: execTimeSec - 2 },
                { ...(execSite === 'A' ? a.aSite : a.bSite), timeSec: execTimeSec + 10 },
              ]
            : [
                { ...a.defMid, timeSec: 0 },
                { ...(hasOperator ? a.midTop : a.defA), timeSec: 12 },
                { ...(execSite === 'A' ? a.aSite : a.bSite), timeSec: execTimeSec + 8 },
              ],
      },
      {
        playerName: ctrl.name,
        role: 'Controller',
        aliveAtEnd: outcome === 'WIN' || rng() < 0.35,
        points:
          side === 'attack'
            ? [
                { ...a.atkA, timeSec: 0 },
                { ...(isFake ? a.aChoke : a.atkMid), timeSec: 16 },
                { ...(execSite === 'A' ? a.aMain : a.bMain), timeSec: execTimeSec - 4 },
                { ...(execSite === 'A' ? a.aSite : a.bSite), timeSec: execTimeSec + 12 },
              ]
            : [
                { ...a.defA, timeSec: 0 },
                { ...a.aTree, timeSec: 16 },
                { ...a.aSite, timeSec: execTimeSec + 10 },
              ],
      },
      {
        playerName: init.name,
        role: 'Initiator',
        aliveAtEnd: outcome === 'WIN' || rng() < 0.3,
        points:
          side === 'attack'
            ? [
                { ...a.atkB, timeSec: 0 },
                { ...a.midCenter, timeSec: 15 },
                { ...(execSite === 'A' ? a.aMain : a.bChoke), timeSec: execTimeSec - 3 },
                { ...(execSite === 'A' ? a.aSite : a.bSite), timeSec: execTimeSec + 14 },
              ]
            : [
                { ...a.defB, timeSec: 0 },
                { ...a.bSpawn, timeSec: 15 },
                { ...a.bSite, timeSec: execTimeSec + 10 },
              ],
      },
    ];

    const summary = isFake
      ? `Early A smoke + Mid dart at ${abilities[0]?.timeSec ?? 12}s drew defender rotation, pivoting cleanly to ${execSite} Site (${outcome}).`
      : hasOperator && side === 'defense'
        ? `${duelist.name} locked ${opSightlines[0]?.angleName ?? 'Mid'} with Operator at ${opSightlines[0]?.timeSec ?? 10}s (${opSightlines[0]?.firstKill ? 'FIRST KILL' : 'zone denied'}).`
        : `${buyType.replace('_', ' ')} ${execSite}-Site hit at ${execTimeSec}s — ${outcome === 'WIN' ? 'converted post-plant' : 'stalled at choke'}.`;

    rounds.push({
      roundNumber: r,
      side,
      buyType,
      teamBankCredits: bank,
      opponentBankCredits: oppBank,
      hasOperator,
      operatorPlayer: hasOperator ? duelist.name : undefined,
      operatorSavedFromPrev: opSaved,
      firstBloodWon,
      firstBloodTimeSec,
      plantSite: outcome === 'WIN' || rng() < 0.55 ? execSite : undefined,
      execSite,
      isFake,
      triggerSignature,
      callLabel,
      execTimeSec,
      outcome,
      abilities,
      opSightlines,
      paths,
      summary,
    });

    // Update economy for next round
    if (outcome === 'WIN') {
      bank = Math.min(45000, bank + (buyType === 'PISTOL' ? 14800 : 12000) - (buyType === 'FULL_BUY' ? 10500 : 6200));
      oppBank = Math.min(45000, oppBank + 9500 - 7000);
    } else {
      bank = Math.min(45000, bank + 10200 - (buyType === 'ECO' ? 2200 : 11200));
      oppBank = Math.min(45000, oppBank + 13500 - 8000);
    }
    bank = Math.max(4000, Math.round(bank));
    oppBank = Math.max(4000, Math.round(oppBank));
    prevOutcome = outcome;
  }

  return {
    id: `${teamId}-${mapId}`,
    teamId,
    opponentName: 'Cloud9',
    mapId,
    origin: 'SYNTHETIC_GRID',
    patch: '9.10 (GRID Schema)',
    eventName: 'VCT Scouting Archive · Synthetic Telemetry',
    dateIso: '2026-12-18',
    finalScore: [teamWins, oppWins],
    rounds,
  };
}

export const ALL_SERIES: MatchSeries[] = [
  generateSeries('nova', 'ascent', 1011),
  generateSeries('nova', 'haven', 1022),
  generateSeries('nova', 'bind', 1033),
  generateSeries('vipers', 'ascent', 2011),
  generateSeries('vipers', 'haven', 2022),
  generateSeries('vipers', 'bind', 2033),
  generateSeries('lotus', 'ascent', 3011),
  generateSeries('lotus', 'haven', 3022),
  generateSeries('lotus', 'bind', 3033),
];

export function getSeries(teamId: TeamId, mapId: MapId): MatchSeries {
  return ALL_SERIES.find((s) => s.teamId === teamId && s.mapId === mapId) ?? ALL_SERIES[0];
}
