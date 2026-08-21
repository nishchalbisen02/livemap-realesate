import { GOOGLE_MAPS_KEY } from '@/lib/mapConfig';

let pending: Promise<typeof google.maps> | null = null;

/** How long to wait for the SDK before giving up and using free tiles. */
const LOAD_TIMEOUT_MS = 9000;

/**
 * Loads the Google Maps JS API once per page.
 *
 * The key is public by design — it ships in the page source. Protect it with
 * an HTTP-referrer restriction in Google Cloud Console, not by hiding it.
 */
export function loadGoogleMaps(): Promise<typeof google.maps> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Maps can only load in the browser'));
  }
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (pending) return pending;

  if (!GOOGLE_MAPS_KEY) {
    return Promise.reject(new Error('NEXT_PUBLIC_GOOGLE_MAPS_KEY is not set'));
  }

  pending = new Promise((resolve, reject) => {
    const cbName = `__haathiMapsReady_${Date.now()}`;

    /* Some environments (strict CSP, Trusted Types, blockers) accept the
       bootstrap request but never execute it, leaving the promise hanging and
       the viewer blank. Time out so the caller can fall back to free tiles. */
    const timer = setTimeout(() => {
      pending = null;
      reject(new Error('Google Maps did not initialise in time'));
    }, LOAD_TIMEOUT_MS);

    (window as unknown as Record<string, unknown>)[cbName] = () => {
      clearTimeout(timer);
      delete (window as unknown as Record<string, unknown>)[cbName];
      resolve(window.google.maps);
    };

    const s = document.createElement('script');
    s.src =
      `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_MAPS_KEY)}` +
      `&v=weekly&loading=async&libraries=geometry&callback=${cbName}`;
    s.async = true;
    s.onerror = () => {
      clearTimeout(timer);
      pending = null;
      reject(new Error('Google Maps failed to load — check the key and its referrer restrictions'));
    };
    document.head.appendChild(s);
  });

  return pending;
}
