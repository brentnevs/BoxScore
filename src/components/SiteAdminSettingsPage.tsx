import React, { useEffect, useMemo, useState } from 'react';
import { ScoreBoxMark } from './ScoreBoxBrand';
import {
  DEFAULT_SITE_DEFAULTS,
  MAIN_SITE_ADMIN_EMAIL,
  SiteDefaultsSettings,
  useTournament,
  extractSaveErrorMessage,
} from '../context/TournamentContext';
import { LaunchKey } from '../types/billing';
import { TournamentFormatMode } from '../types/tournament';
import { TOURNAMENT_THEME_PRESETS } from '../utils/themeUtils';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Sliders,
  Trash2,
  Trophy,
} from 'lucide-react';

type AdminSettingsSection = 'keys' | 'tournaments' | 'defaults';

const FORMAT_OPTIONS: { value: TournamentFormatMode; label: string }[] = [
  { value: 'pool_then_bracket', label: 'Pool Play -> Bracket' },
  { value: 'pool_repool_bracket', label: 'Pools -> Re-Pools -> Bracket' },
  { value: 'power_pools_bracket', label: 'Power Pools -> Bracket' },
  { value: 'pool_placement', label: 'Pools -> Placement Brackets' },
  { value: 'bracket_only', label: 'Single-Elimination Bracket' },
  { value: 'double_elimination', label: 'Double-Elimination Bracket' },
  { value: 'pool_only', label: 'Single Round-Robin Pools' },
  { value: 'round_robin_double', label: 'Double Round-Robin League' },
  { value: 'custom', label: 'Custom / Hybrid Draw' },
];

