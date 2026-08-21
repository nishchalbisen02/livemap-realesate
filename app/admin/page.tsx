import type { Metadata } from 'next';
import { Builder } from '@/components/admin/Builder';

export const metadata: Metadata = {
  title: 'Layout Builder — Haathi Home',
  description: 'Draw plots, set pricing and publish a project viewer.',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <Builder />;
}
