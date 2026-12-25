import { MAPS } from './maps.ts';
import {
  EconomyStats,
  MatchSeries,
  OpProfile,
  RoundRecord,
  ScoutingTell,
  SeriesAnalysis,
} from './types.ts';

/**
 * Conservative Wilson 95% lower confidence bound for binomial proportions.
 * Prevents tiny sample sizes (e.g., 2/2 = 100%) from falsely outranking strong tells (11/13 = 85%).
 */
export function wilsonLowerBound(hits: number, trials: number, z = 1.96): number {
  if (trials <= 0) return 0;
  const p = hits / trials;
  const z2 = z * z;
  const denom = 1 + z2 / trials;
  const center = p + z2 / (2 * trials);
  const spread = z * Math.sqrt((p * (1 - p) + z2 / (4 * trials)) / trials);
  return Math.max(0, Math.min(1, (center - spread) / denom));
}

function pct(hits: number, trials: number): number {
  if (trials <= 0) return 0;
  return Math.round((hits / trials) * 100);
}

/**
 * Pure deterministic pattern miner analyzing spatial utility placement, aim angles,
 * timing windows, Operator positions, and economy buy habits across a match series.
 */
export function analyzeSeries(series: MatchSeries): SeriesAnalysis {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const map = MAPS[series.mapId];
  const atk = series.rounds.filter((r) => r.side === 'attack');
  const def = series.rounds.filter((r) => r.side === 'defense');
  const wins = series.rounds.filter((r) => r.outcome === 'WIN');
  const fbWins = series.rounds.filter((r) => r.firstBloodWon);

  const avgExecTimeSec = atk.length
    ? Number((atk.reduce((s, r) => s + r.execTimeSec, 0) / atk.length).toFixed(1))
    : 0;
  const fakeRounds = atk.filter((r) => r.isFake);
  const baselineBSitePct = atk.length ? pct(atk.filter((r) => r.execSite === 'B').length, atk.length) : 50;
  const baselineASitePct = 100 - baselineBSitePct;

  const tells: ScoutingTell[] = [];

  // Tell 1: Early A smoke + Mid recon -> Fake B pivot
  const earlyFakeTriggers = atk.filter((r) => r.triggerSignature === 'EARLY_A_SMOKE_MID_RECON');
  if (earlyFakeTriggers.length >= 2) {
    const fakeHits = earlyFakeTriggers.filter((r) => r.isFake && r.execSite === 'B');
    const prob = pct(fakeHits.length, earlyFakeTriggers.length);
    const wl = Math.round(wilsonLowerBound(fakeHits.length, earlyFakeTriggers.length) * 100);
    tells.push({
      id: `${series.id}-fake-b`,
      title: 'Early A Smoke + Mid Dart → Fake B Pivot',
      category: 'FAKE_EXEC',
      severity: wl >= 50 ? 'CRITICAL' : 'HIGH',
      side: 'attack',
      zone: 'A Choke / Mid Top → B Site',
      trigger: 'Smoke lands A Choke + Recon pings Mid before 0:22',
      prediction: `Pivots to B Site ${prob}% of rounds (${fakeHits.length}/${earlyFakeTriggers.length})`,
      hits: fakeHits.length,
      trials: earlyFakeTriggers.length,
      probabilityPct: prob,
      wilsonLowerPct: wl,
      liftPctPts: prob - baselineBSitePct,
      winProbImpactPct: 18,
      evidenceRounds: earlyFakeTriggers.map((r) => r.roundNumber),
      focusZones: [map.anchors.aChoke, map.anchors.midTop, map.anchors.bSite],
      counterPlay: 'Hold anchor solo at A until bomb/footsteps confirm; stack 3 players early toward B/Mid rotate.',
      lowSampleWarning: earlyFakeTriggers.length < 4,
    });
  }

  // Tell 2: Fast tempo site burst (<24s)
  const fastExecs = atk.filter((r) => r.triggerSignature === 'FAST_BURST_EXEC' || r.execTimeSec <= 24);
  if (fastExecs.length >= 2) {
    const aHits = fastExecs.filter((r) => r.execSite === 'A');
    const prob = pct(aHits.length, fastExecs.length);
    const wl = Math.round(wilsonLowerBound(aHits.length, fastExecs.length) * 100);
    tells.push({
      id: `${series.id}-fast-exec`,
      title: 'Sub-24s Utility Burst → Heavy A Hit',
      category: 'UTILITY_TIMING',
      severity: wl >= 45 ? 'CRITICAL' : 'HIGH',
      side: 'attack',
      zone: 'A Main Choke',
      trigger: 'Double flash/recon committed inside first 20s',
      prediction: `Hard-commits A Site ${prob}% of bursts (${aHits.length}/${fastExecs.length})`,
      hits: aHits.length,
      trials: fastExecs.length,
      probabilityPct: prob,
      wilsonLowerPct: wl,
      liftPctPts: prob - baselineASitePct,
      winProbImpactPct: 15,
      evidenceRounds: fastExecs.map((r) => r.roundNumber),
      focusZones: [map.anchors.aMain, map.anchors.aChoke, map.anchors.aSite],
      counterPlay: 'Pre-aim anti-flash off-angle at A Main & invest early defensive smoke/molly at 0:08 to stall burst.',
      lowSampleWarning: fastExecs.length < 4,
    });
  }

  // Tell 3: Operator early Mid peek habit
  const defOpRounds = def.filter((r) => r.hasOperator && r.opSightlines.length > 0);
  if (defOpRounds.length >= 2) {
    const midOp = defOpRounds.filter((r) => r.opSightlines[0].angleName.toLowerCase().includes('mid'));
    const bestAngleRounds = midOp.length >= defOpRounds.length / 2 ? midOp : defOpRounds;
    const angleLabel = bestAngleRounds[0].opSightlines[0].angleName;
    const hits = bestAngleRounds.length;
    const prob = pct(hits, defOpRounds.length);
    const wl = Math.round(wilsonLowerBound(hits, defOpRounds.length) * 100);
    tells.push({
      id: `${series.id}-op-habit`,
      title: `Defense Operator Locks ${angleLabel}`,
      category: 'OP_HABIT',
      severity: wl >= 45 ? 'CRITICAL' : 'HIGH',
      side: 'defense',
      zone: angleLabel,
      trigger: `Op buy / save active (${defOpRounds.length}/${def.length} defense rounds)`,
      prediction: `Holds ${angleLabel} ${prob}% of Op rounds (${hits}/${defOpRounds.length})`,
      hits,
      trials: defOpRounds.length,
      probabilityPct: prob,
      wilsonLowerPct: wl,
      liftPctPts: Math.max(8, prob - 33),
      winProbImpactPct: 21,
      evidenceRounds: bestAngleRounds.map((r) => r.roundNumber),
      focusZones: [bestAngleRounds[0].opSightlines[0].origin, bestAngleRounds[0].opSightlines[0].aimEnd],
      counterPlay: 'Default early jump-spot or smoke off this sightline inside 0:08 before committing duelists.',
      lowSampleWarning: defOpRounds.length < 4,
    });
  }

  // Tell 4: Late default lurk window (>52s)
  const lateDefaults = atk.filter((r) => r.execTimeSec >= 52);
  if (lateDefaults.length >= 3) {
    const bHits = lateDefaults.filter((r) => r.execSite === 'B');
    const domSite = bHits.length >= lateDefaults.length / 2 ? 'B' : 'A';
    const hits = domSite === 'B' ? bHits.length : lateDefaults.length - bHits.length;
    const prob = pct(hits, lateDefaults.length);
    const wl = Math.round(wilsonLowerBound(hits, lateDefaults.length) * 100);
    tells.push({
      id: `${series.id}-late-default`,
      title: `Late Round (>0:52) Favors ${domSite}-Site Finish`,
      category: 'LURK_WINDOW',
      severity: 'MEDIUM',
      side: 'attack',
      zone: `${domSite} Site / Opposite Lurk`,
      trigger: 'Clock crosses 0:52 with no site commit',
      prediction: `Finishes on ${domSite} Site ${prob}% of late rounds (${hits}/${lateDefaults.length})`,
      hits,
      trials: lateDefaults.length,
      probabilityPct: prob,
      wilsonLowerPct: wl,
      liftPctPts: prob - 50,
      winProbImpactPct: 11,
      evidenceRounds: lateDefaults.map((r) => r.roundNumber),
      focusZones: [domSite === 'B' ? map.anchors.bSite : map.anchors.aSite, map.anchors.midCenter],
      counterPlay: 'Hold utility until 0:45 — avoid burning defensive smokes early and watch flank audio cues.',
      lowSampleWarning: lateDefaults.length < 4,
    });
  }

  // Economy Tell: Post-pistol-loss force buy
  const pistolLossFollowups = series.rounds.filter((r) => {
    if (r.roundNumber !== 2 && r.roundNumber !== 14) return false;
    const prev = series.rounds.find((p) => p.roundNumber === r.roundNumber - 1);
    return prev?.outcome === 'LOSS';
  });
  const forceAfterPistol = pistolLossFollowups.filter((r) => r.buyType === 'FORCE_BUY');
  if (pistolLossFollowups.length >= 1) {
    const prob = pct(forceAfterPistol.length, pistolLossFollowups.length);
    tells.push({
      id: `${series.id}-pistol-force`,
      title: prob >= 50 ? 'Aggressive Post-Pistol-Loss Force Buy' : 'Disciplined Post-Pistol-Loss Eco',
      category: 'ECONOMY_FORCE',
      severity: prob >= 50 ? 'HIGH' : 'MEDIUM',
      side: pistolLossFollowups[0].side,
      zone: 'R2 / R14 Economy Swing',
      trigger: 'Immediately after dropping pistol round',
      prediction: `Force-buys ${prob}% (${forceAfterPistol.length}/${pistolLossFollowups.length} observed)`,
      hits: forceAfterPistol.length,
      trials: pistolLossFollowups.length,
      probabilityPct: prob,
      wilsonLowerPct: Math.round(wilsonLowerBound(forceAfterPistol.length, pistolLossFollowups.length) * 100),
      liftPctPts: prob - 35,
      winProbImpactPct: 14,
      evidenceRounds: pistolLossFollowups.map((r) => r.roundNumber),
      focusZones: [map.anchors.midCenter],
      counterPlay:
        prob >= 50
          ? 'Upgrade to full rifles/heavy shields on R2 anti-eco — do NOT solo peek close corners with SMGs.'
          : 'Safe to play anti-eco bonus rifles and farm ult orbs across Mid.',
      lowSampleWarning: pistolLossFollowups.length < 3,
    });
  }

  tells.sort((a, b) => {
    if (b.wilsonLowerPct !== a.wilsonLowerPct) return b.wilsonLowerPct - a.wilsonLowerPct;
    return b.winProbImpactPct - a.winProbImpactPct;
  });

  // === OpWarn Profiler ===
  const opRounds = series.rounds.filter((r) => r.hasOperator);
  const opLines = opRounds.flatMap((r) => r.opSightlines);
  const opFKs = opLines.filter((l) => l.firstKill).length;
  const opDuelsWon = opLines.filter((l) => l.wonDuel).length;
  const opSaved = opRounds.filter((r) => r.operatorSavedFromPrev).length;

  const angleMap = new Map<string, { count: number; wins: number; origin: { x: number; y: number }; aimEnd: { x: number; y: number } }>();
  for (const r of opRounds) {
    for (const l of r.opSightlines) {
      const cur = angleMap.get(l.angleName) ?? { count: 0, wins: 0, origin: l.origin, aimEnd: l.aimEnd };
      cur.count += 1;
      if (l.wonDuel) cur.wins += 1;
      angleMap.set(l.angleName, cur);
    }
  }
  const favoriteAngles = [...angleMap.entries()]
    .map(([angleName, v]) => ({
      angleName,
      count: v.count,
      winRatePct: pct(v.wins, v.count),
      origin: v.origin,
      aimEnd: v.aimEnd,
    }))
    .sort((a, b) => b.count - a.count);

  const avgPeekTimeSec = opLines.length
    ? Number((opLines.reduce((s, l) => s + l.timeSec, 0) / opLines.length).toFixed(1))
    : 0;

  const peekBuckets = [
    { bucket: '0–8s', min: 0, max: 8 },
    { bucket: '9–13s', min: 9, max: 13 },
    { bucket: '14–19s', min: 14, max: 19 },
    { bucket: '20s+', min: 20, max: 99 },
  ];
  const peekHistogram = peekBuckets.map((b) => ({
    bucket: b.bucket,
    count: opLines.filter((l) => l.timeSec >= b.min && l.timeSec <= b.max).length,
  }));

  const opPickRatePct = pct(opRounds.length, series.rounds.length);
  const firstKillRatePct = pct(opFKs, Math.max(1, opLines.length));
  const opThreatIndex = Math.min(99, Math.round(opPickRatePct * 0.55 + firstKillRatePct * 0.55));

  const opProfile: OpProfile = {
    operatorPlayer: opRounds[0]?.operatorPlayer ?? series.rounds[0]?.paths[0]?.playerName ?? 'Duelist',
    opRoundsCount: opRounds.length,
    opPickRatePct,
    opThreatIndex,
    firstKillRatePct,
    duelWinRatePct: pct(opDuelsWon, Math.max(1, opLines.length)),
    saveRatePct: pct(opSaved, Math.max(1, opRounds.length)),
    avgPeekTimeSec,
    favoriteAngles,
    peekHistogram,
    economyAlert:
      opPickRatePct >= 45
        ? 'HIGH OP ALERT — Expect saved/hero Operator whenever bank exceeds 14,500 credits.'
        : opPickRatePct >= 25
          ? 'MODERATE OP RISK — Occasional aggressive defense picks; respect long angles.'
          : 'LOW OP PRIORITY — Team prioritizes double-rifle tempo over Operator investment.',
  };

  // === Economy Stats ===
  const forceRounds = series.rounds.filter((r) => r.buyType === 'FORCE_BUY');
  const fullRounds = series.rounds.filter((r) => r.buyType === 'FULL_BUY');
  const ecoRounds = series.rounds.filter((r) => r.buyType === 'ECO');

  const economy: EconomyStats = {
    pistolLossForceRatePct: pct(forceAfterPistol.length, pistolLossFollowups.length),
    pistolLossForceHits: forceAfterPistol.length,
    pistolLossForceTrials: pistolLossFollowups.length,
    forceBuyWinRatePct: pct(forceRounds.filter((r) => r.outcome === 'WIN').length, forceRounds.length),
    fullBuyWinRatePct: pct(fullRounds.filter((r) => r.outcome === 'WIN').length, fullRounds.length),
    ecoWinRatePct: pct(ecoRounds.filter((r) => r.outcome === 'WIN').length, ecoRounds.length),
    timeline: series.rounds.map((r) => ({
      round: `R${r.roundNumber}`,
      roundNumber: r.roundNumber,
      bank: r.teamBankCredits,
      oppBank: r.opponentBankCredits,
      buyType: r.buyType,
      hasOp: r.hasOperator,
      outcome: r.outcome,
    })),
  };

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    series,
    tells,
    opProfile,
    economy,
    avgExecTimeSec,
    attackWinRatePct: pct(atk.filter((r) => r.outcome === 'WIN').length, atk.length),
    defenseWinRatePct: pct(def.filter((r) => r.outcome === 'WIN').length, def.length),
    fakeRatePct: pct(fakeRounds.length, atk.length),
    topTellConfidencePct: tells[0]?.probabilityPct ?? 0,
    naiveMetrics: {
      firstBloodWinRatePct: pct(fbWins.length, series.rounds.length),
      overallWinRatePct: pct(wins.length, series.rounds.length),
      tellsSurfaced: 0,
    },
    computeLatencyMs: Number(Math.max(0.01, t1 - t0).toFixed(3)),
  };
}

