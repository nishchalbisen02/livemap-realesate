import { cookies } from 'next/headers';
import { ADMIN_COOKIE, authDisabled, checkPassword, signToken } from '@/lib/auth';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (authDisabled()) {
    return Response.json({ ok: true, note: 'No ADMIN_PASSWORD set — admin is open.' });
  }

  let password = '';
  try {
    ({ password = '' } = await req.json());
  } catch {
    return Response.json({ ok: false, error: 'Invalid request' }, { status: 400 });
  }

  if (!checkPassword(password)) {
    // Deliberately vague, and slow enough to make guessing tedious.
    await new Promise((r) => setTimeout(r, 600));
    return Response.json({ ok: false, error: 'Wrong password' }, { status: 401 });
  }

  const jar = await cookies();
  jar.set(ADMIN_COOKIE, signToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 12,
  });
  return Response.json({ ok: true });
}

export async function DELETE() {
  const jar = await cookies();
  jar.delete(ADMIN_COOKIE);
  return Response.json({ ok: true });
}
