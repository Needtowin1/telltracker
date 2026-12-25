import {
  AlertCircle,
  Check,
  Copy,
  Crosshair,
  DollarSign,
  KeyRound,
  ShieldAlert,
  Sparkles,
  Target,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AiConfig, CoachBriefResult, generateCoachBrief } from '../core/aiBrief.ts';
import { buildDeterministicCoachBrief } from '../core/engine.ts';
import { MAPS } from '../core/maps.ts';
import { SeriesAnalysis } from '../core/types.ts';
import { PlayerAvatar, RoleBadge, SkewBar } from './RoleBadge.tsx';

interface OpWarnPanelProps {
  analysis: SeriesAnalysis;
  aiConfig: AiConfig | null;
  onOpenAiKey: () => void;
  onJumpToAngleRound: (angleName: string) => void;
}

const BUY_COLORS: Record<string, string> = {
  FULL_BUY: '#006ce0',
  BONUS: '#10b981',
  FORCE_BUY: '#f06414',
  ECO: '#94a3b8',
  PISTOL: '#8b5cf6',
};

export const OpWarnPanel: React.FC<OpWarnPanelProps> = ({
  analysis,
  aiConfig,
  onOpenAiKey,
  onJumpToAngleRound,
}) => {
  const { opProfile, economy, series } = analysis;
  const blueprint = MAPS[series.mapId];
  const [brief, setBrief] = useState<CoachBriefResult>(() => ({
    text: buildDeterministicCoachBrief(analysis),
    mode: 'DETERMINISTIC',
    providerLabel: 'Deterministic Engine (0 LLM)',
    strippedCitations: 0,
    latencyMs: analysis.computeLatencyMs,
  }));
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setBrief({
      text: buildDeterministicCoachBrief(analysis),
      mode: 'DETERMINISTIC',
      providerLabel: 'Deterministic Engine (0 LLM)',
      strippedCitations: 0,
      latencyMs: analysis.computeLatencyMs,
    });
  }, [analysis]);

  const handleGenerateBrief = async () => {
    setGenerating(true);
    const result = await generateCoachBrief(analysis, aiConfig);
    setBrief(result);
    setGenerating(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(brief.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const radius = 56;
  const circumference = Math.PI * radius;
  const filled = (opProfile.opThreatIndex / 100) * circumference;
  const threatColor =
    opProfile.opThreatIndex >= 65
      ? '#e62e3d'
      : opProfile.opThreatIndex >= 40
        ? '#f06414'
        : '#059669';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Operator Profile Card */}
        <div className="overflow-hidden rounded-[4px] shadow-[0_14px_32px_-14px_rgba(0,18,54,0.65)] lg:col-span-4">
          <div className="navy-header flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2">
              <Crosshair className="h-4 w-4 text-[#f06414]" />
              <span className="font-display text-sm font-black uppercase tracking-wider text-white">
                OpWarn Profile
              </span>
            </div>
            <span className="rounded-[2px] bg-[#e62e3d] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
              SNIPER ALERT
            </span>
          </div>

          <div className="ice-card p-4">
            <div className="flex items-center gap-3.5 border-b border-slate-300/70 pb-3.5">
              <PlayerAvatar name={opProfile.operatorPlayer} size={64} ringColorOverride={threatColor} />
              <div>
                <div className="flex items-center gap-2">
                  <RoleBadge role="Duelist" size="sm" tone="dark" />
                  <span className="font-display text-xl font-black uppercase tracking-tight text-[#151c28]">
                    {opProfile.operatorPlayer}
                  </span>
                </div>
                <div className="mt-0.5 text-xs font-bold uppercase tracking-wider text-[#4b5b73]">
                  Primary Operator Holder
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center py-1.5">
              <svg viewBox="0 0 160 92" className="w-48">
                <path d="M 24 78 A 56 56 0 0 1 136 78" fill="none" stroke="#ffffff" strokeWidth="13" strokeLinecap="round" />
                <path d="M 24 78 A 56 56 0 0 1 136 78" fill="none" stroke={threatColor} strokeWidth="13" strokeLinecap="round" strokeDasharray={`${filled} ${circumference}`} className="transition-all duration-500" />
                <text x="80" y="67" textAnchor="middle" fill="#151c28" fontSize="30" fontFamily="Archivo" fontWeight="900">
                  {opProfile.opThreatIndex}
                </text>
                <text x="80" y="83" textAnchor="middle" fill="#4b5b73" fontSize="9" fontFamily="JetBrains Mono" fontWeight="700" letterSpacing="1.6">
                  / 100 THREAT
                </text>
              </svg>
            </div>

            <div className="space-y-2.5">
              <div>
                <div className="mb-1 flex justify-between text-[11px] font-extrabold uppercase text-[#151c28]">
                  <span className="text-[#4b5b73]">OP PICK RATE</span>
                  <span className="tnums">{opProfile.opPickRatePct}% ({opProfile.opRoundsCount}/24)</span>
                </div>
                <SkewBar valuePct={opProfile.opPickRatePct} color="orange" height={14} />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px] font-extrabold uppercase text-[#151c28]">
                  <span className="text-[#4b5b73]">FIRST KILL RATE</span>
                  <span className="tnums text-[#0052b4]">{opProfile.firstKillRatePct}%</span>
                </div>
                <SkewBar valuePct={opProfile.firstKillRatePct} color="blue" height={14} />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="rounded-[2px] bg-white px-3 py-2 text-center shadow-sm">
                  <div className="text-[9.5px] font-extrabold uppercase text-[#64748b]">SAVE RATE</div>
                  <div className="tnums text-lg font-black text-[#151c28]">{opProfile.saveRatePct}%</div>
                </div>
                <div className="rounded-[2px] bg-white px-3 py-2 text-center shadow-sm">
                  <div className="text-[9.5px] font-extrabold uppercase text-[#64748b]">AVG PEEK</div>
                  <div className="tnums text-lg font-black text-[#f06414]">{opProfile.avgPeekTimeSec}s</div>
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-[2px] border-l-[3px] border-[#e62e3d] bg-white px-3 py-2 text-[11.5px] font-semibold leading-snug text-[#1e293b]">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#e62e3d]" />
              <span>{opProfile.economyAlert}</span>
            </div>
          </div>
        </div>

        {/* Hold Angles Preview + Clickable Ice Rows */}
        <div className="overflow-hidden rounded-[4px] shadow-[0_14px_32px_-14px_rgba(0,18,54,0.65)] lg:col-span-4">
          <div className="navy-header flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-[#05a8ff]" />
              <span className="font-display text-sm font-black uppercase tracking-wider text-white">
                Primary Hold Angles
              </span>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-200">
              Click row to jump
            </span>
          </div>

          <div className="ice-card h-full p-4">
            <div className="mb-3 overflow-hidden rounded-[3px] bg-[#0d1729] p-2 shadow-inner">
              <svg viewBox="0 0 1000 1000" className="mx-auto h-36 w-full" preserveAspectRatio="xMidYMid meet">
                {blueprint.lanes.map((lane, i) => (
                  <line key={i} x1={lane.x1} y1={lane.y1} x2={lane.x2} y2={lane.y2} stroke="rgba(125,211,252,0.22)" strokeWidth={lane.width} strokeLinecap="round" />
                ))}
                {blueprint.sites.map((s) => (
                  <rect key={s.id} x={s.x} y={s.y} width={s.w} height={s.h} fill="rgba(5,146,255,0.14)" stroke="#38bdf8" strokeWidth="6" />
                ))}
                {opProfile.favoriteAngles.slice(0, 4).map((ang) => (
                  <g key={ang.angleName}>
                    <line x1={ang.origin.x} y1={ang.origin.y} x2={ang.aimEnd.x} y2={ang.aimEnd.y} stroke="#ff4655" strokeWidth={12 + ang.count * 2} strokeLinecap="round" opacity="0.88" />
                    <circle cx={ang.origin.x} cy={ang.origin.y} r="24" fill="#0d1729" stroke="#ff4655" strokeWidth="9" />
                  </g>
                ))}
              </svg>
            </div>

            <div className="space-y-2">
              {opProfile.favoriteAngles.length === 0 ? (
                <div className="rounded-[2px] bg-white p-4 text-center text-xs font-bold text-[#64748b]">
                  No Operator sightlines logged in this series.
                </div>
              ) : (
                opProfile.favoriteAngles.map((ang) => (
                  <button
                    key={ang.angleName}
                    type="button"
                    onClick={() => onJumpToAngleRound(ang.angleName)}
                    className="w-full rounded-[3px] bg-white p-3 text-left shadow-sm transition hover:ring-2 hover:ring-[#f06414]"
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase text-[#151c28]">
                        {ang.angleName}
                      </span>
                      <span className="tnums rounded-[2px] bg-[#1b2333] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        {ang.winRatePct}% WR
                      </span>
                    </div>
                    <SkewBar valuePct={ang.winRatePct} color="red" height={10} />
                    <div className="tnums mt-1 font-mono text-[10px] font-bold text-[#64748b]">
                      {ang.count} rounds held
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Peek Timing Chart */}
        <div className="overflow-hidden rounded-[4px] shadow-[0_14px_32px_-14px_rgba(0,18,54,0.65)] lg:col-span-4">
          <div className="navy-header flex items-center justify-between px-4 py-3">
            <span className="font-display text-sm font-black uppercase tracking-wider text-white">
              Op Peek Timing
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-200">
              Seconds post-barrier
            </span>
          </div>
          <div className="ice-card h-full p-4">
            <div className="h-[245px] w-full rounded-[3px] bg-white p-2 shadow-sm">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={opProfile.peekHistogram} margin={{ top: 12, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="bucket" tick={{ fill: '#151c28', fontSize: 11, fontWeight: 700, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: '#475569', fontSize: 11, fontWeight: 700, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(0,108,224,0.08)' }}
                    contentStyle={{ backgroundColor: '#1b2333', border: 'none', borderRadius: '3px', fontSize: '12px', fontFamily: 'JetBrains Mono' }}
                    itemStyle={{ color: '#ffffff' }}
                    labelStyle={{ color: '#38bdf8', fontWeight: 700, marginBottom: '4px' }}
                  />
                  <Bar dataKey="count" name="Op Peeks" radius={[3, 3, 0, 0]}>
                    {opProfile.peekHistogram.map((entry, idx) => (
                      <Cell key={entry.bucket} fill={idx <= 1 ? '#f06414' : '#006ce0'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[
                { label: 'FORCE WR', val: `${economy.forceBuyWinRatePct}%`, cls: 'text-[#f06414]' },
                { label: 'FULL WR', val: `${economy.fullBuyWinRatePct}%`, cls: 'text-[#006ce0]' },
                { label: 'ECO WR', val: `${economy.ecoWinRatePct}%`, cls: 'text-[#475569]' },
              ].map((s) => (
                <div key={s.label} className="rounded-[2px] bg-white py-2.5 shadow-sm">
                  <div className="text-[9.5px] font-extrabold uppercase text-[#64748b]">{s.label}</div>
                  <div className={`tnums text-lg font-black ${s.cls}`}>{s.val}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 24-Round Economy Timeline */}
      <div className="overflow-hidden rounded-[4px] shadow-[0_14px_32px_-14px_rgba(0,18,54,0.65)]">
        <div className="navy-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-emerald-400" />
            <span className="font-display text-sm font-black uppercase tracking-wider text-white">
              24-Round Economy &amp; Buy State Curve
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[10px] font-bold uppercase text-slate-200">
            {Object.entries(BUY_COLORS).map(([k, color]) => (
              <span key={k} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: color }} />
                {k.replace('_', ' ')}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5 text-rose-300">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff4655] ring-1 ring-white" /> Op Active
            </span>
          </div>
        </div>
        <div className="ice-card p-5">
          <div className="h-[240px] w-full rounded-[3px] bg-white p-3 shadow-sm">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={economy.timeline} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="round" tick={{ fill: '#151c28', fontSize: 10, fontWeight: 700, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k`} tick={{ fill: '#475569', fontSize: 10, fontWeight: 700, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1b2333', border: 'none', borderRadius: '3px', fontSize: '11.5px', fontFamily: 'JetBrains Mono' }}
                  itemStyle={{ color: '#ffffff' }}
                  labelStyle={{ color: '#38bdf8', fontWeight: 700, marginBottom: '4px' }}
                  formatter={(val, name) =>
                    name === 'Team Bank' || name === 'Opp Bank'
                      ? [`${Number(val).toLocaleString()} cr`, name]
                      : [String(val), name]
                  }
                />
                <Bar dataKey="bank" name="Team Bank" radius={[2, 2, 0, 0]}>
                  {economy.timeline.map((row) => (
                    <Cell key={row.round} fill={BUY_COLORS[row.buyType] ?? '#006ce0'} />
                  ))}
                </Bar>
                <Line
                  type="monotone"
                  dataKey="oppBank"
                  name="Opp Bank"
                  stroke="#151c28"
                  strokeWidth={2}
                  dot={(props) => {
                    const row = props.payload;
                    if (!row?.hasOp) return <g key={`empty-${row?.round}`} />;
                    return <circle key={`op-${row.round}`} cx={props.cx} cy={props.cy} r={4.5} fill="#e62e3d" stroke="#ffffff" strokeWidth={1.6} />;
                  }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[3px] border-l-4 border-[#f06414] bg-white px-4 py-2.5 text-xs font-extrabold text-[#151c28] shadow-sm">
            <span>
              POST-PISTOL-LOSS FORCE-BUY RATE:{' '}
              <span className="tnums text-[#f06414]">
                {economy.pistolLossForceTrials === 0
                  ? 'N/A (won both pistols)'
                  : `${economy.pistolLossForceRatePct}% (${economy.pistolLossForceHits}/${economy.pistolLossForceTrials})`}
              </span>
            </span>
            <span className="text-[11px] font-bold uppercase text-[#475569]">
              {economy.pistolLossForceTrials === 0
                ? 'NO PISTOL-LOSS SAMPLE ON THIS MAP'
                : economy.pistolLossForceRatePct >= 50
                  ? 'EXPECT R2/R14 FORCE — HOLD LONG RIFLE ANGLES'
                  : 'STANDARD ECO EXPECTED — FARM ORBS & BONUS'}
            </span>
          </div>
        </div>
      </div>

      {/* Grounded Coach Brief */}
      <div className="overflow-hidden rounded-[4px] shadow-[0_14px_32px_-14px_rgba(0,18,54,0.65)]">
        <div className="navy-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[3px] bg-[#006ce0] text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display text-sm font-black uppercase tracking-wider text-white">
                Grounded Coach Game-Plan Brief
              </h3>
              <p className="font-mono text-[10px] text-sky-200">
                {brief.providerLabel} · {brief.latencyMs}ms ·{' '}
                {brief.mode === 'AI_GROUNDED' ? 'Hallucination-checked' : '0-LLM Instant Mode'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAiKey}
              className="inline-flex items-center gap-1.5 rounded-[3px] bg-white/12 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white transition hover:bg-white/25"
            >
              <KeyRound className="h-3.5 w-3.5 text-sky-300" />
              {aiConfig ? `${aiConfig.provider.toUpperCase()} READY` : 'Add AI Key'}
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-[3px] bg-white px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#151c28] transition hover:bg-sky-100"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={handleGenerateBrief}
              disabled={generating}
              className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#f06414] px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white shadow transition hover:bg-[#ff7a1a] disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {generating ? 'Synthesizing...' : aiConfig ? 'Generate AI Brief' : 'Refresh Brief'}
            </button>
          </div>
        </div>

        <div className="ice-card p-5">
          {brief.warning && (
            <div className="mb-3 flex items-center gap-2 rounded-[2px] border-l-4 border-[#f06414] bg-amber-100 px-3 py-2 text-xs font-bold text-amber-950">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#f06414]" />
              {brief.warning}
            </div>
          )}
          <pre className="whitespace-pre-wrap rounded-[3px] border border-slate-200 bg-white p-4 font-mono text-[12px] font-medium leading-relaxed text-[#151c28] shadow-sm">
            {brief.text}
          </pre>
        </div>
      </div>
    </div>
  );
};
