import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { authDisabled, isAuthed } from '@/lib/auth';
import { LoginForm } from '@/components/admin/LoginForm';

export const metadata: Metadata = {
  title: 'Sign in — Haathi Home',
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  // Only ever bounce to an in-app path, never to an attacker-supplied host.
  const target = next && next.startsWith('/') && !next.startsWith('//') ? next : '/admin';

  if (await isAuthed()) redirect(target);

  return <LoginForm next={target} noPassword={authDisabled()} />;
}