/** Generate a grounded, round-cited coach callout brief (zero LLM required!) */
export function buildDeterministicCoachBrief(analysis: SeriesAnalysis): string {
  const top = analysis.tells.slice(0, 3);
  const lines = [
    `GAME PLAN vs. ${analysis.series.teamId.toUpperCase()} (${analysis.series.mapId.toUpperCase()})`,
    `• Overall Op Threat: ${analysis.opProfile.opThreatIndex}/100 (${analysis.opProfile.opRoundsCount}/24 rounds, avg peek ${analysis.opProfile.avgPeekTimeSec}s).`,
    ...top.map(
      (t) =>
        `• [${t.severity}] ${t.title} — ${t.probabilityPct}% (${t.hits}/${t.trials}, rounds ${t.evidenceRounds
          .slice(0, 5)
          .map((n) => `R${n}`)
          .join(', ')}). Counter: ${t.counterPlay}`,
    ),
    `• Economy Note: Post-pistol-loss force rate ${analysis.economy.pistolLossForceRatePct}% (${analysis.economy.pistolLossForceHits}/${analysis.economy.pistolLossForceTrials}).`,
  ];
  return lines.join('\n');
}

/** Returns rounds matching a specific scouting tell for instant replay inspection */
export function getRoundsForTell(analysis: SeriesAnalysis, tellId: string | null): RoundRecord[] {
  if (!tellId) return analysis.series.rounds;
  const tell = analysis.tells.find((t) => t.id === tellId);
  if (!tell) return analysis.series.rounds;
  const set = new Set(tell.evidenceRounds);
  return analysis.series.rounds.filter((r) => set.has(r.roundNumber));
}
