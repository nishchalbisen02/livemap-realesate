import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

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
 * Lead capture.
 *
 * Storage strategy, in order:
 *   1. POST to LEAD_WEBHOOK_URL if set  — use this in production.
 *      (Works with a Google Apps Script endpoint, Zapier, Make, or your CRM.)
 *   2. Append to data/leads.jsonl       — works locally; on serverless hosts
 *      the filesystem is read-only, so this is a no-op there by design.
 *   3. console.log                       — always, so leads show up in your
 *      hosting provider's logs even if 1 and 2 are unavailable.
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
    project: (body.project ?? '').trim() || null,
    plotId: body.plotId ?? null,
  };

  console.log('[haathi-home] LEAD', JSON.stringify(lead));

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

  try {
    const dir = path.join(process.cwd(), 'data');
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, 'leads.jsonl'), JSON.stringify(lead) + '\n', 'utf-8');
  } catch {
    // Read-only filesystem (Vercel/Netlify). The webhook + log paths above cover it.
  }

  return NextResponse.json({ ok: true });
}
