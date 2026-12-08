import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  Download,
  Edit3,
  Eye,
  FileText,
  KeyRound,
  Palette,
  Printer,
  Search,
  Share2,
  ShieldCheck,
  Sliders,
  Users,
  X,
} from 'lucide-react';
import {
  MANUAL_SECTIONS,
  ManualFaq,
  ManualSection,
  ManualSectionId,
  ManualStep,
} from '../data/manualContent';
import { buildConvenorManualPdf, GeneratedManualPdf } from '../utils/exportManualPdf';

export type { ManualSectionId };

interface ConvenorManualModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSection?: ManualSectionId;
}

const SECTION_ICONS: Record<ManualSectionId, React.ComponentType<{ className?: string }>> = {
  quickstart: Compass,
  design: Eye,
  access: KeyRound,
  roster: Users,
  schedule: Calendar,
  scoring: Edit3,
  branding: Palette,
  sharing: Share2,
};

/** Renders inline **bold** UI labels cleanly without raw HTML injection. */
function renderFormattedText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[#0b2341]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const ConvenorManualModal: React.FC<ConvenorManualModalProps> = ({
  isOpen,
  onClose,
  initialSection = 'quickstart',
}) => {
  const [activeSectionId, setActiveSectionId] = useState<ManualSectionId>(initialSection);
  const [searchQuery, setSearchQuery] = useState('');
  const [pdfPreview, setPdfPreview] = useState<GeneratedManualPdf | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const contentScrollRef = useRef<HTMLDivElement | null>(null);
  const pdfIframeRef = useRef<HTMLIFrameElement | null>(null);
  const pdfBlobUrlRef = useRef<string | null>(null);

  const revokeStoredPdfUrl = () => {
    if (pdfBlobUrlRef.current) {
      URL.revokeObjectURL(pdfBlobUrlRef.current);
      pdfBlobUrlRef.current = null;
    }
  };

  const clearPdfPreview = () => {
    revokeStoredPdfUrl();
    setPdfPreview(null);
    setPdfError(null);
  };

  useEffect(() => {
    if (isOpen) {
      setActiveSectionId(initialSection);
      setSearchQuery('');
      clearPdfPreview();
    } else {
      clearPdfPreview();
    }
  }, [isOpen, initialSection]);

  useEffect(() => {
    return () => {
      revokeStoredPdfUrl();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0;
    }
  }, [isOpen, activeSectionId, searchQuery]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pdfPreview) {
          clearPdfPreview();
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, pdfPreview]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const searchMatches = useMemo(() => {
    if (!normalizedQuery) return [];
    const results: {
      section: ManualSection;
      matchingSteps: ManualStep[];
      matchingFaqs: ManualFaq[];
    }[] = [];

    MANUAL_SECTIONS.forEach((sec) => {
      const sectionHit =
        sec.title.toLowerCase().includes(normalizedQuery) ||
        sec.subtitle.toLowerCase().includes(normalizedQuery) ||
        sec.summary.toLowerCase().includes(normalizedQuery) ||
        sec.whereToStart.toLowerCase().includes(normalizedQuery) ||
        sec.tips.some((t) => t.toLowerCase().includes(normalizedQuery)) ||
        sec.whatHappensAuto.some((a) => a.toLowerCase().includes(normalizedQuery)) ||
        (sec.checklist || []).some(
          (c) =>
            c.phase.toLowerCase().includes(normalizedQuery) ||
            c.task.toLowerCase().includes(normalizedQuery)
        );

      const matchingSteps = sec.steps.filter(
        (step) =>
          step.heading.toLowerCase().includes(normalizedQuery) ||
          (step.where || '').toLowerCase().includes(normalizedQuery) ||
          step.actions.some((act) => act.toLowerCase().includes(normalizedQuery))
      );

      const matchingFaqs = (sec.faqs || []).filter(
        (faq) =>
          faq.question.toLowerCase().includes(normalizedQuery) ||
          faq.answer.toLowerCase().includes(normalizedQuery)
      );

      if (sectionHit || matchingSteps.length > 0 || matchingFaqs.length > 0) {
        results.push({
          section: sec,
          matchingSteps:
            matchingSteps.length > 0 ? matchingSteps : sectionHit ? sec.steps.slice(0, 2) : [],
          matchingFaqs,
        });
      }
    });

    return results;
  }, [normalizedQuery]);

  if (!isOpen) return null;

  const activeSection =
    MANUAL_SECTIONS.find((sec) => sec.id === activeSectionId) || MANUAL_SECTIONS[0];
  const activeIndex = MANUAL_SECTIONS.findIndex((sec) => sec.id === activeSection.id);

  const handleOpenPdfVersion = () => {
    setPdfError(null);
    try {
      const generated = buildConvenorManualPdf(MANUAL_SECTIONS);
      revokeStoredPdfUrl();
      pdfBlobUrlRef.current = generated.blobUrl;
      setPdfPreview(generated);
    } catch (err) {
      setPdfError(
        err instanceof Error ? err.message : 'Unable to generate PDF version right now.'
      );
    }
  };

  const handleTriggerPdfPrint = () => {
    try {
      const win = pdfIframeRef.current?.contentWindow;
      if (win) {
        win.focus();
        win.print();
        return;
      }
    } catch {
      // Fallback to direct download if browser blocks cross-frame print call
    }
    if (pdfPreview) {
      pdfPreview.doc.save(pdfPreview.filename);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="convenor-manual-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-5xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh] text-slate-900">
        {/* Top Modal Header */}
        <div className="bg-[#0b2341] text-white px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/20 text-sky-300 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2
                  id="convenor-manual-title"
                  className="font-display text-base sm:text-lg font-extrabold tracking-tight truncate"
                >
                  {pdfPreview ? 'ScoreBox Convenor Manual (Printable PDF)' : 'ScoreBox Convenor Manual'}
                </h2>
                <p className="text-xs text-slate-300 truncate">
                  {pdfPreview
                    ? 'Ready to print or download as a clean multi-page PDF'
                    : 'Simple step-by-step instructions to customize and run your event'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="sm:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
              aria-label="Close convenor instruction manual"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!pdfPreview && (
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search (e.g. color, tiebreaker, logo)..."
                  aria-label="Search convenor manual"
                  className="w-full bg-white/10 border border-white/20 focus:bg-white focus:text-slate-900 text-white placeholder:text-slate-300 focus:placeholder:text-slate-400 rounded-lg pl-8 pr-7 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="hidden sm:inline-flex p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
              aria-label="Close convenor instruction manual"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable PDF Preview Mode OR Standard Chapter Reader */}
        {pdfPreview ? (
          <div className="flex-1 min-h-0 flex flex-col bg-slate-100">
            {/* PDF Action Bar */}
            <div className="bg-white border-b border-slate-200 px-5 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={clearPdfPreview}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#0b2341] flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Manual</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => pdfPreview.doc.save(pdfPreview.filename)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#0b2341] flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-sky-700" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleTriggerPdfPrint}
                  className="px-4 py-2 rounded-lg bg-[#0b2341] hover:bg-[#07172b] text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5 text-sky-300" />
                  <span>Print PDF</span>
                </button>
              </div>
            </div>

            {/* Embedded PDF Viewer */}
            <div className="flex-1 min-h-[60vh] relative bg-slate-200">
              <iframe
                ref={pdfIframeRef}
                src={pdfPreview.blobUrl}
                title="ScoreBox Convenor Manual Printable PDF"
                className="w-full h-full border-0 block"
              />
            </div>
          </div>
        ) : (
          <>
            {/* Mobile Chapter Selector */}
            {!normalizedQuery && (
              <div className="lg:hidden bg-slate-50 border-b border-slate-200 px-3 py-2.5 overflow-x-auto shrink-0">
                <div className="flex items-center gap-1.5">
                  {MANUAL_SECTIONS.map((sec) => {
                    const active = sec.id === activeSection.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setActiveSectionId(sec.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? 'bg-[#0b2341] text-white'
                            : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span className="font-mono tabular-nums mr-1.5 opacity-80">
                          {sec.number}.
                        </span>
                        <span>{sec.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Main Content Split: Chapter Nav + Active Chapter Body */}
            <div className="flex-1 min-h-0 flex overflow-hidden">
              {/* Desktop Chapter Sidebar */}
              <aside className="hidden lg:flex flex-col w-72 bg-slate-50 border-r border-slate-200 p-4 overflow-y-auto shrink-0">
                <div className="text-xs font-semibold text-slate-500 px-2 pb-2">
                  Chapters (01 to 0{MANUAL_SECTIONS.length})
                </div>
                <nav className="space-y-1" aria-label="Manual sections">
                  {MANUAL_SECTIONS.map((sec) => {
                    const Icon = SECTION_ICONS[sec.id] || BookOpen;
                    const active = !normalizedQuery && sec.id === activeSection.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setActiveSectionId(sec.id);
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-start gap-2.5 ${
                          active
                            ? 'bg-[#0b2341] text-white'
                            : 'text-slate-700 hover:bg-slate-200/60'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            active ? 'text-sky-300' : 'text-slate-500'
                          }`}
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-[11px] font-mono tabular-nums ${
                              active ? 'text-sky-300' : 'text-slate-500'
                            }`}
                          >
                            Chapter {sec.number}
                          </div>
                          <div className="text-xs font-bold leading-snug">{sec.title}</div>
                        </div>
                      </button>
                    );
                  })}
                </nav>

                <div className="mt-auto pt-4 border-t border-slate-200 px-2 space-y-2 text-xs text-slate-600">
                  <div className="font-semibold text-[#0b2341] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                    <span>Gym Shortcut</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    On any shared tournament link, press{' '}
                    <span className="font-mono font-semibold text-slate-700">Ctrl+Shift+A</span>{' '}
                    (or{' '}
                    <span className="font-mono font-semibold text-slate-700">Cmd+Shift+A</span> on
                    Mac) to sign in as a convenor.
                  </p>
                  <div className="text-[11px] text-slate-500 pt-1">
                    Need help? Email{' '}
                    <a
                      href="mailto:brent.nevills@gmail.com?subject=ScoreBox%20Tournament%20Help"
                      className="font-semibold text-sky-700 hover:underline"
                    >
                      brent.nevills@gmail.com
                    </a>
                  </div>
                </div>
              </aside>

              {/* Active Chapter or Live Search Results */}
              <div
                ref={contentScrollRef}
                className="flex-1 overflow-y-auto p-5 sm:p-7 bg-white space-y-6"
              >
                {pdfError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                    {pdfError}
                  </div>
                )}

                {normalizedQuery ? (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                      <div>
                        <div className="text-xs font-mono font-semibold text-sky-700">
                          Search Results
                        </div>
                        <h3 className="font-display text-xl font-extrabold text-[#0b2341]">
                          Matches for &ldquo;{searchQuery.trim()}&rdquo;
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Clear Search
                      </button>
                    </div>

                    {searchMatches.length === 0 ? (
                      <div className="border border-slate-200 rounded-xl p-6 text-center space-y-2 bg-slate-50">
                        <AlertCircle className="w-6 h-6 text-slate-400 mx-auto" />
                        <div className="font-bold text-sm text-[#0b2341]">
                          No matching manual topics found
                        </div>
                        <p className="text-xs text-slate-600">
                          Try simpler keywords like &ldquo;color&rdquo;, &ldquo;logo&rdquo;,
                          &ldquo;team&rdquo;, &ldquo;format&rdquo;, &ldquo;tiebreaker&rdquo;,
                          &ldquo;rules&rdquo;, &ldquo;time&rdquo;, or &ldquo;score&rdquo;.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-5">
                        {searchMatches.map(({ section, matchingSteps, matchingFaqs }) => (
                          <div
                            key={section.id}
                            className="border border-slate-200 rounded-xl p-4 sm:p-5 bg-slate-50/70 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <div className="text-[11px] font-mono text-sky-700 font-semibold">
                                  Chapter {section.number}
                                </div>
                                <h4 className="font-display text-base font-bold text-[#0b2341]">
                                  {section.title}
                                </h4>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveSectionId(section.id);
                                  setSearchQuery('');
                                }}
                                className="px-3 py-1.5 rounded-lg bg-[#0b2341] hover:bg-[#07172b] text-white text-xs font-bold transition-colors whitespace-nowrap"
                              >
                                Open Full Chapter
                              </button>
                            </div>

                            {matchingSteps.map((st) => (
                              <div
                                key={st.heading}
                                className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-1.5"
                              >
                                <div className="font-bold text-xs sm:text-sm text-[#0b2341]">
                                  {st.heading}
                                </div>
                                {st.where && (
                                  <div className="text-[11px] font-mono text-sky-700">
                                    Go to: {st.where}
                                  </div>
                                )}
                                <ul className="space-y-1 text-xs text-slate-700">
                                  {st.actions.map((act) => (
                                    <li key={act} className="flex items-start gap-2 leading-relaxed">
                                      <span className="text-sky-700 font-bold" aria-hidden="true">
                                        ·
                                      </span>
                                      <span>{renderFormattedText(act)}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}

                            {matchingFaqs.map((faq) => (
                              <div
                                key={faq.question}
                                className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-1"
                              >
                                <div className="font-bold text-xs sm:text-sm text-[#0b2341]">
                                  Q: {faq.question}
                                </div>
                                <p className="text-xs text-slate-700 leading-relaxed">
                                  {faq.answer}
                                </p>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Chapter Heading */}
                    <div className="border-b border-slate-200 pb-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums font-semibold text-sky-700">
                        <span>
                          Chapter {activeSection.number} of 0{MANUAL_SECTIONS.length}
                        </span>
                        <span className="text-slate-500 font-sans font-medium">
                          Start here:{' '}
                          <strong className="text-[#0b2341]">{activeSection.whereToStart}</strong>
                        </span>
                      </div>
                      <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#0b2341] tracking-tight">
                        {activeSection.title}
                      </h3>
                      <p className="text-xs font-semibold text-sky-800">{activeSection.subtitle}</p>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {activeSection.summary}
                      </p>
                    </div>

                    {/* Optional End-to-End Checklist (Chapter 01) */}
                    {activeSection.checklist && (
                      <div className="border border-slate-200 rounded-xl p-4 sm:p-5 bg-slate-50 space-y-3">
                        <div className="font-display text-sm font-bold text-[#0b2341] flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>Your 5-Step Tournament Plan</span>
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                          {activeSection.checklist.map((item) => (
                            <div
                              key={item.phase}
                              className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 text-xs"
                            >
                              <span className="font-mono font-bold text-sky-700 whitespace-nowrap shrink-0 sm:w-28">
                                {item.phase}
                              </span>
                              <span className="text-slate-700 leading-relaxed">{item.task}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Numbered Step-by-Step Instructions */}
                    <ol className="space-y-4">
                      {activeSection.steps.map((step, idx) => (
                        <li
                          key={step.heading}
                          className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 flex items-start gap-3.5"
                        >
                          <span className="w-7 h-7 rounded-lg bg-[#0b2341] text-white font-mono tabular-nums text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <div className="space-y-2 min-w-0 flex-1">
                            <div>
                              <h4 className="font-display text-sm sm:text-base font-bold text-[#0b2341]">
                                {step.heading}
                              </h4>
                              {step.where && (
                                <div className="text-[11px] font-mono text-sky-700 mt-0.5 break-words">
                                  Go to: {step.where}
                                </div>
                              )}
                            </div>
                            <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                              {step.actions.map((action, actionIdx) => (
                                <li
                                  key={action}
                                  className="flex items-start gap-2.5 leading-relaxed"
                                >
                                  <span className="font-mono text-[11px] font-bold text-slate-400 mt-0.5 shrink-0 w-4">
                                    {String.fromCharCode(97 + actionIdx)}.
                                  </span>
                                  <span>{renderFormattedText(action)}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </li>
                      ))}
                    </ol>

                    {/* Two-Column Automatic Behavior & Tips */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-2">
                        <div className="text-xs font-bold text-[#0b2341] flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Handled Automatically</span>
                        </div>
                        <ul className="space-y-1.5 text-xs text-slate-600">
                          {activeSection.whatHappensAuto.map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <span className="text-emerald-600 font-bold" aria-hidden="true">
                                ·
                              </span>
                              <span className="leading-relaxed">{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-2">
                        <div className="text-xs font-bold text-[#0b2341] flex items-center gap-1.5">
                          <Sliders className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                          <span>Helpful Tips</span>
                        </div>
                        <ul className="space-y-1.5 text-xs text-slate-600">
                          {activeSection.tips.map((tip) => (
                            <li key={tip} className="flex items-start gap-2">
                              <span className="text-sky-700 font-bold" aria-hidden="true">
                                ·
                              </span>
                              <span className="leading-relaxed">{tip}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Troubleshooting FAQ Block (Chapter 08) */}
                    {activeSection.faqs && activeSection.faqs.length > 0 && (
                      <div className="border border-slate-200 rounded-xl p-4 sm:p-5 bg-slate-50 space-y-3">
                        <div className="font-display text-sm font-bold text-[#0b2341] flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 text-sky-700 shrink-0" />
                          <span>Common Questions &amp; Fixes</span>
                        </div>
                        <div className="space-y-2.5">
                          {activeSection.faqs.map((faq) => (
                            <div
                              key={faq.question}
                              className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-1"
                            >
                              <div className="text-xs sm:text-sm font-bold text-[#0b2341]">
                                {faq.question}
                              </div>
                              <p className="text-xs text-slate-600 leading-relaxed">{faq.answer}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Quick Reference Strip at Bottom of Chapter */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                      <div className="border border-slate-200 rounded-xl p-3.5 text-xs space-y-1">
                        <div className="font-bold text-[#0b2341] flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                          <span>Public Rules Tab</span>
                        </div>
                        <p className="text-slate-600 leading-relaxed">
                          Coaches and parents can view your live tiebreaker order anytime under
                          Rules &amp; Info.
                        </p>
                      </div>
                      <div className="border border-slate-200 rounded-xl p-3.5 text-xs space-y-1">
                        <div className="font-bold text-[#0b2341] flex items-center gap-1.5">
                          <Download className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                          <span>Printable PDFs</span>
                        </div>
                        <p className="text-slate-600 leading-relaxed">
                          Click Export PDF in the header to print pools, court schedules, and
                          brackets.
                        </p>
                      </div>
                      <div className="border border-slate-200 rounded-xl p-3.5 text-xs space-y-1">
                        <div className="font-bold text-[#0b2341] flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                          <span>Pre-Event Hand Testing</span>
                        </div>
                        <p className="text-slate-600 leading-relaxed">
                          Annual Organization Licenses include hand-testing of your tiebreaker &amp;
                          format before any tournament.
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Footer Navigation */}
            <div className="bg-slate-50 border-t border-slate-200 px-5 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={Boolean(normalizedQuery) || activeIndex <= 0}
                  onClick={() => {
                    if (activeIndex > 0) setActiveSectionId(MANUAL_SECTIONS[activeIndex - 1].id);
                  }}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-[#0b2341] transition-colors whitespace-nowrap"
                >
                  Previous Chapter
                </button>
                <button
                  type="button"
                  disabled={Boolean(normalizedQuery) || activeIndex >= MANUAL_SECTIONS.length - 1}
                  onClick={() => {
                    if (activeIndex < MANUAL_SECTIONS.length - 1) {
                      setActiveSectionId(MANUAL_SECTIONS[activeIndex + 1].id);
                    }
                  }}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-[#0b2341] transition-colors whitespace-nowrap"
                >
                  Next Chapter
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenPdfVersion}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-[#0b2341] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5 text-sky-700" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-[#0b2341] hover:bg-[#07172b] text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  Done Reading
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
