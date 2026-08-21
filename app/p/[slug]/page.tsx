import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MapViewer } from '@/components/viewer/MapViewer';
import { getProject, listProjectSlugs } from '@/lib/projects';
import { getStore } from '@/lib/store';
import type { Project } from '@/lib/types';

export function generateStaticParams() {
  return listProjectSlugs().map((slug) => ({ slug }));
}

/**
 * Availability changes several times a day once a project is selling, so the
 * page is re-rendered on a short interval rather than frozen at build time.
 * Geometry still comes from the committed JSON; only status and pricing are
 * layered on from the CRM.
 */
export const revalidate = 30;

/** Overlay live CRM state onto the authored layout. */
async function withLiveStatus(project: Project): Promise<Project> {
  try {
    const states = await getStore().getPlotStates(project.slug);
    if (states.length === 0) return project;
    const byId = new Map(states.map((s) => [s.plotId, s]));
    return {
      ...project,
      plots: project.plots.map((p) => {
        const s = byId.get(p.id);
        return s ? { ...p, status: s.status } : p;
      }),
    };
  } catch {
    // A database hiccup must not take the buyer-facing page down; fall back to
    // the statuses published with the layout.
    return project;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return { title: 'Project not found' };
  const live = await withLiveStatus(project);
  const available = live.plots.filter((p) => p.status === 'available').length;
  return {
    title: `${project.name} — Live Plot Availability`,
    description: `${available} of ${project.plots.length} plots available at ${project.name}, ${project.location}. Explore every plot, size and price on an interactive satellite map.`,
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  return <MapViewer project={await withLiveStatus(project)} />;
}
