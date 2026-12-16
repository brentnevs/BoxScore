import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScoreBoxMark } from './ScoreBoxBrand';
import {
  CreateStudioDraft,
  CreateTournamentInput,
  useTournament,
  extractSaveErrorMessage,
} from '../context/TournamentContext';
import {
  TiebreakConfig,
  TournamentFormat,
  TournamentFormatMode,
  TournamentStructureConfig,
  TournamentTheme,
} from '../types/tournament';
import {
  DEFAULT_STRUCTURE_CONFIG,
  getStructureForFormat,
} from '../data/defaultData';
import {
  DEFAULT_TIEBREAK_CONFIG,
  POINTS_SYSTEM_META,
  TIEBREAK_PRESETS,
  cloneTiebreakPresetConfig,
  findMatchingTiebreakPreset,
  formatTiebreakStepShortLabel,
  normalizeTiebreakSteps,
} from '../utils/tiebreakerEngine';
import { TiebreakerBuilder } from './TiebreakerBuilder';
import {
  TOURNAMENT_THEME_PRESETS,
  DEFAULT_TOURNAMENT_THEME,
  buildThemeFromCustomColors,
  getContrastForeground,
} from '../utils/themeUtils';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  KeyRound,
  Link2,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Palette,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sliders,
  Trash2,
  Trophy,
  Upload,
  UploadCloud,
  Users,
} from 'lucide-react';
import { ConvenorManualModal } from './ConvenorManualModal';

