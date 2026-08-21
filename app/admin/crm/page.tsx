import type { Metadata } from 'next';
import { listProjects } from '@/lib/projects';
import { getStore } from '@/lib/store';
import { CrmConsole } from '@/components/admin/CrmConsole';

export const metadata: Metadata = {
  title: 'Sales CRM — Haathi Home',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function CrmPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const { project } = await searchParams;
  const projects = listProjects();
  const active = projects.find((p) => p.slug === project) ?? projects[0] ?? null;

  const store = getStore();
  const [states, leads] = active
    ? await Promise.all([store.getPlotStates(active.slug), store.listLeads(active.slug)])
    : [[], []];

  return (
    <CrmConsole
      projects={projects.map((p) => ({ slug: p.slug, name: p.name }))}
      project={active}
      initialStates={states}
      initialLeads={leads}
      storeKind={store.kind}
    />
  );
}
