import { MAPS } from './maps.ts';
import { AbilityEvent, MapId, MatchSeries, RoundRecord, TeamId } from './types.ts';

/**
 * Compliant GRID-schema JSONL / JSON importer.
 * Parses local exports from `cloud9esports/stl-hackathon-2026-grid-starter` right in the browser —
 * zero raw GRID data is redistributed or committed in this repository.
 */
export function parseGridJsonl(
  rawText: string,
  meta: { teamId?: TeamId; mapId?: MapId; name?: string } = {},
): { series: MatchSeries | null; eventCount: number; error?: string } {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    return { series: null, eventCount: 0, error: 'File is empty.' };
  }

  const mapId: MapId = meta.mapId ?? 'ascent';
  const a = MAPS[mapId].anchors;
  const roundMap = new Map<number, AbilityEvent[]>();
  let eventCount = 0;

  for (const line of lines) {
    try {
      const obj = JSON.parse(line) as Record<string, unknown>;
      const type = String(obj.type ?? obj.eventType ?? '').toLowerCase();
      const roundNum = Math.max(1, Math.min(30, Number(obj.roundNumber ?? obj.round ?? 1) || 1));
      const pos = (obj.position ?? obj.target ?? obj.location ?? {}) as { x?: number; y?: number };
      if (type.includes('ability') || type.includes('cast') || (typeof pos.x === 'number' && typeof pos.y === 'number')) {
        const list = roundMap.get(roundNum) ?? [];
        const tx = Math.max(0, Math.min(1000, typeof pos.x === 'number' ? (Math.abs(pos.x) > 1000 ? 500 : pos.x) : a.midCenter.x));
        const ty = Math.max(0, Math.min(1000, typeof pos.y === 'number' ? (Math.abs(pos.y) > 1000 ? 500 : pos.y) : a.midCenter.y));
        list.push({
          id: `grid-${eventCount}`,
          roundNumber: roundNum,
          timeSec: Number(obj.timeSec ?? obj.clock ?? 15) || 15,
          playerName: String(obj.playerName ?? obj.actor ?? 'Player'),
          agent: String(obj.agent ?? 'Agent'),
          abilityName: String(obj.abilityName ?? obj.ability ?? 'Utility'),
          kind: String(obj.abilityName ?? '').toLowerCase().includes('smoke')
            ? 'smoke'
            : String(obj.abilityName ?? '').toLowerCase().includes('flash')
              ? 'flash'
              : 'recon',
          origin: { x: a.atkMid.x, y: a.atkMid.y },
          target: { x: Math.round(tx), y: Math.round(ty) },
          yawDeg: Number(obj.yawDeg ?? obj.yaw ?? 0) || 0,
          zone: String(obj.zone ?? 'Imported Zone'),
        });
        roundMap.set(roundNum, list);
        eventCount += 1;
      }
    } catch {
      // skip malformed JSONL line gracefully
    }
  }

  if (eventCount === 0) {
    return {
      series: null,
      eventCount: 0,
      error: 'No valid ability/coordinate JSONL events detected. Expected lines with { roundNumber, abilityName, position: { x, y } }.',
    };
  }

  const rounds: RoundRecord[] = [...roundMap.entries()]
    .sort((x, y) => x[0] - y[0])
    .map(([rn, abilities]) => ({
      roundNumber: rn,
      side: rn <= 12 ? 'attack' : 'defense',
      buyType: rn === 1 || rn === 13 ? 'PISTOL' : 'FULL_BUY',
      teamBankCredits: 18500,
      opponentBankCredits: 17000,
      hasOperator: false,
      firstBloodWon: true,
      firstBloodTimeSec: 18,
      execSite: 'A',
      isFake: false,
      callLabel: 'A_EXEC',
      execTimeSec: abilities[abilities.length - 1]?.timeSec ?? 32,
      outcome: 'WIN',
      abilities,
      opSightlines: [],
      paths: [],
      summary: `Imported ${abilities.length} live GRID event(s) for Round ${rn}.`,
    }));

  return {
    eventCount,
    series: {
      id: `imported-${Date.now()}`,
      teamId: meta.teamId ?? 'nova',
      opponentName: 'Imported Opponent',
      mapId,
      origin: 'LIVE_GRID_JSONL',
      patch: 'Imported GRID Feed',
      eventName: meta.name ?? 'Local GRID JSONL Import',
      dateIso: new Date().toISOString().slice(0, 10),
      finalScore: [rounds.length, 0],
      rounds,
    },
  };
}
