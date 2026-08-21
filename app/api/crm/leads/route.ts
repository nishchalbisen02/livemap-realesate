import { getStore } from '@/lib/store';
import { requireAdmin } from '@/lib/auth';
import type { LeadPatch } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const project = new URL(req.url).searchParams.get('project') ?? undefined;
  try {
    const store = getStore();
    return Response.json({
      ok: true,
      source: store.kind,
      leads: await store.listLeads(project || undefined),
    });
  } catch (e) {
    return Response.json({ ok: false, error: String(e) }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  let body: { id?: string; patch?: LeadPatch };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }

  if (!body.id) return Response.json({ ok: false, error: 'id is required' }, { status: 400 });

  try {
    await getStore().updateLead(body.id, body.patch ?? {});
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
