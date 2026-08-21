import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

/**
 * Minimal admin gate.
 *
 * The CRM holds buyer names, phone numbers and deal values, so it must not be
 * reachable by anyone who guesses the URL. This is a single shared password —
 * enough for one owner plus a small sales team, and honest about its limits:
 * there are no per-user accounts and no audit of who logged in. Move to
 * Supabase Auth when you need individual logins.
 */
export const ADMIN_COOKIE = 'hh_admin';

function secret(): string | null {
  const p = process.env.ADMIN_PASSWORD?.trim();
  return p && p.length > 0 ? p : null;
}

/** True when no password is configured — local development. */
export function authDisabled(): boolean {
  return secret() === null;
}

/** Cookie value derived from the password, so it cannot be forged without it. */
export function signToken(): string {
  const s = secret();
  if (!s) return '';
  return createHmac('sha256', s).update('haathi-home-admin-v1').digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export function checkPassword(candidate: string): boolean {
  const s = secret();
  if (!s) return true;
  return safeEqual(candidate, s);
}

/** Whether the current request carries a valid admin session. */
export async function isAuthed(): Promise<boolean> {
  if (authDisabled()) return true;
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value ?? '';
  if (!token) return false;
  return safeEqual(token, signToken());
}

/** For route handlers: returns null when allowed, or a 401 Response. */
export async function requireAdmin(): Promise<Response | null> {
  if (await isAuthed()) return null;
  return Response.json({ ok: false, error: 'Not signed in' }, { status: 401 });
}
