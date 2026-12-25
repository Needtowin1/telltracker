import { analyzeSeries } from '../src/core/engine.ts';
import { parseGridJsonl } from '../src/core/gridParser.ts';
import { getSeries } from '../src/core/seriesData.ts';
import type { MapId, TeamId } from '../src/core/types.ts';

interface VercelReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
  setHeader: (k: string, v: string) => void;
}

/**
 * Serverless scouting analysis endpoint (POST raw GRID JSONL or GET archived synthetic series).
 * Enables real backend verification & CI/coach pipeline integration without storing raw GRID data.
 */
export default function handler(req: VercelReq, res: VercelRes): void {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const teamRaw = String(req.query?.team ?? 'nova').toLowerCase();
    const mapRaw = String(req.query?.map ?? 'ascent').toLowerCase();
    const teamId: TeamId =
      teamRaw === 'vipers' || teamRaw === 'lotus' ? teamRaw : 'nova';
    const mapId: MapId =
      mapRaw === 'haven' || mapRaw === 'bind' ? mapRaw : 'ascent';

    const series = getSeries(teamId, mapId);
    const analysis = analyzeSeries(series);
    res.status(200).json({
      source: 'serverless-api',
      dataOrigin: series.origin,
      seriesId: series.id,
      roundsAnalyzed: series.rounds.length,
      abilityEventsAnalyzed: series.rounds.reduce((s, r) => s + r.abilities.length, 0),
      computeLatencyMs: analysis.computeLatencyMs,
      topTell: analysis.tells[0] ?? null,
      tellsCount: analysis.tells.length,
      opProfile: analysis.opProfile,
      economy: {
        pistolLossForceRatePct: analysis.economy.pistolLossForceRatePct,
        pistolLossForceTrials: analysis.economy.pistolLossForceTrials,
        forceBuyWinRatePct: analysis.economy.forceBuyWinRatePct,
        fullBuyWinRatePct: analysis.economy.fullBuyWinRatePct,
      },
    });
    return;
  }

  if (req.method === 'POST') {
    const body = (req.body ?? {}) as { jsonl?: string; mapId?: string; name?: string };
    if (typeof body.jsonl !== 'string' || !body.jsonl.trim()) {
      res.status(400).json({ error: 'Provide { jsonl: string, mapId?: "ascent"|"haven"|"bind" }' });
      return;
    }
    const mapId: MapId =
      body.mapId === 'haven' || body.mapId === 'bind' ? body.mapId : 'ascent';
    const parsed = parseGridJsonl(body.jsonl, { mapId, name: body.name ?? 'API JSONL Upload' });
    if (!parsed.series) {
      res.status(422).json({ error: parsed.error ?? 'Failed to parse GRID JSONL payload.' });
      return;
    }
    const analysis = analyzeSeries(parsed.series);
    res.status(200).json({
      source: 'serverless-api',
      dataOrigin: parsed.series.origin,
      eventsParsed: parsed.eventCount,
      roundsAnalyzed: parsed.series.rounds.length,
      analysis,
    });
    return;
  }

  res.status(405).json({ error: 'Method not allowed. Use GET or POST.' });
}
