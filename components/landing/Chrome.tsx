'use client';

import { useEffect, useState } from 'react';
import { LogoLockup, HaathiMark } from '@/components/Logo';
import { site, whatsappLink } from '@/lib/site.config';
import { IconWhatsapp, IconMenu, IconClose } from '@/components/viewer/icons';

const LINKS = [
  { href: '#demo', label: 'Live demo' },
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
];

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-all ${
        scrolled ? 'border-b border-ink-200 bg-white/85 backdrop-blur-xl' : 'bg-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-3.5">
        <a href="#top" className="shrink-0">
          <LogoLockup />
        </a>

        <nav className="ml-auto hidden items-center gap-7 md:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-[13px] font-semibold text-ink-600 transition hover:text-ink-900"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <a
          href={whatsappLink()}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto hidden items-center gap-2 rounded-xl bg-ink-900 px-4 py-2.5 text-[13px]
                     font-bold text-white transition hover:bg-ink-800 md:ml-0 md:flex"
        >
          <IconWhatsapp className="h-4 w-4" />
          Get Haathi Home
        </a>

        <button
          onClick={() => setOpen(!open)}
          className="ml-auto rounded-lg border border-ink-200 p-2 text-ink-700 md:hidden"
          aria-label="Menu"
        >
          {open ? <IconClose /> : <IconMenu />}
        </button>
      </div>

      {open && (
        <div className="border-t border-ink-200 bg-white px-5 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-100"
              >
                {l.label}
              </a>
            ))}
          </div>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-ink-900 px-4 py-3 text-sm font-bold text-white"
          >
            <IconWhatsapp className="h-4 w-4" />
            Get Haathi Home
          </a>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="bg-ink-950 text-ink-300">
      <div className="mx-auto max-w-6xl px-5 py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <LogoLockup invert markClass="h-10 w-10" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-400">
              {site.description}
            </p>
            <a
              href={whatsappLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-600"
            >
              <IconWhatsapp className="h-4 w-4" />
              Talk to us on WhatsApp
            </a>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold-500">
              Product
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><a href="#demo" className="hover:text-white">Live demo</a></li>
              <li><a href="#features" className="hover:text-white">Features</a></li>
              <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
              <li><a href="/admin" className="hover:text-white">Layout builder</a></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold-500">
              Contact
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href={`tel:${site.contact.phone.replace(/\s/g, '')}`} className="hover:text-white">
                  {site.contact.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${site.contact.email}`} className="hover:text-white">
                  {site.contact.email}
                </a>
              </li>
              <li>
                <a
                  href={site.contact.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white"
                >
                  Instagram
                </a>
              </li>
              <li className="pt-1 text-xs leading-relaxed text-ink-500">{site.contact.address}</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-ink-800 pt-6 text-xs text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {site.legalName}. All rights reserved.
          </p>
          <p className="flex items-center gap-2">
            <HaathiMark className="h-4 w-4 text-gold-600" />
            Built for Indian plotting developers.
          </p>
        </div>
      </div>
    </footer>
  );
}

/** Floating WhatsApp button — the highest-converting element on an Indian SaaS site. */
export function FloatingWhatsApp() {
  return (
    <a
      href={whatsappLink()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full
                 bg-emerald-500 text-white shadow-lg shadow-emerald-600/30 transition hover:scale-105 hover:bg-emerald-600"
    >
      <IconWhatsapp className="h-7 w-7" />
    </a>
  );
}
