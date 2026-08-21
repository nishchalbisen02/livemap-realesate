import fs from 'node:fs';
import path from 'node:path';
import type { Project } from './types';

const DIR = path.join(process.cwd(), 'data', 'projects');

/**
 * Every project lives as one JSON file in /data/projects.
 * Adding a client = dropping a file in that folder. No database needed
 * until you actually want one.
 */
export function listProjectSlugs(): string[] {
  if (!fs.existsSync(DIR)) return [];
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.replace(/\.json$/, ''));
}

export function getProject(slug: string): Project | null {
  const file = path.join(DIR, `${slug}.json`);
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf-8')) as Project;
  } catch {
    return null;
  }
}

export function listProjects(): Project[] {
  return listProjectSlugs()
    .map(getProject)
    .filter((p): p is Project => p !== null);
}

/** Headline numbers used on the landing page project cards. */
export function projectSummary(p: Project) {
  const total = p.plots.length;
  const available = p.plots.filter((x) => x.status === 'available').length;
  const sizes = p.plots.map((x) => x.areaSqft);
  return {
    total,
    available,
    minSize: sizes.length ? Math.min(...sizes) : 0,
    maxSize: sizes.length ? Math.max(...sizes) : 0,
    zones: p.zones.length,
  };
}
