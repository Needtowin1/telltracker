import {
  Activity,
  BarChart3,
  ChevronDown,
  Crosshair,
  Database,
  Download,
  Gamepad2,
  KeyRound,
  Radar,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { AiKeyModal } from './components/AiKeyModal.tsx';
import { BenchmarkAndData } from './components/BenchmarkAndData.tsx';
import { OpWarnPanel } from './components/OpWarnPanel.tsx';
import { PlayerAvatar, RoleBadge, SkewBar } from './components/RoleBadge.tsx';
import { SpotTheBluff } from './components/SpotTheBluff.tsx';
import { TacticalMap } from './components/TacticalMap.tsx';
import { TellCard } from './components/TellCard.tsx';
import { AiConfig, loadAiConfig, saveAiConfig } from './core/aiBrief.ts';
import { HERO_BANNER_SRC, MAP_BANNERS, TEAM_VISUALS } from './core/assets.ts';
import { analyzeSeries } from './core/engine.ts';
import { buildScoutingPackMarkdown, downloadTextFile } from './core/exportReport.ts';
import { MAP_LIST } from './core/maps.ts';
import { TEAM_LIST, TEAMS, getSeries } from './core/seriesData.ts';
import { MapId, MatchSeries, ScoutingTell, Side, TeamId } from './core/types.ts';

type TabId = 'scouting' | 'opwarn' | 'game' | 'data';

const TABS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'scouting', label: 'Scouting Stats', icon: Radar },
  { id: 'opwarn', label: 'OpWarn', icon: Crosshair },
  { id: 'game', label: 'Spot the Bluff', icon: Gamepad2 },
  { id: 'data', label: 'Benchmarks', icon: BarChart3 },
];

interface SelectOption<T extends string> {
  value: T;
  label: string;
}

