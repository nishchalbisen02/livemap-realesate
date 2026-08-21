'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { HaathiMark } from '@/components/Logo';

export function LoginForm({ next, noPassword }: { next: string; noPassword: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [state, setState] = useState<'idle' | 'checking' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('checking');
    try {
      const r = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const d = await r.json();
      if (d.ok) {
        router.replace(next);
        router.refresh();
      } else {
        setState('error');
        setMessage(d.error ?? 'Could not sign in');
      }
    } catch {
      setState('error');
      setMessage('Network error');
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-ink-950 px-5">
      <div className="w-full max-w-[340px]">
        <div className="flex flex-col items-center">
          <HaathiMark className="h-12 w-12 text-gold-400" />
          <p className="mt-3 text-lg font-black leading-none text-white">
            HAATHI<span className="text-gold-500"> HOME</span>
          </p>
          <p className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.26em] text-white/40">
            Sales Console
          </p>
        </div>

        {noPassword ? (
          <div className="mt-8 rounded-2xl border border-amber-700/40 bg-amber-500/10 p-5 text-center">
            <p className="text-sm font-semibold text-amber-300">Admin is unprotected</p>
            <p className="mt-2 text-xs leading-relaxed text-amber-200/70">
              No <code className="font-mono">ADMIN_PASSWORD</code> is set, so anyone who finds
              this URL can open the console. Set it before you put this online.
            </p>
            <a
              href={next}
              className="mt-4 inline-block rounded-xl bg-gold-500 px-5 py-2.5 text-sm font-bold text-ink-950"
            >
              Continue anyway
            </a>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8">
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-white/45">
              Admin password
            </label>
            <input
              type="password"
              autoFocus
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (state === 'error') setState('idle');
              }}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white
                         outline-none focus:border-gold-600"
            />

            {state === 'error' && (
              <p className="mt-2 text-xs text-red-400">{message}</p>
            )}

            <button
              type="submit"
              disabled={state === 'checking' || password.length === 0}
              className="mt-4 w-full rounded-xl bg-gold-500 px-4 py-3 text-sm font-bold text-ink-950
                         transition hover:bg-gold-400 disabled:opacity-40"
            >
              {state === 'checking' ? 'Checking…' : 'Sign in'}
            </button>
          </form>
        )}

        <a
          href="/"
          className="mt-6 block text-center text-[11px] text-white/30 transition hover:text-white/60"
        >
          Back to site
        </a>
      </div>
    </main>
  );
}
