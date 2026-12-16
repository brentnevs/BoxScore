import React, { useState } from 'react';
import { Check, Copy, ExternalLink, KeyRound, Mail, X } from 'lucide-react';

export const REQUEST_KEY_EMAIL = 'brent.nevills@sccdsb.net';
export const REQUEST_KEY_SUBJECT = 'ScoreBox - Requesting Key';
export const REQUEST_KEY_MAILTO = `mailto:${REQUEST_KEY_EMAIL}?subject=${encodeURIComponent(
  REQUEST_KEY_SUBJECT
)}`;

const GMAIL_COMPOSE_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
  REQUEST_KEY_EMAIL
)}&su=${encodeURIComponent(REQUEST_KEY_SUBJECT)}`;

const OUTLOOK_COMPOSE_URL = `https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(
  REQUEST_KEY_EMAIL
)}&subject=${encodeURIComponent(REQUEST_KEY_SUBJECT)}`;

interface RequestKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RequestKeyModal: React.FC<RequestKeyModalProps> = ({ isOpen, onClose }) => {
  const [copiedField, setCopiedField] = useState<'email' | 'subject' | null>(null);

  if (!isOpen) return null;

  const handleCopy = async (text: string, field: 'email' | 'subject') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {}
    setCopiedField(field);
    window.setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-key-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#0b2341]" />
            <h2
              id="request-key-modal-title"
              className="font-display text-lg font-extrabold text-[#0b2341]"
            >
              Request a Launch Key
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Choose how you want to send your key request. Each live tournament uses one single-use launch key.
        </p>

        {/* Compose Options */}
        <div className="space-y-2">
          <a
            href={REQUEST_KEY_MAILTO}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-4 rounded-xl bg-[#0b2341] hover:bg-[#07172b] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <Mail className="w-4 h-4 text-sky-400" />
            <span>Open Default Email App</span>
          </a>

          <div className="grid grid-cols-2 gap-2">
            <a
              href={GMAIL_COMPOSE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#0b2341] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Open in Gmail</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
            </a>

            <a
              href={OUTLOOK_COMPOSE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#0b2341] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Open in Outlook</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
            </a>
          </div>
        </div>

        {/* Manual Copy Fallback */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">To</div>
              <div className="font-mono font-semibold text-[#0b2341] truncate">{REQUEST_KEY_EMAIL}</div>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(REQUEST_KEY_EMAIL, 'email')}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-[#0b2341] flex items-center gap-1 shrink-0"
            >
              {copiedField === 'email' ? (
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

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Subject</div>
              <div className="font-medium text-slate-800 truncate">{REQUEST_KEY_SUBJECT}</div>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(REQUEST_KEY_SUBJECT, 'subject')}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-[#0b2341] flex items-center gap-1 shrink-0"
            >
              {copiedField === 'subject' ? (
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
    </div>
  );
};
