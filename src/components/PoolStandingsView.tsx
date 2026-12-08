import React, { useState } from 'react';
import { Match, PoolId, TeamStanding } from '../types/tournament';
import { useTournament } from '../context/TournamentContext';
import { TeamLogo } from './TeamLogo';
import {
  Trophy,
  Medal,
  AlertCircle,
  Edit3,
  TableProperties,
  FileText,
  Calculator,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  ExternalLink,
  Download,
  Layers,
  Calendar,
  Plus,
  Trash2,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import {
  DEFAULT_TIEBREAK_CONFIG,
  POINTS_SYSTEM_META,
  computePoolTiebreakerReport,
  findMatchingTiebreakPreset,
  formatRatio,
  formatTiebreakStepShortLabel,
  getOrdinal,
  normalizeTiebreakSteps,
} from '../utils/tiebreakerEngine';

interface PoolStandingsViewProps {
  onOpenScoreModal: (match: Match) => void;
  onOpenTeamModal: (teamId: string) => void;
  onViewTiebreakerRules: () => void;
  onEditTiebreakers?: () => void;
  onNavigateToMatch?: (match: Match) => void;
  onOpenExport?: () => void;
}

export const PoolStandingsView: React.FC<PoolStandingsViewProps> = ({
  onOpenScoreModal,
  onOpenTeamModal,
  onViewTiebreakerRules,
  onEditTiebreakers,
  onNavigateToMatch,
  onOpenExport,
}) => {
  const {
    tournament,
    standingsByPool,
    repoolStandingsByPool,
    isAdmin,
    isPreviewMode,
    teamsMap,
    addCustomMatch,
    deleteMatch,
    updateTiebreakConfig,
  } = useTournament();
  const [selectedPool, setSelectedPool] = useState<PoolId | 'ALL'>('ALL');
  const [expandedAuditPool, setExpandedAuditPool] = useState<string | null>(null);
  const [activeChallengeKey, setActiveChallengeKey] = useState<string | null>(null);
  const [chTeam1Id, setChTeam1Id] = useState<string>('');
  const [chTeam2Id, setChTeam2Id] = useState<string>('');
  const [chTargetRank, setChTargetRank] = useState<number>(2);
  const [chDay, setChDay] = useState<number>(1);
  const [chTime, setChTime] = useState<string>('3:30 PM');
  const [chCourt, setChCourt] = useState<string>(tournament.venues?.[0] || 'Court 1');
  const [chNote, setChNote] = useState<string | null>(null);
  const [chError, setChError] = useState<string | null>(null);
  const [isCreatingChallenge, setIsCreatingChallenge] = useState(false);
  const [confirmDeleteChallengeId, setConfirmDeleteChallengeId] = useState<string | null>(null);
  const [activeRankOverrideKey, setActiveRankOverrideKey] = useState<string | null>(null);
  const [manualDraftOrder, setManualDraftOrder] = useState<string[]>([]);
  const [manualError, setManualError] = useState<string | null>(null);
  const [isSavingManualOrder, setIsSavingManualOrder] = useState(false);

  const dayOptions =
    tournament.dayLabels && tournament.dayLabels.length > 0
      ? tournament.dayLabels
      : [
          { day: 1, label: 'Day 1', shortLabel: 'Day 1' },
          { day: 2, label: 'Day 2', shortLabel: 'Day 2' },
          { day: 3, label: 'Day 3', shortLabel: 'Day 3' },
        ];
  const venueOptions =
    tournament.venues && tournament.venues.length > 0 ? tournament.venues : ['Court 1'];

  const pools: PoolId[] = Object.keys(standingsByPool).sort();
  const repools: PoolId[] = Object.keys(repoolStandingsByPool).sort();

  const struct = tournament.structureConfig;
  const formatMode =
    struct?.formatMode ||
    (tournament.format === '20-team' || tournament.format === '16-team'
      ? 'pool_then_bracket'
      : tournament.format);

  const tiebreakConfig = tournament.tiebreakConfig || DEFAULT_TIEBREAK_CONFIG;
  const pointsSystem = tiebreakConfig.pointsSystem || 'match_wins';
  const isLeaguePts =
    pointsSystem === 'fivb_3210' ||
    pointsSystem === 'standard_210' ||
    pointsSystem === 'set_bonus_pts';
  const isPoolOnly =
    formatMode === 'pool_only' || formatMode === 'round_robin_double';

  const champCount = struct?.poolAdvanceChampCount ?? 2;
  const hasConsol = struct?.includeConsolationBracket ?? true;
  const consolCount = hasConsol ? struct?.poolAdvanceConsolCount ?? 2 : 0;

  const effectiveSelectedPool =
    selectedPool !== 'ALL' && !pools.includes(selectedPool) ? 'ALL' : selectedPool;
  const filterPools = effectiveSelectedPool === 'ALL' ? pools : [effectiveSelectedPool];

  const getOverviewDescription = () => {
    if (formatMode === 'round_robin_double') {
      return `Double Round-Robin across ${pools.length} pool${
        pools.length === 1 ? '' : 's'
      } (every team plays twice). Ranked by ${POINTS_SYSTEM_META[pointsSystem].label}.`;
    }
    if (formatMode === 'pool_only') {
      return `Full Round-Robin format across ${pools.length} pool${
        pools.length === 1 ? '' : 's'
      }. Top standings determine final tournament placement.`;
    }
    if (formatMode === 'power_pools_bracket') {
      return `Tiered Power Pools: All Pool A seeds advance with crossover qualifiers (${champCount}/pool) from Pools ${
        pools.slice(1).join(', ') || 'B+'
      } into the Championship Bracket.`;
    }
    if (formatMode === 'pool_placement') {
      return `Full Pool-to-Placement Brackets: Top ${champCount} per pool enter the Championship Bracket while remaining teams compete in the Placement / Silver Bracket.`;
    }
    if (formatMode === 'pool_repool_bracket') {
      return `Stage 1 Pool Play feeds into Stage 2 Re-Pools (Top ${champCount} per pool to Championship Re-Pools${
        consolCount > 0 ? `, next ${consolCount} to Consolation Re-Pools` : ''
      }), followed by Stage 3 Playoff Brackets.`;
    }
    return `Top ${champCount} team${champCount === 1 ? '' : 's'} per pool advance to the Championship Bracket.${
      hasConsol && consolCount > 0
        ? ` Next ${consolCount} advance to Consolation Bracket.`
        : ''
    } Ranked by ${POINTS_SYSTEM_META[pointsSystem].label}.`;
  };

  const renderPoolCard = (
    poolId: PoolId,
    standings: TeamStanding[],
    stage: 'pool' | 'repool',
    title: string
  ) => {
    const hasTie = standings.some((s) => s.isTied);
    const auditKey = `${stage}-${poolId}`;
    const manualStorageKey = `${stage}:${poolId}`;
    const hasManualOverride = Boolean(
      tiebreakConfig.manualPoolOrders?.[manualStorageKey]?.length
    );

    const openRankOverrideEditor = () => {
      if (activeRankOverrideKey === auditKey) {
        setActiveRankOverrideKey(null);
        setManualError(null);
        return;
      }
      setManualDraftOrder(standings.map((s) => s.teamId));
      setManualError(null);
      setActiveRankOverrideKey(auditKey);
    };

    const moveDraftRank = (fromIdx: number, toIdx: number) => {
      if (toIdx < 0 || toIdx >= manualDraftOrder.length || fromIdx === toIdx) return;
      setManualDraftOrder((prev) => {
        const next = [...prev];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        return next;
      });
    };

    const handleSaveManualOrder = async () => {
      if (manualDraftOrder.length === 0) return;
      setManualError(null);
      setIsSavingManualOrder(true);
      try {
        const currentOrders = { ...(tiebreakConfig.manualPoolOrders || {}) };
        currentOrders[manualStorageKey] = manualDraftOrder;
        await updateTiebreakConfig({
          ...tiebreakConfig,
          manualPoolOrders: currentOrders,
        });
        setActiveRankOverrideKey(null);
      } catch (err: any) {
        setManualError(err?.message || 'Unable to save manual pool rankings.');
      } finally {
        setIsSavingManualOrder(false);
      }
    };

    const handleResetManualOrder = async () => {
      setManualError(null);
      setIsSavingManualOrder(true);
      try {
        const currentOrders = { ...(tiebreakConfig.manualPoolOrders || {}) };
        delete currentOrders[manualStorageKey];
        const nextConfig = { ...tiebreakConfig };
        if (Object.keys(currentOrders).length > 0) {
          nextConfig.manualPoolOrders = currentOrders;
        } else {
          delete nextConfig.manualPoolOrders;
        }
        await updateTiebreakConfig(nextConfig);
        setActiveRankOverrideKey(null);
      } catch (err: any) {
        setManualError(err?.message || 'Unable to reset pool rankings.');
      } finally {
        setIsSavingManualOrder(false);
      }
    };

    // Head-to-Head Matrix stays strictly in 1..N slot / seed order, never re-sorted by rank
    const matrixTeams = [...standings.map((s) => s.team)].sort((a, b) => {
      const slotNumA = parseInt(a.poolSlot.replace(/\D/g, '') || String(a.seed), 10);
      const slotNumB = parseInt(b.poolSlot.replace(/\D/g, '') || String(b.seed), 10);
      if (stage === 'pool' && slotNumA !== slotNumB) return slotNumA - slotNumB;
      return a.seed - b.seed;
    });

    const poolMatches = tournament.matches.filter(
      (m) => m.pool === poolId && m.stage === stage
    );
    const challengeMatches = tournament.matches.filter(
      (m) =>
        m.stage === 'tiebreaker_playoff' &&
        m.pool === poolId &&
        (!m.challengeStage || m.challengeStage === stage)
    );

    const tieReport = hasTie
      ? computePoolTiebreakerReport(
          poolId,
          tournament.teams,
          tournament.matches,
          tiebreakConfig,
          stage,
          standings.map((s) => s.team)
        )
      : null;

    const openChallengeScheduler = (presetGroupIdx = 0) => {
      const targetGroup =
        tieReport?.reports[presetGroupIdx] ||
        tieReport?.reports.find((r) => r.startRank <= champCount + consolCount) ||
        tieReport?.reports[0];

      let defaultT1 = standings[0]?.teamId || '';
      let defaultT2 = standings[1]?.teamId || '';
      let defaultRank = Math.max(1, Math.min(champCount, Math.max(1, standings.length - 1)));
      let helperNote: string | null = null;

      if (targetGroup && targetGroup.tiedTeamIds.length >= 3) {
        const byeId = targetGroup.tiedTeamIds[0];
        const secondId = targetGroup.tiedTeamIds[1];
        const thirdId = targetGroup.tiedTeamIds[2];
        const finishedPlayIn = challengeMatches.find(
          (cm) =>
            cm.status === 'final' &&
            cm.winnerId &&
            cm.team1Id !== byeId &&
            cm.team2Id !== byeId
        );
        if (finishedPlayIn?.winnerId) {
          defaultT1 = byeId;
          defaultT2 = finishedPlayIn.winnerId;
          defaultRank = targetGroup.startRank;
          helperNote = `OFSAA 3-Way Final Challenge: Winner plays #${targetGroup.startRank} Bye team for ${getOrdinal(
            targetGroup.startRank
          )} place.`;
        } else {
          defaultT1 = secondId;
          defaultT2 = thirdId;
          defaultRank = Math.min(
            targetGroup.startRank + 1,
            Math.max(1, standings.length - 1)
          );
          helperNote = `OFSAA 3-Way Protocol: Highest-ratio team (#${targetGroup.startRank}) earns the first bye; remaining tied teams play Game 1 first.`;
        }
      } else if (targetGroup && targetGroup.tiedTeamIds.length === 2) {
        defaultT1 = targetGroup.tiedTeamIds[0];
        defaultT2 = targetGroup.tiedTeamIds[1];
        defaultRank = Math.min(targetGroup.startRank, Math.max(1, standings.length - 1));
        helperNote = `Contested ${getOrdinal(defaultRank)} place 15-point deciding challenge match.`;
      }

      const maxPoolDay = poolMatches.reduce((acc, m) => Math.max(acc, m.day || 1), 1);
      setChTeam1Id(defaultT1);
      setChTeam2Id(defaultT2);
      setChTargetRank(defaultRank);
      setChDay(maxPoolDay);
      setChTime('3:30 PM');
      setChCourt(venueOptions[0] || 'Court 1');
      setChNote(helperNote);
      setChError(null);
      setActiveChallengeKey(activeChallengeKey === auditKey ? null : auditKey);
    };

    const handleScheduleChallenge = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!chTeam1Id || !chTeam2Id || chTeam1Id === chTeam2Id) {
        setChError('Select two different teams from this pool for the 15-point challenge match.');
        return;
      }
      setChError(null);
      setIsCreatingChallenge(true);
      try {
        const prefix = stage === 'repool' ? `Re-Pool ${poolId}` : `Pool ${poolId}`;
        await addCustomMatch({
          stage: 'tiebreaker_playoff',
          pool: poolId,
          challengeStage: stage,
          challengeTargetRank: chTargetRank,
          name: `${prefix} · ${getOrdinal(chTargetRank)} Place 15-Pt Challenge`,
          day: chDay,
          time: chTime.trim() || '3:30 PM',
          court: chCourt.trim() || venueOptions[0] || 'Court 1',
          team1Id: chTeam1Id,
          team2Id: chTeam2Id,
          bestOf: 1,
        });
        setActiveChallengeKey(null);
      } catch (err: any) {
        setChError(err?.message || 'Unable to schedule challenge match.');
      } finally {
        setIsCreatingChallenge(false);
      }
    };

    return (
      <div
        key={auditKey}
        className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs flex flex-col justify-between"
      >
        {/* Pool Header */}
        <div className="bg-t-primary text-t-primary-fg px-5 py-3.5 flex items-center justify-between border-b-2 border-t-accent">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white/15 border border-t-accent/40 text-t-accent font-black text-base flex items-center justify-center shrink-0">
              {poolId}
            </div>
            <div>
              <h3 className="text-base font-extrabold">{title}</h3>
              <p className="text-[11px] opacity-80">
                {matrixTeams.length > 0
                  ? `Seeds: ${matrixTeams.map((t) => `#${t.seed}`).join(', ')}`
                  : 'Awaiting qualifiers from Stage 1'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && standings.length >= 2 && (
              <button
                type="button"
                onClick={openRankOverrideEditor}
                className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 transition-colors whitespace-nowrap ${
                  activeRankOverrideKey === auditKey || hasManualOverride
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                }`}
                title="Manually override final pool rankings at any time"
              >
                <ArrowUpDown className="w-3 h-3" />
                <span>
                  {activeRankOverrideKey === auditKey
                    ? 'Close Rank Editor'
                    : hasManualOverride
                    ? 'Edit Manual Ranks'
                    : 'Override Ranks'}
                </span>
              </button>
            )}
            <span className="text-[11px] bg-white/10 px-2.5 py-0.5 rounded font-mono font-semibold">
              {poolMatches.filter((m) => m.status === 'final').length} / {poolMatches.length} Final
            </span>
          </div>
        </div>

        {/* Manual Pool Rank Override Editor (Available Anytime for Convenors) */}
        {isAdmin && activeRankOverrideKey === auditKey && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-5 py-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="font-black text-t-primary flex items-center gap-1.5 text-xs uppercase tracking-wider">
                  <ArrowUpDown className="w-3.5 h-3.5 text-amber-700" />
                  <span>Manual Pool Rankings Override ({title})</span>
                </div>
                <p className="text-[11px] text-slate-700 mt-0.5">
                  Reorder teams below at any time to set exact 1st to {manualDraftOrder.length}
                  {getOrdinal(manualDraftOrder.length).replace(/^\d+/, '')} place finishes. Overrides automatic points and tiebreakers, and updates brackets and PDFs immediately.
                </p>
              </div>
              {hasManualOverride && (
                <button
                  type="button"
                  disabled={isSavingManualOrder}
                  onClick={handleResetManualOrder}
                  className="px-2.5 py-1 rounded-lg border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 font-bold text-[11px] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset to Auto Standings</span>
                </button>
              )}
            </div>

            {manualError && (
              <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-[11px]">
                {manualError}
              </div>
            )}

            <div className="bg-white border border-amber-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
              {manualDraftOrder.map((teamId, idx) => {
                const tm = teamsMap.get(teamId);
                const standingRow = standings.find((s) => s.teamId === teamId);
                if (!tm) return null;
                return (
                  <div
                    key={teamId}
                    className="px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <select
                        aria-label={`Set manual rank for ${tm.schoolName || tm.name}`}
                        value={idx}
                        onChange={(e) => moveDraftRank(idx, Number(e.target.value))}
                        className="bg-slate-100 border border-slate-300 rounded-md px-2 py-1 font-mono font-bold text-slate-900 text-xs shrink-0"
                      >
                        {manualDraftOrder.map((_, rIdx) => (
                          <option key={rIdx} value={rIdx}>
                            #{rIdx + 1}
                          </option>
                        ))}
                      </select>
                      <TeamLogo team={tm} size="sm" />
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">
                          {tm.schoolName || tm.name}
                        </div>
                        {standingRow && (
                          <div className="text-[10px] text-slate-500 font-medium">
                            Record: {standingRow.matchesWon}-{standingRow.matchesLost} · Sets {standingRow.setsWon}-{standingRow.setsLost}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveDraftRank(idx, idx - 1)}
                        className="p-1.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-30"
                        title="Move rank up"
                      >
                        <ArrowUp className="w-3.5 h-3.5 text-slate-700" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === manualDraftOrder.length - 1}
                        onClick={() => moveDraftRank(idx, idx + 1)}
                        className="p-1.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-30"
                        title="Move rank down"
                      >
                        <ArrowDown className="w-3.5 h-3.5 text-slate-700" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveRankOverrideKey(null);
                  setManualError(null);
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSavingManualOrder}
                onClick={handleSaveManualOrder}
                className="px-4 py-1.5 rounded-lg bg-t-primary hover-bg-t-primary-dark text-t-primary-fg font-bold shadow-2xs disabled:opacity-50"
              >
                {isSavingManualOrder ? 'Saving...' : 'Save Manual Rankings'}
              </button>
            </div>
          </div>
        )}

        {/* Standings Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-2.5 px-3 w-10 text-center">Rank</th>
                <th className="py-2.5 px-3">Team</th>
                <th className="py-2.5 px-2 text-center" title="Matches Played">
                  MP
                </th>
                <th className="py-2.5 px-2 text-center" title="Matches Won">
                  MW
                </th>
                <th className="py-2.5 px-2 text-center" title="Matches Lost">
                  ML
                </th>
                {isLeaguePts && (
                  <th
                    className="py-2.5 px-2 text-center text-t-primary font-black"
                    title={POINTS_SYSTEM_META[pointsSystem]?.label || 'League Points'}
                  >
                    Pts
                  </th>
                )}
                {pointsSystem === 'win_pct' && (
                  <th
                    className="py-2.5 px-2 text-center text-t-primary font-black"
                    title="Win Percentage"
                  >
                    Win%
                  </th>
                )}
                <th className="py-2.5 px-2 text-center" title="Sets Won">
                  SW
                </th>
                <th className="py-2.5 px-2 text-center" title="Sets Lost">
                  SL
                </th>
                {isAdmin && (
                  <>
                    <th
                      className="py-2.5 px-2 text-center font-mono bg-sky-50 text-sky-900 border-l border-sky-200"
                      title="Set Ratio (Convenor Only)"
                    >
                      Set.Rat
                    </th>
                    <th
                      className="py-2.5 px-2 text-center font-mono bg-sky-50 text-sky-900"
                      title="Points Ratio (Convenor Only)"
                    >
                      Pt.Rat
                    </th>
                    <th
                      className="py-2.5 px-2 text-center font-mono bg-sky-50 text-sky-900 border-r border-sky-200"
                      title="Point Differential (Convenor Only)"
                    >
                      Pt.+/-
                    </th>
                  </>
                )}
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {standings.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 12 : 9}
                    className="py-6 text-center text-slate-400 text-xs italic"
                  >
                    Teams will populate here automatically once Stage 1 pool rankings are set.
                  </td>
                </tr>
              ) : (
                standings.map((st) => {
                  const isChamp =
                    st.advancementStatus === 'championship_qf' ||
                    st.advancementStatus === 'champ_repool';
                  const isConsol =
                    st.advancementStatus === 'consolation_qf' ||
                    st.advancementStatus === 'consol_repool';

                  return (
                    <tr
                      key={st.teamId}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isChamp
                          ? 'bg-emerald-50/40'
                          : isConsol
                          ? 'bg-sky-50/40'
                          : ''
                      }`}
                    >
                      {/* Rank */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full font-extrabold text-xs ${
                            st.rank === 1
                              ? 'bg-t-primary text-t-accent'
                              : isChamp
                              ? 'bg-emerald-600 text-white'
                              : isConsol
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {st.rank}
                        </span>
                      </td>

                      {/* Team Details */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <TeamLogo team={st.team} size="md" />

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-900 truncate text-xs sm:text-sm">
                                {st.team.schoolName || st.team.name}
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-t-primary border border-slate-200">
                                #{st.team.seed}
                              </span>
                              {st.team.association && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                  {st.team.association}
                                </span>
                              )}
                              {st.isManualOverride && (
                                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-900 border border-indigo-300">
                                  Manual #{st.rank}
                                </span>
                              )}
                              {!st.isManualOverride && st.isTied && st.tiebreakerReason && (
                                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 border border-amber-300">
                                  {st.tiebreakerReason}
                                </span>
                              )}
                            </div>
                            {st.team.teamNickname && (
                              <p className="text-[11px] text-slate-500 truncate">
                                {st.team.teamNickname}
                              </p>
                            )}
                          </div>

                          {isAdmin && (
                            <button
                              onClick={() => onOpenTeamModal(st.team.id)}
                              className="text-slate-400 hover:text-sky-700 p-1 rounded transition-colors ml-auto"
                              title="Edit Team Details & Logo"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Records */}
                      <td className="py-3 px-2 text-center font-semibold text-slate-700 tabular-nums">
                        {st.matchesPlayed}
                      </td>
                      <td className="py-3 px-2 text-center font-extrabold text-emerald-700 tabular-nums">
                        {st.matchesWon}
                      </td>
                      <td className="py-3 px-2 text-center text-slate-500 tabular-nums">
                        {st.matchesLost}
                      </td>
                      {isLeaguePts && (
                        <td className="py-3 px-2 text-center font-black text-t-primary tabular-nums">
                          {st.leaguePoints}
                        </td>
                      )}
                      {pointsSystem === 'win_pct' && (
                        <td className="py-3 px-2 text-center font-black text-t-primary tabular-nums">
                          {Math.round(st.winPct * 100)}%
                        </td>
                      )}
                      <td className="py-3 px-2 text-center font-semibold text-slate-700 tabular-nums">
                        {st.setsWon}
                      </td>
                      <td className="py-3 px-2 text-center text-slate-500 tabular-nums">
                        {st.setsLost}
                      </td>

                      {isAdmin && (
                        <>
                          <td className="py-3 px-2 text-center font-mono text-sky-900 font-bold bg-sky-50/40 border-l border-sky-100">
                            {formatRatio(st.setRatio)}
                          </td>
                          <td className="py-3 px-2 text-center font-mono text-sky-900 font-bold bg-sky-50/40">
                            {formatRatio(st.pointRatio)}
                          </td>
                          <td className="py-3 px-2 text-center font-mono text-xs font-bold bg-sky-50/40 border-r border-sky-100 text-slate-800">
                            {st.pointDiff > 0 ? `+${st.pointDiff}` : st.pointDiff}
                          </td>
                        </>
                      )}

                      {/* Status Badge */}
                      <td className="py-3 px-3 text-right">
                        {st.advancementStatus === 'championship_qf' && (
                          <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap">
                            <Trophy className="w-3 h-3 text-emerald-600" />
                            {isPoolOnly
                              ? 'Pool Champion'
                              : `Championship ${st.clinchedRank ? `(${st.clinchedRank}${poolId})` : ''}`}
                          </span>
                        )}
                        {st.advancementStatus === 'champ_repool' && (
                          <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap">
                            <Layers className="w-3 h-3 text-emerald-600" />
                            Champ Re-Pool {st.clinchedRank ? `(${st.clinchedRank}${poolId})` : ''}
                          </span>
                        )}
                        {st.advancementStatus === 'consolation_qf' && (
                          <span className="inline-flex items-center gap-1 bg-sky-100 text-sky-900 border border-sky-300 px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap">
                            <Medal className="w-3 h-3 text-sky-600" />
                            Consolation {st.clinchedRank ? `(${st.clinchedRank}${poolId})` : ''}
                          </span>
                        )}
                        {st.advancementStatus === 'consol_repool' && (
                          <span className="inline-flex items-center gap-1 bg-sky-100 text-sky-900 border border-sky-300 px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap">
                            <Layers className="w-3 h-3 text-sky-600" />
                            Consol Re-Pool {st.clinchedRank ? `(${st.clinchedRank}${poolId})` : ''}
                          </span>
                        )}
                        {st.advancementStatus === 'eliminated' && (
                          <span className="inline-block bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded text-[10px] font-bold">
                            Eliminated
                          </span>
                        )}
                        {st.advancementStatus === 'pending' && (
                          <span className="inline-block bg-slate-100 text-slate-500 border border-slate-200 px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap">
                            In Contention
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Manual Ranking Override Active Banner */}
        {hasManualOverride && (
          <div className="bg-indigo-50 border-t border-indigo-200 px-4 py-2.5 text-xs text-indigo-950 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold">
              <ArrowUpDown className="w-4 h-4 text-indigo-700 shrink-0" />
              <span>
                <strong>Manual Pool Ranking Active:</strong> Convenor manually set this pool finish order (overriding automatic tiebreakers).
              </span>
            </div>
            {isAdmin && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={openRankOverrideEditor}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-100 border border-indigo-300 text-indigo-900"
                >
                  Edit Order
                </button>
                <button
                  type="button"
                  disabled={isSavingManualOrder}
                  onClick={handleResetManualOrder}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 border border-rose-300 text-rose-700 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset to Auto</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tiebreaker Explanation Banner */}
        {hasTie && !hasManualOverride && (
          <div className="bg-amber-50 border-t border-amber-200 px-4 py-2.5 text-xs text-amber-900">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <span className="font-extrabold text-amber-950 mr-1.5">
                    Tiebreaker Applied:
                  </span>
                  {standings
                    .filter((s) => s.isTied && s.tiebreakerReason)
                    .map((s, idx, arr) => (
                      <span
                        key={s.teamId}
                        className="inline-block mr-2.5 text-amber-900 font-semibold"
                      >
                        <strong className="text-amber-950">
                          {s.team.schoolName || s.team.name}:
                        </strong>{' '}
                        <span className="bg-white/80 px-1.5 py-0.2 rounded border border-amber-300 font-bold text-amber-900">
                          {s.tiebreakerReason}
                        </span>
                        {idx < arr.length - 1 ? ' • ' : ''}
                      </span>
                    ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
                {isAdmin && standings.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => openChallengeScheduler(0)}
                    className="text-[11px] font-bold text-amber-950 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Schedule a 15-point OFSAA challenge match on the schedule"
                  >
                    <Plus className="w-3.5 h-3.5 text-amber-800" />
                    <span>
                      {activeChallengeKey === auditKey
                        ? 'Close Scheduler'
                        : 'Schedule 15-Pt Challenge'}
                    </span>
                  </button>
                )}

                {isAdmin && tieReport && tieReport.reports.length > 0 && (
                  <button
                    onClick={() =>
                      setExpandedAuditPool(expandedAuditPool === auditKey ? null : auditKey)
                    }
                    className="text-[11px] font-bold text-sky-900 bg-sky-100 hover:bg-sky-200 border border-sky-300 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Inspect step-by-step ratio math for this pool"
                  >
                    <Calculator className="w-3.5 h-3.5 text-sky-700" />
                    <span>
                      {expandedAuditPool === auditKey
                        ? 'Hide Math Breakdown'
                        : 'Convenor Math Audit'}
                    </span>
                    {expandedAuditPool === auditKey ? (
                      <ChevronUp className="w-3.5 h-3.5 text-sky-700" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-sky-700" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Inline 15-Pt Challenge Match Scheduler */}
            {isAdmin && activeChallengeKey === auditKey && (
              <form
                onSubmit={handleScheduleChallenge}
                className="mt-3 pt-3 border-t border-amber-200/90"
              >
                <div className="bg-white rounded-xl p-3.5 border border-amber-300 shadow-2xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-black text-xs text-t-primary flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-amber-700" />
                      <span>Schedule 15-Pt Challenge Game ({title})</span>
                    </span>
                    <span className="text-[10px] font-bold bg-amber-100 text-amber-950 px-2 py-0.5 rounded border border-amber-300">
                      1 Set to 15 (Win by 2)
                    </span>
                  </div>

                  {chNote && (
                    <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 font-medium">
                      {chNote}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Team 1</label>
                      <select
                        value={chTeam1Id}
                        onChange={(e) => setChTeam1Id(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-900"
                      >
                        {standings.map((s) => (
                          <option key={s.teamId} value={s.teamId}>
                            #{s.rank} {s.team.schoolName || s.team.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Team 2</label>
                      <select
                        value={chTeam2Id}
                        onChange={(e) => setChTeam2Id(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-900"
                      >
                        {standings.map((s) => (
                          <option key={s.teamId} value={s.teamId}>
                            #{s.rank} {s.team.schoolName || s.team.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">
                        Winner Placed At
                      </label>
                      <select
                        value={chTargetRank}
                        onChange={(e) => setChTargetRank(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-900"
                      >
                        {Array.from({ length: Math.max(1, standings.length - 1) }, (_, idx) => {
                          const r = idx + 1;
                          const cutoffTag =
                            !isPoolOnly && r === champCount
                              ? ' (Champ Cutoff)'
                              : !isPoolOnly && consolCount > 0 && r === champCount + consolCount
                              ? ' (Consol Cutoff)'
                              : '';
                          return (
                            <option key={r} value={r}>
                              {getOrdinal(r)} Place{cutoffTag}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Day</label>
                      <select
                        value={chDay}
                        onChange={(e) => setChDay(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-900"
                      >
                        {dayOptions.map((d) => (
                          <option key={d.day} value={d.day}>
                            {d.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Start Time</label>
                      <input
                        type="text"
                        value={chTime}
                        onChange={(e) => setChTime(e.target.value)}
                        placeholder="e.g. 3:30 PM"
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Court</label>
                      <select
                        value={chCourt}
                        onChange={(e) => setChCourt(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 font-semibold text-slate-900"
                      >
                        {venueOptions.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {chError && (
                    <div className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                      {chError}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveChallengeKey(null)}
                      className="px-3 py-1.5 rounded-lg text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isCreatingChallenge}
                      className="px-3.5 py-1.5 rounded-lg bg-t-primary hover-bg-t-primary-dark text-t-primary-fg text-[11px] font-bold shadow-2xs disabled:opacity-50"
                    >
                      {isCreatingChallenge
                        ? 'Scheduling...'
                        : 'Add 15-Pt Challenge to Schedule'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Convenor Tiebreak Mathematical Audit Table */}
            {isAdmin && expandedAuditPool === auditKey && tieReport && (
              <div className="mt-3 pt-3 border-t border-amber-200/90 space-y-3">
                {tieReport.reports.map((grp, gIdx) => (
                  <div
                    key={gIdx}
                    className="bg-white rounded-xl p-3 border border-amber-300/80 shadow-2xs text-slate-800"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                      <span className="font-black text-xs text-t-primary">
                        {grp.ruleCitation}
                      </span>
                      <span className="text-[10px] font-mono font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded border border-amber-300">
                        Deciding Stat: {grp.decidingStatLabel}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 mb-2 font-medium">
                      {grp.explanation}
                    </p>

                    {grp.playoffSetRequired && grp.playoffSetDetails && (
                      <div className="mb-2.5 p-2.5 bg-amber-50/80 border border-amber-300 rounded-lg text-[11px] text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-semibold">
                        <div className="flex items-start gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                          <span>{grp.playoffSetDetails}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => openChallengeScheduler(gIdx)}
                          className="px-2.5 py-1 rounded-md bg-t-primary text-t-primary-fg text-[10px] font-bold whitespace-nowrap shrink-0 self-start sm:self-auto"
                        >
                          Schedule 15-Pt Set
                        </button>
                      </div>
                    )}

                    <div className="overflow-x-auto">
                      <table className="w-full text-center text-[10px] border-collapse bg-slate-50/60 rounded-lg overflow-hidden border border-slate-200">
                        <thead className="bg-slate-100 font-bold text-slate-600">
                          <tr>
                            <th className="p-1.5 text-left pl-2 text-slate-700">Team</th>
                            <th className="p-1.5 text-center">Placement</th>
                            <th className="p-1.5 bg-sky-50 text-sky-900 font-mono">H2H MW-ML</th>
                            <th className="p-1.5 bg-sky-50 text-sky-900 font-mono">
                              H2H SW-SL (Rat)
                            </th>
                            <th className="p-1.5 bg-indigo-50 text-indigo-900 font-mono">
                              All Sets (Rat)
                            </th>
                            <th className="p-1.5 bg-sky-50 text-sky-900 font-mono">
                              H2H PF/PA (Rat)
                            </th>
                            <th className="p-1.5 bg-indigo-50 text-indigo-900 font-mono">
                              All Pts (Rat)
                            </th>
                            <th className="p-1.5 text-slate-700 font-mono">Pt. Diff</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {grp.teamAudits.map((aud) => (
                            <tr key={aud.teamId} className="hover:bg-white transition-colors">
                              <td className="p-1.5 text-left pl-2 font-bold text-slate-900">
                                {aud.schoolName}{' '}
                                <span className="text-slate-400 font-normal">#{aud.seed}</span>
                              </td>
                              <td className="p-1.5">
                                <span className="bg-amber-100 text-amber-900 font-bold px-1.5 py-0.5 rounded border border-amber-300 whitespace-nowrap">
                                  {aud.reason}
                                </span>
                              </td>
                              <td className="p-1.5 font-mono bg-sky-50/40">
                                {aud.h2hMatchesRecord} ({aud.h2hMatchRatioStr})
                              </td>
                              <td className="p-1.5 font-mono font-bold bg-sky-50/40 text-sky-950">
                                {aud.h2hSetsRecord} ({aud.h2hSetRatioStr})
                              </td>
                              <td className="p-1.5 font-mono font-bold bg-indigo-50/40 text-indigo-950">
                                {aud.allSetsRecord} ({aud.allSetRatioStr})
                              </td>
                              <td className="p-1.5 font-mono bg-sky-50/40">
                                {aud.h2hPointsRecord} ({aud.h2hPointRatioStr})
                              </td>
                              <td className="p-1.5 font-mono bg-indigo-50/40">
                                {aud.allPointsRecord} ({aud.allPointRatioStr})
                              </td>
                              <td className="p-1.5 font-mono font-bold">{aud.pointDiffStr}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Active / Completed 15-Pt Challenge Matches */}
        {challengeMatches.length > 0 && (
          <div className="bg-amber-50/70 border-t border-amber-200 px-4 py-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-700" />
                <span>15-Point OFSAA Challenge Game{challengeMatches.length > 1 ? 's' : ''}</span>
              </span>
              {isAdmin && hasTie && (
                <button
                  type="button"
                  onClick={() => openChallengeScheduler(0)}
                  className="text-[10px] font-bold text-t-primary bg-white hover:bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-md transition-colors"
                >
                  + Add Next Challenge
                </button>
              )}
            </div>

            <div className="space-y-2">
              {challengeMatches.map((cm) => {
                const t1 = teamsMap.get(cm.team1Id);
                const t2 = teamsMap.get(cm.team2Id);
                const t1Name = t1?.schoolName || t1?.name || cm.team1Id;
                const t2Name = t2?.schoolName || t2?.name || cm.team2Id;
                const isFinal = cm.status === 'final';
                const winTeam = cm.winnerId ? teamsMap.get(cm.winnerId) : undefined;
                const scoreText =
                  cm.sets && cm.sets.length > 0
                    ? cm.sets.map((s) => `${s.team1Score}-${s.team2Score}`).join(', ')
                    : null;
                const isDelConfirm = confirmDeleteChallengeId === cm.id;

                return (
                  <div
                    key={cm.id}
                    className="bg-white border border-amber-300/80 rounded-xl px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs shadow-2xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-slate-900">
                          {t1Name} vs {t2Name}
                        </span>
                        {cm.challengeTargetRank && (
                          <span className="text-[10px] font-bold bg-amber-100 text-amber-950 border border-amber-300 px-1.5 py-0.2 rounded">
                            For {getOrdinal(cm.challengeTargetRank)} Place
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-600 flex items-center gap-2 flex-wrap">
                        <span>
                          {cm.dayLabel || `Day ${cm.day}`} · {cm.time} · {cm.court}
                        </span>
                        {isFinal && winTeam ? (
                          <span className="inline-flex items-center gap-1 text-emerald-800 font-bold bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>
                              Winner: {winTeam.schoolName || winTeam.name}
                              {scoreText ? ` (${scoreText})` : ''}
                            </span>
                          </span>
                        ) : scoreText ? (
                          <span className="font-bold text-amber-800">Live ({scoreText})</span>
                        ) : (
                          <span className="text-amber-800 font-semibold">
                            Scheduled (Winner placed {cm.challengeTargetRank ? getOrdinal(cm.challengeTargetRank) : 'higher'})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onNavigateToMatch?.(cm)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] flex items-center gap-1 transition-colors"
                      >
                        <span>Schedule</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>

                      {isAdmin && !isPreviewMode && (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenScoreModal(cm)}
                            className="px-2.5 py-1 rounded-lg bg-t-primary hover-bg-t-primary-dark text-t-primary-fg font-bold text-[11px] transition-colors"
                          >
                            {isFinal ? 'Edit' : 'Score'}
                          </button>

                          {isDelConfirm ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteMatch(cm.id);
                                setConfirmDeleteChallengeId(null);
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-600 text-white font-bold text-[10px]"
                            >
                              Remove
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteChallengeId(cm.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Remove challenge match"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Head-to-Head Matrix in fixed slot order */}
        {matrixTeams.length >= 2 && (
          <div className="bg-slate-50 border-t border-slate-200 p-3 sm:p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 mb-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-t-primary">
                  {title} Head-to-Head Results Matrix
                </span>
                <span className="text-[10px] text-sky-800 bg-sky-100 border border-sky-300 px-2 py-0.5 rounded-md font-bold sm:hidden">
                  Swipe table ↔
                </span>
              </div>
              <span className="text-[11px] text-slate-500 font-medium">
                Click any score to view full game results
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-2xs bg-white">
              <table className="w-full text-center text-xs border-collapse min-w-[440px]">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="p-2 text-slate-700 font-black border border-slate-200 text-left pl-3 sticky left-0 z-20 bg-slate-100 shadow-xs sm:shadow-none min-w-[125px]">
                      Team
                    </th>
                    {matrixTeams.map((t) => (
                      <th
                        key={t.id}
                        className="p-2 border border-slate-200 text-slate-800 font-black text-xs sm:text-sm min-w-[68px]"
                        title={t.schoolName || t.name}
                      >
                        {stage === 'repool' ? `#${t.seed}` : t.poolSlot}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matrixTeams.map((rowTeam) => (
                    <tr key={rowTeam.id}>
                      <td className="p-2 border border-slate-200 text-slate-800 font-semibold text-left pl-3 bg-white sticky left-0 z-10 shadow-xs sm:shadow-none min-w-[125px]">
                        <span className="font-black text-t-primary mr-1">
                          {stage === 'repool' ? `#${rowTeam.seed}` : rowTeam.poolSlot}
                        </span>{' '}
                        <span className="text-[11px] text-slate-700 truncate max-w-[105px] inline-block align-bottom font-bold">
                          {rowTeam.schoolName || rowTeam.name}
                        </span>
                      </td>

                      {matrixTeams.map((colTeam) => {
                        if (rowTeam.id === colTeam.id) {
                          return (
                            <td
                              key={colTeam.id}
                              className="p-2 border border-slate-200 bg-slate-100 text-slate-300 font-bold select-none text-base"
                            >
                              —
                            </td>
                          );
                        }

                        const match = poolMatches.find(
                          (m) =>
                            (m.team1Id === rowTeam.id && m.team2Id === colTeam.id) ||
                            (m.team1Id === colTeam.id && m.team2Id === rowTeam.id)
                        );

                        if (!match) {
                          return (
                            <td
                              key={colTeam.id}
                              className="p-2 border border-slate-200 text-slate-300"
                            >
                              —
                            </td>
                          );
                        }

                        if (match.status !== 'final') {
                          return (
                            <td
                              key={colTeam.id}
                              className="p-1.5 border border-slate-200 text-slate-500 bg-slate-50/40 hover:bg-sky-50/80 transition-colors"
                            >
                              <div className="flex flex-col items-center justify-center gap-0.5 min-h-[46px]">
                                <button
                                  type="button"
                                  onClick={() => onNavigateToMatch?.(match)}
                                  className="w-full h-full py-1.5 px-1 rounded-lg text-xs font-bold text-slate-600 hover:text-sky-800 transition-colors cursor-pointer flex flex-col items-center justify-center hover:bg-white"
                                >
                                  <span className="leading-tight text-xs font-black">
                                    {match.time || 'Scheduled'}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-semibold mt-0.5">
                                    info →
                                  </span>
                                </button>
                                {isAdmin && !isPreviewMode && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onOpenScoreModal(match);
                                    }}
                                    className="text-[10px] font-bold text-sky-700 hover:text-sky-900 hover:underline px-1 py-0.5"
                                  >
                                    [Score]
                                  </button>
                                )}
                              </div>
                            </td>
                          );
                        }

                        const isRowTeam1 = match.team1Id === rowTeam.id;
                        const rowSetsWon = isRowTeam1 ? match.team1SetsWon : match.team2SetsWon;
                        const colSetsWon = isRowTeam1 ? match.team2SetsWon : match.team1SetsWon;
                        const rowWon = match.winnerId === rowTeam.id;
                        const setScoresSummary = (match.sets || [])
                          .map((s) => `${s.team1Score}-${s.team2Score}`)
                          .join(', ');

                        return (
                          <td
                            key={colTeam.id}
                            className={`p-1.5 border border-slate-200 ${
                              rowWon
                                ? 'bg-emerald-50/90 hover:bg-emerald-100'
                                : 'bg-rose-50/90 hover:bg-rose-100'
                            } transition-all`}
                          >
                            <div className="flex flex-col items-center justify-center min-h-[46px]">
                              <button
                                type="button"
                                onClick={() => onNavigateToMatch?.(match)}
                                className={`w-full py-1.5 px-2 rounded-lg cursor-pointer group flex flex-col items-center justify-center transition-transform hover:scale-[1.04] active:scale-95 shadow-2xs ${
                                  rowWon
                                    ? 'text-emerald-900 bg-white/70'
                                    : 'text-rose-900 bg-white/70'
                                }`}
                                title={`Click to view game results: ${rowSetsWon}-${colSetsWon} (${setScoresSummary})`}
                              >
                                <span className="font-mono font-black text-sm sm:text-base leading-none">
                                  {rowSetsWon}-{colSetsWon}
                                </span>
                                <span className="text-[10px] font-bold text-slate-500 group-hover:text-sky-800 leading-tight mt-1 flex items-center gap-0.5">
                                  <span>results</span>
                                  <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                                </span>
                              </button>
                              {isAdmin && !isPreviewMode && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenScoreModal(match);
                                  }}
                                  className="text-[10px] font-bold text-sky-700 hover:text-sky-900 hover:underline px-1 mt-0.5"
                                >
                                  [Edit]
                                </button>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Legend & Format Overview */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-black text-t-primary flex items-center gap-2">
              <TableProperties className="w-5 h-5 text-sky-600" />
              <span>
                {formatMode === 'pool_repool_bracket'
                  ? 'Pool Play & Re-Pool Standings'
                  : 'Pool Play Standings & Results'}
              </span>
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-2xl">{getOverviewDescription()}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenExport && (
              <button
                type="button"
                onClick={onOpenExport}
                className="text-xs font-extrabold bg-t-primary hover-bg-t-primary-dark text-t-primary-fg px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors shadow-2xs whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-t-accent" />
                <span>Export Results PDF</span>
              </button>
            )}
            <button
              onClick={onViewTiebreakerRules}
              className="text-xs font-bold text-t-primary bg-t-accent-soft hover:opacity-90 border border-t-accent/40 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-opacity whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5 text-sky-600" />
              <span>Rules &amp; Tiebreakers</span>
            </button>
            {isAdmin && onEditTiebreakers && (
              <button
                type="button"
                onClick={onEditTiebreakers}
                className="text-xs font-bold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Sliders className="w-3.5 h-3.5 text-t-primary" />
                <span>Edit Tiebreakers</span>
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Tiebreak Order Strip */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-3 pt-3 border-t border-slate-100 text-xs">
          <span className="text-slate-500 font-bold uppercase text-[11px] tracking-wider">
            Active Tiebreakers
            {(() => {
              const matched = findMatchingTiebreakPreset(tiebreakConfig);
              return matched ? ` (${matched.shortLabel})` : '';
            })()}:
          </span>
          {normalizeTiebreakSteps(tiebreakConfig).length === 0 ? (
            <span className="text-slate-600 font-medium">
              Original Seed Fallback Only
            </span>
          ) : (
            <span className="text-slate-700 font-medium">
              {normalizeTiebreakSteps(tiebreakConfig)
                .map((step, idx) => `${idx + 1}. ${formatTiebreakStepShortLabel(step)}`)
                .join(' · ')}
            </span>
          )}
        </div>

        {/* Status badges explanation */}
        {!isPoolOnly && (
          <div className="flex flex-wrap items-center gap-4 mt-3 pt-3 border-t border-slate-100 text-xs">
            <span className="text-slate-400 font-bold uppercase text-[10px] tracking-wider">
              Advancement:
            </span>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span className="text-slate-700 font-medium">
                {formatMode === 'pool_repool_bracket'
                  ? `Championship Re-Pool (Top ${champCount})`
                  : `Championship Bracket (Top ${champCount})`}
              </span>
            </div>
            {hasConsol && consolCount > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
                <span className="text-slate-700 font-medium">
                  {formatMode === 'pool_repool_bracket'
                    ? `Consolation Re-Pool (Next ${consolCount})`
                    : `Consolation Bracket (Next ${consolCount})`}
                </span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
              <span className="text-slate-500 font-medium">In Contention</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
              <span className="text-slate-500">Eliminated</span>
            </div>
          </div>
        )}

        {/* Editable Notice Banner */}
        {tournament.rulesContent?.noticeBanner && (
          <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-amber-900 bg-amber-50/80 -mx-5 -mb-5 px-5 py-3 rounded-b-2xl flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="leading-snug">
              <strong>Official Notice:</strong> {tournament.rulesContent.noticeBanner}
            </div>
          </div>
        )}
      </div>

      {/* Pool Filter Buttons */}
      {pools.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedPool('ALL')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap shrink-0 ${
              effectiveSelectedPool === 'ALL'
                ? 'bg-t-primary text-t-primary-fg shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            All Pools ({pools.join(', ')})
          </button>
          {pools.map((p) => (
            <button
              key={p}
              onClick={() => setSelectedPool(p)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap shrink-0 ${
                effectiveSelectedPool === p
                  ? 'bg-t-primary text-t-primary-fg shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Pool {p}
            </button>
          ))}
        </div>
      )}

      {/* Stage 1 Pools Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {filterPools.map((poolId) =>
          renderPoolCard(
            poolId,
            standingsByPool[poolId] || [],
            'pool',
            formatMode === 'power_pools_bracket' && poolId === 'A'
              ? 'Power Pool A (Top Seeds)'
              : `Pool ${poolId}`
          )
        )}
      </div>

      {/* Stage 2 Re-Pools Section (if active) */}
      {repools.length > 0 && (
        <div className="space-y-4 pt-2">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-t-primary text-t-accent flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-t-primary">
                  Stage 2 Re-Pools (Power Pools)
                </h3>
                <p className="text-xs text-slate-600">
                  Advancing teams from Stage 1 compete in re-seeded pools before the Playoff Bracket.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {repools.map((rpId) => {
              const rpDef = struct?.repools?.find((r) => r.id === rpId);
              return renderPoolCard(
                rpId,
                repoolStandingsByPool[rpId] || [],
                'repool',
                rpDef?.name || `Re-Pool ${rpId}`
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
