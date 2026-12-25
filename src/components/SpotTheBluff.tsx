import { Award, CheckCircle2, Flame, Play, RotateCcw, Timer, XCircle } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { MAP_BANNERS } from '../core/assets.ts';
import { MatchSeries, RoundCall, RoundRecord } from '../core/types.ts';
import { TacticalMap } from './TacticalMap.tsx';

interface SpotTheBluffProps {
  series: MatchSeries;
}

const CALL_OPTIONS: Array<{
  id: RoundCall;
  label: string;
  sub: string;
  accent: string;
  dot: string;
}> = [
  { id: 'A_EXEC', label: 'A EXEC', sub: 'Direct hit onto A Site', accent: 'hover:border-[#006ce0] hover:bg-sky-50', dot: 'bg-[#006ce0]' },
  { id: 'B_EXEC', label: 'B EXEC', sub: 'Direct hit onto B Site', accent: 'hover:border-emerald-600 hover:bg-emerald-50', dot: 'bg-emerald-600' },
  { id: 'FAKE_ROTATE', label: 'FAKE / ROTATE', sub: 'Bait utility → pivot site', accent: 'hover:border-[#f06414] hover:bg-orange-50', dot: 'bg-[#f06414]' },
  { id: 'OP_TRAP', label: 'OP TRAP', sub: 'Heavy Operator pick setup', accent: 'hover:border-[#e62e3d] hover:bg-rose-50', dot: 'bg-[#e62e3d]' },
];

const CALL_LABEL: Record<RoundCall, string> = {
  A_EXEC: 'A EXEC',
  B_EXEC: 'B EXEC',
  FAKE_ROTATE: 'FAKE / ROTATE',
  OP_TRAP: 'OP TRAP',
};

function pickChallengeRounds(series: MatchSeries): RoundRecord[] {
  const fakes = series.rounds.filter((r) => r.callLabel === 'FAKE_ROTATE');
  const ops = series.rounds.filter((r) => r.callLabel === 'OP_TRAP');
  const others = series.rounds.filter((r) => r.callLabel === 'A_EXEC' || r.callLabel === 'B_EXEC');
  const pool = [...fakes.slice(0, 2), ...ops.slice(0, 2), ...others];
  const unique = new Map<number, RoundRecord>();
  for (const r of pool) {
    if (!unique.has(r.roundNumber)) unique.set(r.roundNumber, r);
    if (unique.size === 5) break;
  }
  return [...unique.values()];
}

