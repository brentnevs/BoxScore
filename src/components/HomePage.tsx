import React, { useState } from 'react';
import {
  DesignPlanTarget,
  useTournament,
} from '../context/TournamentContext';
import { ScoreBoxMark } from './ScoreBoxBrand';
import { ConvenorManualModal } from './ConvenorManualModal';
import { ArrowRight, BookOpen, Mail, ShieldCheck, Trophy } from 'lucide-react';
import heroArenaImg from '../assets/images/stock_arena_hero.jpg';
import courtsideTabletImg from '../assets/images/stock_courtside_tablet.jpg';
import teamHuddleImg from '../assets/images/stock_team_huddle.jpg';
import championshipWinImg from '../assets/images/stock_championship_win.jpg';

interface EditorialPhotoProps {
  src: string;
  alt: string;
  aspectClass: string;
  fallbackTitle: string;
  fallbackSubtitle: string;
}

const EditorialPhoto: React.FC<EditorialPhotoProps> = ({
  src,
  alt,
  aspectClass,
  fallbackTitle,
  fallbackSubtitle,
}) => {
  const [hasError, setHasError] = useState(false);

  return (
    <div
      className={`relative w-full ${aspectClass} overflow-hidden rounded-xl bg-[#0b2341] border border-slate-200`}
    >
      {!hasError ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#0b2341] via-[#12335c] to-[#07172b] text-white">
          <Trophy className="w-9 h-9 text-sky-400 mb-2.5" />
          <div className="font-display font-bold text-base">{fallbackTitle}</div>
          <div className="text-xs text-slate-300 mt-1 max-w-xs">{fallbackSubtitle}</div>
        </div>
      )}
    </div>
  );
};

const SUPPORTED_FORMATS = [
  {
    name: 'Pool Play → Bracket',
    detail: 'Round-robin pools seeding directly into Championship and Consolation playoffs.',
  },
  {
    name: 'Pools → Re-Pools → Bracket',
    detail: 'Stage 1 pools feed Stage 2 power re-pools before elimination brackets.',
  },
  {
    name: 'Power Pools → Bracket',
    detail: 'Top seeds compete in Power Pool A while lower pools contest crossover spots.',
  },
  {
    name: 'Pools → Placement Brackets',
    detail: 'Every team advances after pool play into Gold and Silver placement tiers.',
  },
  {
    name: 'Single-Elimination Bracket',
    detail: 'Direct seeded knockout bracket with optional Consolation and Bronze Final.',
  },
  {
    name: 'Double-Elimination Bracket',
    detail: 'Winners and Losers brackets where clubs must lose twice to exit.',
  },
  {
    name: 'Single Round-Robin Pools',
    detail: 'Pure round-robin competition crowned directly by standings and tiebreakers.',
  },
  {
    name: 'Double Round-Robin League',
    detail: 'Home-and-away double pool schedule crowned by final standings.',
  },
];

