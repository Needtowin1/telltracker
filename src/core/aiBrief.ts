import { buildDeterministicCoachBrief } from './engine.ts';
import { SeriesAnalysis } from './types.ts';

export type AiProvider = 'gemini' | 'anthropic' | 'openai' | 'adaption';

export interface AiConfig {
  provider: AiProvider;
  apiKey: string;
  model?: string;
}

export interface CoachBriefResult {
  text: string;
  mode: 'AI_GROUNDED' | 'DETERMINISTIC';
  providerLabel: string;
  strippedCitations: number;
  latencyMs: number;
  warning?: string;
}

export const AI_PROVIDER_META: Record<
  AiProvider,
  { label: string; defaultModel: string; placeholder: string; hint: string }
> = {
  adaption: {
    label: 'Adaption Labs',
    defaultModel: 'adaption-chat',
    placeholder: 'adp_...',
    hint: 'OpenAI-compatible endpoint at api.prod.adaptionlabs.ai',
  },
  gemini: {
    label: 'Google Gemini',
    defaultModel: 'gemini-2.0-flash',
    placeholder: 'AIza...',
    hint: 'Direct browser REST call to generativelanguage.googleapis.com',
  },
  openai: {
    label: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    placeholder: 'sk-...',
    hint: 'Direct browser REST call to api.openai.com',
  },
  anthropic: {
    label: 'Anthropic Claude',
    defaultModel: 'claude-3-5-haiku-latest',
    placeholder: 'sk-ant-...',
    hint: 'Direct browser call (CORS header enabled)',
  },
};

const STORAGE_KEY = 'telltracker_ai_cfg_v1';

export function loadAiConfig(): AiConfig | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AiConfig;
    if (!parsed?.provider || !parsed?.apiKey?.trim()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveAiConfig(cfg: AiConfig | null): void {
  try {
    if (!cfg || !cfg.apiKey.trim()) {
      sessionStorage.removeItem(STORAGE_KEY);
    } else {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Removes any hallucinated round citations (e.g., R99) not present in the actual SeriesAnalysis.
 */
export function sanitizeRoundCitations(
  text: string,
  validRounds: Set<number>,
): { sanitized: string; strippedCount: number } {
  let strippedCount = 0;
  const sanitized = text.replace(/\bR(\d{1,2})\b/g, (match, numStr) => {
    const n = Number(numStr);
    if (validRounds.has(n)) return match;
    strippedCount += 1;
    return '[invalid-ref]';
  });
  return { sanitized, strippedCount };
}

function buildGroundingPrompt(analysis: SeriesAnalysis): string {
  const tellSummary = analysis.tells
    .slice(0, 4)
    .map(
      (t) =>
        `- [${t.severity}] ${t.title}: ${t.probabilityPct}% (${t.hits}/${t.trials}, Wilson95>=${t.wilsonLowerPct}%), rounds ${t.evidenceRounds
          .map((r) => `R${r}`)
          .join(', ')}. Counter: ${t.counterPlay}`,
    )
    .join('\n');

  return [
    'You are an esports tactical analyst preparing a concise VCT halftime game-plan brief.',
    'STRICT RULE: Cite ONLY the exact round IDs listed below (e.g. R3, R14). Never invent rounds or statistics.',
    'Keep output under 140 words using 4 crisp bullet points: Primary Tell, Operator Habit, Economy Swing, First 3-Round Adjustment.',
    '',
    `Series: ${analysis.series.teamId.toUpperCase()} vs ${analysis.series.opponentName} on ${analysis.series.mapId.toUpperCase()} (${analysis.series.rounds.length} rounds, ${analysis.series.origin})`,
    `Op Threat Index: ${analysis.opProfile.opThreatIndex}/100, Operator rounds: ${analysis.opProfile.opRoundsCount}, avg peek: ${analysis.opProfile.avgPeekTimeSec}s, top angle: ${analysis.opProfile.favoriteAngles[0]?.angleName ?? 'N/A'}`,
    `Post-pistol-loss force rate: ${analysis.economy.pistolLossForceRatePct}% (${analysis.economy.pistolLossForceHits}/${analysis.economy.pistolLossForceTrials})`,
    `Avg attack exec speed: ${analysis.avgExecTimeSec}s`,
    '',
    'Validated Scouting Tells:',
    tellSummary || 'No statistically strong tells above threshold.',
  ].join('\n');
}

export async function generateCoachBrief(
  analysis: SeriesAnalysis,
  config: AiConfig | null,
): Promise<CoachBriefResult> {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const validRounds = new Set(analysis.series.rounds.map((r) => r.roundNumber));

  if (!config || !config.apiKey.trim()) {
    return {
      text: buildDeterministicCoachBrief(analysis),
      mode: 'DETERMINISTIC',
      providerLabel: 'Deterministic Engine (0 LLM)',
      strippedCitations: 0,
      latencyMs: Number(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(1)),
    };
  }

  const meta = AI_PROVIDER_META[config.provider];
  const model = config.model?.trim() || meta.defaultModel;
  const prompt = buildGroundingPrompt(analysis);

  try {
    let rawText = '';

    if (config.provider === 'gemini') {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(config.apiKey.trim())}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.25, maxOutputTokens: 320 },
          }),
        },
      );
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
    } else if (config.provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': config.apiKey.trim(),
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model,
          max_tokens: 320,
          temperature: 0.25,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      if (!res.ok) throw new Error(`Anthropic HTTP ${res.status}`);
      const data = (await res.json()) as { content?: Array<{ text?: string }> };
      rawText = data.content?.[0]?.text?.trim() ?? '';
    } else {
      const endpoint =
        config.provider === 'adaption'
          ? 'https://api.prod.adaptionlabs.ai/api/v1/chat/completions'
          : 'https://api.openai.com/v1/chat/completions';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.25,
          max_tokens: 320,
          messages: [
            { role: 'system', content: 'You are a concise VALORANT pro tactical coach. Never invent round numbers.' },
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (!res.ok) throw new Error(`${meta.label} HTTP ${res.status}`);
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      rawText = data.choices?.[0]?.message?.content?.trim() ?? '';
    }

    if (!rawText) throw new Error('Empty AI response.');

    const { sanitized, strippedCount } = sanitizeRoundCitations(rawText, validRounds);
    return {
      text: sanitized,
      mode: 'AI_GROUNDED',
      providerLabel: `${meta.label} · ${model}`,
      strippedCitations: strippedCount,
      latencyMs: Number(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(1)),
      warning:
        strippedCount > 0
          ? `Guardrail stripped ${strippedCount} uncited round reference(s) not present in match telemetry.`
          : undefined,
    };
  } catch (err) {
    return {
      text: buildDeterministicCoachBrief(analysis),
      mode: 'DETERMINISTIC',
      providerLabel: 'Fallback · Deterministic Engine',
      strippedCitations: 0,
      latencyMs: Number(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(1)),
      warning: `AI call failed (${err instanceof Error ? err.message : 'network error'}). Showing grounded deterministic brief instead.`,
    };
  }
}
