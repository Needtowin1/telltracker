import { buildDeterministicCoachBrief } from './engine.ts';
import { SeriesAnalysis } from './types.ts';

/**
 * Generates a downloadable, printable pre-match Scouting Pack (Markdown)
 * for green-room / pre-series prep (strictly offline & VCT/Riot compliant).
 */
export function buildScoutingPackMarkdown(analysis: SeriesAnalysis): string {
  const { series, tells, opProfile, economy } = analysis;
  const totalAbilities = series.rounds.reduce((s, r) => s + r.abilities.length, 0);
  const lines = [
    `# TellTracker Pre-Match Scouting Pack`,
    ``,
    `**Opponent:** ${series.teamId.toUpperCase()} vs ${series.opponentName}  `,
    `**Map:** ${series.mapId.toUpperCase()} | **Data Origin:** \`${series.origin}\`  `,
    `**Sample:** ${series.rounds.length} rounds · ${totalAbilities} utility events · ${opProfile.opRoundsCount} Operator rounds  `,
    `**Compliance Notice:** *Prepared for pre-match / post-match analysis only. Zero live game hooks or mid-round coaching.*`,
    ``,
    `---`,
    ``,
    `## Validated Scouting Tells (Wilson 95% Lower Bound)`,
    ``,
    ...tells.map(
      (t, i) =>
        `### ${i + 1}. [${t.severity}] ${t.title}\n` +
        `- **Trigger:** ${t.trigger}\n` +
        `- **Rate:** ${t.probabilityPct}% (${t.hits}/${t.trials}) | **Wilson 95% ≥ ${t.wilsonLowerPct}%** | **Lift:** ${t.liftPctPts >= 0 ? '+' : ''}${t.liftPctPts} pts\n` +
        `- **Evidence Rounds:** ${t.evidenceRounds.map((r) => `R${r}`).join(', ')}\n` +
        `- **Recommended Counter:** ${t.counterPlay}\n`,
    ),
    ``,
    `## OpWarn Sniper Profile`,
    `- **Primary Holder:** ${opProfile.operatorPlayer}`,
    `- **Threat Index:** ${opProfile.opThreatIndex}/100 (${opProfile.opPickRatePct}% pick rate, ${opProfile.firstKillRatePct}% FK, ${opProfile.avgPeekTimeSec}s avg peek)`,
    `- **Economy Alert:** ${opProfile.economyAlert}`,
    ...opProfile.favoriteAngles.map(
      (a) => `- **${a.angleName}:** ${a.count} round(s), ${a.winRatePct}% duel WR`,
    ),
    ``,
    `## Economy Tendencies`,
    `- **Post-Pistol-Loss Force Rate:** ${
      economy.pistolLossForceTrials === 0
        ? 'N/A (won both pistols)'
        : `${economy.pistolLossForceRatePct}% (${economy.pistolLossForceHits}/${economy.pistolLossForceTrials})`
    }`,
    `- **Win Rates:** Full Buy ${economy.fullBuyWinRatePct}% · Force Buy ${economy.forceBuyWinRatePct}% · Eco ${economy.ecoWinRatePct}%`,
    ``,
    `## Quick Huddle Brief`,
    '```text',
    buildDeterministicCoachBrief(analysis),
    '```',
  ];
  return lines.join('\n');
}

export function downloadTextFile(filename: string, content: string, mime = 'text/markdown'): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