function CustomFilterSelect<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: T;
  options: Array<SelectOption<T>>;
  onChange: (next: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value) ?? options[0];

  return (
    <div className="relative">
      <div className="mb-1.5 text-[11px] font-black uppercase tracking-wider text-white">
        {label}
      </div>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 140)}
        className="filter-box flex w-full cursor-pointer items-center justify-between px-3.5 py-3 text-left text-xs font-black uppercase tracking-wide text-[#151c28] transition hover:bg-sky-50"
      >
        <span className="truncate">{current.label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#151c28] transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 overflow-hidden rounded-[3px] border border-slate-200 bg-white py-1 shadow-xl"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-xs font-extrabold uppercase tracking-wide transition ${
                    active
                      ? 'bg-[#006ce0] text-white'
                      : 'text-[#151c28] hover:bg-[#eff4fc]'
                  }`}
                >
                  {opt.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function App() {
  const [teamId, setTeamId] = useState<TeamId>('nova');
  const [mapId, setMapId] = useState<MapId>('ascent');
  const [importedSeries, setImportedSeries] = useState<MatchSeries | null>(null);
  const [tab, setTab] = useState<TabId>('scouting');
  const [sideFilter, setSideFilter] = useState<'ALL' | Side>('ALL');
  const [boardView, setBoardView] = useState<'board' | 'roster'>('board');
  const [roundNumber, setRoundNumber] = useState<number>(3);
  const [currentTime, setCurrentTime] = useState<number>(28);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [selectedTellId, setSelectedTellId] = useState<string | null>(null);
  const [aiConfig, setAiConfig] = useState<AiConfig | null>(() => loadAiConfig());
  const [aiModalOpen, setAiModalOpen] = useState(false);

  const activeSeries = useMemo<MatchSeries>(
    () => importedSeries ?? getSeries(teamId, mapId),
    [importedSeries, teamId, mapId],
  );

  const analysis = useMemo(() => analyzeSeries(activeSeries), [activeSeries]);

  const filteredTells = useMemo(() => {
    if (sideFilter === 'ALL') return analysis.tells;
    return analysis.tells.filter((t) => t.side === sideFilter);
  }, [analysis.tells, sideFilter]);

  const selectedTell = useMemo<ScoutingTell | null>(
    () => analysis.tells.find((t) => t.id === selectedTellId) ?? analysis.tells[0] ?? null,
    [analysis.tells, selectedTellId],
  );

  const activeRound = useMemo(
    () =>
      activeSeries.rounds.find((r) => r.roundNumber === roundNumber) ?? activeSeries.rounds[0],
    [activeSeries.rounds, roundNumber],
  );

  const activeTeam = TEAMS[activeSeries.teamId];
  const teamVisual = TEAM_VISUALS[activeSeries.teamId];

  // Build Overwatch-style roster impact profile rows for the active team
  const rosterRows = useMemo(() => {
    return activeTeam.roster.map((member, i) => {
      const isOp = member.name === analysis.opProfile.operatorPlayer;
      const basePick = isOp
        ? Math.max(48, analysis.opProfile.opPickRatePct + 32)
        : Math.max(24, 82 - i * 11 + (activeTeam.id === 'lotus' ? 6 : 0));
      const baseWin = isOp
        ? Math.min(92, Math.max(44, analysis.opProfile.duelWinRatePct))
        : Math.min(89, Math.max(42, analysis.attackWinRatePct + (i % 2 === 0 ? 14 : 6)));
      const signatureStat = isOp
        ? `${analysis.opProfile.firstKillRatePct}% FK · ${analysis.opProfile.avgPeekTimeSec}s PEEK`
        : member.role === 'Controller'
          ? `${analysis.fakeRatePct}% FAKE UTIL`
          : member.role === 'Initiator'
            ? `${analysis.avgExecTimeSec}s AVG EXEC`
            : `${analysis.economy.fullBuyWinRatePct}% FULL WR`;
      return {
        ...member,
        pickPct: Math.min(98, basePick),
        winPct: Math.min(98, baseWin),
        signatureStat,
      };
    });
  }, [activeTeam, analysis]);

  useEffect(() => {
    const firstTellRound = analysis.tells[0]?.evidenceRounds[0] ?? activeSeries.rounds[0]?.roundNumber ?? 1;
    setRoundNumber(firstTellRound);
    setSelectedTellId(analysis.tells[0]?.id ?? null);
    setCurrentTime(28);
    setPlaying(false);
  }, [activeSeries.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setCurrentTime((t) => {
        const next = t + 0.6 * speed;
        if (next >= 90) {
          setPlaying(false);
          return 90;
        }
        return next;
      });
    }, 60);
    return () => window.clearInterval(id);
  }, [playing, speed]);

  const handleJumpRound = (rn: number, tell?: ScoutingTell) => {
    setRoundNumber(rn);
    if (tell) setSelectedTellId(tell.id);
    setCurrentTime(0);
    setPlaying(true);
    if (tab !== 'scouting') setTab('scouting');
  };

  const handleJumpToAngleRound = (angleName: string) => {
    const match = activeSeries.rounds.find((r) =>
      r.opSightlines.some((op) => op.angleName === angleName),
    );
    if (match) {
      handleJumpRound(match.roundNumber);
      setCurrentTime(match.opSightlines[0]?.timeSec ?? 12);
      setPlaying(false);
    }
  };

  const handleSaveAiConfig = (cfg: AiConfig | null) => {
    setAiConfig(cfg);
    saveAiConfig(cfg);
  };

  const getPlayerForTell = (tell: ScoutingTell): string => {
    if (tell.category === 'OP_HABIT') return activeTeam.roster[0].name;
    if (tell.category === 'FAKE_EXEC') return activeTeam.roster[1].name;
    if (tell.category === 'UTILITY_TIMING') return activeTeam.roster[2].name;
    if (tell.category === 'LURK_WINDOW') return activeTeam.roster[3].name;
    return activeTeam.roster[4].name;
  };

  return (
    <div className="min-h-screen">
      {/* === Full-Bleed Illustrated Hero Banner + Floating Frosted Navbar === */}
      <section className="relative overflow-hidden bg-[#0e1a30]">
        <img
          src={HERO_BANNER_SRC}
          alt="TellTracker tactical arena banner"
          className="h-[245px] w-full object-cover object-center sm:h-[265px]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0c1628]/55 via-[#0c1628]/52 to-[#0b162a]/85" />

        {/* Floating Frosted Navbar Pill (Blizzard / Overwatch style — responsive across all widths) */}
        <header className="absolute left-0 right-0 top-3 z-40 px-3 sm:px-6">
          <div className="nav-pill mx-auto flex max-w-[1260px] flex-wrap items-center justify-between gap-2 overflow-hidden rounded-[6px] pr-2 lg:flex-nowrap">
            {/* Left White Brand Cap */}
            <div className="flex shrink-0 items-center gap-2.5 bg-white px-4 py-2.5 shadow-sm">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#006ce0] text-white shadow">
                <Radar className="h-4 w-4" strokeWidth={2.5} />
              </div>
              <span className="whitespace-nowrap font-display text-sm font-black uppercase tracking-tight text-[#0052b4]">
                Tell<span className="text-[#f06414]">Tracker</span>
              </span>
            </div>

            {/* Center Nav Tabs */}
            <nav
              className="order-3 flex w-full items-center gap-1 overflow-x-auto border-t border-slate-200/70 px-2 py-1.5 lg:order-2 lg:w-auto lg:border-t-0 lg:px-1 lg:py-0"
              aria-label="Primary views"
            >
              {TABS.map(({ id, label }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`whitespace-nowrap rounded-[4px] px-3 py-1.5 text-xs font-extrabold tracking-wide transition ${
                      active
                        ? 'bg-[#1b2333] text-white shadow'
                        : 'text-[#151c28] hover:bg-white/75'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>

            {/* Right Controls + Orange CTA */}
            <div className="order-2 flex shrink-0 items-center gap-1.5 py-1.5 lg:order-3">
              <button
                type="button"
                onClick={() => setTab('data')}
                className={`hidden items-center gap-1 whitespace-nowrap rounded-[4px] px-2.5 py-1.5 text-[10.5px] font-extrabold uppercase xl:inline-flex ${
                  activeSeries.origin === 'LIVE_GRID_JSONL'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#1b2333]/12 text-[#151c28] hover:bg-white'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {activeSeries.origin === 'LIVE_GRID_JSONL' ? 'LIVE GRID' : 'SYNTHETIC'}
              </button>

              <button
                type="button"
                onClick={() => setAiModalOpen(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[4px] bg-white/85 px-2.5 py-1.5 text-[11px] font-extrabold text-[#151c28] transition hover:bg-white"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#006ce0]" />
                <span>{aiConfig ? aiConfig.provider.toUpperCase() : 'AI Key'}</span>
              </button>

              <button
                type="button"
                onClick={() => setTab('data')}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[4px] bg-[#f06414] px-3.5 py-2 text-xs font-black uppercase tracking-wide text-white shadow-md transition hover:bg-[#ff7a1a]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload GRID</span>
              </button>
            </div>
          </div>
        </header>

        {/* Centered Hero Headline Lockup */}
        <div className="absolute inset-0 flex flex-col items-center justify-center px-4 pt-20 text-center lg:pt-12">
          <div className="mb-2 flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-[2px] bg-[#006ce0]/90 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-white shadow">
              Cloud9 × JetBrains · Sky&apos;s The Limit 2026
            </span>
            <span className="rounded-[2px] bg-emerald-600/95 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-white shadow">
              Pre-Match Prep · VCT Compliant
            </span>
          </div>
          <h1 className="font-display text-3xl font-black uppercase tracking-tight text-white drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)] sm:text-5xl">
            Scouting Statistics
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs font-semibold leading-snug text-white/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)] sm:text-sm">
            Pre-match &amp; post-match VALORANT scouting briefs powered by GRID telemetry — offline prep only, zero live game hooks or mid-round comms.
          </p>
        </div>
      </section>

      {/* Signature Angled Cyan/Cobalt HUD Divider */}
      <div className="relative h-2 w-full bg-[#003b82]">
        <svg viewBox="0 0 1440 16" preserveAspectRatio="none" className="absolute -top-3 left-0 h-4 w-full">
          <polyline
            points="0,12 180,12 204,2 1440,2"
            fill="none"
            stroke="#05a8ff"
            strokeWidth="3"
          />
          <polygon points="0,16 0,12 180,12 204,2 1440,2 1440,16" fill="#035bc2" />
        </svg>
      </div>

      {/* === Cobalt Royal Blue Main Workspace === */}
      <main className="mx-auto max-w-[1260px] space-y-5 px-4 pb-10 pt-5 sm:px-6">
        {/* Decluttered 4-Control Filter Strip (Map selection lives on the illustrated cards below!) */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <CustomFilterSelect
            id="flt-team"
            label="Team"
            value={teamId}
            options={TEAM_LIST.map((t) => ({ value: t.id, label: `${t.name} (${t.shortTag})` }))}
            onChange={(val) => {
              setImportedSeries(null);
              setTeamId(val);
            }}
          />

          <CustomFilterSelect
            id="flt-side"
            label="Side Filter"
            value={sideFilter}
            options={[
              { value: 'ALL', label: 'All Sides' },
              { value: 'attack', label: 'Attack Only' },
              { value: 'defense', label: 'Defense Only' },
            ]}
            onChange={(val) => setSideFilter(val)}
          />

          <div>
            <div className="mb-1.5 text-[11px] font-black uppercase tracking-wider text-white">
              Pre-Match Pack
            </div>
            <button
              type="button"
              onClick={() => {
                const md = buildScoutingPackMarkdown(analysis);
                downloadTextFile(
                  `telltracker-${activeSeries.teamId}-${activeSeries.mapId}-pack.md`,
                  md,
                );
              }}
              className="filter-box flex w-full cursor-pointer items-center justify-between px-3.5 py-3 text-left text-xs font-black uppercase tracking-wide text-[#151c28] transition hover:bg-sky-50"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Download className="h-3.5 w-3.5 text-[#006ce0]" />
                Export Huddle Brief
              </span>
              <span className="rounded-[2px] bg-[#f06414] px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                .MD
              </span>
            </button>
          </div>

          <div>
            <div className="mb-1.5 text-[11px] font-black uppercase tracking-wider text-white">
              Computed Matchup
            </div>
            <div className="navy-header flex items-center justify-between rounded-[3px] px-3.5 py-3 text-xs font-black uppercase text-white">
              <span className="tnums">
                {activeTeam.shortTag} {activeSeries.finalScore[0]}–{activeSeries.finalScore[1]} C9
              </span>
              <span className="tnums font-mono text-[10px] text-emerald-400">
                {activeSeries.rounds.reduce((s, r) => s + r.abilities.length, 0)} UTIL · {analysis.computeLatencyMs}ms
              </span>
            </div>
          </div>
        </section>

        {/* Visual Map Card Selector Strip (Artistic banners!) */}
        <section className="grid grid-cols-3 gap-3">
          {MAP_LIST.map((m) => {
            const active = !importedSeries && mapId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setImportedSeries(null);
                  setMapId(m.id);
                }}
                className={`group relative h-20 overflow-hidden rounded-[4px] text-left transition ${
                  active
                    ? 'ring-[3px] ring-[#f06414] shadow-[0_12px_28px_-10px_rgba(240,100,20,0.65)]'
                    : 'opacity-85 ring-1 ring-white/30 hover:opacity-100 hover:ring-2 hover:ring-white'
                }`}
              >
                <img
                  src={MAP_BANNERS[m.id]}
                  alt={m.name}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <div
                  className={`absolute inset-0 bg-gradient-to-r ${
                    active
                      ? 'from-[#131a29]/85 via-[#131a29]/35 to-transparent'
                      : 'from-[#0c1628]/80 via-[#0c1628]/45 to-transparent'
                  }`}
                />
                <div className="absolute inset-0 flex items-center justify-between px-4">
                  <div>
                    <div className="font-display text-lg font-black uppercase tracking-wide text-white drop-shadow">
                      {m.name}
                    </div>
                    <div className="hidden text-[10px] font-bold uppercase tracking-wider text-sky-200 sm:block">
                      {m.id === 'haven' ? '3-Site Rotation' : m.id === 'bind' ? 'Teleporter Link' : 'Mid Control'}
                    </div>
                  </div>
                  {active && (
                    <span className="rounded-[2px] bg-[#f06414] px-2 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-white shadow">
                      ACTIVE
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </section>

        {/* === TAB 1: TACTICAL SCOUTING === */}
        {tab === 'scouting' && (
          <div className="space-y-5">
            {/* Detached 4-Card High-Contrast Ice KPI Strip */}
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                {
                  label: 'TOP TELL CONFIDENCE',
                  value: `${analysis.topTellConfidencePct}%`,
                  sub: analysis.tells[0]
                    ? `Wilson ≥${analysis.tells[0].wilsonLowerPct}% · ${analysis.tells[0].hits}/${analysis.tells[0].trials}`
                    : 'No tells',
                  pct: analysis.topTellConfidencePct,
                  color: 'blue' as const,
                },
                {
                  label: 'AVG EXEC SPEED',
                  value: `${analysis.avgExecTimeSec}s`,
                  sub: `Fake rate ${analysis.fakeRatePct}% · ${analysis.attackWinRatePct}% ATK WR`,
                  pct: Math.min(100, Math.round((analysis.avgExecTimeSec / 80) * 100)),
                  color: 'orange' as const,
                },
                {
                  label: 'OP THREAT INDEX',
                  value: `${analysis.opProfile.opThreatIndex}`,
                  sub: `${analysis.opProfile.opRoundsCount} Op rnds · ${analysis.opProfile.firstKillRatePct}% FK`,
                  pct: analysis.opProfile.opThreatIndex,
                  color: 'red' as const,
                },
                {
                  label: 'PISTOL-LOSS FORCE',
                  value:
                    analysis.economy.pistolLossForceTrials === 0
                      ? 'N/A'
                      : `${analysis.economy.pistolLossForceRatePct}%`,
                  sub:
                    analysis.economy.pistolLossForceTrials === 0
                      ? `Won both pistols · ${analysis.economy.fullBuyWinRatePct}% Full WR`
                      : `${analysis.economy.pistolLossForceHits}/${analysis.economy.pistolLossForceTrials} R2/R14 · ${analysis.economy.fullBuyWinRatePct}% Full WR`,
                  pct: analysis.economy.pistolLossForceTrials === 0 ? 15 : analysis.economy.pistolLossForceRatePct,
                  color: 'orange' as const,
                },
              ].map((k, idx) => (
                <div
                  key={k.label}
                  className={`rounded-[3px] p-4 ${idx % 2 === 0 ? 'ice-card' : 'ice-card-alt'}`}
                >
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#4b5b73]">
                    {k.label}
                  </div>
                  <div className="tnums mt-1 font-display text-3xl font-black text-[#151c28]">
                    {k.value}
                  </div>
                  <div className="mt-2">
                    <SkewBar valuePct={k.pct} color={k.color} height={11} />
                  </div>
                  <div className="tnums mt-1.5 truncate text-[10.5px] font-bold text-[#4b5b73]">
                    {k.sub}
                  </div>
                </div>
              ))}
            </section>

            {/* Focused Sub-View Switcher (keeps Scouting Stats uncluttered!) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-[4px] bg-[#131a29]/80 p-1 shadow">
                <button
                  type="button"
                  onClick={() => setBoardView('board')}
                  className={`rounded-[3px] px-4 py-1.5 text-xs font-black uppercase tracking-wider transition ${
                    boardView === 'board'
                      ? 'bg-[#f06414] text-white shadow'
                      : 'text-sky-100 hover:bg-white/10'
                  }`}
                >
                  Tactical Board &amp; Tells
                </button>
                <button
                  type="button"
                  onClick={() => setBoardView('roster')}
                  className={`rounded-[3px] px-4 py-1.5 text-xs font-black uppercase tracking-wider transition ${
                    boardView === 'roster'
                      ? 'bg-[#006ce0] text-white shadow'
                      : 'text-sky-100 hover:bg-white/10'
                  }`}
                >
                  {activeTeam.shortTag} Roster Rates ({rosterRows.length})
                </button>
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-sky-100/90">
                Offline Prep · Data-driven map schema (1 JSON entry per map)
              </span>
            </div>

            {boardView === 'board' ? (
              <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <TacticalMap
                    mapId={activeSeries.mapId}
                    rounds={activeSeries.rounds}
                    activeRound={activeRound}
                    roundNumber={roundNumber}
                    currentTime={currentTime}
                    playing={playing}
                    speed={speed}
                    selectedTell={selectedTell}
                    onSelectRound={(rn) => {
                      setRoundNumber(rn);
                      setCurrentTime(0);
                      setPlaying(true);
                    }}
                    onTimeChange={(t) => {
                      setPlaying(false);
                      setCurrentTime(t);
                    }}
                    onTogglePlay={() => {
                      if (currentTime >= 89) setCurrentTime(0);
                      setPlaying((p) => !p);
                    }}
                    onToggleSpeed={() => setSpeed((s) => (s === 1 ? 2 : 1))}
                    heightClass="h-[515px]"
                  />
                </div>

                <aside className="flex flex-col gap-2.5 lg:col-span-5">
                  <div className="navy-header flex items-center justify-between rounded-[3px] px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-[#f06414]" />
                      <span className="font-display text-sm font-black uppercase tracking-wider text-white">
                        Active Scouting Tells ({filteredTells.length})
                      </span>
                    </div>
                    <span
                      className="rounded-[2px] px-2 py-0.5 text-[10px] font-black uppercase text-white"
                      style={{ background: teamVisual.color }}
                    >
                      {activeTeam.shortTag}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {filteredTells.length === 0 ? (
                      <div className="ice-card rounded-[3px] p-6 text-center text-xs font-bold text-[#4b5b73]">
                        No statistically validated tells for this side filter.
                      </div>
                    ) : (
                      filteredTells.map((tell, idx) => (
                        <TellCard
                          key={tell.id}
                          tell={tell}
                          index={idx}
                          selected={selectedTell?.id === tell.id}
                          representativePlayer={getPlayerForTell(tell)}
                          onSelect={(t) => {
                            setSelectedTellId(t.id);
                            if (t.evidenceRounds[0]) {
                              setRoundNumber(t.evidenceRounds[0]);
                              setCurrentTime(22);
                              setPlaying(false);
                            }
                          }}
                          onJumpRound={handleJumpRound}
                        />
                      ))
                    )}
                  </div>
                </aside>
              </section>
            ) : (
              <section className="space-y-[8px]">
                <div className="navy-header grid grid-cols-12 items-center rounded-[3px] px-5 py-4 text-xs font-black uppercase tracking-wider text-white">
                  <div className="col-span-5 sm:col-span-4">
                    {activeTeam.name} ROSTER
                  </div>
                  <div className="col-span-3 sm:col-span-4">IMPACT / PICK RATE</div>
                  <div className="col-span-4">DUEL / WIN RATE</div>
                </div>

                {rosterRows.map((p, idx) => (
                  <div
                    key={p.name}
                    className={`grid grid-cols-12 items-center gap-4 rounded-[3px] px-5 py-3.5 transition hover:ring-2 hover:ring-white ${
                      idx % 2 === 0 ? 'ice-card' : 'ice-card-alt'
                    }`}
                  >
                    <div className="col-span-5 flex items-center gap-3.5 sm:col-span-4">
                      <PlayerAvatar name={p.name} size={56} />
                      <RoleBadge role={p.role} size="md" tone="dark" />
                      <div className="min-w-0">
                        <div className="font-display text-base font-black uppercase tracking-tight text-[#151c28]">
                          {p.name}
                        </div>
                        <div className="truncate text-[11px] font-bold uppercase text-[#4b5b73]">
                          {p.signatureAgent} · {p.signatureStat}
                        </div>
                      </div>
                    </div>

                    <div className="col-span-3 pr-3 sm:col-span-4">
                      <div className="tnums mb-1.5 text-[17px] font-black text-[#151c28]">
                        {p.pickPct}%
                      </div>
                      <SkewBar valuePct={p.pickPct} color="orange" height={16} />
                    </div>

                    <div className="col-span-4">
                      <div className="tnums mb-1.5 text-[17px] font-black text-[#151c28]">
                        {p.winPct}%
                      </div>
                      <SkewBar valuePct={p.winPct} color="blue" height={16} />
                    </div>
                  </div>
                ))}
              </section>
            )}
          </div>
        )}

        {tab === 'opwarn' && (
          <OpWarnPanel
            analysis={analysis}
            aiConfig={aiConfig}
            onOpenAiKey={() => setAiModalOpen(true)}
            onJumpToAngleRound={handleJumpToAngleRound}
          />
        )}

        {tab === 'game' && <SpotTheBluff series={activeSeries} />}

        {tab === 'data' && (
          <BenchmarkAndData
            currentAnalysis={analysis}
            importedSeries={importedSeries}
            onImportSeries={(s) => setImportedSeries(s)}
            onClearImport={() => setImportedSeries(null)}
          />
        )}
      </main>

      {/* Clean Bright-Blue Footer Strip */}
      <footer className="border-t border-white/15 bg-[#003575]/80">
        <div className="mx-auto flex max-w-[1260px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-[11px] font-bold text-sky-100 sm:px-6">
          <div className="flex items-center gap-2">
            <Database className="h-3.5 w-3.5 text-[#f06414]" />
            <span>TELLTRACKER v2.0 · Cloud9 × JetBrains: Sky&apos;s The Limit 2026 · MIT License</span>
          </div>
          <div className="text-sky-200/85">
            Schema compatible with stl-hackathon-2026-grid-starter · Zero redistributed raw GRID data
          </div>
        </div>
      </footer>

      <AiKeyModal
        open={aiModalOpen}
        config={aiConfig}
        onSave={handleSaveAiConfig}
        onClose={() => setAiModalOpen(false)}
      />
    </div>
  );
}
