import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { getProject, listProjects } from '@/lib/projects';
import type { Project } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DIR = path.join(process.cwd(), 'data', 'projects');
const SLUG_RE = /^[a-z0-9]([a-z0-9-]{0,60}[a-z0-9])?$/;

/** GET /api/projects            -> summary list
 *  GET /api/projects?slug=xyz   -> one full project
 */
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get('slug');

  if (slug) {
    if (!SLUG_RE.test(slug)) {
      return NextResponse.json({ ok: false, error: 'Bad slug' }, { status: 400 });
    }
    const project = getProject(slug);
    if (!project) return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
    return NextResponse.json({ ok: true, project });
  }

  return NextResponse.json({
    ok: true,
    projects: listProjects().map((p) => ({
      slug: p.slug,
      name: p.name,
      plots: p.plots.length,
      location: p.location,
    })),
  });
}

/**
 * POST /api/projects  -> write data/projects/<slug>.json
 *
 * This writes to the repo's data folder, so it is meant to be used while
 * running locally (`npm run dev`). Build the project, commit the JSON, deploy.
 * On a read-only serverless filesystem this returns 503 and you should use
 * the "Download JSON" button in the builder instead.
 */
export async function POST(req: Request) {
  let project: Project;
  try {
    project = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }

  if (!project?.slug || !SLUG_RE.test(project.slug)) {
    return NextResponse.json(
      { ok: false, error: 'Slug must be lowercase letters, numbers and hyphens' },
      { status: 422 }
    );
  }
  if (!project.name?.trim()) {
    return NextResponse.json({ ok: false, error: 'Project name is required' }, { status: 422 });
  }
  if (!Array.isArray(project.plots) || !Array.isArray(project.zones)) {
    return NextResponse.json({ ok: false, error: 'Malformed project' }, { status: 422 });
  }

  try {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(
      path.join(DIR, `${project.slug}.json`),
      JSON.stringify(project, null, 2),
      'utf-8'
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Could not write to disk. If this is a hosted deployment, use "Download JSON" and commit the file instead.',
        detail: String(err),
      },
      { status: 503 }
    );
  }

  return NextResponse.json({ ok: true, url: `/p/${project.slug}` });
}
