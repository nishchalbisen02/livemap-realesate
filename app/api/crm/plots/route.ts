import { getStore } from '@/lib/store';
import { requireAdmin } from '@/lib/auth';
import type { PlotStatePatch } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SLUG_RE = /^[a-z0-9]([a-z0-9-]{0,60}[a-z0-9])?$/;

export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const slug = new URL(req.url).searchParams.get('project') ?? '';
  if (!SLUG_RE.test(slug)) {
    return Response.json({ ok: false, error: 'project is required' }, { status: 400 });
  }

  try {
    const store = getStore();
    return Response.json({ ok: true, source: store.kind, states: await store.getPlotStates(slug) });
  } catch (e) {
    return Response.json({ ok: false, error: String(e) }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  let body: { project?: string; plotId?: string; patch?: PlotStatePatch };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }

  const { project = '', plotId = '', patch = {} } = body;
  if (!SLUG_RE.test(project) || !plotId) {
    return Response.json({ ok: false, error: 'project and plotId are required' }, { status: 400 });
  }

  try {
    const state = await getStore().setPlotState(project, plotId, patch);
    return Response.json({ ok: true, state });
  } catch (e) {
    return Response.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
