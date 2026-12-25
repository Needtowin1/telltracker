import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizeRoundCitations } from '../src/core/aiBrief.ts';
import {
  analyzeSeries,
  buildDeterministicCoachBrief,
  getRoundsForTell,
  wilsonLowerBound,
} from '../src/core/engine.ts';
import { buildScoutingPackMarkdown } from '../src/core/exportReport.ts';
import { parseGridJsonl } from '../src/core/gridParser.ts';
import { ALL_SERIES, getSeries } from '../src/core/seriesData.ts';

test('wilsonLowerBound handles bounds and penalizes tiny samples', () => {
  assert.equal(wilsonLowerBound(0, 0), 0);
  const tiny = wilsonLowerBound(2, 2);
  const strong = wilsonLowerBound(11, 13);
  assert.ok(tiny > 0 && tiny < 1);
  assert.ok(strong > tiny, `Expected 11/13 (${strong.toFixed(3)}) to outrank 2/2 (${tiny.toFixed(3)})`);
});

test('Team Nova Ascent surfaces fake-B scouting tell with exact evidence rounds', () => {
  const nova = getSeries('nova', 'ascent');
  const analysis = analyzeSeries(nova);
  const fakeTell = analysis.tells.find((t) => t.category === 'FAKE_EXEC');
  assert.ok(fakeTell, 'Expected FAKE_EXEC tell for Team Nova on Ascent');
  assert.ok(fakeTell.trials >= 4, `Expected >=4 trials, got ${fakeTell.trials}`);
  assert.ok(fakeTell.probabilityPct >= 60, `Expected strong fake probability, got ${fakeTell.probabilityPct}%`);
  assert.equal(fakeTell.evidenceRounds.length, fakeTell.trials);

  const matchedRounds = getRoundsForTell(analysis, fakeTell.id);
  assert.equal(matchedRounds.length, fakeTell.evidenceRounds.length);
});

test('Apex Vipers exhibits elevated Operator Threat Index and Mid sightline habit', () => {
  const vipers = getSeries('vipers', 'ascent');
  const analysis = analyzeSeries(vipers);
  assert.ok(analysis.opProfile.opThreatIndex >= 50, `Expected Op Threat >= 50, got ${analysis.opProfile.opThreatIndex}`);
  assert.ok(analysis.opProfile.favoriteAngles.length > 0, 'Expected favorite Op angles');
  const opTell = analysis.tells.find((t) => t.category === 'OP_HABIT');
  assert.ok(opTell, 'Expected OP_HABIT tell for Apex Vipers');
});

test('Iron Lotus GC surfaces fast utility burst tell', () => {
  const lotus = getSeries('lotus', 'haven');
  const analysis = analyzeSeries(lotus);
  const tempoTell = analysis.tells.find((t) => t.category === 'UTILITY_TIMING');
  assert.ok(tempoTell, 'Expected UTILITY_TIMING tell for Iron Lotus GC');
  assert.ok(tempoTell.evidenceRounds.length >= 2);
});

test('All 9 series produce finite bounded metrics and grounded coach briefs', () => {
  assert.equal(ALL_SERIES.length, 9);
  for (const s of ALL_SERIES) {
    const a = analyzeSeries(s);
    assert.ok(Number.isFinite(a.avgExecTimeSec) && a.avgExecTimeSec > 0);
    assert.ok(a.opProfile.opThreatIndex >= 0 && a.opProfile.opThreatIndex <= 99);
    assert.ok(a.attackWinRatePct >= 0 && a.attackWinRatePct <= 100);
    assert.ok(a.defenseWinRatePct >= 0 && a.defenseWinRatePct <= 100);
    assert.ok(a.tells.length >= 1, `Expected >=1 tell for ${s.id}`);

    const brief = buildDeterministicCoachBrief(a);
    assert.ok(brief.includes(s.teamId.toUpperCase()));
    assert.ok(brief.includes('Op Threat'));
  }
});

test('sanitizeRoundCitations strips hallucinated round references', () => {
  const valid = new Set([1, 2, 3, 14]);
  const res = sanitizeRoundCitations('Exploit R3 and R14, avoid R99 and R24 fake.', valid);
  assert.equal(res.strippedCount, 2);
  assert.ok(res.sanitized.includes('R3'));
  assert.ok(res.sanitized.includes('R14'));
  assert.ok(!res.sanitized.includes('R99'));
  assert.ok(!res.sanitized.includes('R24'));
});

test('parseGridJsonl parses valid lines, skips malformed lines, and rejects empty input', () => {
  const empty = parseGridJsonl('   \n  ');
  assert.equal(empty.series, null);
  assert.ok(empty.error);

  const mixed = [
    'not-valid-json',
    JSON.stringify({ roundNumber: 1, type: 'abilityCast', abilityName: 'Smoke', position: { x: 420, y: 310 } }),
    JSON.stringify({ roundNumber: 2, type: 'abilityCast', abilityName: 'Flash', position: { x: 99999, y: 200 } }),
  ].join('\n');
  const parsed = parseGridJsonl(mixed, { mapId: 'bind', name: 'unit.jsonl' });
  assert.equal(parsed.eventCount, 2);
  assert.ok(parsed.series);
  assert.equal(parsed.series.origin, 'LIVE_GRID_JSONL');
  assert.equal(parsed.series.mapId, 'bind');
  assert.equal(parsed.series.rounds.length, 2);
  // Out-of-bounds world coordinate safely clamped
  assert.equal(parsed.series.rounds[1].abilities[0].target.x, 500);
});

test('buildScoutingPackMarkdown includes VCT compliance notice and real stats', () => {
  const analysis = analyzeSeries(getSeries('vipers', 'bind'));
  const md = buildScoutingPackMarkdown(analysis);
  assert.ok(md.includes('TellTracker Pre-Match Scouting Pack'));
  assert.ok(md.includes('Zero live game hooks'));
  assert.ok(md.includes('Wilson 95%'));
  assert.ok(md.includes('OpWarn Sniper Profile'));
});