export const HomePage: React.FC = () => {
  const {
    isAuthenticated,
    isSuperAdmin,
    siteDefaults,
    myTournaments,
    openDesignPage,
    openSiteAdminSettings,
  } = useTournament();

  const [isManualOpen, setIsManualOpen] = useState(false);

  const scrollToId = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const brandName = siteDefaults.hubTitle?.trim() || 'ScoreBox';

  const openStudioSection = (
    section: 'create' | 'dashboard' | 'billing',
    plan?: DesignPlanTarget
  ) => {
    openDesignPage({ section, plan });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900">
      {/* Top Bar Contract: Brand wordmark — Nav links — Primary CTA */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ScoreBoxMark variant="light" className="h-6 w-auto shrink-0" />
            <span className="font-display text-lg font-extrabold tracking-tight text-[#0b2341] whitespace-nowrap">
              {brandName}
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => scrollToId('showcase')}
              className="hover:text-[#0b2341] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Showcase
            </button>
            <button
              type="button"
              onClick={() => scrollToId('formats')}
              className="hover:text-[#0b2341] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Formats
            </button>
            <button
              type="button"
              onClick={() => scrollToId('pricing')}
              className="hover:text-[#0b2341] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </button>
            <button
              type="button"
              onClick={() => setIsManualOpen(true)}
              className="hover:text-[#0b2341] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Manual
            </button>
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => openStudioSection('dashboard')}
                className="hover:text-[#0b2341] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 tabular-nums"
              >
                My Tournaments{myTournaments.length > 0 ? ` (${myTournaments.length})` : ''}
              </button>
            )}
            {isSuperAdmin && (
              <button
                type="button"
                onClick={openSiteAdminSettings}
                className="hover:text-[#0b2341] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 font-semibold text-[#0b2341]"
              >
                Admin Settings
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openStudioSection('create')}
              className="px-4 py-2 text-xs font-bold text-white bg-[#0b2341] hover:bg-[#07172b] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Make Your Tournament
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-700">
                Athletic Convenor &amp; Tournament Operations
              </div>

              <h1
                className="font-display font-extrabold tracking-tight text-[#0b2341] leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.35rem)', textWrap: 'balance' }}
              >
                Live pool play, tiebreakers, and brackets in one place.
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Build your tournament schedule, brand your draw with custom team logos and
                colors, and preview your setup free before going live. Publish live to unlock
                point-by-point match scoring and zero-login spectator links.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => openStudioSection('create')}
                  className="px-5 py-3 text-sm font-bold text-white bg-[#0b2341] hover:bg-[#07172b] rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>Build &amp; Preview Setup</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToId('pricing')}
                  className="px-5 py-3 text-sm font-semibold text-[#0b2341] bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Pricing &amp; Options
                </button>
                <button
                  type="button"
                  onClick={() => setIsManualOpen(true)}
                  className="px-4 py-3 text-sm font-semibold text-sky-700 hover:text-[#0b2341] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Convenor Manual</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <EditorialPhoto
                src={heroArenaImg}
                alt="High-flying men's indoor volleyball spiker soaring over the net against a triple block in front of a packed arena crowd"
                aspectClass="aspect-16/10 lg:aspect-auto lg:min-h-[380px] lg:h-full"
                fallbackTitle="ScoreBox Live Championships"
                fallbackSubtitle="Pools, brackets, court assignments, and instant spectator scoreboards."
              />
            </div>
          </div>

          {/* 4-Column Metric Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200 overflow-hidden">
            {[
              { value: '2–64 Teams', label: 'Flexible seeded draws & pools' },
              { value: '8 Engines', label: 'Pool play, re-pools & brackets' },
              { value: 'Set-by-Set', label: 'Live scoring once published' },
              { value: 'Setup Preview', label: 'Configure free before publishing' },
            ].map((stat) => (
              <div key={stat.value} className="px-5 py-4">
                <div className="font-display text-lg font-extrabold text-[#0b2341] tabular-nums">
                  {stat.value}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">{stat.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Visual Showcase */}
        <section id="showcase" className="bg-white border-y border-slate-200 py-14 lg:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-sky-700">
                  Built for Weekend Tournaments
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0b2341] tracking-tight">
                  From setup preview to championship final.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openStudioSection('create')}
                className="text-sm font-semibold text-sky-700 hover:text-[#0b2341] flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <span>Start building in studio</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <article className="space-y-3">
                <EditorialPhoto
                  src={courtsideTabletImg}
                  alt="Modern indoor gymnasium hardwood court with illuminated digital scoreboard and bleachers"
                  aspectClass="aspect-4/3"
                  fallbackTitle="Courtside Live Scoring"
                  fallbackSubtitle="Submit sets individually or mark final matches with automatic bracket advancement."
                />
                <h3 className="font-display text-base font-bold text-[#0b2341]">
                  Set-by-Set Court Scoring
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Once published live, scorekeepers submit scores set by set or point by point across every gym court simultaneously.
                </p>
              </article>

              <article className="space-y-3">
                <EditorialPhoto
                  src={teamHuddleImg}
                  alt="Families and spectators in packed gymnasium bleachers watching an indoor volleyball tournament match"
                  aspectClass="aspect-4/3"
                  fallbackTitle="Spectator Live Links"
                  fallbackSubtitle="Zero-login mobile access for coaches, athletes, and families."
                />
                <h3 className="font-display text-base font-bold text-[#0b2341]">
                  Zero-Login Spectator Links
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Share one tournament link with teams and families so everyone sees updated standings, gym courts, and start times live.
                </p>
              </article>

              <article className="space-y-3">
                <EditorialPhoto
                  src={championshipWinImg}
                  alt="Official yellow and blue indoor volleyball resting on the white boundary line of a championship court"
                  aspectClass="aspect-4/3"
                  fallbackTitle="Ranked Tiebreakers"
                  fallbackSubtitle="Automatic OFSAA/FIVB or custom ranked tiebreaker resolution."
                />
                <h3 className="font-display text-base font-bold text-[#0b2341]">
                  Ranked Custom Tiebreakers
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Select and rank any tiebreaker steps (pool-wide, tournament-wide, or tied teams only) with transparent audit breakdowns.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Supported Formats */}
        <section id="formats" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-700">
                8 Competition Formats · 2 to 64 Teams
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0b2341] tracking-tight">
                Pick the exact structure for your draw.
              </h2>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500">
              Best-of-1, Best-of-3, or Best-of-5 · Printable PDF Exports
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SUPPORTED_FORMATS.map((fmt) => (
              <div
                key={fmt.name}
                className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col justify-between gap-2"
              >
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0b2341]">{fmt.name}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1.5">{fmt.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing & Options Contact Section */}
        <section id="pricing" className="bg-white border-t border-slate-200 py-14 lg:py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-10 text-center space-y-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-700">
                Pricing &amp; Licensing
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0b2341] tracking-tight">
                Contact brent.nevills@gmail.com for pricing and options
              </h2>
              <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
                Free Setup Preview Mode is included so you can configure teams, logos, custom
                tiebreakers, and court schedules before publishing live.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <a
                  href="mailto:brent.nevills@gmail.com?subject=ScoreBox%20Pricing%20%26%20Options"
                  className="px-5 py-3 rounded-lg bg-[#0b2341] hover:bg-[#07172b] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Mail className="w-4 h-4 text-sky-400" />
                  <span>Contact brent.nevills@gmail.com</span>
                </a>
                <button
                  type="button"
                  onClick={() => openStudioSection('create')}
                  className="px-5 py-3 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-[#0b2341] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <span>Build &amp; Preview Setup</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2.5">
            <ScoreBoxMark variant="light" className="h-5 w-auto shrink-0" />
            <span className="font-display font-bold text-[#0b2341]">{brandName}</span>
            <span>·</span>
            <span>Tournament Management Platform</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href="mailto:brent.nevills@gmail.com"
              className="hover:text-[#0b2341] flex items-center gap-1.5 transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>brent.nevills@gmail.com</span>
            </a>

            <button
              type="button"
              onClick={() => setIsManualOpen(true)}
              className="hover:text-[#0b2341] font-semibold text-slate-700 transition-colors flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-700" />
              <span>Convenor Manual</span>
            </button>

            <button
              type="button"
              onClick={() => openStudioSection('create')}
              className="hover:text-[#0b2341] font-semibold text-slate-700 transition-colors"
            >
              Make Your Tournament
            </button>

            {isSuperAdmin && (
              <button
                type="button"
                onClick={openSiteAdminSettings}
                className="hover:text-[#0b2341] font-semibold text-[#0b2341] flex items-center gap-1 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-sky-700" />
                <span>Site Admin</span>
              </button>
            )}
          </div>
        </div>
      </footer>

      <ConvenorManualModal
        isOpen={isManualOpen}
        onClose={() => setIsManualOpen(false)}
      />
    </div>
  );
};
