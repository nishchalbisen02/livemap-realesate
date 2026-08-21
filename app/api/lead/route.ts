import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';

interface LeadBody {
  name?: string;
  phone?: string;
  budget?: string;
  message?: string;
  project?: string;
  plotId?: string | null;
}

/**
 * Lead capture from the public viewer.
 *
 * Every lead is written to the store (Supabase, or JSON files when Supabase
 * is not configured) so it shows up in the CRM with the plot number attached.
 * If LEAD_WEBHOOK_URL is set it is also forwarded there — useful for pushing
 * into a Google Sheet, Zapier or an existing CRM.
 */
export async function POST(req: Request) {
  let body: LeadBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }

  const name = (body.name ?? '').trim();
  const phone = (body.phone ?? '').trim();

  if (name.length < 2) {
    return NextResponse.json({ ok: false, error: 'Name is required' }, { status: 422 });
  }
  if (!/^[\d+\s-]{8,16}$/.test(phone)) {
    return NextResponse.json({ ok: false, error: 'Valid phone is required' }, { status: 422 });
  }

  const lead = {
    receivedAt: new Date().toISOString(),
    name,
    phone,
    budget: (body.budget ?? '').trim() || null,
    message: (body.message ?? '').trim().slice(0, 1000) || null,
    projectSlug: (body.project ?? '').trim() || null,
    plotId: body.plotId ?? null,
  };

  // Logged as well as stored, so leads are recoverable from hosting logs even
  // if the database write fails.
  console.log('[haathi-home] LEAD', JSON.stringify(lead));

  let stored = true;
  try {
    await getStore().addLead(lead);
  } catch (err) {
    stored = false;
    console.error('[haathi-home] lead store failed', err);
  }

  const webhook = process.env.LEAD_WEBHOOK_URL;
  if (webhook) {
    try {
      await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lead),
      });
    } catch (err) {
      console.error('[haathi-home] webhook failed', err);
    }
  }

  // The buyer should not see a failure they cannot act on; the log and webhook
  // paths still carry the lead.
  return NextResponse.json({ ok: true, stored });
}
