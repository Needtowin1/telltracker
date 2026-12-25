import { AlertTriangle, Crosshair, DollarSign, Eye, ShieldAlert, Zap } from 'lucide-react';
import React from 'react';
import { ScoutingTell } from '../core/types.ts';
import { PlayerAvatar, RoleBadge, SkewBar } from './RoleBadge.tsx';

interface TellCardProps {
  tell: ScoutingTell;
  index: number;
  selected: boolean;
  representativePlayer: string;
  onSelect: (tell: ScoutingTell) => void;
  onJumpRound: (roundNumber: number, tell: ScoutingTell) => void;
}

const SEVERITY_META = {
  CRITICAL: {
    badge: 'bg-[#e62e3d] text-white',
    ring: '#e62e3d',
    bar: 'red' as const,
  },
  HIGH: {
    badge: 'bg-[#f06414] text-white',
    ring: '#f06414',
    bar: 'orange' as const,
  },
  MEDIUM: {
    badge: 'bg-[#006ce0] text-white',
    ring: '#006ce0',
    bar: 'blue' as const,
  },
};

const CATEGORY_META = {
  FAKE_EXEC: { label: 'FAKE EXEC', role: 'Controller', icon: Eye },
  OP_HABIT: { label: 'OP HABIT', role: 'Duelist', icon: Crosshair },
  ECONOMY_FORCE: { label: 'ECONOMY', role: 'IGL', icon: DollarSign },
  UTILITY_TIMING: { label: 'TEMPO', role: 'Initiator', icon: Zap },
  LURK_WINDOW: { label: 'LATE LURK', role: 'Sentinel', icon: ShieldAlert },
};

export const TellCard: React.FC<TellCardProps> = ({
  tell,
  index,
  selected,
  representativePlayer,
  onSelect,
  onJumpRound,
}) => {
  const sev = SEVERITY_META[tell.severity];
  const cat = CATEGORY_META[tell.category];

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(tell)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(tell);
        }
      }}
      className={`group relative cursor-pointer overflow-hidden rounded-[3px] p-4 transition-all duration-150 ${
        index % 2 === 0 ? 'ice-card' : 'ice-card-alt'
      } ${
        selected
          ? 'ring-[3px] ring-[#f06414] shadow-[0_14px_30px_-10px_rgba(240,100,20,0.45)]'
          : 'hover:-translate-y-[1px] hover:ring-2 hover:ring-white'
      }`}
    >
      {/* Top Profile Header: Avatar + Role Badge + Tell Headline */}
      <div className="flex items-start gap-3">
        <PlayerAvatar name={representativePlayer} size={50} ringColorOverride={sev.ring} />

        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
            <span className={`rounded-[2px] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${sev.badge}`}>
              {tell.severity}
            </span>
            <span className="inline-flex items-center gap-1 rounded-[2px] bg-[#1b2333] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              {cat.label}
            </span>
            <span
              className={`rounded-[2px] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                tell.side === 'attack'
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-sky-100 text-[#0052b4]'
              }`}
            >
              {tell.side}
            </span>
            <span className="tnums ml-auto rounded-[2px] bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
              +{tell.winProbImpactPct}% WR
            </span>
          </div>

          <div className="flex items-center gap-2">
            <RoleBadge role={cat.role} size="sm" tone="dark" />
            <h3 className="font-display text-[15px] font-extrabold uppercase leading-tight tracking-tight text-[#151c28]">
              {tell.title}
            </h3>
          </div>
          <p className="mt-1 text-[12px] font-medium leading-snug text-[#475569]">{tell.trigger}</p>
        </div>
      </div>

      {/* Overwatch-style Dual Slanted Progress Bars: Raw Probability (Orange) vs Wilson 95% (Cobalt) */}
      <div className="mt-3.5 grid grid-cols-2 gap-3.5">
        <div>
          <div className="mb-1 flex items-baseline justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4b5b73]">
              RAW RATE
            </span>
            <span className="tnums text-[14px] font-black text-[#151c28]">
              {tell.probabilityPct}%{' '}
              <span className="text-[10.5px] font-bold text-[#64748b]">
                ({tell.hits}/{tell.trials})
              </span>
            </span>
          </div>
          <SkewBar valuePct={tell.probabilityPct} color="orange" height={14} />
        </div>

        <div>
          <div className="mb-1 flex items-baseline justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4b5b73]">
              WILSON 95%
            </span>
            <span className="tnums text-[14px] font-black text-[#0052b4]">
              ≥{tell.wilsonLowerPct}%
            </span>
          </div>
          <SkewBar valuePct={tell.wilsonLowerPct} color="blue" height={14} />
        </div>
      </div>

      {/* Counter-play callout box */}
      <div className="mt-3 rounded-[2px] border-l-[3px] border-[#006ce0] bg-white/85 px-3 py-2 text-[11.5px] font-medium leading-snug text-[#1e293b]">
        <span className="mr-1.5 text-[10px] font-black uppercase tracking-wider text-[#0052b4]">
          COUNTER
        </span>
        {tell.counterPlay}
      </div>

      {/* Bottom Row: Evidence Round Chips + Lift */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-[10px] font-extrabold uppercase tracking-wider text-[#64748b]">
            WATCH:
          </span>
          {tell.evidenceRounds.slice(0, 6).map((rn) => (
            <button
              key={rn}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onJumpRound(rn, tell);
              }}
              className="tnums rounded-[2px] bg-[#1b2333] px-2 py-0.5 font-mono text-[10px] font-bold text-white transition hover:bg-[#f06414]"
              title={`Jump replay to Round ${rn}`}
            >
              R{rn}
            </button>
          ))}
          {tell.evidenceRounds.length > 6 && (
            <span className="font-mono text-[10px] font-bold text-[#64748b]">
              +{tell.evidenceRounds.length - 6}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {tell.lowSampleWarning && (
            <span className="inline-flex items-center gap-1 rounded-[2px] bg-amber-200 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase text-amber-900">
              <AlertTriangle className="h-2.5 w-2.5" />
              LOW N
            </span>
          )}
          <span className="tnums text-[10.5px] font-extrabold text-emerald-700">
            {tell.liftPctPts >= 0 ? '+' : ''}
            {tell.liftPctPts} pts lift
          </span>
        </div>
      </div>
    </div>
  );
};
