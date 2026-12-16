import React, { useState, useEffect } from 'react';
import { TournamentProvider, useTournament } from './context/TournamentContext';
import { HomePage } from './components/HomePage';
import { DesignPage } from './components/DesignPage';
import { SiteAdminSettingsPage } from './components/SiteAdminSettingsPage';
import { Header } from './components/Header';
import { ScoreBoxMark } from './components/ScoreBoxBrand';
import { Navigation, TabKey } from './components/Navigation';
import { PoolStandingsView } from './components/PoolStandingsView';
import { PlayoffsView } from './components/PlayoffsView';
import { ScheduleView } from './components/ScheduleView';
import { SeedingTableView } from './components/SeedingTableView';
import { TiebreakerRulesView } from './components/TiebreakerRulesView';
import { ConvenorAdminView } from './components/ConvenorAdminView';
import { LoginModal } from './components/LoginModal';
import { RegulationsModal } from './components/RegulationsModal';
import { AdminScoreModal } from './components/AdminScoreModal';
import { AdminTeamModal } from './components/AdminTeamModal';
import { ExportResultsModal } from './components/ExportResultsModal';
import { ShareModal } from './components/ShareModal';
import { RequestKeyModal } from './components/RequestKeyModal';
import { Match, PoolId } from './types/tournament';
import { ShieldCheck, Lock, CheckCircle2, Home, Trophy, Eye, UploadCloud, Save, SlidersHorizontal, KeyRound, X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { extractSaveErrorMessage } from './context/TournamentContext';

function TournamentApp() {
  const {
    activeTournamentId,
    homeView,
    isPreviewMode,
    activePreviewDraftId,
    saveCurrentPreviewDraft,
    uploadPreviewDraft,
    exitTournamentPreview,
    openTournament,
    isAuthenticated,
    loginWithGoogle,
    siteDefaults,
    goHome,
    tournamentNotFound,
    isLoading,
    tournament,
    isAdmin,
    isSuperAdmin,
  } = useTournament();

  const [activeTab, setActiveTab] = useState<TabKey>('standings');
  const [isUploadingDraft, setIsUploadingDraft] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isLaunchKeyModalOpen, setIsLaunchKeyModalOpen] = useState(false);
  const [previewLaunchKey, setPreviewLaunchKey] = useState('');
  const [launchKeyModalError, setLaunchKeyModalError] = useState<string | null>(null);
  const [isRequestKeyOpen, setIsRequestKeyOpen] = useState(false);

  const handleTriggerUploadLive = async () => {
    setUploadError(null);
    setLaunchKeyModalError(null);
    saveCurrentPreviewDraft();

    if (!isAuthenticated) {
      const ok = await loginWithGoogle();
      if (!ok) {
        setUploadError('Sign in with Google to upload your tournament live.');
        return;
      }
    }

    if (isSuperAdmin) {
      setIsUploadingDraft(true);
      try {
        const created = await uploadPreviewDraft(activePreviewDraftId || undefined);
        openTournament(created.id);
      } catch (err) {
        setUploadError(extractSaveErrorMessage(err));
      } finally {
        setIsUploadingDraft(false);
      }
      return;
    }

    setIsLaunchKeyModalOpen(true);
  };

  const handleConfirmLaunchKeyUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setLaunchKeyModalError(null);
    if (!previewLaunchKey.trim()) {
      setLaunchKeyModalError('Enter your single-use launch key.');
      return;
    }

    setIsUploadingDraft(true);
    try {
      const created = await uploadPreviewDraft(activePreviewDraftId || undefined, previewLaunchKey);
      setIsLaunchKeyModalOpen(false);
      setPreviewLaunchKey('');
      openTournament(created.id);
    } catch (err) {
      setLaunchKeyModalError(extractSaveErrorMessage(err));
    } finally {
      setIsUploadingDraft(false);
    }
  };

  // Modals state
  const [isLoginOpen, setIsLoginOpen] = useState<boolean>(false);
  const [isRegulationsOpen, setIsRegulationsOpen] = useState<boolean>(false);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);
  const [isShareOpen, setIsShareOpen] = useState<boolean>(false);
  const [scoreModalMatch, setScoreModalMatch] = useState<Match | null>(null);
  const [editTeamId, setEditTeamId] = useState<string | null>(null);
  const [teamSaveToast, setTeamSaveToast] = useState<string | null>(null);
  const [pendingAdminSwitch, setPendingAdminSwitch] = useState<boolean>(false);
  const [adminSectionNav, setAdminSectionNav] = useState<{
    tab: 'roster' | 'scores' | 'schedule' | 'settings' | 'backup';
    focusTiebreakers?: boolean;
    seq: number;
  } | null>(null);

  const handleOpenTiebreakerEditor = () => {
    setAdminSectionNav((prev) => ({
      tab: 'settings',
      focusTiebreakers: true,
      seq: (prev?.seq || 0) + 1,
    }));
    setActiveTab('admin');
  };

  // Match highlight state when clicking from standings matrix
  const [highlightedMatchId, setHighlightedMatchId] = useState<string | null>(null);
  const [returnToStandingsPool, setReturnToStandingsPool] = useState<PoolId | null>(null);

  const formatMode =
    tournament.structureConfig?.formatMode ||
    (tournament.format === '20-team' || tournament.format === '16-team'
      ? 'pool_then_bracket'
      : tournament.format);

  const isBracketOnly =
    formatMode === 'bracket_only' || formatMode === 'double_elimination';
  const isPoolOnly =
    formatMode === 'pool_only' || formatMode === 'round_robin_double';

  // Keep activeTab valid when tournament format changes or leaving admin
  useEffect(() => {
    if (isBracketOnly && activeTab === 'standings') {
      setActiveTab('playoffs');
    } else if (isPoolOnly && activeTab === 'playoffs') {
      setActiveTab('standings');
    }
  }, [isBracketOnly, isPoolOnly, activeTab]);

  useEffect(() => {
    if (!isAdmin && activeTab === 'admin') {
      setActiveTab(isBracketOnly ? 'playoffs' : 'standings');
    } else if (pendingAdminSwitch && isAdmin) {
      setActiveTab('admin');
      setPendingAdminSwitch(false);
    }
  }, [isAdmin, activeTab, isBracketOnly, pendingAdminSwitch]);

  const handleNavigateToMatch = (match: Match) => {
    setHighlightedMatchId(match.id);
    if (match.pool) {
      setReturnToStandingsPool(match.pool);
    }
    setActiveTab('schedule');
  };

  const handleReturnToStandings = () => {
    setActiveTab(isBracketOnly ? 'schedule' : 'standings');
  };

  useEffect(() => {
    if (!teamSaveToast) return;
    const timer = window.setTimeout(() => setTeamSaveToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [teamSaveToast]);

  // Shortcut to open convenor portal: Ctrl+Shift+A or Cmd+Shift+A
  useEffect(() => {
    if (!activeTournamentId || isPreviewMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        setIsLoginOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTournamentId, isPreviewMode]);

  // Homepage or Main Site Admin Settings page when no tournament ID (?t=...) or preview is active
  if (!activeTournamentId && !isPreviewMode) {
    if (homeView === 'site-admin' && isSuperAdmin) {
      return <SiteAdminSettingsPage />;
    }
    if (homeView === 'design') {
      return <DesignPage />;
    }
    return <HomePage />;
  }

  // Friendly Not Found view for invalid/deleted shared links
  if (tournamentNotFound && !isLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <Trophy className="w-10 h-10 text-slate-300 mx-auto" />
          <h1 className="font-display text-xl font-bold text-slate-900">
            Tournament Not Found
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            This tournament link may have expired or been deleted by its organizer. Return to ScoreBox to create a new event or browse your saved tournaments.
          </p>
          <button
            type="button"
            onClick={goHome}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b2341] hover:bg-[#07172b] text-white text-xs font-bold transition-colors"
          >
            <Home className="w-4 h-4 text-sky-400" />
            <span>Return to ScoreBox</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800 flex flex-col font-sans selection:bg-sky-500 selection:text-white">
      <Header
        onOpenLogin={() => {
          if (!isPreviewMode) setIsLoginOpen(true);
        }}
        onOpenRegulations={() => setIsRegulationsOpen(true)}
        onOpenExport={() => setIsExportOpen(true)}
        onOpenShare={() => {
          if (!isPreviewMode) setIsShareOpen(true);
        }}
        onLaunchTournament={handleTriggerUploadLive}
        isLaunchingTournament={isUploadingDraft}
      />

      <Navigation
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenLogin={() => {
          if (!isPreviewMode) setIsLoginOpen(true);
        }}
      />

      {isPreviewMode && (
        <div className="bg-sky-50 border-b border-sky-200 text-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-xs">
              <Eye className="w-4 h-4 text-sky-700 shrink-0" />
              <div>
                <span className="font-bold text-[#0b2341]">Setup Preview</span>
                <span className="text-slate-600">
                  {' '}· Customize teams, courts, logos, and tiebreakers free before going live.
                </span>
                {uploadError && (
                  <div className="mt-1 text-rose-700 font-semibold">{uploadError}</div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {activeTab !== 'admin' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('admin')}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-bold text-[#0b2341] flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-sky-700" />
                  <span>Convenor Studio</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  saveCurrentPreviewDraft();
                  setTeamSaveToast('Preview tournament draft saved locally on this device.');
                }}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-bold text-[#0b2341] flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5 text-emerald-600" />
                <span>Save Draft</span>
              </button>

              <button
                type="button"
                onClick={() => exitTournamentPreview()}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap"
              >
                Back to Studio
              </button>

              <button
                type="button"
                disabled={isUploadingDraft}
                onClick={handleTriggerUploadLive}
                className="px-3.5 py-1.5 rounded-lg bg-[#0b2341] hover:bg-[#07172b] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <UploadCloud className="w-3.5 h-3.5 text-sky-400" />
                <span>{isUploadingDraft ? 'Launching...' : 'Launch Tournament'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'standings' && (
          <PoolStandingsView
            onOpenScoreModal={(m) => {
              if (!isPreviewMode) setScoreModalMatch(m);
            }}
            onOpenTeamModal={(tId) => setEditTeamId(tId)}
            onViewTiebreakerRules={() => setActiveTab('tiebreakers')}
            onEditTiebreakers={handleOpenTiebreakerEditor}
            onNavigateToMatch={handleNavigateToMatch}
            onOpenExport={() => setIsExportOpen(true)}
          />
        )}

        {activeTab === 'schedule' && (
          <ScheduleView
            onOpenScoreModal={(m) => {
              if (!isPreviewMode) setScoreModalMatch(m);
            }}
            onOpenLogin={() => {
              if (!isPreviewMode) setIsLoginOpen(true);
            }}
            highlightedMatchId={highlightedMatchId}
            onClearHighlight={() => setHighlightedMatchId(null)}
            returnToStandingsPool={returnToStandingsPool}
            onReturnToStandings={handleReturnToStandings}
          />
        )}

        {activeTab === 'playoffs' && (
          <PlayoffsView
            onOpenScoreModal={(m) => {
              if (!isPreviewMode) setScoreModalMatch(m);
            }}
            onOpenLogin={() => {
              if (!isPreviewMode) setIsLoginOpen(true);
            }}
            onOpenExport={() => setIsExportOpen(true)}
          />
        )}

        {activeTab === 'seeding' && (
          <SeedingTableView onOpenTeamModal={(tId) => setEditTeamId(tId)} />
        )}

        {activeTab === 'tiebreakers' && (
          <TiebreakerRulesView onEditTiebreakers={handleOpenTiebreakerEditor} />
        )}

        {activeTab === 'admin' && (
          <ConvenorAdminView
            onOpenScoreModal={(m) => {
              if (!isPreviewMode) setScoreModalMatch(m);
            }}
            onOpenTeamModal={(tId) => setEditTeamId(tId)}
            requestedSubTab={adminSectionNav}
          />
        )}
      </main>

      {/* Dynamic Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-xs text-slate-500 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <button
              type="button"
              onClick={() => (isPreviewMode ? exitTournamentPreview() : goHome())}
              className="flex items-center gap-1.5 hover:opacity-85 transition-opacity"
            >
              <ScoreBoxMark variant="light" className="h-4.5 w-auto shrink-0" />
              <span className="font-display font-extrabold text-[#0b2341]">
                {siteDefaults.hubTitle || 'ScoreBox'}
              </span>
            </button>
            <span className="text-slate-300">·</span>
            <span className="font-bold text-t-primary">{tournament.name}</span>
            {tournament.mainVenue && (
              <>
                <span className="text-slate-300">·</span>
                <span className="text-slate-600 font-medium">
                  Host: {tournament.mainVenue}
                  {tournament.location ? ` (${tournament.location})` : ''}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-slate-500 text-[11px]">
            {isPreviewMode ? (
              <>
                <span className="text-sky-800 font-semibold flex items-center gap-1">
                  <Save className="w-3 h-3 text-sky-700" />
                  <span>Preview Draft · Auto-Saved Locally</span>
                </span>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setIsRegulationsOpen(true)}
                  className="hover:text-sky-700 transition-colors font-medium"
                >
                  Rules &amp; Info
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={handleTriggerUploadLive}
                  className="text-[#0b2341] hover:underline font-bold"
                >
                  Launch Tournament
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => goHome()}
                  className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-sky-300 text-[#0b2341] font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Want to host your own tournament?
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setIsShareOpen(true)}
                  className="hover:text-sky-700 transition-colors font-medium"
                >
                  Share Spectator Link
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setIsRegulationsOpen(true)}
                  className="hover:text-sky-700 transition-colors font-medium"
                >
                  Rules &amp; Info
                </button>
                <span>·</span>
                {isAdmin ? (
                  <span className="text-emerald-700 font-bold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Convenor Editor Active
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsLoginOpen(true)}
                    className="text-slate-400 hover:text-slate-600 flex items-center gap-1 transition-colors"
                    title="Convenor Administration"
                  >
                    <Lock className="w-3 h-3 text-slate-400" />
                    <span>Convenor Sign-In</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </footer>

      <LoginModal
        isOpen={!isPreviewMode && isLoginOpen}
        onClose={() => {
          setIsLoginOpen(false);
          setPendingAdminSwitch(false);
        }}
        onSuccess={() => {
          if (isAdmin) {
            setActiveTab('admin');
          } else {
            setPendingAdminSwitch(true);
          }
        }}
      />

      <ShareModal
        isOpen={!isPreviewMode && isShareOpen}
        onClose={() => setIsShareOpen(false)}
      />

      <RegulationsModal
        isOpen={isRegulationsOpen}
        onClose={() => setIsRegulationsOpen(false)}
      />

      <AdminScoreModal
        match={isPreviewMode ? null : scoreModalMatch}
        onClose={() => setScoreModalMatch(null)}
        onSaved={(msg) => setTeamSaveToast(msg)}
      />

      <AdminTeamModal
        teamId={editTeamId}
        onClose={() => setEditTeamId(null)}
        onSaved={(msg) => setTeamSaveToast(msg)}
      />

      <ExportResultsModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        onExported={(msg) => setTeamSaveToast(msg)}
      />

      {isPreviewMode && isLaunchKeyModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="launch-key-modal-title"
        >
          <form
            onSubmit={handleConfirmLaunchKeyUpload}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#0b2341]" />
                <h2
                  id="launch-key-modal-title"
                  className="font-display text-lg font-extrabold text-[#0b2341]"
                >
                  Enter Tournament Launch Key
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsLaunchKeyModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Enter your single-use launch key to publish this tournament live. Need a key?{' '}
              <button
                type="button"
                onClick={() => setIsRequestKeyOpen(true)}
                className="font-semibold text-sky-700 hover:underline cursor-pointer"
              >
                Request key
              </button>
              .
            </p>

            <div>
              <label
                htmlFor="preview-launch-key-input"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Single-Use Launch Key
              </label>
              <input
                id="preview-launch-key-input"
                type="text"
                autoFocus
                required
                value={previewLaunchKey}
                onChange={(e) => {
                  setPreviewLaunchKey(e.target.value.toUpperCase());
                  setLaunchKeyModalError(null);
                }}
                placeholder="SB-XXXX-XXXX"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold tracking-wider uppercase text-[#0b2341] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
              />
            </div>

            {launchKeyModalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {launchKeyModalError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsLaunchKeyModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUploadingDraft}
                className="px-5 py-2 rounded-xl bg-[#0b2341] hover:bg-[#07172b] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <UploadCloud className="w-3.5 h-3.5 text-sky-400" />
                <span>{isUploadingDraft ? 'Uploading Live...' : 'Verify & Upload Live'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <RequestKeyModal
        isOpen={isRequestKeyOpen}
        onClose={() => setIsRequestKeyOpen(false)}
      />

      {teamSaveToast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-t-primary text-t-primary-fg px-4 py-3 rounded-xl shadow-xl border border-t-accent/60 flex items-center gap-2.5 text-xs font-bold"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="flex-1">{teamSaveToast}</span>
          <button
            type="button"
            onClick={() => setTeamSaveToast(null)}
            className="text-t-accent hover:opacity-80 text-[11px] font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TournamentProvider>
        <TournamentApp />
      </TournamentProvider>
    </ErrorBoundary>
  );
}
