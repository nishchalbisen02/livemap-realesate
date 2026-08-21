'use client';

import { useState } from 'react';
import type { Plot, Project } from '@/lib/types';
import { STATUS_META, formatINR, plotPrice } from '@/lib/types';
import { site } from '@/lib/site.config';
import {
  IconClose,
  IconCompass,
  IconPhone,
  IconRuler,
  IconRupee,
  IconShare,
  IconWhatsapp,
  IconTarget,
} from './icons';

export function PlotSheet({
  project,
  plot,
  onClose,
  onLocate,
  onEnquire,
}: {
  project: Project;
  plot: Plot;
  onClose: () => void;
  onLocate: () => void;
  onEnquire: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const meta = STATUS_META[plot.status];
  const zone = project.zones.find((z) => z.id === plot.zone);
  const price = plotPrice(plot);
  const sellable = plot.status === 'available' || plot.status === 'reserved';

  const waNumber = project.salesContact?.whatsapp || site.contact.whatsapp;
  const phone = project.salesContact?.phone || site.contact.phone;
  const waText = `Hi! I'm interested in Plot ${plot.id} (${plot.areaSqft} sqft${
    plot.dimensions ? `, ${plot.dimensions}` : ''
  }) at ${project.name}. Is it still ${meta.label.toLowerCase()}?`;

  const share = async () => {
    const url = `${typeof window !== 'undefined' ? window.location.origin + window.location.pathname : ''}?plot=${plot.id}`;
    const data = { title: `Plot ${plot.id} — ${project.name}`, text: waText, url };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch {
        /* user dismissed the share sheet — fall through to copy */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked (insecure context) — nothing else to do */
    }
  };

  return (
    <div
      className="sheet-in pointer-events-auto absolute inset-x-0 bottom-0 z-30 max-h-[72%] overflow-y-auto
                 rounded-t-3xl border-t border-ink-700 bg-ink-950/95 backdrop-blur-xl thin-scroll
                 sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[370px] sm:rounded-t-none sm:border-l sm:border-t-0"
    >
      {/* grab handle (mobile) */}
      <div className="sticky top-0 z-10 bg-ink-950/95 px-5 pb-3 pt-3 backdrop-blur-xl">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink-700 sm:hidden" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-white">Plot {plot.id}</h2>
              <span
                className="rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white"
                style={{ backgroundColor: meta.fill }}
              >
                {meta.label}
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-400">
              {zone?.name ?? plot.zone} · {project.name}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close plot details"
            className="rounded-full p-2 text-ink-400 transition hover:bg-ink-800 hover:text-white"
          >
            <IconClose />
          </button>
        </div>
      </div>

      <div className="space-y-5 px-5 pb-8">
        {/* headline price */}
        <div className="rounded-2xl border border-ink-800 bg-gradient-to-br from-ink-900 to-ink-950 p-4">
          {price ? (
            <>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-500">
                Indicative price
              </p>
              <p className="mt-1 text-3xl font-bold tracking-tight text-white">
                ₹{formatINR(price)}
              </p>
              <p className="mt-1 text-xs text-ink-400">
                ₹{plot.ratePerSqft?.toLocaleString('en-IN')} / sqft · {plot.areaSqft} sqft
              </p>
            </>
          ) : (
            <p className="text-sm text-ink-300">Price on request</p>
          )}
        </div>

        {/* spec grid */}
        <div className="grid grid-cols-2 gap-2.5">
          <Spec icon={<IconRuler />} label="Plot area" value={`${plot.areaSqft} sqft`} />
          <Spec icon={<IconRuler />} label="Dimensions" value={plot.dimensions ?? '—'} />
          <Spec icon={<IconCompass />} label="Facing" value={plot.facing ?? '—'} />
          <Spec
            icon={<IconRupee />}
            label="Rate"
            value={plot.ratePerSqft ? `₹${plot.ratePerSqft.toLocaleString('en-IN')}/sqft` : '—'}
          />
        </div>

        {plot.highlights && plot.highlights.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {plot.highlights.map((h) => (
              <span
                key={h}
                className="rounded-full border border-gold-700/50 bg-gold-500/10 px-3 py-1 text-[11px] font-semibold text-gold-300"
              >
                {h}
              </span>
            ))}
          </div>
        )}

        {/* actions */}
        <div className="space-y-2.5">
          {sellable ? (
            <>
              <a
                href={`https://wa.me/${waNumber}?text=${encodeURIComponent(waText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3.5
                           text-sm font-bold text-white transition hover:bg-emerald-600"
              >
                <IconWhatsapp className="h-5 w-5" />
                Enquire on WhatsApp
              </a>
              <button
                onClick={onEnquire}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gold-500 px-4 py-3
                           text-sm font-bold text-ink-950 transition hover:bg-gold-400"
              >
                Request a callback
              </button>
            </>
          ) : (
            <div className="rounded-xl border border-ink-800 bg-ink-900/60 px-4 py-3.5 text-center text-sm text-ink-300">
              This plot is <span className="font-semibold text-white">{meta.label.toLowerCase()}</span>.
              <button onClick={onEnquire} className="ml-1 font-semibold text-gold-400 underline">
                See similar plots
              </button>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2.5">
            <a
              href={`tel:${phone.replace(/\s/g, '')}`}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-ink-800 bg-ink-900/60 py-3
                         text-[11px] font-semibold text-ink-200 transition hover:border-ink-600 hover:text-white"
            >
              <IconPhone />
              Call
            </a>
            <button
              onClick={onLocate}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-ink-800 bg-ink-900/60 py-3
                         text-[11px] font-semibold text-ink-200 transition hover:border-ink-600 hover:text-white"
            >
              <IconTarget />
              Locate
            </button>
            <button
              onClick={share}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-ink-800 bg-ink-900/60 py-3
                         text-[11px] font-semibold text-ink-200 transition hover:border-ink-600 hover:text-white"
            >
              <IconShare />
              {copied ? 'Copied' : 'Share'}
            </button>
          </div>
        </div>

        <p className="text-[10px] leading-relaxed text-ink-500">
          Prices are indicative and exclude registration, stamp duty and statutory charges. Plot
          dimensions are as per the sanctioned layout. Availability is subject to change — please
          confirm with the sales team.
        </p>
      </div>
    </div>
  );
}

function Spec({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-ink-800 bg-ink-900/50 p-3">
      <div className="flex items-center gap-1.5 text-ink-500">
        <span className="[&>svg]:h-3.5 [&>svg]:w-3.5">{icon}</span>
        <span className="text-[10px] font-semibold uppercase tracking-wider">{label}</span>
      </div>
      <p className="mt-1 text-sm font-bold text-white">{value}</p>
    </div>
  );
}