export const SpotTheBluff: React.FC<SpotTheBluffProps> = ({ series }) => {
  const deck = useMemo(() => pickChallengeRounds(series), [series]);
  const mapBanner = MAP_BANNERS[series.mapId];
  const [phase, setPhase] = useState<'INTRO' | 'GUESS' | 'REVEAL' | 'SUMMARY'>('INTRO');
  const [idx, setIdx] = useState(0);
  const [timer, setTimer] = useState(10);
  const [picked, setPicked] = useState<RoundCall | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [history, setHistory] = useState<Array<{ round: number; correct: boolean; expected: RoundCall; guess: RoundCall | null }>>([]);
  const [revealTime, setRevealTime] = useState(20);

  const activeRound = deck[idx] ?? series.rounds[0];
  const freezeTime = Math.max(14, Math.min(24, (activeRound.abilities[1]?.timeSec ?? 16) + 2));

  useEffect(() => {
    setPhase('INTRO');
    setIdx(0);
    setTimer(10);
    setPicked(null);
    setScore(0);
    setStreak(0);
    setHistory([]);
    setRevealTime(20);
  }, [series.id]);

  useEffect(() => {
    if (phase !== 'GUESS') return;
    const id = window.setInterval(() => {
      setTimer((t) => {
        if (t <= 1) {
          handleGuess(null);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, idx]);

  useEffect(() => {
    if (phase !== 'REVEAL') return;
    const id = window.setInterval(() => {
      setRevealTime((cur) => Math.min(82, cur + 3));
    }, 90);
    return () => window.clearInterval(id);
  }, [phase]);

  const startGame = () => {
    setIdx(0);
    setScore(0);
    setStreak(0);
    setHistory([]);
    setPicked(null);
    setTimer(10);
    setPhase('GUESS');
  };

  const handleGuess = (call: RoundCall | null) => {
    if (phase !== 'GUESS') return;
    const correct = call === activeRound.callLabel;
    setPicked(call);
    if (correct) {
      setScore((s) => s + 20 + Math.max(0, timer * 2));
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
    setHistory((h) => [
      ...h,
      { round: activeRound.roundNumber, correct, expected: activeRound.callLabel, guess: call },
    ]);
    setRevealTime(freezeTime);
    setPhase('REVEAL');
  };

  const nextRound = () => {
    if (idx + 1 >= deck.length) {
      setPhase('SUMMARY');
      return;
    }
    setIdx((i) => i + 1);
    setPicked(null);
    setTimer(10);
    setPhase('GUESS');
  };

  const correctCount = history.filter((h) => h.correct).length;
  const scoutRank =
    correctCount === 5
      ? 'VCT HEAD COACH'
      : correctCount >= 4
        ? 'PRO ANALYST'
        : correctCount >= 3
          ? 'TACTICAL CALLER'
          : 'SCRIM SCOUT';

  if (phase === 'INTRO') {
    return (
      <div className="relative overflow-hidden rounded-[4px] bg-[#131a29] shadow-[0_20px_46px_-16px_rgba(0,18,54,0.75)]">
        <img src={mapBanner} alt={series.mapId} className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#101828]/95 via-[#131a29]/72 to-[#0052b4]/55" />
        <div className="relative z-10 mx-auto max-w-2xl px-6 py-12 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-[2px] bg-[#f06414] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-widest text-white shadow">
            <Award className="h-3.5 w-3.5" />
            60-Second Booth Mini-Game
          </div>
          <h2 className="font-display text-4xl font-black uppercase tracking-tight text-white sm:text-5xl">
            Spot the Bluff
          </h2>
          <p className="mt-3 text-sm font-medium leading-relaxed text-sky-100">
            We freeze 5 real rounds from <strong className="text-white">{series.teamId.toUpperCase()}</strong> on{' '}
            <strong className="text-white">{series.mapId.toUpperCase()}</strong> right as early utility lands —
            you have <strong className="text-amber-300">10 seconds</strong> per round to read the tell and call the play.
          </p>
          <div className="mt-6 grid grid-cols-3 gap-3 text-left">
            {[
              { k: 'ROUNDS', v: '5 Live Tells' },
              { k: 'CLOCK', v: '10s Shot Clock' },
              { k: 'RANK', v: 'Beat Scout IQ' },
            ].map((item) => (
              <div key={item.k} className="rounded-[3px] bg-[#eff4fc] p-3.5 text-[#151c28] shadow">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0052b4]">{item.k}</div>
                <div className="mt-0.5 font-display text-lg font-black">{item.v}</div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={startGame}
            className="mt-7 inline-flex items-center gap-2 rounded-[3px] bg-[#f06414] px-9 py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-xl transition hover:bg-[#ff7a1a]"
          >
            <Play className="h-4 w-4" />
            Start 5-Round Challenge
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'SUMMARY') {
    return (
      <div className="overflow-hidden rounded-[4px] shadow-[0_20px_46px_-16px_rgba(0,18,54,0.75)]">
        <div className="navy-header p-6 text-center">
          <div className="mb-2 inline-flex items-center gap-2 rounded-[2px] bg-emerald-500 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-white">
            <Award className="h-3.5 w-3.5" />
            Challenge Complete
          </div>
          <h2 className="font-display text-4xl font-black uppercase tracking-tight text-white">
            {scoutRank}
          </h2>
        </div>
        <div className="ice-card p-6">
          <div className="mx-auto max-w-2xl">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-[3px] bg-white p-4 shadow-sm">
                <div className="text-[10px] font-extrabold uppercase text-[#64748b]">SCOUT IQ</div>
                <div className="tnums mt-1 text-3xl font-black text-[#0052b4]">{score}</div>
              </div>
              <div className="rounded-[3px] bg-white p-4 shadow-sm">
                <div className="text-[10px] font-extrabold uppercase text-[#64748b]">READS HIT</div>
                <div className="tnums mt-1 text-3xl font-black text-emerald-600">{correctCount}/5</div>
              </div>
              <div className="rounded-[3px] bg-white p-4 shadow-sm">
                <div className="text-[10px] font-extrabold uppercase text-[#64748b]">ACCURACY</div>
                <div className="tnums mt-1 text-3xl font-black text-[#f06414]">
                  {Math.round((correctCount / 5) * 100)}%
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {history.map((h, i) => (
                <div
                  key={h.round}
                  className={`flex items-center justify-between rounded-[3px] px-4 py-2.5 text-xs font-bold ${
                    i % 2 === 0 ? 'bg-white' : 'bg-[#e6eefb]'
                  }`}
                >
                  <span className="text-[#151c28]">ROUND {h.round}</span>
                  <span className="text-[#475569]">
                    YOU: <strong className="text-[#151c28]">{h.guess ? CALL_LABEL[h.guess] : 'TIMEOUT'}</strong> · ACTUAL:{' '}
                    <strong className="text-[#0052b4]">{CALL_LABEL[h.expected]}</strong>
                  </span>
                  {h.correct ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-[#e62e3d]" />
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-2 rounded-[3px] bg-[#f06414] px-8 py-3 text-sm font-black uppercase tracking-wider text-white shadow transition hover:bg-[#ff7a1a]"
              >
                <RotateCcw className="h-4 w-4" />
                Play Again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <TacticalMap
          mapId={series.mapId}
          rounds={series.rounds}
          activeRound={activeRound}
          roundNumber={activeRound.roundNumber}
          currentTime={phase === 'GUESS' ? freezeTime : revealTime}
          playing={phase === 'REVEAL'}
          speed={2}
          gameMode={{
            frozenLabel: phase === 'GUESS' ? `FROZEN · R${activeRound.roundNumber}` : `REVEAL · R${activeRound.roundNumber}`,
            revealOutcome: phase === 'REVEAL',
            hideControls: true,
          }}
          heightClass="h-[480px]"
        />
      </div>

      <div className="flex flex-col overflow-hidden rounded-[4px] shadow-[0_14px_34px_-14px_rgba(0,18,54,0.7)] lg:col-span-4">
        <div className="navy-header flex items-center justify-between px-4 py-3.5">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-200">
              Round {idx + 1} / 5 · Match R{activeRound.roundNumber}
            </div>
            <div className="mt-0.5 flex items-center gap-3">
              <span className="tnums text-xl font-black text-white">{score} IQ</span>
              {streak > 0 && (
                <span className="inline-flex items-center gap-1 rounded-[2px] bg-[#f06414] px-1.5 py-0.5 text-[10.5px] font-extrabold text-white">
                  <Flame className="h-3 w-3" />
                  {streak}×
                </span>
              )}
            </div>
          </div>
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-[3px] font-display text-xl font-black text-white shadow ${
              phase === 'GUESS' && timer <= 3
                ? 'bg-[#e62e3d]'
                : phase === 'REVEAL' && picked !== activeRound.callLabel
                  ? 'bg-[#e62e3d]'
                  : phase === 'REVEAL' && picked === activeRound.callLabel
                    ? 'bg-emerald-500'
                    : 'bg-[#006ce0]'
            }`}
          >
            {phase === 'GUESS' ? `${timer}s` : picked === activeRound.callLabel ? '✓' : '✕'}
          </div>
        </div>

        <div className="ice-card flex flex-1 flex-col justify-between p-4">
          {phase === 'GUESS' ? (
            <div>
              <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#151c28]">
                <Timer className="h-4 w-4 text-[#f06414]" />
                Read the frozen utility &amp; call the play:
              </div>
              <div className="space-y-2.5">
                {CALL_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleGuess(opt.id)}
                    className={`flex w-full items-center gap-3 rounded-[3px] border-2 border-slate-200 bg-white p-3.5 text-left shadow-sm transition ${opt.accent}`}
                  >
                    <span className={`h-3 w-3 shrink-0 rounded-full ${opt.dot}`} />
                    <div>
                      <div className="font-display text-sm font-black uppercase tracking-wide text-[#151c28]">
                        {opt.label}
                      </div>
                      <div className="text-[11px] font-medium text-[#64748b]">{opt.sub}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div
                className={`rounded-[3px] p-4 text-white shadow ${
                  picked === activeRound.callLabel ? 'bg-emerald-600' : 'bg-[#e62e3d]'
                }`}
              >
                <div className="flex items-center gap-2 font-display text-lg font-black uppercase">
                  {picked === activeRound.callLabel ? (
                    <>
                      <CheckCircle2 className="h-5 w-5" />
                      Great Read!
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5" />
                      {picked ? 'Fooled by the Tell' : 'Shot Clock Expired'}
                    </>
                  )}
                </div>
                <div className="mt-1 font-mono text-xs font-bold text-white/95">
                  Actual call: {CALL_LABEL[activeRound.callLabel]}
                </div>
              </div>

              <div className="rounded-[3px] bg-white p-3.5 text-xs font-medium leading-relaxed text-[#1e293b] shadow-sm">
                <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-[#0052b4]">
                  Round Breakdown
                </div>
                {activeRound.summary}
              </div>

              <button
                type="button"
                onClick={nextRound}
                className="w-full rounded-[3px] bg-[#f06414] py-3 text-sm font-black uppercase tracking-wider text-white shadow transition hover:bg-[#ff7a1a]"
              >
                {idx + 1 >= deck.length ? 'View Final Scout Rank' : 'Next Round →'}
              </button>
            </div>
          )}

          <div className="mt-4 flex items-center gap-1.5 pt-3 border-t border-slate-300/70">
            {deck.map((d, i) => {
              const h = history[i];
              return (
                <div
                  key={d.roundNumber}
                  className={`h-2 flex-1 rounded-[2px] ${
                    h
                      ? h.correct
                        ? 'bg-emerald-500'
                        : 'bg-[#e62e3d]'
                      : i === idx
                        ? 'bg-[#f06414]'
                        : 'bg-slate-300'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
