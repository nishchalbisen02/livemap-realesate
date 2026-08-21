'use client';

import { useEffect, useState } from 'react';
import type { Project } from '@/lib/types';
import { site } from '@/lib/site.config';
import { IconClose, IconCheck, IconWhatsapp, IconDoc, IconArrow } from './icons';

/* ------------------------------------------------------------------ */
/*  Shared modal shell                                                 */
/* ------------------------------------------------------------------ */
function Modal({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <div
        className="absolute inset-0"
        onClick={onClose}
        role="presentation"
        aria-hidden="true"
      />
      <div
        className={`sheet-in relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-3xl border
                    border-ink-800 bg-ink-950 sm:rounded-3xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-md'}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-center justify-between border-b border-ink-800 px-5 py-4">
          <h2 className="text-base font-bold text-white">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-2 text-ink-400 transition hover:bg-ink-800 hover:text-white"
          >
            <IconClose />
          </button>
        </div>
        <div className="thin-scroll overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Gallery                                                            */
/* ------------------------------------------------------------------ */
export function GalleryModal({ project, onClose }: { project: Project; onClose: () => void }) {
  const items = project.gallery ?? [];
  const [i, setI] = useState(0);
  if (items.length === 0) {
    return (
      <Modal title="Gallery" onClose={onClose}>
        <p className="px-5 py-10 text-center text-sm text-ink-400">
          No gallery images have been added to this project yet.
        </p>
      </Modal>
    );
  }
  const cur = items[Math.min(i, items.length - 1)];

  return (
    <Modal title="Project gallery" onClose={onClose} wide>
      <div className="bg-black">
        {cur.type === 'video' ? (
          <video src={cur.url} controls className="max-h-[52vh] w-full" />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={cur.url} alt={cur.caption ?? ''} className="max-h-[52vh] w-full object-contain" />
        )}
      </div>
      <div className="flex items-center justify-between gap-3 px-5 py-3">
        <p className="text-sm text-ink-200">{cur.caption}</p>
        <p className="shrink-0 text-xs text-ink-500">
          {i + 1} / {items.length}
        </p>
      </div>
      <div className="flex gap-2 overflow-x-auto px-5 pb-5 thin-scroll">
        {items.map((it, idx) => (
          <button
            key={idx}
            onClick={() => setI(idx)}
            className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${
              idx === i ? 'border-gold-500' : 'border-transparent opacity-60 hover:opacity-100'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={it.url} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/*  Documents / brochure                                               */
/* ------------------------------------------------------------------ */
export function DocsModal({ project, onClose }: { project: Project; onClose: () => void }) {
  const docs = [
    ...(project.brochureUrl
      ? [{ name: 'Project Brochure', url: project.brochureUrl }]
      : []),
    ...(project.approvals ?? []),
  ];
  return (
    <Modal title="Brochure & approvals" onClose={onClose}>
      <div className="space-y-2 p-5">
        {docs.length === 0 && (
          <p className="py-6 text-center text-sm text-ink-400">No documents uploaded yet.</p>
        )}
        {docs.map((d) => (
          <a
            key={d.name}
            href={d.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-xl border border-ink-800 bg-ink-900/50 px-4 py-3.5
                       transition hover:border-gold-600/60 hover:bg-ink-900"
          >
            <span className="text-gold-500">
              <IconDoc />
            </span>
            <span className="flex-1 text-sm font-semibold text-white">{d.name}</span>
            <span className="text-ink-500">
              <IconArrow className="h-4 w-4" />
            </span>
          </a>
        ))}
        {project.rera && (
          <p className="pt-2 text-[11px] leading-relaxed text-ink-500">
            RERA registration: <span className="text-ink-300">{project.rera}</span>
          </p>
        )}
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/*  Enquiry / lead capture                                             */
/* ------------------------------------------------------------------ */
export function EnquiryModal({
  project,
  plotId,
  onClose,
}: {
  project: Project;
  plotId?: string | null;
  onClose: () => void;
}) {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [form, setForm] = useState({ name: '', phone: '', budget: '', message: '' });

  const waNumber = project.salesContact?.whatsapp || site.contact.whatsapp;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !/^[\d+\s-]{8,}$/.test(form.phone)) return;
    setState('sending');
    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, project: project.slug, plotId: plotId ?? null }),
      });
      setState(res.ok ? 'done' : 'error');
    } catch {
      setState('error');
    }
  };

  if (state === 'done') {
    return (
      <Modal title="Request received" onClose={onClose}>
        <div className="px-6 py-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
            <IconCheck className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-white">Thanks, {form.name.split(' ')[0]}!</h3>
          <p className="mt-2 text-sm text-ink-300">
            Our sales team will call you on {form.phone} shortly.
          </p>
          <a
            href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
              `Hi, I just submitted an enquiry for ${project.name}${plotId ? ` (Plot ${plotId})` : ''}.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white"
          >
            <IconWhatsapp className="h-5 w-5" />
            Chat now instead
          </a>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={plotId ? `Enquire about Plot ${plotId}` : 'Request a callback'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3.5 p-5">
        <Field
          label="Your name"
          value={form.name}
          onChange={(v) => setForm({ ...form, name: v })}
          placeholder="Full name"
          required
        />
        <Field
          label="Mobile number"
          value={form.phone}
          onChange={(v) => setForm({ ...form, phone: v })}
          placeholder="+91 98765 43210"
          type="tel"
          required
        />
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-400">
            Budget
          </label>
          <select
            value={form.budget}
            onChange={(e) => setForm({ ...form, budget: e.target.value })}
            className="w-full rounded-xl border border-ink-800 bg-ink-900 px-3.5 py-3 text-sm text-white
                       outline-none focus:border-gold-600"
          >
            <option value="">Select a range</option>
            <option>Under ₹25 Lakh</option>
            <option>₹25 – 50 Lakh</option>
            <option>₹50 Lakh – 1 Crore</option>
            <option>Above ₹1 Crore</option>
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-400">
            Message <span className="normal-case text-ink-600">(optional)</span>
          </label>
          <textarea
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            rows={3}
            placeholder="Preferred facing, site visit timing…"
            className="w-full resize-none rounded-xl border border-ink-800 bg-ink-900 px-3.5 py-3 text-sm
                       text-white placeholder-ink-600 outline-none focus:border-gold-600"
          />
        </div>

        {state === 'error' && (
          <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-400">
            Could not send that. Please try WhatsApp instead.
          </p>
        )}

        <button
          type="submit"
          disabled={state === 'sending'}
          className="w-full rounded-xl bg-gold-500 px-4 py-3.5 text-sm font-bold text-ink-950
                     transition hover:bg-gold-400 disabled:opacity-60"
        >
          {state === 'sending' ? 'Sending…' : 'Request callback'}
        </button>
        <p className="text-center text-[10px] text-ink-500">
          By submitting you agree to be contacted about this project.
        </p>
      </form>
    </Modal>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-400">
        {label}
      </label>
      <input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-ink-800 bg-ink-900 px-3.5 py-3 text-sm text-white
                   placeholder-ink-600 outline-none focus:border-gold-600"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  First-run tips                                                     */
/* ------------------------------------------------------------------ */
export function TipsOverlay({ onClose }: { onClose: () => void }) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-ink-950/80 p-6 backdrop-blur-sm">
      <div className="sheet-in max-w-sm rounded-3xl border border-ink-800 bg-ink-900 p-6 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-500">How to use</p>
        <h3 className="mt-2 text-xl font-bold text-white">Explore every plot</h3>
        <ul className="mt-5 space-y-3 text-left text-sm text-ink-200">
          <li className="flex gap-3">
            <span className="text-gold-500">01</span> Drag to move, pinch or scroll to zoom.
          </li>
          <li className="flex gap-3">
            <span className="text-gold-500">02</span> Tap any plot for size, facing and price.
          </li>
          <li className="flex gap-3">
            <span className="text-gold-500">03</span> Use filters to show only what is available.
          </li>
          <li className="flex gap-3">
            <span className="text-gold-500">04</span> Turn on GPS to see where you are on site.
          </li>
        </ul>
        <button
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-gold-500 px-4 py-3 text-sm font-bold text-ink-950 hover:bg-gold-400"
        >
          Start exploring
        </button>
      </div>
    </div>
  );
}
