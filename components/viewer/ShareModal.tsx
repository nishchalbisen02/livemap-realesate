'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { Project } from '@/lib/types';
import { IconClose, IconCheck } from './icons';

/**
 * Share sheet with a scannable QR — the way plots actually get shared at a
 * site office: the buyer scans the code off the sales executive's phone.
 *
 * "Include statuses" controls whether the shared link opens with availability
 * colours already on, which is what a broker wants and what a print ad does not.
 */
export function ShareModal({ project, onClose }: { project: Project; onClose: () => void }) {
  const [includeStatus, setIncludeStatus] = useState(true);
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const url =
    typeof window === 'undefined'
      ? ''
      : `${window.location.origin}/p/${project.slug}${includeStatus ? '?status=1' : ''}`;

  useEffect(() => {
    if (!url) return;
    QRCode.toDataURL(url, {
      width: 480,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: { dark: '#a3e635ff', light: '#00000000' },
    })
      .then(setQr)
      .catch(() => setQr(null));
  }, [url]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable over http — the user can still long-press the link */
    }
  };

  const shareLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: project.name, text: `${project.name} — live plot availability`, url });
        return;
      } catch {
        /* dismissed */
      }
    }
    copy();
  };

  const downloadQr = () => {
    if (!qr) return;
    const a = document.createElement('a');
    a.href = qr;
    a.download = `${project.slug}-qr.png`;
    a.click();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-6 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="sheet-in relative w-full max-w-[340px] rounded-3xl border border-white/10 bg-[#1c1c1e] p-6">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 text-white/45 transition hover:text-white"
        >
          <IconClose className="h-6 w-6" />
        </button>

        <div className="mx-auto mt-4 flex h-[200px] w-[200px] items-center justify-center">
          {qr ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={qr} alt={`QR code for ${project.name}`} className="h-full w-full" />
          ) : (
            <div className="h-full w-full animate-pulse rounded-xl bg-white/5" />
          )}
        </div>

        <button
          onClick={() => setIncludeStatus((v) => !v)}
          className="mx-auto mt-5 flex items-center gap-2.5"
        >
          <span
            className={`flex h-[22px] w-[22px] items-center justify-center rounded border transition ${
              includeStatus ? 'border-white bg-white/10' : 'border-white/35'
            }`}
          >
            {includeStatus && <IconCheck className="h-3.5 w-3.5 text-white" />}
          </span>
          <span className="text-[15px] text-white/90">Include Statuses</span>
        </button>

        <div className="mt-5 space-y-2.5">
          <button
            onClick={shareLink}
            className="w-full rounded-full border border-white/20 py-3 text-[15px] font-medium text-white transition hover:bg-white/10"
          >
            {copied ? 'Link copied' : 'Share Link'}
          </button>
          <button
            onClick={downloadQr}
            className="w-full rounded-full border border-white/20 py-3 text-[15px] font-medium text-white transition hover:bg-white/10"
          >
            Save QR Code
          </button>
        </div>

        <p className="mt-4 break-all text-center text-[10px] leading-relaxed text-white/30">{url}</p>
      </div>
    </div>
  );
}
