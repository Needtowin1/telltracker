import {
  Crosshair,
  Flame,
  Layers,
  Pause,
  Play,
  Radar,
  RotateCcw,
  Route,
  SkipBack,
  SkipForward,
  Wind,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { MAP_BANNERS } from '../core/assets.ts';
import { MAPS } from '../core/maps.ts';
import {
  AbilityEvent,
  MapId,
  OpSightline,
  PlayerPath,
  RoundRecord,
  ScoutingTell,
  Vec2,
} from '../core/types.ts';

export interface TacticalMapLayers {
  smokes: boolean;
  recon: boolean;
  opLines: boolean;
  heat: boolean;
  paths: boolean;
}

interface TacticalMapProps {
  mapId: MapId;
  rounds: RoundRecord[];
  activeRound: RoundRecord;
  roundNumber: number;
  currentTime: number;
  playing: boolean;
  speed: 1 | 2;
  selectedTell?: ScoutingTell | null;
  onSelectRound?: (roundNumber: number) => void;
  onTimeChange?: (time: number) => void;
  onTogglePlay?: () => void;
  onToggleSpeed?: () => void;
  gameMode?: {
    frozenLabel?: string;
    revealOutcome?: boolean;
    hideControls?: boolean;
  };
  heightClass?: string;
}

function interpolatePos(path: PlayerPath, t: number): Vec2 | null {
  const pts = path.points;
  if (!pts || pts.length === 0) return null;
  if (t <= pts[0].timeSec) return { x: pts[0].x, y: pts[0].y };
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    if (t >= a.timeSec && t <= b.timeSec) {
      const span = Math.max(0.001, b.timeSec - a.timeSec);
      const frac = (t - a.timeSec) / span;
      return { x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac };
    }
  }
  const last = pts[pts.length - 1];
  return { x: last.x, y: last.y };
}

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.min(100, Math.floor(sec)));
  const remaining = 100 - clamped;
  const m = Math.floor(remaining / 60);
  const s = remaining % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatElapsed(sec: number): string {
  const clamped = Math.max(0, Math.min(100, Math.round(sec)));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const ROLE_COLORS: Record<PlayerPath['role'], { fill: string; code: string }> = {
  Duelist: { fill: '#ff4655', code: 'D' },
  Controller: { fill: '#a855f7', code: 'C' },
  Initiator: { fill: '#00aeef', code: 'I' },
  Sentinel: { fill: '#10b981', code: 'S' },
  IGL: { fill: '#f59e0b', code: 'G' },
};

const BUY_SHORT: Record<RoundRecord['buyType'], string> = {
  PISTOL: 'PST',
  ECO: 'ECO',
  FORCE_BUY: 'FRC',
  BONUS: 'BNS',
  FULL_BUY: 'FUL',
};

export const TacticalMap: React.FC<TacticalMapProps> = ({
  mapId,
  rounds,
  activeRound,
  roundNumber,
  currentTime,
  playing,
  speed,
  selectedTell,
  onSelectRound,
  onTimeChange,
  onTogglePlay,
  onToggleSpeed,
  gameMode,
  heightClass = 'h-[430px]',
}) => {
  const blueprint = MAPS[mapId];
  const mapBanner = MAP_BANNERS[mapId];
  const [layers, setLayers] = useState<TacticalMapLayers>({
    smokes: true,
    recon: true,
    opLines: true,
    heat: true,
    paths: true,
  });
  const [hovered, setHovered] = useState<{
    x: number;
    y: number;
    title: string;
    subtitle: string;
    accent: string;
    badge?: string;
  } | null>(null);

  const heatPoints = useMemo(() => {
    if (!layers.heat) return [];
    const bucket = new Map<string, { x: number; y: number; count: number; kind: 'utility' | 'op' }>();
    const roundSrc = gameMode?.hideControls ? [activeRound] : rounds;
    for (const r of roundSrc) {
      for (const ab of r.abilities) {
        const bx = Math.round(ab.target.x / 50) * 50;
        const by = Math.round(ab.target.y / 50) * 50;
        const key = `u-${bx}-${by}`;
        const cur = bucket.get(key) ?? { x: bx, y: by, count: 0, kind: 'utility' };
        cur.count += 1;
        bucket.set(key, cur);
      }
      for (const op of r.opSightlines) {
        const bx = Math.round(op.origin.x / 50) * 50;
        const by = Math.round(op.origin.y / 50) * 50;
        const key = `o-${bx}-${by}`;
        const cur = bucket.get(key) ?? { x: bx, y: by, count: 0, kind: 'op' };
        cur.count += 1.4;
        bucket.set(key, cur);
      }
    }
    const maxCount = Math.max(1, ...[...bucket.values()].map((v) => v.count));
    return [...bucket.values()].map((v) => ({ ...v, norm: Math.min(1, v.count / maxCount) }));
  }, [rounds, activeRound, layers.heat, gameMode?.hideControls]);

  const visibleAbilities = useMemo<AbilityEvent[]>(() => {
    return activeRound.abilities.filter((ab) => {
      if (ab.timeSec > currentTime) return false;
      if (ab.kind === 'smoke' && !layers.smokes) return false;
      if ((ab.kind === 'recon' || ab.kind === 'flash' || ab.kind === 'molly') && !layers.recon) return false;
      return true;
    });
  }, [activeRound.abilities, currentTime, layers.smokes, layers.recon]);

  const visibleOpLines = useMemo<OpSightline[]>(() => {
    if (!layers.opLines) return [];
    return activeRound.opSightlines.filter((op) => op.timeSec <= currentTime);
  }, [activeRound.opSightlines, currentTime, layers.opLines]);

  const toggleLayer = (key: keyof TacticalMapLayers) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const evidenceSet = useMemo(
    () => new Set(selectedTell?.evidenceRounds ?? []),
    [selectedTell],
  );

  const showOutcomeBanner = !gameMode?.hideControls || gameMode.revealOutcome;

  return (
    <div className="overflow-hidden rounded-[4px] bg-white p-[3px] shadow-[0_18px_42px_-16px_rgba(0,18,54,0.72)]">
      {/* Illustrated Map Header Banner */}
      <div className="navy-header relative flex flex-wrap items-center justify-between gap-2 overflow-hidden px-4 py-3">
        <img
          src={mapBanner}
          alt={blueprint.name}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#131a29]/95 via-[#18233a]/82 to-[#0052b4]/55" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-9 w-14 shrink-0 overflow-hidden rounded-[2px] border border-white/30 shadow-md">
            <img src={mapBanner} alt="" className="h-full w-full object-cover" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-black uppercase tracking-wide text-white">
                {blueprint.name}
              </span>
              <span className="rounded-[2px] bg-[#f06414] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
                LIVE REPLAY
              </span>
            </div>
            <span className="font-mono text-[10px] tracking-wider text-sky-200">
              {blueprint.calloutSubtitle}
            </span>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2">
          {!gameMode?.hideControls && (
            <div className="flex items-center gap-1 rounded-[2px] bg-black/55 p-0.5 backdrop-blur-sm">
              {(
                [
                  { key: 'smokes', label: 'SMK', icon: Wind, activeCls: 'bg-violet-500 text-white' },
                  { key: 'recon', label: 'RCN', icon: Radar, activeCls: 'bg-[#0088ff] text-white' },
                  { key: 'opLines', label: 'OP', icon: Crosshair, activeCls: 'bg-[#e62e3d] text-white' },
                  { key: 'heat', label: 'HEAT', icon: Flame, activeCls: 'bg-[#f06414] text-white' },
                  { key: 'paths', label: 'PATH', icon: Route, activeCls: 'bg-emerald-500 text-white' },
                ] as Array<{
                  key: keyof TacticalMapLayers;
                  label: string;
                  icon: React.ComponentType<{ className?: string }>;
                  activeCls: string;
                }>
              ).map(({ key, label, icon: Icon, activeCls }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleLayer(key)}
                  className={`inline-flex items-center gap-1 rounded-[2px] px-2 py-1 font-mono text-[9.5px] font-bold tracking-wider transition ${
                    layers[key] ? activeCls : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-2.5 w-2.5" />
                  {label}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 rounded-[2px] bg-white px-2.5 py-1 text-[#151c28] shadow">
            <span className="font-mono text-[9.5px] font-extrabold uppercase tracking-wider text-[#0052b4]">
              {gameMode?.frozenLabel ?? `R${roundNumber}`}
            </span>
            <span className="tnums font-hud text-sm font-bold tracking-wider">
              {formatClock(currentTime)}
            </span>
          </div>
        </div>
      </div>

      {/* Main High-Contrast Tactical SVG Blueprint */}
      <div className={`relative w-full ${heightClass} map-grid select-none overflow-hidden bg-[#0a1324]`}>
        {/* Top-left Round Context Pills */}
        <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-col gap-1">
          <div className="flex items-center gap-2 rounded-[2px] border border-white/15 bg-[#0e172a]/90 px-2.5 py-1 backdrop-blur-sm">
            <span
              className={`h-2 w-2 rounded-full ${
                activeRound.side === 'attack' ? 'bg-[#ff4655]' : 'bg-[#00aeef]'
              }`}
            />
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-white">
              {activeRound.side}
            </span>
            <span className="h-3 w-px bg-white/20" />
            <span className="font-mono text-[10px] font-semibold text-sky-200">
              {activeRound.buyType.replace('_', ' ')}
            </span>
            {activeRound.hasOperator && (
              <>
                <span className="h-3 w-px bg-white/20" />
                <span className="rounded-[2px] bg-[#e62e3d] px-1.5 py-0 font-mono text-[9px] font-bold text-white">
                  OP ACTIVE
                </span>
              </>
            )}
          </div>
          {showOutcomeBanner && (
            <div className="flex items-center gap-2 rounded-[2px] border border-white/15 bg-[#0e172a]/90 px-2.5 py-1 backdrop-blur-sm">
              <span
                className={`rounded-[2px] px-1.5 py-0 font-mono text-[9.5px] font-extrabold tracking-wider ${
                  activeRound.outcome === 'WIN'
                    ? 'bg-emerald-500 text-white'
                    : 'bg-[#e62e3d] text-white'
                }`}
              >
                {activeRound.outcome}
              </span>
              <span className="font-mono text-[10px] font-semibold text-slate-200">
                EXEC {activeRound.execSite} @ {formatElapsed(activeRound.execTimeSec)}
              </span>
              {activeRound.isFake && (
                <span className="rounded-[2px] bg-[#f06414] px-1.5 py-0 font-mono text-[9px] font-extrabold text-white">
                  FAKE
                </span>
              )}
            </div>
          )}
        </div>

        {/* Selected Tell Indicator */}
        {selectedTell && !gameMode?.hideControls && (
          <div className="pointer-events-none absolute right-3 top-3 z-10 max-w-[300px] rounded-[2px] border-l-[3px] border-[#f06414] bg-[#eff4fc]/95 px-3 py-1.5 text-[#151c28] shadow-xl">
            <div className="flex items-center gap-1.5 font-mono text-[9px] font-extrabold uppercase tracking-wider text-[#f06414]">
              <Layers className="h-3 w-3" />
              LOCKED TELL FOCUS
            </div>
            <div className="mt-0.5 text-[11.5px] font-extrabold leading-tight text-[#151c28]">
              {selectedTell.title}
            </div>
          </div>
        )}

        {/* Map Legend */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden items-center gap-3 rounded-[2px] border border-white/15 bg-[#0e172a]/88 px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-wider text-slate-200 sm:flex">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-violet-400" /> Smoke
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#00aeef]" /> Recon
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-300" /> Flash
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-[2.5px] w-3 bg-[#ff4655]" /> Op Line
          </span>
        </div>

        <div className="pointer-events-none absolute bottom-3 right-3 z-10 font-mono text-[9px] font-semibold tracking-widest text-sky-300/60">
          {blueprint.id.toUpperCase()} · 1000×1000 · 5HZ AIM
        </div>

        {/* Hover Tooltip */}
        {hovered && (
          <div
            className="pointer-events-none absolute z-20 min-w-[170px] rounded-[3px] border border-white/40 bg-[#eff4fc] px-3 py-2 text-[#151c28] shadow-2xl"
            style={{
              left: `${Math.min(70, Math.max(4, hovered.x / 10 + 2))}%`,
              top: `${Math.min(76, Math.max(4, hovered.y / 10 - 6))}%`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-xs font-extrabold">{hovered.title}</span>
              {hovered.badge && (
                <span
                  className="rounded-[2px] px-1.5 py-0 font-mono text-[8.5px] font-extrabold uppercase text-white"
                  style={{ backgroundColor: hovered.accent }}
                >
                  {hovered.badge}
                </span>
              )}
            </div>
            <div className="mt-0.5 font-mono text-[10px] font-medium text-[#475569]">
              {hovered.subtitle}
            </div>
          </div>
        )}

        <svg
          viewBox="0 0 1000 1000"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid meet"
          onMouseLeave={() => setHovered(null)}
        >
          <defs>
            <radialGradient id="heat-util" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#0592ff" stopOpacity="0.48" />
              <stop offset="55%" stopColor="#006ce0" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#006ce0" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="heat-op" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ff4655" stopOpacity="0.52" />
              <stop offset="55%" stopColor="#ff4655" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#ff4655" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="smoke-dome" cx="42%" cy="38%" r="60%">
              <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.7" />
              <stop offset="65%" stopColor="#7c3aed" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#3b0764" stopOpacity="0.2" />
            </radialGradient>
            <radialGradient id="recon-pulse" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.5" />
              <stop offset="70%" stopColor="#00aeef" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#00aeef" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="molly-pool" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fb923c" stopOpacity="0.65" />
              <stop offset="70%" stopColor="#f06414" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#f06414" stopOpacity="0" />
            </radialGradient>
            <pattern id="wall-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="12" stroke="rgba(148,163,184,0.1)" strokeWidth="2" />
            </pattern>
            <filter id="glow-red" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="glow-sky" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="5" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect x="24" y="24" width="952" height="952" fill="none" stroke="rgba(125,211,252,0.14)" strokeWidth="1" />
          {[
            'M24 58 L24 24 L58 24',
            'M942 24 L976 24 L976 58',
            'M24 942 L24 976 L58 976',
            'M942 976 L976 976 L976 942',
          ].map((d) => (
            <path key={d} d={d} fill="none" stroke="#00aeef" strokeWidth="2.5" opacity="0.7" />
          ))}

          {/* Lanes */}
          <g>
            {blueprint.lanes.map((lane, i) => (
              <line
                key={`outer-${i}`}
                x1={lane.x1}
                y1={lane.y1}
                x2={lane.x2}
                y2={lane.y2}
                stroke="rgba(125,211,252,0.28)"
                strokeWidth={lane.width + 6}
                strokeLinecap="round"
              />
            ))}
            {blueprint.lanes.map((lane, i) => (
              <line
                key={`inner-${i}`}
                x1={lane.x1}
                y1={lane.y1}
                x2={lane.x2}
                y2={lane.y2}
                stroke="#182742"
                strokeWidth={lane.width}
                strokeLinecap="round"
              />
            ))}
          </g>

          {/* Bind Teleporters */}
          {mapId === 'bind' && (
            <g opacity="0.9">
              <path d="M 620 465 Q 500 320 265 440" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="9 8" />
              <path d="M 270 595 Q 500 715 745 550" fill="none" stroke="#c084fc" strokeWidth="3" strokeDasharray="9 8" />
              <g>
                <rect x="442" y="370" width="116" height="24" rx="3" fill="#0e172a" stroke="#38bdf8" strokeWidth="1.5" />
                <text x="500" y="387" textAnchor="middle" fill="#bae6fd" fontSize="13" fontFamily="JetBrains Mono" fontWeight="700">
                  TP A→B
                </text>
              </g>
              <g>
                <rect x="442" y="654" width="116" height="24" rx="3" fill="#0e172a" stroke="#c084fc" strokeWidth="1.5" />
                <text x="500" y="671" textAnchor="middle" fill="#f3e8ff" fontSize="13" fontFamily="JetBrains Mono" fontWeight="700">
                  TP B→A
                </text>
              </g>
            </g>
          )}

          {/* Sites */}
          {blueprint.sites.map((site) => {
            const isExec = showOutcomeBanner && activeRound.execSite === site.id;
            return (
              <g key={site.id}>
                <rect
                  x={site.x}
                  y={site.y}
                  width={site.w}
                  height={site.h}
                  rx="6"
                  fill={isExec ? 'rgba(255,70,85,0.2)' : 'rgba(5,146,255,0.12)'}
                  stroke={isExec ? '#ff4655' : '#38bdf8'}
                  strokeWidth={isExec ? '3' : '1.8'}
                  strokeDasharray={isExec ? 'none' : '8 6'}
                />
                <text
                  x={site.x + site.w / 2}
                  y={site.y + site.h / 2 + 12}
                  textAnchor="middle"
                  fill={isExec ? 'rgba(255,110,122,0.58)' : 'rgba(125,211,252,0.4)'}
                  fontSize="58"
                  fontFamily="Chakra Petch"
                  fontWeight="700"
                >
                  {site.id}
                </text>
                <text
                  x={site.x + 12}
                  y={site.y + 20}
                  fill={isExec ? '#ffa3ab' : '#bae6fd'}
                  fontSize="12"
                  fontFamily="JetBrains Mono"
                  fontWeight="700"
                  letterSpacing="1.5"
                >
                  SITE {site.id}
                </text>
              </g>
            );
          })}

          {/* Walls */}
          {blueprint.walls.map((w, idx) => (
            <g key={idx}>
              <rect x={w.x} y={w.y} width={w.w} height={w.h} rx="3" fill="#0d1729" stroke="rgba(148,163,184,0.28)" strokeWidth="1.5" />
              <rect x={w.x} y={w.y} width={w.w} height={w.h} rx="3" fill="url(#wall-hatch)" />
            </g>
          ))}

          {/* Spawns */}
          <g opacity="0.85">
            <circle cx={blueprint.spawnDef.x} cy={blueprint.spawnDef.y} r="14" fill="rgba(0,174,239,0.2)" stroke="#38bdf8" strokeWidth="2" />
            <circle cx={blueprint.spawnAtk.x} cy={blueprint.spawnAtk.y} r="14" fill="rgba(255,70,85,0.2)" stroke="#ff4655" strokeWidth="2" />
          </g>

          {/* Heat Layer */}
          {layers.heat && (
            <g opacity="0.85">
              {heatPoints.map((hp, i) => (
                <circle
                  key={`heat-${i}`}
                  cx={hp.x}
                  cy={hp.y}
                  r={48 + hp.norm * 58}
                  fill={hp.kind === 'op' ? 'url(#heat-op)' : 'url(#heat-util)'}
                  opacity={0.35 + hp.norm * 0.6}
                />
              ))}
            </g>
          )}

          {/* Callouts */}
          <g pointerEvents="none">
            {blueprint.labels.map((lbl, idx) => (
              <text
                key={idx}
                x={lbl.x}
                y={lbl.y}
                textAnchor="middle"
                fill={lbl.subtle ? 'rgba(186,230,253,0.52)' : 'rgba(241,245,249,0.85)'}
                fontSize={lbl.subtle ? '12' : '14'}
                fontFamily="Chakra Petch"
                fontWeight="700"
                letterSpacing="1.6"
              >
                {lbl.text}
              </text>
            ))}
          </g>

          {/* Focus Rings */}
          {selectedTell && !gameMode?.hideControls && (
            <g pointerEvents="none">
              {selectedTell.focusZones.map((fz, i) => (
                <g key={`fz-${i}`}>
                  <circle cx={fz.x} cy={fz.y} r="48" fill="none" stroke="#f06414" strokeWidth="2.5" opacity="0.85" className="animate-radar" />
                  <circle cx={fz.x} cy={fz.y} r="38" fill="none" stroke="#ff944d" strokeWidth="1.8" strokeDasharray="6 4" opacity="0.9" />
                </g>
              ))}
            </g>
          )}

          {/* Player Paths */}
          {layers.paths && (
            <g>
              {activeRound.paths.map((p) => {
                const style = ROLE_COLORS[p.role];
                const fullPts = p.points.map((pt) => `${pt.x},${pt.y}`).join(' ');
                const pos = interpolatePos(p, currentTime);
                return (
                  <g key={p.playerName}>
                    <polyline points={fullPts} fill="none" stroke={style.fill} strokeWidth="2.5" strokeDasharray="6 6" opacity="0.4" />
                    {pos && (
                      <g
                        transform={`translate(${pos.x}, ${pos.y})`}
                        style={{ cursor: 'pointer' }}
                        onMouseEnter={() =>
                          setHovered({
                            x: pos.x,
                            y: pos.y,
                            title: p.playerName,
                            subtitle: `${p.role} · @ ${formatElapsed(currentTime)}`,
                            accent: style.fill,
                          })
                        }
                      >
                        <circle r="18" fill="#0e172a" stroke={style.fill} strokeWidth="3" />
                        <text y="5" textAnchor="middle" fill="#ffffff" fontSize="13" fontFamily="Chakra Petch" fontWeight="700">
                          {style.code}
                        </text>
                        <text y="32" textAnchor="middle" fill="#f8fafc" fontSize="11" fontFamily="JetBrains Mono" fontWeight="700">
                          {p.playerName.toUpperCase()}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* Abilities */}
          <g>
            {visibleAbilities.map((ab) => {
              const age = currentTime - ab.timeSec;
              const isSmoke = ab.kind === 'smoke';
              const isRecon = ab.kind === 'recon';
              const isFlash = ab.kind === 'flash';
              const isMolly = ab.kind === 'molly';
              const accent = isSmoke ? '#c084fc' : isRecon ? '#38bdf8' : isFlash ? '#fde047' : '#fb923c';
              return (
                <g
                  key={ab.id}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() =>
                    setHovered({
                      x: ab.target.x,
                      y: ab.target.y,
                      title: ab.abilityName,
                      subtitle: `${ab.playerName} (${ab.agent}) · ${ab.zone} @ ${formatElapsed(ab.timeSec)} · ${ab.yawDeg}°`,
                      accent,
                      badge: ab.isFakeUtility ? 'FAKE TELL' : ab.kind.toUpperCase(),
                    })
                  }
                >
                  <line x1={ab.origin.x} y1={ab.origin.y} x2={ab.target.x} y2={ab.target.y} stroke={accent} strokeWidth="1.8" strokeDasharray="4 4" opacity={age < 12 ? 0.8 : 0.35} />
                  <circle cx={ab.origin.x} cy={ab.origin.y} r="4.5" fill={accent} opacity="0.75" />
                  {isSmoke && (
                    <circle cx={ab.target.x} cy={ab.target.y} r={Math.min(44, 18 + age * 2.5)} fill="url(#smoke-dome)" stroke="#d8b4fe" strokeWidth="2" strokeDasharray={ab.isFakeUtility ? '5 4' : 'none'} opacity={age < 26 ? 0.94 : 0.5} />
                  )}
                  {isRecon && (
                    <g filter="url(#glow-sky)">
                      <circle cx={ab.target.x} cy={ab.target.y} r="42" fill="url(#recon-pulse)" />
                      <circle cx={ab.target.x} cy={ab.target.y} r="32" fill="none" stroke="#38bdf8" strokeWidth="2" className="animate-radar" />
                      <polygon points={`${ab.target.x},${ab.target.y - 8} ${ab.target.x + 8},${ab.target.y + 6} ${ab.target.x - 8},${ab.target.y + 6}`} fill="#38bdf8" />
                    </g>
                  )}
                  {isFlash && (
                    <g>
                      <circle cx={ab.target.x} cy={ab.target.y} r="22" fill="rgba(253,224,71,0.22)" stroke="#fde047" strokeWidth="2" />
                      <line x1={ab.target.x - 14} y1={ab.target.y} x2={ab.target.x + 14} y2={ab.target.y} stroke="#fef08a" strokeWidth="2.8" />
                      <line x1={ab.target.x} y1={ab.target.y - 14} x2={ab.target.x} y2={ab.target.y + 14} stroke="#fef08a" strokeWidth="2.8" />
                    </g>
                  )}
                  {isMolly && (
                    <circle cx={ab.target.x} cy={ab.target.y} r="32" fill="url(#molly-pool)" stroke="#fb923c" strokeWidth="2" strokeDasharray="3 3" />
                  )}
                </g>
              );
            })}
          </g>

          {/* Operator Lasers */}
          <g filter="url(#glow-red)">
            {visibleOpLines.map((op) => (
              <g
                key={op.id}
                style={{ cursor: 'pointer' }}
                onMouseEnter={() =>
                  setHovered({
                    x: (op.origin.x + op.aimEnd.x) / 2,
                    y: (op.origin.y + op.aimEnd.y) / 2,
                    title: `OP · ${op.angleName}`,
                    subtitle: `${op.playerName} @ ${formatElapsed(op.timeSec)} · ${op.firstKill ? 'FIRST KILL' : op.wonDuel ? 'WON DUEL' : 'ZONE HELD'}`,
                    accent: '#e62e3d',
                    badge: op.firstKill ? 'FK' : 'OP',
                  })
                }
              >
                <line x1={op.origin.x} y1={op.origin.y} x2={op.aimEnd.x} y2={op.aimEnd.y} stroke="#ff4655" strokeWidth="4" strokeLinecap="round" className="animate-laser" />
                <circle cx={op.origin.x} cy={op.origin.y} r="9" fill="#0e172a" stroke="#ff4655" strokeWidth="2.5" />
                <circle cx={op.aimEnd.x} cy={op.aimEnd.y} r="10" fill="none" stroke="#ff4655" strokeWidth="2" />
                <line x1={op.aimEnd.x - 16} y1={op.aimEnd.y} x2={op.aimEnd.x + 16} y2={op.aimEnd.y} stroke="#ff4655" strokeWidth="1.8" />
                <line x1={op.aimEnd.x} y1={op.aimEnd.y - 16} x2={op.aimEnd.x} y2={op.aimEnd.y + 16} stroke="#ff4655" strokeWidth="1.8" />
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* Navy Playback Controls & 24-Round Strip */}
      {!gameMode?.hideControls && (
        <div className="navy-header px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSelectRound?.(Math.max(1, roundNumber - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-[2px] bg-white/10 text-white transition hover:bg-white/20"
                aria-label="Previous round"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                className="flex h-8 items-center gap-1.5 rounded-[3px] bg-[#f06414] px-4 text-xs font-extrabold uppercase tracking-wider text-white shadow transition hover:bg-[#ff7a1a]"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? 'Pause' : 'Replay'}
              </button>
              <button
                type="button"
                onClick={() => onSelectRound?.(Math.min(rounds.length, roundNumber + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-[2px] bg-white/10 text-white transition hover:bg-white/20"
                aria-label="Next round"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onTimeChange?.(0)}
                className="flex h-8 w-8 items-center justify-center rounded-[2px] bg-white/10 text-slate-200 transition hover:bg-white/20"
                aria-label="Reset clock"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onToggleSpeed}
                className="tnums h-8 rounded-[2px] bg-white px-2.5 font-mono text-[11px] font-extrabold text-[#151c28] transition hover:bg-sky-100"
              >
                {speed}×
              </button>
            </div>

            <div className="relative flex min-w-[200px] flex-1 items-center gap-2">
              <span className="tnums w-9 font-mono text-[10.5px] font-bold text-white">
                {formatElapsed(currentTime)}
              </span>
              <div className="relative flex flex-1 items-center">
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={0.5}
                  value={currentTime}
                  onChange={(e) => onTimeChange?.(Number(e.target.value))}
                  aria-label="Round timeline scrubber"
                  className="h-2 w-full cursor-pointer appearance-none rounded-[2px] bg-white/20 accent-[#f06414]"
                />
                <div
                  className="pointer-events-none absolute top-1/2 h-4 w-[3px] -translate-y-1/2 bg-[#05a8ff]"
                  style={{ left: `${Math.min(100, (activeRound.execTimeSec / 90) * 100)}%` }}
                  title={`Site exec at ${formatElapsed(activeRound.execTimeSec)}`}
                />
              </div>
              <span className="tnums w-9 text-right font-mono text-[10.5px] text-slate-300">1:30</span>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-white/10 pt-2 text-[11.5px] text-slate-200">
            <span className="truncate font-medium">{activeRound.summary}</span>
            <span className="tnums shrink-0 font-mono text-[10px] font-bold text-sky-300">
              {BUY_SHORT[activeRound.buyType]} · {activeRound.abilities.length} UTIL ·{' '}
              {activeRound.opSightlines.length} OP
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-12 gap-1 sm:grid-cols-24">
            {rounds.map((r) => {
              const isSelected = r.roundNumber === roundNumber;
              const isEvidence = evidenceSet.has(r.roundNumber);
              return (
                <button
                  key={r.roundNumber}
                  type="button"
                  onClick={() => onSelectRound?.(r.roundNumber)}
                  title={`R${r.roundNumber} · ${r.side.toUpperCase()} · ${r.buyType} · ${r.outcome}${r.isFake ? ' (FAKE)' : ''}${r.hasOperator ? ' (OP)' : ''}`}
                  className={`tnums relative flex h-7 flex-col items-center justify-center rounded-[2px] font-mono text-[10px] font-extrabold transition ${
                    isSelected
                      ? 'bg-[#f06414] text-white shadow-[0_0_12px_rgba(240,100,20,0.65)] ring-2 ring-white'
                      : isEvidence
                        ? 'bg-[#0077ff] text-white hover:bg-[#0592ff]'
                        : r.outcome === 'WIN'
                          ? 'bg-emerald-500/25 text-emerald-200 hover:bg-emerald-500/45'
                          : 'bg-rose-500/25 text-rose-200 hover:bg-rose-500/45'
                  }`}
                >
                  {r.roundNumber}
                  {r.hasOperator && (
                    <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-[#ff4655] ring-1 ring-white/80" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