export const SiteAdminSettingsPage: React.FC = () => {
  const {
    isSuperAdmin,
    userEmail,
    userDisplayName,
    convenorUid,
    goHome,
    logout,
    openTournament,
    deleteTournament,
    getShareableUrl,
    launchKeys,
    launchKeysError,
    generateLaunchKey,
    deleteLaunchKey,
    siteDefaults,
    saveSiteDefaults,
    allSiteTournaments,
    allSiteTournamentsLoading,
    allSiteTournamentsError,
  } = useTournament();

  const [activeSection, setActiveSection] = useState<AdminSettingsSection>('keys');

  // Launch Keys state
  const [keyLabel, setKeyLabel] = useState('');
  const [isGeneratingKey, setIsGeneratingKey] = useState(false);
  const [latestGeneratedKey, setLatestGeneratedKey] = useState<LaunchKey | null>(null);
  const [keyMsg, setKeyMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [keySearch, setKeySearch] = useState('');
  const [keyFilter, setKeyFilter] = useState<'all' | 'active' | 'used'>('all');
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [deletingKeyId, setDeletingKeyId] = useState<string | null>(null);

  // Hosted Tournaments state
  const [tournamentSearch, setTournamentSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [oversightMsg, setOversightMsg] = useState<{ text: string; error?: boolean } | null>(null);

  // Site Defaults state
  const [defaultsDraft, setDefaultsDraft] = useState<Omit<SiteDefaultsSettings, 'updatedAt'>>({
    hubTitle: siteDefaults.hubTitle,
    defaultSubtitle: siteDefaults.defaultSubtitle,
    defaultFormat: siteDefaults.defaultFormat,
    defaultPoolBestOf: siteDefaults.defaultPoolBestOf,
    defaultPlayoffBestOf: siteDefaults.defaultPlayoffBestOf,
    defaultThemePresetId: siteDefaults.defaultThemePresetId,
    accessContactNote: siteDefaults.accessContactNote,
  });
  const [isSavingDefaults, setIsSavingDefaults] = useState(false);
  const [defaultsMsg, setDefaultsMsg] = useState<{ text: string; error?: boolean } | null>(null);

  useEffect(() => {
    setDefaultsDraft({
      hubTitle: siteDefaults.hubTitle,
      defaultSubtitle: siteDefaults.defaultSubtitle,
      defaultFormat: siteDefaults.defaultFormat,
      defaultPoolBestOf: siteDefaults.defaultPoolBestOf,
      defaultPlayoffBestOf: siteDefaults.defaultPlayoffBestOf,
      defaultThemePresetId: siteDefaults.defaultThemePresetId,
      accessContactNote: siteDefaults.accessContactNote,
    });
  }, [siteDefaults]);

  const availableKeysCount = useMemo(
    () => launchKeys.filter((k) => k.status === 'active').length,
    [launchKeys]
  );
  const usedKeysCount = useMemo(
    () => launchKeys.filter((k) => k.status === 'used').length,
    [launchKeys]
  );

  const filteredKeys = useMemo(() => {
    const q = keySearch.trim().toLowerCase();
    return launchKeys.filter((k) => {
      if (keyFilter !== 'all' && k.status !== keyFilter) return false;
      if (!q) return true;
      return (
        k.key.toLowerCase().includes(q) ||
        (k.label || '').toLowerCase().includes(q) ||
        (k.usedByEmail || '').toLowerCase().includes(q) ||
        (k.usedTournamentName || '').toLowerCase().includes(q)
      );
    });
  }, [launchKeys, keySearch, keyFilter]);

  const filteredTournaments = useMemo(() => {
    const q = tournamentSearch.trim().toLowerCase();
    if (!q) return allSiteTournaments;
    return allSiteTournaments.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        (t.ownerEmail || '').toLowerCase().includes(q) ||
        (t.location || '').toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
    );
  }, [allSiteTournaments, tournamentSearch]);

  const handleCopyText = async (
    value: string,
    id: string,
    setter: React.Dispatch<React.SetStateAction<string | null>>
  ) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {}
    setter(id);
    window.setTimeout(() => setter((prev) => (prev === id ? null : prev)), 2200);
  };

  const handleGenerateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setKeyMsg(null);
    setIsGeneratingKey(true);
    const res = await generateLaunchKey(keyLabel.trim());
    setIsGeneratingKey(false);
    if (res.ok && res.launchKey) {
      setLatestGeneratedKey(res.launchKey);
      setKeyLabel('');
      setKeyMsg({ text: `Single-use key ${res.launchKey.key} created.` });
      try {
        await navigator.clipboard.writeText(res.launchKey.key);
        setCopiedKeyId(res.launchKey.key);
        window.setTimeout(
          () => setCopiedKeyId((prev) => (prev === res.launchKey?.key ? null : prev)),
          2400
        );
      } catch {}
    } else {
      setKeyMsg({ text: res.error || 'Could not generate key.', error: true });
    }
  };

  const handleDeleteKey = async (key: string) => {
    setKeyMsg(null);
    setDeletingKeyId(key);
    const res = await deleteLaunchKey(key);
    setDeletingKeyId(null);
    setConfirmDeleteKey(null);
    if (res.ok) {
      if (latestGeneratedKey?.key === key) {
        setLatestGeneratedKey(null);
      }
      setKeyMsg({ text: `Deleted key ${key}.` });
    } else {
      setKeyMsg({ text: res.error || 'Could not delete key.', error: true });
    }
  };

  const handleDeleteTournament = async (id: string, name: string) => {
    setOversightMsg(null);
    setDeletingId(id);
    try {
      await deleteTournament(id);
      setConfirmDeleteId(null);
      setOversightMsg({ text: `Deleted "${name}" from the site.` });
    } catch (err) {
      setOversightMsg({ text: extractSaveErrorMessage(err), error: true });
    } finally {
      setDeletingId(null);
    }
  };

  const handleSaveDefaults = async (e: React.FormEvent) => {
    e.preventDefault();
    setDefaultsMsg(null);
    setIsSavingDefaults(true);
    const res = await saveSiteDefaults(defaultsDraft);
    setIsSavingDefaults(false);
    if (res.ok) {
      setDefaultsMsg({ text: 'Site defaults saved.' });
    } else {
      setDefaultsMsg({ text: res.error || 'Could not save defaults.', error: true });
    }
  };

  const handleResetDefaults = () => {
    setDefaultsDraft({
      hubTitle: DEFAULT_SITE_DEFAULTS.hubTitle,
      defaultSubtitle: DEFAULT_SITE_DEFAULTS.defaultSubtitle,
      defaultFormat: DEFAULT_SITE_DEFAULTS.defaultFormat,
      defaultPoolBestOf: DEFAULT_SITE_DEFAULTS.defaultPoolBestOf,
      defaultPlayoffBestOf: DEFAULT_SITE_DEFAULTS.defaultPlayoffBestOf,
      defaultThemePresetId: DEFAULT_SITE_DEFAULTS.defaultThemePresetId,
      accessContactNote: DEFAULT_SITE_DEFAULTS.accessContactNote,
    });
  };

  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <Lock className="w-10 h-10 text-rose-500 mx-auto" />
          <h1 className="font-display text-xl font-bold text-slate-900">
            Site Administrator Access Required
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            This page is restricted to the site owner ({MAIN_SITE_ADMIN_EMAIL}).
          </p>
          <button
            type="button"
            onClick={goHome}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b2341] hover:bg-[#07172b] text-white text-xs font-bold transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-sky-400" />
            <span>Back to Home</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={goHome}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <ScoreBoxMark variant="light" className="h-6 w-auto shrink-0" />
            <span className="font-display text-lg font-extrabold tracking-tight text-[#0b2341]">
              {siteDefaults.hubTitle || 'ScoreBox'}
            </span>
          </button>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <ShieldCheck className="w-4 h-4 text-sky-700" />
              <span>{userDisplayName || userEmail}</span>
            </span>
            <button
              type="button"
              onClick={goHome}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Site</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Title + Summary Metrics */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-700">
              <Settings className="w-3.5 h-3.5" />
              <span>Site Admin</span>
            </div>
            <h1 className="font-display text-2xl font-extrabold text-[#0b2341] tracking-tight">
              Launch Keys &amp; Site Controls
            </h1>
            <p className="text-sm text-slate-600">
              Generate a single-use launch key for each new tournament and copy it to send to the organizer.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-center">
              <div className="font-display text-xl font-extrabold text-[#0b2341] tabular-nums">
                {availableKeysCount}
              </div>
              <div className="text-[11px] font-medium text-slate-500">Available Keys</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-center">
              <div className="font-display text-xl font-extrabold text-slate-700 tabular-nums">
                {usedKeysCount}
              </div>
              <div className="text-[11px] font-medium text-slate-500">Used Keys</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-center">
              <div className="font-display text-xl font-extrabold text-slate-700 tabular-nums">
                {allSiteTournaments.length}
              </div>
              <div className="text-[11px] font-medium text-slate-500">Tournaments</div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'keys' as const, label: `Launch Keys (${launchKeys.length})`, icon: KeyRound },
            { id: 'tournaments' as const, label: `Hosted Tournaments (${allSiteTournaments.length})`, icon: Globe },
            { id: 'defaults' as const, label: 'Site Defaults', icon: Sliders },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0b2341] text-white border-[#0b2341]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-sky-400' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* SECTION 1: SINGLE-USE LAUNCH KEYS */}
        {activeSection === 'keys' && (
          <div className="space-y-6">
            {/* Generate Key Card */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0b2341]">
                    Generate Single-Use Launch Key
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Each key launches one live tournament and automatically marks itself Used once submitted.
                  </p>
                </div>
              </div>

              <form onSubmit={handleGenerateKey} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  maxLength={120}
                  value={keyLabel}
                  onChange={(e) => setKeyLabel(e.target.value)}
                  placeholder="Optional organizer or event note (e.g. Oakridge Boys Invitational)"
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={isGeneratingKey}
                  className="px-5 py-2.5 rounded-xl bg-[#0b2341] hover:bg-[#07172b] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4 text-sky-400" />
                  <span>{isGeneratingKey ? 'Generating...' : 'Generate New Key'}</span>
                </button>
              </form>

              {(launchKeysError || keyMsg) && (
                <div
                  className={`p-3 rounded-xl text-xs font-medium border ${
                    launchKeysError || keyMsg?.error
                      ? 'bg-rose-50 text-rose-800 border-rose-200'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  {launchKeysError || keyMsg?.text}
                </div>
              )}

              {latestGeneratedKey && (
                <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-sky-800">
                      Ready to Send (Copied to Clipboard)
                    </div>
                    <div className="font-mono text-xl font-extrabold text-[#0b2341] tracking-wider mt-0.5">
                      {latestGeneratedKey.key}
                    </div>
                    {latestGeneratedKey.label && (
                      <div className="text-xs text-slate-600 mt-0.5">{latestGeneratedKey.label}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        latestGeneratedKey.key,
                        latestGeneratedKey.key,
                        setCopiedKeyId
                      )
                    }
                    className="px-4 py-2 rounded-lg bg-[#0b2341] hover:bg-[#07172b] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
                  >
                    {copiedKeyId === latestGeneratedKey.key ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-sky-400" />
                        <span>Copy Key</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </section>

            {/* Launch Keys List */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="font-display text-base font-bold text-[#0b2341]">
                  All Keys ({filteredKeys.length})
                </h3>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
                    {(['all', 'active', 'used'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setKeyFilter(status)}
                        className={`px-2.5 py-1 rounded-md font-semibold capitalize transition-colors ${
                          keyFilter === status
                            ? 'bg-white text-[#0b2341] shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {status === 'active' ? 'Available' : status === 'used' ? 'Used' : 'All'}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={keySearch}
                      onChange={(e) => setKeySearch(e.target.value)}
                      placeholder="Search key, note, or email..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </div>
              </div>

              {filteredKeys.length === 0 ? (
                <div className="p-8 text-center border border-dashed border-slate-200 rounded-xl space-y-1.5">
                  <KeyRound className="w-7 h-7 text-slate-300 mx-auto" />
                  <div className="text-sm font-bold text-slate-800">
                    {launchKeys.length === 0 ? 'No keys generated yet' : 'No matching keys'}
                  </div>
                  <p className="text-xs text-slate-500">
                    {launchKeys.length === 0
                      ? 'Click Generate New Key above to create your first single-use launch key.'
                      : 'Try clearing your search or switching the status filter.'}
                  </p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
                  {filteredKeys.map((item) => {
                    const isUsed = item.status === 'used';
                    const isCopied = copiedKeyId === item.key;
                    return (
                      <div
                        key={item.key}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-extrabold text-[#0b2341] tracking-wide">
                              {item.key}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                isUsed
                                  ? 'bg-slate-100 text-slate-600 border border-slate-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {isUsed ? 'Used' : 'Available'}
                            </span>
                            {item.label && (
                              <span className="text-xs font-medium text-slate-700 truncate">
                                {item.label}
                              </span>
                            )}
                          </div>

                          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span>Created {item.createdAt.slice(0, 10)}</span>
                            {isUsed && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>
                                  Used by{' '}
                                  <strong className="text-slate-700">
                                    {item.usedByEmail || 'Organizer'}
                                  </strong>
                                </span>
                                {item.usedTournamentName && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    {item.usedTournamentId ? (
                                      <button
                                        type="button"
                                        onClick={() => openTournament(item.usedTournamentId!)}
                                        className="font-semibold text-sky-700 hover:underline"
                                      >
                                        {item.usedTournamentName}
                                      </button>
                                    ) : (
                                      <span className="font-semibold text-slate-700">
                                        {item.usedTournamentName}
                                      </span>
                                    )}
                                  </>
                                )}
                                {item.usedAt && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{item.usedAt.slice(0, 10)}</span>
                                  </>
                                )}
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {!isUsed && (
                            <button
                              type="button"
                              onClick={() => handleCopyText(item.key, item.key, setCopiedKeyId)}
                              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0b2341] text-xs font-bold flex items-center gap-1.5 transition-colors"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span className="text-emerald-700">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          )}

                          {confirmDeleteKey === item.key ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingKeyId === item.key}
                                onClick={() => handleDeleteKey(item.key)}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold"
                              >
                                {deletingKeyId === item.key ? '...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(null)}
                                className="px-2 py-1.5 text-[11px] text-slate-600 hover:text-slate-900"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(item.key)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              aria-label={`Delete key ${item.key}`}
                              title="Delete key"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* SECTION 2: ALL HOSTED TOURNAMENTS */}
        {activeSection === 'tournaments' && (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0b2341]">
                  Hosted Tournaments ({allSiteTournaments.length})
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Open any live tournament, copy its spectator link, or remove events.
                </p>
              </div>

              <div className="relative sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={tournamentSearch}
                  onChange={(e) => setTournamentSearch(e.target.value)}
                  placeholder="Search title, email, or ID..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            {(allSiteTournamentsError || oversightMsg) && (
              <div
                className={`p-3.5 rounded-xl text-xs font-medium border ${
                  allSiteTournamentsError || oversightMsg?.error
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
              >
                {allSiteTournamentsError || oversightMsg?.text}
              </div>
            )}

            {allSiteTournamentsLoading ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Loading hosted tournaments...
              </div>
            ) : filteredTournaments.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <Trophy className="w-8 h-8 text-slate-300 mx-auto" />
                <div className="text-sm font-bold text-slate-800">
                  {allSiteTournaments.length === 0
                    ? 'No tournaments found'
                    : 'No tournaments match your search'}
                </div>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
                {filteredTournaments.map((item) => {
                  const pct =
                    item.matchCount > 0
                      ? Math.round((item.completedMatchCount / item.matchCount) * 100)
                      : 0;
                  const isCopied = copiedId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-sm font-bold text-slate-900 truncate">
                            {item.name}
                          </h3>
                          <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] text-slate-600">
                            {item.id}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span>
                            Owner:{' '}
                            <strong className="text-slate-800">
                              {item.ownerEmail || 'Unknown'}
                            </strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.teamCount} Teams</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {item.completedMatchCount}/{item.matchCount} Matches ({pct}%)
                          </span>
                          {item.dates && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{item.dates}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(getShareableUrl(item.id), item.id, setCopiedId)
                          }
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Link</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => openTournament(item.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#0b2341] hover:bg-[#07172b] text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
                          <span>Open</span>
                        </button>

                        {confirmDeleteId === item.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === item.id}
                              onClick={() => handleDeleteTournament(item.id, item.name)}
                              className="px-2.5 py-1.5 text-[11px] font-bold bg-rose-600 text-white rounded-lg hover:bg-rose-700"
                            >
                              {deletingId === item.id ? '...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 text-[11px] text-slate-600 hover:text-slate-900"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            aria-label={`Delete ${item.name}`}
                            title="Delete tournament"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* SECTION 3: SITE DEFAULTS */}
        {activeSection === 'defaults' && (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="border-b border-slate-200 pb-4">
              <h2 className="font-display text-lg font-bold text-[#0b2341]">
                Hub Identity &amp; New-Tournament Defaults
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Starter defaults applied when organizers create a new tournament in Design Studio.
              </p>
            </div>

            {defaultsMsg && (
              <div
                className={`p-3.5 rounded-xl text-xs font-medium border ${
                  defaultsMsg.error
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
              >
                {defaultsMsg.text}
              </div>
            )}

            <form onSubmit={handleSaveDefaults} className="space-y-5 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">
                    Platform Hub Title
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={defaultsDraft.hubTitle}
                    onChange={(e) =>
                      setDefaultsDraft({ ...defaultsDraft, hubTitle: e.target.value })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">
                    Default Tournament Subtitle
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={defaultsDraft.defaultSubtitle}
                    onChange={(e) =>
                      setDefaultsDraft({ ...defaultsDraft, defaultSubtitle: e.target.value })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">
                    Default Format Mode
                  </label>
                  <select
                    value={defaultsDraft.defaultFormat}
                    onChange={(e) =>
                      setDefaultsDraft({
                        ...defaultsDraft,
                        defaultFormat: e.target.value as TournamentFormatMode,
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                  >
                    {FORMAT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">
                    Default Color Palette Preset
                  </label>
                  <select
                    value={defaultsDraft.defaultThemePresetId}
                    onChange={(e) =>
                      setDefaultsDraft({ ...defaultsDraft, defaultThemePresetId: e.target.value })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                  >
                    {TOURNAMENT_THEME_PRESETS.map((p) => (
                      <option key={p.presetId} value={p.presetId}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">
                    Default Pool Play Match Length
                  </label>
                  <select
                    value={defaultsDraft.defaultPoolBestOf}
                    onChange={(e) =>
                      setDefaultsDraft({
                        ...defaultsDraft,
                        defaultPoolBestOf: Number(e.target.value) as 3 | 5,
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                  >
                    <option value={3}>Best of 3 Sets</option>
                    <option value={5}>Best of 5 Sets</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">
                    Default Playoff Match Length
                  </label>
                  <select
                    value={defaultsDraft.defaultPlayoffBestOf}
                    onChange={(e) =>
                      setDefaultsDraft({
                        ...defaultsDraft,
                        defaultPlayoffBestOf: Number(e.target.value) as 3 | 5,
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                  >
                    <option value={3}>Best of 3 Sets</option>
                    <option value={5}>Best of 5 Sets</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1.5">
                  Launch Key Contact Note
                </label>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={defaultsDraft.accessContactNote}
                  onChange={(e) =>
                    setDefaultsDraft({ ...defaultsDraft, accessContactNote: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="text-[11px] text-slate-500">
                  {siteDefaults.updatedAt
                    ? `Last saved: ${new Date(siteDefaults.updatedAt).toLocaleString()}`
                    : 'Using factory site defaults'}
                  {convenorUid ? ` · Admin UID: ${convenorUid.slice(0, 10)}…` : ''}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleResetDefaults}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Form</span>
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingDefaults}
                    className="px-5 py-2 rounded-xl bg-[#0b2341] hover:bg-[#07172b] disabled:opacity-50 text-white font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <Save className="w-3.5 h-3.5 text-sky-400" />
                    <span>{isSavingDefaults ? 'Saving...' : 'Save Site Defaults'}</span>
                  </button>
                </div>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  );
};
