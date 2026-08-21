import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MapViewer } from '@/components/viewer/MapViewer';
import { getProject, listProjectSlugs } from '@/lib/projects';

export function generateStaticParams() {
  return listProjectSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return { title: 'Project not found' };
  const available = project.plots.filter((p) => p.status === 'available').length;
  return {
    title: `${project.name} — Live Plot Availability`,
    description: `${available} of ${project.plots.length} plots available at ${project.name}, ${project.location}. Explore every plot, size and price on an interactive layout.`,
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
  return <MapViewer project={project} />;
}
