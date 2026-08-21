import { redirect } from 'next/navigation';
import { isAuthed } from '@/lib/auth';

/**
 * Everything under /admin is behind the shared admin password.
 * The login page deliberately lives at /login, outside this segment, so the
 * guard cannot redirect to a route it also protects.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAuthed())) redirect('/login?next=/admin');
  return <>{children}</>;
}