async function compressLogoFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  if (typeof document === 'undefined' || dataUrl.length < 180_000) {
    return dataUrl;
  }

  return await new Promise<string>((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const maxDim = 220;
      let w = img.naturalWidth || 160;
      let h = img.naturalHeight || 160;
      if (w >= h && w > maxDim) {
        h = Math.max(1, Math.round((h * maxDim) / w));
        w = maxDim;
      } else if (h > w && h > maxDim) {
        w = Math.max(1, Math.round((w * maxDim) / h));
        h = maxDim;
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const webp = canvas.toDataURL('image/webp', 0.85);
      resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function formatModeLabel(format: TournamentFormat): string {
  switch (format) {
    case 'pool_repool_bracket':
      return 'Pools -> Re-Pools -> Bracket';
    case 'power_pools_bracket':
      return 'Power Pools -> Bracket';
    case 'pool_placement':
      return 'Pools -> Placement Brackets';
    case 'bracket_only':
      return 'Single-Elimination Bracket';
    case 'double_elimination':
      return 'Double-Elimination Bracket';
    case 'pool_only':
      return 'Round-Robin Pools';
    case 'round_robin_double':
      return 'Double Round-Robin';
    case 'custom':
      return 'Custom Format';
    case '20-team':
    case '16-team':
    case 'pool_then_bracket':
    default:
      return 'Pool Play -> Bracket';
  }
}

function normalizeFormatCategory(format: TournamentFormat): TournamentFormatMode {
  if (format === '20-team' || format === '16-team') return 'pool_then_bracket';
  return format;
}

function matchesFormatFilter(
  format: TournamentFormat,
  filter: 'all' | TournamentFormatMode
): boolean {
  if (filter === 'all') return true;
  const norm = normalizeFormatCategory(format);
  if (filter === 'pool_then_bracket') {
    return norm === 'pool_then_bracket' || norm === 'pool_placement';
  }
  if (filter === 'bracket_only') {
    return norm === 'bracket_only' || norm === 'double_elimination';
  }
  if (filter === 'pool_only') {
    return norm === 'pool_only' || norm === 'round_robin_double';
  }
  return norm === filter;
}

export const DesignPage: React.FC = () => {
  const {
    isAuthenticated,
    isSuperAdmin,
    canCreateTournament,
    licenseBlockReason,
    siteDefaults,
    myLeague,
    myCreatorRecord,
    openSiteAdminSettings,
    goHome,
    designSectionTarget,
    clearDesignSectionTarget,
    designPlanTarget,
    clearDesignPlanTarget,
    userEmail,
    userDisplayName,
    convenorUid,
    loginWithGoogle,
    loginWithGoogleRedirect,
    logout,
    loginError,
    authPopupBlocked,
    canUseRedirectAuth,
    myTournaments,
    myTournamentsLoading,
    myTournamentsError,
    createTournament,
    deleteTournament,
    openTournament,
    getShareableUrl,
    createStudioDraft,
    enterTournamentPreview,
    savedPreviewDrafts,
    resumePreviewDraft,
    deletePreviewDraft,
    uploadPreviewDraft,
    previewReturnToBilling,
    clearPreviewReturnToBilling,
  } = useTournament();

  const createSectionRef = useRef<HTMLElement | null>(null);
  const mySectionRef = useRef<HTMLElement | null>(null);
  const billingSectionRef = useRef<HTMLDivElement | null>(null);
  const hasEditedDefaultsRef = useRef<boolean>(Boolean(createStudioDraft));

  // My Tournaments filter & search state
  const [searchQuery, setSearchQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<'all' | TournamentFormatMode>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [brokenLogoIds, setBrokenLogoIds] = useState<Record<string, boolean>>({});
  const [uploadingDraftId, setUploadingDraftId] = useState<string | null>(null);
  const [confirmDeleteDraftId, setConfirmDeleteDraftId] = useState<string | null>(null);
  const [draftActionError, setDraftActionError] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState<boolean>(false);

  // Auth & manual modal state
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isManualOpen, setIsManualOpen] = useState(false);

  // Create Tournament Studio state (hydrated from createStudioDraft when returning from Setup Preview)
  const [name, setName] = useState(createStudioDraft?.name ?? 'Autumn Classic Invitational');
  const [subtitle, setSubtitle] = useState(createStudioDraft?.subtitle ?? siteDefaults.defaultSubtitle);
  const [mainVenue, setMainVenue] = useState(
    createStudioDraft?.mainVenue ?? 'Central Athletics Complex'
  );
  const [location, setLocation] = useState(createStudioDraft?.location ?? 'Metro City');
  const [dates, setDates] = useState(createStudioDraft?.dates ?? 'November 14 – 15, 2026');
  const [courtsText, setCourtsText] = useState(
    createStudioDraft?.courtsText ?? 'Court 1, Court 2, Court 3, Court 4'
  );

  const [formatMode, setFormatMode] = useState<TournamentFormatMode>(
    createStudioDraft?.formatMode ?? siteDefaults.defaultFormat
  );
  const [teamCount, setTeamCount] = useState<number>(
    createStudioDraft?.teamCount ?? getStructureForFormat(siteDefaults.defaultFormat).teamCount
  );
  const [poolCount, setPoolCount] = useState<number>(
    createStudioDraft?.poolCount ?? getStructureForFormat(siteDefaults.defaultFormat).poolCount
  );
  const [poolBestOf, setPoolBestOf] = useState<3 | 5>(
    createStudioDraft?.poolBestOf ?? siteDefaults.defaultPoolBestOf
  );
  const [playoffBestOf, setPlayoffBestOf] = useState<3 | 5>(
    createStudioDraft?.playoffBestOf ?? siteDefaults.defaultPlayoffBestOf
  );
  const [includeConsolationBracket, setIncludeConsolationBracket] = useState<boolean>(
    createStudioDraft?.includeConsolationBracket ??
      getStructureForFormat(siteDefaults.defaultFormat).includeConsolationBracket
  );
  const [includeBronzeMatch, setIncludeBronzeMatch] = useState<boolean>(
    createStudioDraft?.includeBronzeMatch ??
      getStructureForFormat(siteDefaults.defaultFormat).includeBronzeMatch
  );
  const [tiebreakPresetId, setTiebreakPresetId] = useState<string>(
    createStudioDraft?.tiebreakPresetId ?? TIEBREAK_PRESETS[0].id
  );
  const [customTiebreakConfig, setCustomTiebreakConfig] = useState<TiebreakConfig>(() =>
    createStudioDraft?.customTiebreakConfig
      ? {
          ...createStudioDraft.customTiebreakConfig,
          criteriaOrder: [...createStudioDraft.customTiebreakConfig.criteriaOrder],
          steps: normalizeTiebreakSteps(createStudioDraft.customTiebreakConfig),
        }
      : {
          ...TIEBREAK_PRESETS[0].config,
          criteriaOrder: [...TIEBREAK_PRESETS[0].config.criteriaOrder],
          steps: normalizeTiebreakSteps(TIEBREAK_PRESETS[0].config),
        }
  );
  const [showCustomTiebreakers, setShowCustomTiebreakers] = useState<boolean>(
    createStudioDraft?.showCustomTiebreakers ?? false
  );

  const [theme, setTheme] = useState<TournamentTheme>(
    () =>
      createStudioDraft?.theme ||
      TOURNAMENT_THEME_PRESETS.find((p) => p.presetId === siteDefaults.defaultThemePresetId) || {
        ...DEFAULT_TOURNAMENT_THEME,
      }
  );
  const [logoUrl, setLogoUrl] = useState<string>(createStudioDraft?.logoUrl ?? '');
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    if (hasEditedDefaultsRef.current) return;
    const presetStruct = getStructureForFormat(siteDefaults.defaultFormat);
    const presetTheme = TOURNAMENT_THEME_PRESETS.find(
      (p) => p.presetId === siteDefaults.defaultThemePresetId
    );
    setSubtitle(siteDefaults.defaultSubtitle);
    setFormatMode(siteDefaults.defaultFormat);
    setTeamCount(presetStruct.teamCount);
    setPoolCount(presetStruct.poolCount);
    setIncludeConsolationBracket(presetStruct.includeConsolationBracket);
    setIncludeBronzeMatch(presetStruct.includeBronzeMatch);
    setPoolBestOf(siteDefaults.defaultPoolBestOf);
    setPlayoffBestOf(siteDefaults.defaultPlayoffBestOf);
    if (presetTheme) setTheme({ ...presetTheme });
  }, [siteDefaults]);

  useEffect(() => {
    if (!previewReturnToBilling) return;
    window.setTimeout(() => {
      if (billingSectionRef.current) {
        billingSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (mySectionRef.current) {
        mySectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
    clearPreviewReturnToBilling();
  }, [previewReturnToBilling, clearPreviewReturnToBilling]);

  useEffect(() => {
    if (!designSectionTarget) return;
    if (designSectionTarget === 'billing') {
      window.setTimeout(() => {
        if (billingSectionRef.current) {
          billingSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          mySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else if (designSectionTarget === 'dashboard') {
      window.setTimeout(() => {
        mySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else if (designSectionTarget === 'create') {
      window.setTimeout(() => {
        createSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
    clearDesignSectionTarget();
  }, [designSectionTarget, clearDesignSectionTarget]);

  useEffect(() => {
    if (!designPlanTarget) return;
    window.setTimeout(() => {
      billingSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    clearDesignPlanTarget();
  }, [designPlanTarget, clearDesignPlanTarget]);

  const scrollTo = (ref: React.RefObject<HTMLElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFormatPresetSelect = (mode: TournamentFormatMode) => {
    hasEditedDefaultsRef.current = true;
    setFormatMode(mode);
    const preset = getStructureForFormat(mode);
    setTeamCount(preset.teamCount);
    setPoolCount(preset.poolCount);
    setIncludeConsolationBracket(preset.includeConsolationBracket);
    setIncludeBronzeMatch(preset.includeBronzeMatch);
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressLogoFile(file);
      setLogoUrl(compressed);
    } catch {
      setCreateError('Unable to read the selected image file.');
    }
    e.target.value = '';
  };

  const handleCopyShareLink = async (id: string) => {
    const url = getShareableUrl(id);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2500);
    } catch {
      setCopiedId(id);
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText('brent.nevills@gmail.com');
    } catch {}
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2200);
  };

  const handleSignIn = async () => {
    setIsSigningIn(true);
    await loginWithGoogle();
    setIsSigningIn(false);
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setDashboardError(null);
    try {
      await deleteTournament(id);
      setConfirmDeleteId(null);
    } catch (err) {
      setDashboardError(extractSaveErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  const handleUploadSavedDraft = async (draftId: string) => {
    setDraftActionError(null);
    setUploadingDraftId(draftId);
    try {
      if (!isAuthenticated) {
        const ok = await loginWithGoogle();
        if (!ok) {
          setUploadingDraftId(null);
          return;
        }
      }
      const created = await uploadPreviewDraft(draftId);
      openTournament(created.id);
    } catch (err) {
      setDraftActionError(extractSaveErrorMessage(err));
    } finally {
      setUploadingDraftId(null);
    }
  };

  const buildStudioPayload = (): {
    input: CreateTournamentInput;
    draft: CreateStudioDraft;
  } => {
    const venues = courtsText
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);

    const safeTeams = Math.max(2, Math.min(64, Number(teamCount) || 16));
    const isDirectBracket =
      formatMode === 'bracket_only' || formatMode === 'double_elimination';
    const isPoolOnly =
      formatMode === 'pool_only' || formatMode === 'round_robin_double';
    const safePools = isDirectBracket
      ? 1
      : Math.max(1, Math.min(8, Math.min(safeTeams, Number(poolCount) || 4)));

    const baseStruct = getStructureForFormat(formatMode);
    const structureConfig: TournamentStructureConfig = {
      ...DEFAULT_STRUCTURE_CONFIG,
      ...baseStruct,
      formatMode,
      teamCount: safeTeams,
      poolCount: safePools,
      poolAdvanceChampCount: isPoolOnly
        ? 1
        : formatMode === 'power_pools_bracket'
        ? 1
        : Math.max(1, Math.min(2, Math.floor(safeTeams / safePools))),
      includeConsolationBracket:
        isPoolOnly || formatMode === 'double_elimination'
          ? false
          : formatMode === 'pool_placement'
          ? true
          : includeConsolationBracket,
      poolAdvanceConsolCount:
        (includeConsolationBracket || formatMode === 'pool_placement') &&
        Math.floor(safeTeams / safePools) >= 4
          ? 2
          : 1,
      includeBronzeMatch:
        isPoolOnly || formatMode === 'double_elimination' ? false : includeBronzeMatch,
      poolBestOf,
      playoffBestOf,
    };

    const selectedTiebreak: TiebreakConfig = customTiebreakConfig || DEFAULT_TIEBREAK_CONFIG;

    const input: CreateTournamentInput = {
      name: name.trim() || 'Championship Tournament Preview',
      subtitle: subtitle.trim(),
      mainVenue: mainVenue.trim(),
      location: location.trim(),
      dates: dates.trim(),
      venues: venues.length > 0 ? venues : ['Court 1', 'Court 2', 'Court 3', 'Court 4'],
      theme,
      logoUrl,
      structureConfig,
      tiebreakConfig: selectedTiebreak,
      populateSampleTeams: false,
    };

    const draft: CreateStudioDraft = {
      name,
      subtitle,
      mainVenue,
      location,
      dates,
      courtsText,
      formatMode,
      teamCount,
      poolCount,
      poolBestOf,
      playoffBestOf,
      includeConsolationBracket,
      includeBronzeMatch,
      tiebreakPresetId,
      customTiebreakConfig,
      showCustomTiebreakers,
      theme,
      logoUrl,
    };

    return { input, draft };
  };

  const handlePreviewTournament = () => {
    setCreateError(null);
    const { input, draft } = buildStudioPayload();
    enterTournamentPreview(input, draft);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (!isAuthenticated) {
      setIsSigningIn(true);
      const ok = await loginWithGoogle();
      setIsSigningIn(false);
      if (!ok) return;
      if (!name.trim()) {
        setCreateError('Signed in! Enter a tournament title to launch.');
        return;
      }
    }

    if (!name.trim()) {
      setCreateError('Please enter a tournament title.');
      return;
    }

    setIsCreating(true);
    try {
      const { input } = buildStudioPayload();
      const created = await createTournament(input);
      openTournament(created.id);
    } catch (err) {
      setCreateError(extractSaveErrorMessage(err));
    } finally {
      setIsCreating(false);
    }
  };

  const filteredTournaments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return myTournaments.filter((t) => {
      if (!matchesFormatFilter(t.format, formatFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        (t.location || '').toLowerCase().includes(q) ||
        (t.mainVenue || '').toLowerCase().includes(q) ||
        (t.dates || '').toLowerCase().includes(q)
      );
    });
  }, [myTournaments, searchQuery, formatFilter]);

  const isSelectedDirectBracket =
    formatMode === 'bracket_only' || formatMode === 'double_elimination';
  const isSelectedPoolOnly =
    formatMode === 'pool_only' || formatMode === 'round_robin_double';

  const previewPrimaryFg = getContrastForeground(theme.primary);
  const previewAccentFg = getContrastForeground(theme.accent);

  const previewVenuesCount = Math.max(
    1,
    courtsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean).length
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col">
      {/* Three-Zone Top Navigation Bar */}
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Unboxed SB Logo + ScoreBox Brand Wordmark */}
          <button
            type="button"
            onClick={goHome}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-md"
          >
            <ScoreBoxMark variant="light" className="h-6 sm:h-7 w-auto shrink-0" />
            <span className="font-display text-lg font-extrabold tracking-tight text-[#0b2341]">
              {siteDefaults.hubTitle || 'ScoreBox'}
            </span>
          </button>

          {/* Zone 2: Clean Typography Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={goHome}
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 py-1 hover:underline underline-offset-4 flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
              <span>Overview</span>
            </button>
            <button
              type="button"
              onClick={() => scrollTo(createSectionRef)}
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 py-1 hover:underline underline-offset-4"
            >
              Design Studio
            </button>
            <button
              type="button"
              onClick={() => scrollTo(mySectionRef)}
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 py-1 hover:underline underline-offset-4"
            >
              My Tournaments
            </button>
            <button
              type="button"
              onClick={() => setIsManualOpen(true)}
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 py-1 hover:underline underline-offset-4"
            >
              Manual
            </button>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={openSiteAdminSettings}
                className="text-sky-700 hover:text-sky-900 font-semibold transition-colors whitespace-nowrap shrink-0 py-1 flex items-center gap-1.5 hover:underline underline-offset-4"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Site Admin</span>
              </button>
            )}
          </nav>

          {/* Zone 3: Single Primary Account Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            {isAuthenticated ? (
              <div className="flex items-center gap-2.5">
                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={openSiteAdminSettings}
                    className="md:hidden px-3 py-2 text-xs font-bold text-white bg-[#0b2341] hover:bg-[#07172b] rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    title="Open Main Site Administrator Settings Page"
                  >
                    <Settings className="w-3.5 h-3.5 text-sky-400" />
                    <span>Admin</span>
                  </button>
                )}
                <span className="hidden lg:inline text-xs font-medium text-slate-600 max-w-[200px] truncate">
                  {userEmail}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={isSigningIn}
                className="px-4 py-2 text-xs font-bold text-white bg-[#0b2341] hover:bg-[#07172b] rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <LogIn className="w-3.5 h-3.5 text-sky-400" />
                <span>{isSigningIn ? 'Signing In...' : 'Sign in with Google'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Compact Workspace Header Bar */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <button
                  type="button"
                  onClick={goHome}
                  className="hover:text-[#0b2341] transition-colors flex items-center gap-1 font-semibold"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to ScoreBox Overview</span>
                </button>
                <span aria-hidden="true">·</span>
                <span>Tournament Design Studio &amp; Dashboard</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0b2341] tracking-tight">
                Design Your Tournament
              </h1>
              <p className="text-sm text-slate-600 max-w-2xl">
                Choose your format, OFSAA/OVA tiebreaker rules, courts, and palette. Build and edit everything in Interactive Preview, save drafts locally, and upload live once ready.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsManualOpen(true)}
                className="px-3.5 py-2 text-xs font-bold text-[#0b2341] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-700" />
                <span>Convenor Manual</span>
              </button>
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => scrollTo(mySectionRef)}
                  className="px-4 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 tabular-nums"
                >
                  <span>My Tournaments ({myTournaments.length})</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                </button>
              )}
              {isAuthenticated && !canCreateTournament && !isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    billingSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#0b2341] hover:bg-[#07172b] rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Mail className="w-3.5 h-3.5 text-sky-400" />
                  <span>Pricing &amp; Options</span>
                </button>
              )}
            </div>
          </div>

          {loginError && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-5">
              <div className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <span>{loginError}</span>
                {authPopupBlocked && canUseRedirectAuth && (
                  <button
                    type="button"
                    onClick={() => void loginWithGoogleRedirect()}
                    className="px-3 py-1 rounded-md bg-rose-700 hover:bg-rose-800 text-white font-bold text-[11px] transition-colors shrink-0"
                  >
                    Use Redirect Sign-In Instead
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Create a Tournament Studio Section */}
        <section
          ref={createSectionRef}
          className="bg-white border-b border-slate-200 py-10 lg:py-12"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <form
              onSubmit={handleCreateSubmit}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              {/* Left Builder Controls */}
              <div className="lg:col-span-8 space-y-8">
                {/* 01. Event Identity & Venue */}
                <div className="space-y-4">
                  <h2 className="font-display text-base font-bold text-slate-900 border-b border-slate-200 pb-2">
                    01. Event Details &amp; Courts
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Tournament Name
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Regional Varsity Championship 2026"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Division / Subtitle
                      </label>
                      <input
                        type="text"
                        value={subtitle}
                        onChange={(e) => setSubtitle(e.target.value)}
                        placeholder="e.g. Senior Boys · Division I"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Tournament Dates
                      </label>
                      <input
                        type="text"
                        value={dates}
                        onChange={(e) => setDates(e.target.value)}
                        placeholder="e.g. Nov 19 – 21, 2026"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Host School / Venue
                      </label>
                      <input
                        type="text"
                        value={mainVenue}
                        onChange={(e) => setMainVenue(e.target.value)}
                        placeholder="e.g. Oakridge Athletics Complex"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        City / Location
                      </label>
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g. London, ON"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Courts / Gyms (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={courtsText}
                        onChange={(e) => setCourtsText(e.target.value)}
                        placeholder="Court 1, Court 2, Court 3, Court 4"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* 02. Format & Tiebreaker Rules */}
                <div className="space-y-4">
                  <h2 className="font-display text-base font-bold text-slate-900 border-b border-slate-200 pb-2">
                    02. Competition Format &amp; Tiebreakers
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        {
                          mode: 'pool_then_bracket',
                          title: 'Pool Play -> Bracket',
                          desc: 'Round-robin pools seeding into Championship & Consolation brackets.',
                        },
                        {
                          mode: 'pool_repool_bracket',
                          title: 'Pools -> Re-Pools -> Bracket',
                          desc: 'Stage 1 pools feed Stage 2 Championship & Consolation re-pools, then playoffs.',
                        },
                        {
                          mode: 'power_pools_bracket',
                          title: 'Power Pools -> Bracket',
                          desc: 'Top seeds battle in Power Pool A while lower pools play for crossover spots.',
                        },
                        {
                          mode: 'pool_placement',
                          title: 'Pools -> Full Placement Brackets',
                          desc: 'Every team advances after pool play into Gold Championship or Silver Placement tiers.',
                        },
                        {
                          mode: 'bracket_only',
                          title: 'Single-Elimination Bracket',
                          desc: 'Direct seeded knockout bracket with optional Consolation & Bronze Final.',
                        },
                        {
                          mode: 'double_elimination',
                          title: 'Double-Elimination Bracket',
                          desc: 'Winners & Losers brackets — teams must lose twice to be eliminated.',
                        },
                        {
                          mode: 'pool_only',
                          title: 'Single Round-Robin Pools',
                          desc: 'Pure pool competition crowned directly by standings and tiebreaker order.',
                        },
                        {
                          mode: 'round_robin_double',
                          title: 'Double Round-Robin League',
                          desc: 'Every pool opponent plays twice (home & away) before crowning the champion.',
                        },
                      ] as { mode: TournamentFormatMode; title: string; desc: string }[]
                    ).map((opt) => {
                      const active = formatMode === opt.mode;
                      return (
                        <button
                          key={opt.mode}
                          type="button"
                          onClick={() => handleFormatPresetSelect(opt.mode)}
                          className={`text-left p-4 rounded-xl border transition-colors ${
                            active
                              ? 'border-[#0b2341] bg-sky-50/70'
                              : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-slate-900">
                              {opt.title}
                            </span>
                            {active && <Check className="w-4 h-4 text-[#0b2341] shrink-0" />}
                          </div>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{opt.desc}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Teams (2–64)
                      </label>
                      <input
                        type="number"
                        min={2}
                        max={64}
                        value={teamCount}
                        onChange={(e) =>
                          setTeamCount(Math.max(2, Math.min(64, Number(e.target.value) || 2)))
                        }
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-mono tabular-nums font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    {!isSelectedDirectBracket && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Pools (1–8)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={8}
                          value={poolCount}
                          onChange={(e) =>
                            setPoolCount(Math.max(1, Math.min(8, Number(e.target.value) || 1)))
                          }
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-mono tabular-nums font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                    )}

                    {!isSelectedDirectBracket && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Pool Sets
                        </label>
                        <select
                          value={poolBestOf}
                          onChange={(e) => setPoolBestOf(Number(e.target.value) as 3 | 5)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                        >
                          <option value={3}>Best of 3</option>
                          <option value={5}>Best of 5</option>
                        </select>
                      </div>
                    )}

                    {!isSelectedPoolOnly && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Playoff Sets
                        </label>
                        <select
                          value={playoffBestOf}
                          onChange={(e) => setPlayoffBestOf(Number(e.target.value) as 3 | 5)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                        >
                          <option value={3}>Best of 3</option>
                          <option value={5}>Best of 5</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {!isSelectedPoolOnly && formatMode !== 'double_elimination' && (
                    <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-700 pt-1">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeConsolationBracket}
                          onChange={(e) => setIncludeConsolationBracket(e.target.checked)}
                          className="rounded border-slate-300 text-[#0b2341] focus:ring-sky-500"
                        />
                        <span>Include Consolation Bracket</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeBronzeMatch}
                          onChange={(e) => setIncludeBronzeMatch(e.target.checked)}
                          className="rounded border-slate-300 text-[#0b2341] focus:ring-sky-500"
                        />
                        <span>Include Bronze Medal Match</span>
                      </label>
                    </div>
                  )}

                  <div className="pt-2 space-y-3 border-t border-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <label className="block text-xs font-bold text-slate-800">
                          Tiebreaker Protocol
                        </label>
                        <p className="text-[11px] text-slate-500">
                          Pick OFSAA or OVA defaults in one click, choose another preset, or customize step order.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowCustomTiebreakers((v) => !v)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#0b2341] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        <span>
                          {showCustomTiebreakers
                            ? 'Hide Custom Steps'
                            : `Customize Steps (${normalizeTiebreakSteps(customTiebreakConfig).length})`}
                        </span>
                      </button>
                    </div>

                    {/* Featured OFSAA Default & OVA Default Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(['ofsaa_default', 'ova_default'] as const).map((presetId) => {
                        const preset = TIEBREAK_PRESETS.find((p) => p.id === presetId);
                        if (!preset) return null;
                        const matched = findMatchingTiebreakPreset(customTiebreakConfig);
                        const isSelected = matched?.id === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setTiebreakPresetId(preset.id);
                              setCustomTiebreakConfig(cloneTiebreakPresetConfig(preset));
                            }}
                            className={`p-3 rounded-xl border text-left transition-colors flex flex-col justify-between gap-1.5 ${
                              isSelected
                                ? 'bg-sky-50/80 border-[#0b2341] ring-1 ring-[#0b2341]'
                                : 'bg-white hover:bg-slate-50 border-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-xs text-[#0b2341]">
                                {preset.shortLabel}
                              </span>
                              {isSelected ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0b2341]">
                                  <Check className="w-3.5 h-3.5 text-sky-700" />
                                  <span>Selected</span>
                                </span>
                              ) : (
                                <span className="text-[11px] font-medium text-slate-400">
                                  {preset.organization}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-600 leading-snug">
                              {preset.id === 'ofsaa_default'
                                ? 'Match Wins · H2H -> Sets -> Pts -> Seed (restarts H2H on partial ties, 3-way set advisory)'
                                : 'Match Wins · H2H -> Sets -> Pts -> Coin Toss (continues sequentially without restarting H2H)'}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {/* Other Formats Dropdown + Live Plain-Text Step Summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                      <div className="sm:col-span-5">
                        <select
                          aria-label="Other tiebreaker presets"
                          value={
                            findMatchingTiebreakPreset(customTiebreakConfig)?.id || 'custom'
                          }
                          onChange={(e) => {
                            const nextId = e.target.value;
                            if (nextId === 'custom') return;
                            const found = TIEBREAK_PRESETS.find((p) => p.id === nextId);
                            if (found) {
                              setTiebreakPresetId(found.id);
                              setCustomTiebreakConfig(cloneTiebreakPresetConfig(found));
                            }
                          }}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                        >
                          <optgroup label="Official Ontario Defaults">
                            {TIEBREAK_PRESETS.slice(0, 2).map((preset) => (
                              <option key={preset.id} value={preset.id}>
                                {preset.label}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="More League & Format Presets">
                            {TIEBREAK_PRESETS.slice(2).map((preset) => (
                              <option key={preset.id} value={preset.id}>
                                {preset.label}
                              </option>
                            ))}
                          </optgroup>
                          {!findMatchingTiebreakPreset(customTiebreakConfig) && (
                            <option value="custom">
                              Custom Sequence ({normalizeTiebreakSteps(customTiebreakConfig).length} steps)
                            </option>
                          )}
                        </select>
                      </div>

                      <div className="sm:col-span-7 text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 truncate">
                        <span className="font-bold text-slate-800">
                          {(
                            POINTS_SYSTEM_META[customTiebreakConfig.pointsSystem] ||
                            POINTS_SYSTEM_META.match_wins
                          ).colLabel}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>
                          {normalizeTiebreakSteps(customTiebreakConfig)
                            .map((s, idx) => `${idx + 1}. ${formatTiebreakStepShortLabel(s)}`)
                            .join(' -> ') || 'Original Seed only'}
                        </span>
                      </div>
                    </div>

                    {showCustomTiebreakers && (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                        <TiebreakerBuilder
                          value={customTiebreakConfig}
                          onChange={(next) => {
                            setCustomTiebreakConfig(next);
                            const matched = findMatchingTiebreakPreset(next);
                            setTiebreakPresetId(matched ? matched.id : 'custom');
                          }}
                          showPresets={false}
                          compact
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* 03. Tournament Logo and Palette */}
                <div className="space-y-4">
                  <h2 className="font-display text-base font-bold text-slate-900 border-b border-slate-200 pb-2">
                    03. Tournament Logo and Palette
                  </h2>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {TOURNAMENT_THEME_PRESETS.map((preset) => {
                      const isSelected = theme.presetId === preset.presetId;
                      return (
                        <button
                          key={preset.presetId}
                          type="button"
                          onClick={() => setTheme({ ...preset })}
                          className={`p-2.5 rounded-xl border text-left transition-colors ${
                            isSelected
                              ? 'border-[#0b2341] bg-slate-50 ring-1 ring-[#0b2341]'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 mb-1.5">
                            <span
                              className="w-5 h-5 rounded-md border border-black/10"
                              style={{ backgroundColor: preset.primary }}
                            />
                            <span
                              className="w-5 h-5 rounded-md border border-black/10"
                              style={{ backgroundColor: preset.accent }}
                            />
                          </div>
                          <div className="text-[11px] font-semibold text-slate-800 truncate">
                            {preset.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-5 pt-1">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-slate-400" />
                        <span>Primary:</span>
                      </label>
                      <input
                        type="color"
                        value={theme.primary}
                        onChange={(e) =>
                          setTheme(buildThemeFromCustomColors(e.target.value, theme.accent))
                        }
                        className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="text-xs font-semibold text-slate-600">Accent:</label>
                      <input
                        type="color"
                        value={theme.accent}
                        onChange={(e) =>
                          setTheme(buildThemeFromCustomColors(theme.primary, e.target.value))
                        }
                        className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer flex items-center gap-1.5 transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{logoUrl ? 'Change Tournament Logo' : 'Upload Tournament Logo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoFileChange}
                          className="sr-only"
                        />
                      </label>
                      {logoUrl && (
                        <button
                          type="button"
                          onClick={() => setLogoUrl('')}
                          className="text-xs text-rose-600 hover:text-rose-700 font-medium"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Live Preview & Create CTA */}
              <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
                <div className="border border-slate-200 rounded-2xl overflow-hidden bg-slate-50">
                  {/* Simulated Tournament Header */}
                  <div
                    className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider truncate"
                    style={{ backgroundColor: theme.accent, color: previewAccentFg }}
                  >
                    {subtitle || 'Championship Division'}
                  </div>
                  <div
                    className="p-5 space-y-3"
                    style={{ backgroundColor: theme.primary, color: previewPrimaryFg }}
                  >
                    <div className="flex items-center gap-3">
                      {logoUrl ? (
                        <img
                          src={logoUrl}
                          alt="Tournament logo preview"
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-xl object-contain bg-white p-1 shrink-0"
                        />
                      ) : (
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center font-display font-extrabold text-sm bg-white/15 shrink-0"
                          style={{ border: `2px solid ${theme.accent}` }}
                        >
                          {(name || 'TH')
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((w) => w[0] || '')
                            .join('')
                            .toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-display font-extrabold text-base leading-tight truncate">
                          {name || 'Untitled Tournament'}
                        </div>
                        <div className="text-xs opacity-80 flex items-center gap-2 mt-1 truncate">
                          <Calendar className="w-3 h-3 shrink-0" />
                          <span className="truncate">{dates || 'Dates TBD'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/15 text-xs opacity-90 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>{mainVenue || 'Host Venue'}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3 shrink-0" />
                        <span className="font-mono tabular-nums">{teamCount} Teams</span>
                      </span>
                    </div>
                  </div>

                  {/* Summary Specs */}
                  <div className="p-5 space-y-3 bg-white text-xs text-slate-600">
                    <div className="flex items-center justify-between py-1 border-b border-slate-100">
                      <span>Format</span>
                      <span className="font-semibold text-slate-900">
                        {formatModeLabel(formatMode)}
                      </span>
                    </div>
                    {!isSelectedDirectBracket && (
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span>Initial Pools</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {poolCount} Pools
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between py-1 border-b border-slate-100">
                      <span>Assigned Courts</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {previewVenuesCount} Courts
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-slate-100">
                      <span>Spectator Link</span>
                      <span className="font-semibold text-emerald-700">Auto-Generated</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span>Organizer Access</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 text-right">
                        {isSuperAdmin
                          ? 'Site Admin'
                          : myCreatorRecord?.unlimitedAccess
                          ? 'Unlimited Pass'
                          : (myCreatorRecord?.tournamentCredits ?? 0) >= 1
                          ? `1 Credit (${myCreatorRecord?.tournamentCredits} left)`
                          : myLeague
                          ? `${myLeague.shortCode} License`
                          : 'Contact brent.nevills@gmail.com'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-t border-slate-100">
                      <span>Cloud &amp; Firebase Hosting</span>
                      <span className="font-semibold text-emerald-700">Covered by Owner</span>
                    </div>

                    {isAuthenticated && !canCreateTournament && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                        <div className="font-bold flex items-center gap-1.5">
                          <KeyRound className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          <span>Organizer Access Required</span>
                        </div>
                        <p className="text-[11px] leading-relaxed">
                          {licenseBlockReason ||
                            'Contact brent.nevills@gmail.com for pricing and options.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            billingSectionRef.current?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'start',
                            });
                          }}
                          className="w-full py-2 px-3 rounded-lg bg-[#0b2341] hover:bg-[#07172b] text-white text-[11px] font-bold transition-colors"
                        >
                          Contact for Pricing &amp; Options
                        </button>
                      </div>
                    )}

                    {createError && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                        {createError}
                      </div>
                    )}

                    {!isAuthenticated && loginError && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium space-y-2">
                        <div>{loginError}</div>
                        {authPopupBlocked && canUseRedirectAuth && (
                          <button
                            type="button"
                            onClick={() => void loginWithGoogleRedirect()}
                            className="w-full py-1.5 px-3 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-bold text-[11px] transition-colors"
                          >
                            Use Redirect Sign-In Instead
                          </button>
                        )}
                      </div>
                    )}

                    <div className="space-y-2.5 pt-1">
                      <button
                        type="button"
                        onClick={handlePreviewTournament}
                        className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[#0b2341] font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                      >
                        <Eye className="w-4 h-4 text-sky-600" />
                        <span>Preview Tournament Setup</span>
                      </button>

                      {isAuthenticated && !canCreateTournament ? (
                        <button
                          type="button"
                          onClick={() => {
                            billingSectionRef.current?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'start',
                            });
                          }}
                          className="w-full py-3 px-4 rounded-xl font-bold text-sm transition-opacity hover:opacity-95 flex items-center justify-center gap-2"
                          style={{ backgroundColor: theme.primary, color: previewPrimaryFg }}
                        >
                          <Mail className="w-4 h-4" />
                          <span>Pricing &amp; Options</span>
                        </button>
                      ) : (
                        <button
                          type="submit"
                          disabled={isCreating}
                          className="w-full py-3 px-4 rounded-xl font-bold text-sm transition-opacity hover:opacity-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                          style={{ backgroundColor: theme.primary, color: previewPrimaryFg }}
                        >
                          {isCreating ? (
                            <span>Creating Tournament...</span>
                          ) : isAuthenticated ? (
                            <>
                              <span>Launch Tournament</span>
                              <ArrowRight className="w-4 h-4" />
                            </>
                          ) : (
                            <>
                              <LogIn className="w-4 h-4" />
                              <span>Sign in with Google &amp; Launch</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-500 text-center leading-relaxed">
                      In Setup Preview Mode you can customize teams, upload logos, edit schedules, courts, and tiebreakers, and save your draft locally before going live. Score entry unlocks once uploaded live.
                    </p>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </section>

        {/* My Tournaments & Organizer Access Dashboard Section */}
        <section ref={mySectionRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0b2341] tracking-tight">
                My Tournaments &amp; Licensing
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {isAuthenticated
                  ? `Signed in as ${userDisplayName || userEmail} · Manage your tournaments, passes, and spectator links.`
                  : 'Sign in with Google to unlock creation, manage saved events, and copy spectator links.'}
              </p>
            </div>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => scrollTo(createSectionRef)}
                className="px-4 py-2 text-xs font-bold text-white bg-[#0b2341] hover:bg-[#07172b] rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start md:self-auto"
              >
                <Plus className="w-3.5 h-3.5 text-sky-400" />
                <span>Back to Design Studio</span>
              </button>
            )}
          </div>

          {/* Saved Local Preview Drafts Ready to Resume or Upload After Paying */}
          {savedPreviewDrafts.length > 0 && (
            <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-5 sm:p-6 space-y-4 mb-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0b2341] flex items-center gap-2">
                    <UploadCloud className="w-4 h-4 text-sky-700" />
                    <span>Saved Preview Drafts ({savedPreviewDrafts.length})</span>
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Drafts built in Preview Mode stay saved in your browser. Resume editing anytime or upload live once unlocked.
                  </p>
                </div>
              </div>

              {draftActionError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {draftActionError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedPreviewDrafts.map((draft) => {
                  const confirmedTeams = draft.tournament.teams.filter((t) => t.isQualified).length;
                  const canUploadNow = isAuthenticated && (canCreateTournament || isSuperAdmin);
                  const primaryColor = draft.tournament.theme?.primary || '#0b2341';
                  const accentColor = draft.tournament.theme?.accent || '#38bdf8';

                  return (
                    <div
                      key={draft.draftId}
                      className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          {draft.tournament.logoUrl ? (
                            <img
                              src={draft.tournament.logoUrl}
                              alt={draft.name}
                              className="w-10 h-10 rounded-lg object-contain bg-slate-50 border border-slate-200 p-1 shrink-0"
                            />
                          ) : (
                            <div
                              className="w-10 h-10 rounded-lg flex items-center justify-center font-display font-extrabold text-xs shrink-0"
                              style={{
                                backgroundColor: primaryColor,
                                color: getContrastForeground(primaryColor),
                                borderBottom: `2px solid ${accentColor}`,
                              }}
                            >
                              {draft.name
                                .split(/\s+/)
                                .slice(0, 2)
                                .map((w) => w[0] || '')
                                .join('')
                                .toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-display text-sm font-bold text-[#0b2341] truncate">
                              {draft.name}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                              {confirmedTeams}/{draft.tournament.teams.length} teams · {draft.tournament.matches.length} scheduled matches
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 font-mono tabular-nums">
                              Saved {new Date(draft.updatedAt).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => resumePreviewDraft(draft.draftId)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[#0b2341] text-xs font-bold flex items-center gap-1.5 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5 text-sky-700" />
                            <span>Resume Preview</span>
                          </button>

                          {canUploadNow ? (
                            <button
                              type="button"
                              disabled={uploadingDraftId === draft.draftId}
                              onClick={() => handleUploadSavedDraft(draft.draftId)}
                              className="px-3 py-1.5 rounded-lg bg-[#0b2341] hover:bg-[#07172b] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                            >
                              <UploadCloud className="w-3.5 h-3.5 text-sky-400" />
                              <span>
                                {uploadingDraftId === draft.draftId
                                  ? 'Uploading...'
                                  : 'Upload Live'}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                billingSectionRef.current?.scrollIntoView({
                                  behavior: 'smooth',
                                  block: 'start',
                                });
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#0b2341] hover:bg-[#07172b] text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                            >
                              <Mail className="w-3.5 h-3.5 text-sky-400" />
                              <span>Contact to Unlock</span>
                            </button>
                          )}
                        </div>

                        {confirmDeleteDraftId === draft.draftId ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                deletePreviewDraft(draft.draftId);
                                setConfirmDeleteDraftId(null);
                              }}
                              className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-bold"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDraftId(null)}
                              className="px-2 py-1 text-[11px] font-semibold text-slate-500"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDraftId(draft.draftId)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                            title="Delete saved preview draft"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Organizer Access & Contact Card */}
          {!isSuperAdmin && (
            <div
              ref={billingSectionRef}
              className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 mb-8"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {canCreateTournament && isAuthenticated ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <KeyRound className="w-4 h-4 text-[#0b2341]" />
                    )}
                    <span className="font-display text-base font-bold text-[#0b2341]">
                      {isAuthenticated && canCreateTournament
                        ? myLeague
                          ? `${myLeague.name} (${myLeague.shortCode}) · Active`
                          : 'Tournament Creation Unlocked'
                        : 'Organizer Access & Pricing'}
                    </span>
                    {isAuthenticated && canCreateTournament && (
                      myCreatorRecord?.unlimitedAccess ? (
                        <span className="text-xs font-semibold text-emerald-700">
                          · Unlimited Access
                        </span>
                      ) : (myCreatorRecord?.tournamentCredits ?? 0) >= 1 ? (
                        <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                          · {myCreatorRecord?.tournamentCredits} Tournament Credit
                          {myCreatorRecord?.tournamentCredits === 1 ? '' : 's'} Left
                        </span>
                      ) : myLeague ? (
                        <span className="text-xs font-semibold text-sky-700">
                          · Organization License
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-700">· Active</span>
                      )
                    )}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {isAuthenticated && !canCreateTournament && licenseBlockReason
                      ? licenseBlockReason
                      : myLeague
                      ? `License active until ${myLeague.licenseExpiresAt}. Contact brent.nevills@gmail.com for pricing and options.`
                      : 'Contact brent.nevills@gmail.com for pricing and options.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href="mailto:brent.nevills@gmail.com?subject=ScoreBox%20Pricing%20%26%20Options"
                    className="px-4 py-2 rounded-xl bg-[#0b2341] hover:bg-[#07172b] text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Mail className="w-3.5 h-3.5 text-sky-400" />
                    <span>Email brent.nevills@gmail.com</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#0b2341] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Email Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-500" />
                        <span>Copy Email</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {!isAuthenticated ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div className="space-y-1.5 max-w-xl">
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Sign in to manage your saved tournaments
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Log in with Firebase Google Sign-In to save tournaments to your account, share spectator links, and update live scores from any court or device.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={isSigningIn}
                  className="px-5 py-2.5 text-sm font-bold text-white bg-[#0b2341] hover:bg-[#07172b] rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4 text-sky-400" />
                  <span>{isSigningIn ? 'Signing in...' : 'Sign in with Google'}</span>
                </button>
              </div>
              {loginError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium flex flex-wrap items-center justify-between gap-2">
                  <span>{loginError}</span>
                  {authPopupBlocked && canUseRedirectAuth && (
                    <button
                      type="button"
                      onClick={() => void loginWithGoogleRedirect()}
                      className="px-3 py-1 rounded-md bg-rose-700 hover:bg-rose-800 text-white font-bold text-[11px] transition-colors shrink-0"
                    >
                      Use Redirect Sign-In Instead
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* My Tournaments Toolbar & Grid */}

              {/* Filter & Search Toolbar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tournaments by name, venue, or city..."
                    className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl overflow-x-auto">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'pool_then_bracket', label: 'Pool + Bracket' },
                      { id: 'pool_repool_bracket', label: 'Re-Pool' },
                      { id: 'power_pools_bracket', label: 'Power Pools' },
                      { id: 'bracket_only', label: 'Brackets' },
                      { id: 'pool_only', label: 'Round-Robin' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFormatFilter(item.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        formatFilter === item.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {(myTournamentsError || dashboardError) && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
                  {dashboardError || myTournamentsError}
                </div>
              )}

              {myTournamentsLoading && myTournaments.length === 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
                    >
                      <div className="h-5 bg-slate-200 rounded w-2/3" />
                      <div className="h-3.5 bg-slate-100 rounded w-1/2" />
                      <div className="h-2 bg-slate-100 rounded w-full" />
                      <div className="h-9 bg-slate-100 rounded w-full" />
                    </div>
                  ))}
                </div>
              ) : filteredTournaments.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                  <Trophy className="w-8 h-8 text-slate-300 mx-auto" />
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {myTournaments.length === 0
                      ? 'No tournaments created yet'
                      : 'No tournaments match your filter'}
                  </h3>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    {myTournaments.length === 0
                      ? 'Use the Design Studio above to configure your schedule, standings, and shareable spectator link.'
                      : 'Try clearing your search or switching format filters.'}
                  </p>
                  {myTournaments.length === 0 && (
                    <button
                      type="button"
                      onClick={() => scrollTo(createSectionRef)}
                      className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#0b2341] hover:bg-[#07172b] rounded-lg transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5 text-sky-400" />
                      <span>Design Your First Tournament</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredTournaments.map((item) => {
                    const isOwner =
                      (item.ownerUid && item.ownerUid === convenorUid) ||
                      (item.ownerEmail &&
                        userEmail &&
                        item.ownerEmail.toLowerCase() === userEmail.toLowerCase()) ||
                      (!item.ownerUid && item.id === 'ofsaa_boys_aaa_2026');
                    const canDeleteCard = isOwner || isSuperAdmin;
                    const pct =
                      item.matchCount > 0
                        ? Math.round((item.completedMatchCount / item.matchCount) * 100)
                        : 0;
                    const primaryColor = item.theme?.primary || '#0b2341';
                    const accentColor = item.theme?.accent || '#38bdf8';
                    const shareUrl = getShareableUrl(item.id);
                    const isCopied = copiedId === item.id;

                    return (
                      <article
                        key={item.id}
                        className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start gap-3">
                            {item.logoUrl &&
                            !item.logoUrl.startsWith('cloud-logo://') &&
                            !brokenLogoIds[item.id] ? (
                              <img
                                src={item.logoUrl}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setBrokenLogoIds((prev) => ({ ...prev, [item.id]: true }))
                                }
                                className="w-11 h-11 rounded-xl object-contain bg-slate-50 border border-slate-200 p-1 shrink-0"
                              />
                            ) : (
                              <div
                                className="w-11 h-11 rounded-xl flex items-center justify-center font-display font-extrabold text-sm shrink-0"
                                style={{
                                  backgroundColor: primaryColor,
                                  color: getContrastForeground(primaryColor),
                                  borderBottom: `3px solid ${accentColor}`,
                                }}
                              >
                                {item.name
                                  .split(/\s+/)
                                  .slice(0, 2)
                                  .map((w) => w[0] || '')
                                  .join('')
                                  .toUpperCase()}
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="text-[11px] font-medium text-slate-500">
                                {isOwner ? 'Owner' : 'Co-Convenor'} · {formatModeLabel(item.format)}
                              </div>
                              <h3 className="font-display text-base font-bold text-slate-900 leading-snug truncate">
                                {item.name}
                              </h3>
                            </div>
                          </div>

                          <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="font-mono tabular-nums">{item.teamCount} Teams</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.dates || 'Dates TBD'}</span>
                            {item.location && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate max-w-[160px]">{item.location}</span>
                              </>
                            )}
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-500">Match Progress</span>
                              <span className="font-mono tabular-nums font-semibold text-slate-700">
                                {item.completedMatchCount}/{item.matchCount} ({pct}%)
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: primaryColor,
                                }}
                              />
                            </div>
                          </div>

                          <div className="pt-1">
                            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-1">
                              <span>Spectator Share Link</span>
                              <span className="text-emerald-700">Public Live View</span>
                            </div>
                            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                              <Link2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <input
                                type="text"
                                readOnly
                                value={shareUrl}
                                onFocus={(e) => e.currentTarget.select()}
                                aria-label={`Spectator link for ${item.name}`}
                                className="bg-transparent text-[11px] font-mono text-slate-600 flex-1 min-w-0 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleCopyShareLink(item.id)}
                                className="px-2 py-1 text-[11px] font-bold text-[#0b2341] hover:bg-slate-200/70 rounded flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span className="text-emerald-700">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openTournament(item.id)}
                              className="px-3.5 py-2 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                              style={{
                                backgroundColor: primaryColor,
                                color: getContrastForeground(primaryColor),
                              }}
                            >
                              <Sliders className="w-3.5 h-3.5" />
                              <span>Edit &amp; Score</span>
                            </button>

                            <a
                              href={shareUrl}
                              onClick={(e) => {
                                e.preventDefault();
                                openTournament(item.id);
                              }}
                              className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>View</span>
                            </a>
                          </div>

                          {canDeleteCard && (
                            confirmDeleteId === item.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={deletingId === item.id}
                                  onClick={() => handleDelete(item.id)}
                                  className="px-2.5 py-1.5 text-[11px] font-bold bg-rose-600 text-white rounded-lg hover:bg-rose-700 disabled:opacity-50 transition-colors"
                                >
                                  {deletingId === item.id ? 'Deleting...' : 'Confirm'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1.5 text-[11px] font-semibold text-slate-600 hover:text-slate-900"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
                                aria-label={`Delete ${item.name}`}
                                title="Delete tournament"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            )
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            type="button"
            onClick={goHome}
            className="flex items-center gap-2 font-display font-extrabold text-[#0b2341] hover:opacity-85 transition-opacity"
          >
            <ScoreBoxMark variant="light" className="h-5 w-auto shrink-0" />
            <span>{siteDefaults.hubTitle || 'ScoreBox'}</span>
          </button>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={goHome}
              className="hover:text-slate-900 transition-colors"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => scrollTo(createSectionRef)}
              className="hover:text-slate-900 transition-colors"
            >
              Design Studio
            </button>
            <button
              type="button"
              onClick={() => scrollTo(mySectionRef)}
              className="hover:text-slate-900 transition-colors"
            >
              My Tournaments
            </button>
            <button
              type="button"
              onClick={() => setIsManualOpen(true)}
              className="hover:text-slate-900 transition-colors"
            >
              Convenor Manual
            </button>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={openSiteAdminSettings}
                className="text-sky-700 font-semibold hover:text-sky-900 transition-colors"
              >
                Site Admin Settings
              </button>
            )}
          </div>
        </div>
      </footer>

      <ConvenorManualModal
        isOpen={isManualOpen}
        onClose={() => setIsManualOpen(false)}
        initialSection="design"
      />
    </div>
  );
};
