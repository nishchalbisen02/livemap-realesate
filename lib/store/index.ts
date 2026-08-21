import 'server-only';
import { jsonStore } from './json';
import { createSupabaseStore } from './supabase';
import type { Store } from './types';

let cached: Store | null = null;

/**
 * Picks the backing store once per process.
 *
 * Supabase is used when both the URL and the service-role key are present;
 * otherwise everything falls back to JSON files so the app still runs. This is
 * deliberate — the product should never be blocked on someone creating an
 * account before they can see it work.
 */
export function getStore(): Store {
  if (cached) return cached;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (url && key) {
    cached = createSupabaseStore(url, key);
  } else {
    cached = jsonStore;
  }
  return cached;
}

export type { Lead, LeadPatch, LeadStatus, PlotState, PlotStatePatch, Store } from './types';
export { LEAD_STATUS_META } from './types';
