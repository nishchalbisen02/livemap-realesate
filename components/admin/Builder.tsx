'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Plot, PlotStatus, Project, Zone } from '@/lib/types';
import { STATUS_META, bbox, centroid, formatINR, plotPrice } from '@/lib/types';
import { usePanZoom } from '@/components/viewer/usePanZoom';
import { HaathiMark } from '@/components/Logo';
import {
  IconClose,
  IconMinus,
  IconPlus,
  IconTarget,
  IconArrow,
  IconCheck,
} from '@/components/viewer/icons';

type Tool = 'select' | 'draw' | 'grid';

const ZONE_COLORS = ['#22c55e', '#3b82f6', '#a855f7', '#f97316', '#14b8a6', '#e11d48'];

const BLANK: Project = {
  slug: '',
  name: '',
  developer: '',
  location: '',
  rera: '',
  tagline: '',
  viewBox: [0, 0, 1200, 800],
  zones: [{ id: 'A', name: 'Block A', color: ZONE_COLORS[0] }],
  plots: [],
  amenities: [],
  roads: [],
  gallery: [],
};

/** Defaults applied to every plot produced by the grid tool. */
interface GridForm {
  prefix: string;
  cols: number;
  rows: number;
  zone: string;
  status: PlotStatus;
  ratePerSqft: number;
  facing: string;
  gap: number;
  startNumber: number;
}

export function Builder() {
  const containerRef = useRef<HTMLDivElement>(null);

  const [project, setProject] = useState<Project>(BLANK);
  const [tool, setTool] = useState<Tool>('grid');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saving, setSaving] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveMsg, setSaveMsg] = useState('');
  const [existing, setExisting] = useState<{ slug: string; name: string; plots: number }[]>([]);

  /* drawing state */
  const [draft, setDraft] = useState<number[]>([]);
  const [rect, setRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const rectStart = useRef<{ x: number; y: number } | null>(null);
  const [gridForm, setGridForm] = useState<GridForm>({
    prefix: 'A',
    cols: 8,
    rows: 2,
    zone: 'A',
    status: 'available',
    ratePerSqft: 1850,
    facing: 'North',
    gap: 3,
    startNumber: 1,
  });

  const [vx, vy, vw, vh] = project.viewBox;
  const content = useMemo(() => ({ x: vx, y: vy, w: vw, h: vh }), [vx, vy, vw, vh]);
  const { view, scale, screenToSvg, reset, zoomBy, wasDrag, handlers } = usePanZoom(
    containerRef,
    content,
    { minZoom: 0.5, maxZoom: 20 }
  );

  /* ---------------- load the list of existing projects ---------------- */
  useEffect(() => {
    fetch('/api/projects')
      .then((r) => r.json())
      .then((d) => d.ok && setExisting(d.projects))
      .catch(() => {});
  }, [saving]);

  const loadProject = useCallback(async (slug: string) => {
    const r = await fetch(`/api/projects?slug=${encodeURIComponent(slug)}`);
    const d = await r.json();
    if (d.ok) {
      setProject({ ...BLANK, ...d.project });
      setSelectedId(null);
      setDraft([]);
      setRect(null);
    }
  }, []);

  /* ---------------- geometry helpers ---------------- */
  const u = (screenPx: number) => screenPx / scale;

  const snap = (n: number) => Math.round(n);

  /* ---------------- pointer handling ---------------- */
  const onDown = (e: React.PointerEvent) => {
    if (tool === 'select') {
      handlers.onPointerDown(e);
      return;
    }
    const p = screenToSvg(e.clientX, e.clientY);
    if (tool === 'draw') {
      setDraft((d) => [...d, snap(p.x), snap(p.y)]);
    } else if (tool === 'grid') {
      rectStart.current = { x: snap(p.x), y: snap(p.y) };
      setRect({ x: snap(p.x), y: snap(p.y), w: 0, h: 0 });
    }
  };

  const onMove = (e: React.PointerEvent) => {
    if (tool === 'select') {
      handlers.onPointerMove(e);
      return;
    }
    if (tool === 'grid' && rectStart.current) {
      const p = screenToSvg(e.clientX, e.clientY);
      const s = rectStart.current;
      setRect({
        x: Math.min(s.x, snap(p.x)),
        y: Math.min(s.y, snap(p.y)),
        w: Math.abs(snap(p.x) - s.x),
        h: Math.abs(snap(p.y) - s.y),
      });
    }
  };

  const onUp = (e: React.PointerEvent) => {
    if (tool === 'select') {
      handlers.onPointerUp(e);
      return;
    }
    if (tool === 'grid') rectStart.current = null;
  };

  /* ---------------- plot creation ---------------- */
  const finishPolygon = () => {
    if (draft.length < 6) {
      setDraft([]);
      return;
    }
    const b = bbox(draft);
    const id = nextId(project.plots, gridForm.prefix, gridForm.startNumber);
    const areaSqft = Math.round(b.w * b.h);
    setProject((pr) => ({
      ...pr,
      plots: [
        ...pr.plots,
        {
          id,
          zone: gridForm.zone,
          status: gridForm.status,
          areaSqft,
          dimensions: `${Math.round(b.w)} x ${Math.round(b.h)}`,
          facing: gridForm.facing,
          ratePerSqft: gridForm.ratePerSqft,
          points: draft,
        },
      ],
    }));
    setDraft([]);
    setSelectedId(id);
  };

  const generateGrid = () => {
    if (!rect || rect.w < 10 || rect.h < 10) return;
    const { cols, rows, gap, prefix, zone, status, ratePerSqft, facing, startNumber } = gridForm;
    const cellW = (rect.w - gap * (cols - 1)) / cols;
    const cellH = (rect.h - gap * (rows - 1)) / rows;
    if (cellW <= 0 || cellH <= 0) return;

    const made: Plot[] = [];
    let n = startNumber;
    const taken = new Set(project.plots.map((p) => p.id));

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let id = `${prefix}-${n}`;
        while (taken.has(id)) {
          n += 1;
          id = `${prefix}-${n}`;
        }
        taken.add(id);
        n += 1;

        const x = rect.x + c * (cellW + gap);
        const y = rect.y + r * (cellH + gap);
        const w = Math.round(cellW);
        const h = Math.round(cellH);
        const px = Math.round(x);
        const py = Math.round(y);

        made.push({
          id,
          zone,
          status,
          areaSqft: w * h,
          dimensions: `${w} x ${h}`,
          facing,
          ratePerSqft,
          points: [px, py, px + w, py, px + w, py + h, px, py + h],
        });
      }
    }

    setProject((pr) => ({ ...pr, plots: [...pr.plots, ...made] }));
    setGridForm((g) => ({ ...g, startNumber: n }));
    setRect(null);
  };

  const updatePlot = (id: string, patch: Partial<Plot>) =>
    setProject((pr) => ({
      ...pr,
      plots: pr.plots.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));

  const deletePlot = (id: string) => {
    setProject((pr) => ({ ...pr, plots: pr.plots.filter((p) => p.id !== id) }));
    setSelectedId(null);
  };

  /* ---------------- zones ---------------- */
  const addZone = () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const used = new Set(project.zones.map((z) => z.id));
    const id = letters.split('').find((l) => !used.has(l)) ?? `Z${project.zones.length}`;
    setProject((pr) => ({
      ...pr,
      zones: [
        ...pr.zones,
        { id, name: `Block ${id}`, color: ZONE_COLORS[pr.zones.length % ZONE_COLORS.length] },
      ],
    }));
  };

  const updateZone = (id: string, patch: Partial<Zone>) =>
    setProject((pr) => ({
      ...pr,
      zones: pr.zones.map((z) => (z.id === id ? { ...z, ...patch } : z)),
    }));

  /* ---------------- save / export ---------------- */
  const save = async () => {
    setSaving('saving');
    setSaveMsg('');
    try {
      const r = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(project),
      });
      const d = await r.json();
      if (d.ok) {
        setSaving('saved');
        setSaveMsg(`Saved. Open ${d.url}`);
        setTimeout(() => setSaving('idle'), 3500);
      } else {
        setSaving('error');
        setSaveMsg(d.error ?? 'Save failed');
      }
    } catch (err) {
      setSaving('error');
      setSaveMsg(String(err));
    }
  };

  const download = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${project.slug || 'project'}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  /* ---------------- keyboard ---------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t?.tagName === 'INPUT' || t?.tagName === 'SELECT' || t?.tagName === 'TEXTAREA') return;
      if (e.key === 'Enter' && tool === 'draw') finishPolygon();
      if (e.key === 'Escape') {
        setDraft([]);
        setRect(null);
        setSelectedId(null);
      }
      if (e.key === 'Delete' && selectedId) deletePlot(selectedId);
      if (e.key === '1') setTool('select');
      if (e.key === '2') setTool('draw');
      if (e.key === '3') setTool('grid');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool, draft, selectedId, gridForm, project.plots]);

  const selected = project.plots.find((p) => p.id === selectedId) ?? null;
  const zoneColor = new Map(project.zones.map((z) => [z.id, z.color]));
  const tally = project.plots.reduce(
    (acc, p) => ({ ...acc, [p.status]: (acc[p.status] ?? 0) + 1 }),
    {} as Record<string, number>
  );

  return (
    <div className="fixed inset-0 flex flex-col bg-ink-100 text-ink-900">
      {/* ================= top bar ================= */}
      <header className="flex shrink-0 items-center gap-3 border-b border-ink-300 bg-white px-4 py-2.5">
        <a href="/" className="flex shrink-0 items-center gap-2">
          <HaathiMark className="h-7 w-7 text-gold-600" />
          <span className="hidden text-[13px] font-bold sm:block">Layout Builder</span>
        </a>

        <div className="h-6 w-px bg-ink-300" />

        <select
          value=""
          onChange={(e) => e.target.value && loadProject(e.target.value)}
          className="rounded-lg border border-ink-300 bg-white px-2.5 py-1.5 text-[12px] font-medium"
        >
          <option value="">Open project…</option>
          {existing.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name} ({p.plots})
            </option>
          ))}
        </select>

        <button
          onClick={() => {
            setProject(BLANK);
            setSelectedId(null);
          }}
          className="rounded-lg border border-ink-300 px-3 py-1.5 text-[12px] font-semibold hover:bg-ink-100"
        >
          New
        </button>

        <div className="ml-auto flex items-center gap-2">
          {saveMsg && (
            <span
              className={`hidden max-w-[320px] truncate text-[11px] sm:block ${
                saving === 'error' ? 'text-red-600' : 'text-emerald-600'
              }`}
            >
              {saveMsg}
            </span>
          )}
          {project.slug && (
            <a
              href={`/p/${project.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg border border-ink-300 px-3 py-2 text-[12px] font-semibold hover:bg-ink-100"
            >
              Preview <IconArrow className="h-3.5 w-3.5" />
            </a>
          )}
          <button
            onClick={download}
            className="rounded-lg border border-ink-300 px-3 py-2 text-[12px] font-semibold hover:bg-ink-100"
          >
            Download JSON
          </button>
          <button
            onClick={save}
            disabled={saving === 'saving' || !project.slug}
            className="flex items-center gap-1.5 rounded-lg bg-ink-900 px-4 py-2 text-[12px] font-bold text-white hover:bg-ink-800 disabled:opacity-40"
          >
            {saving === 'saved' ? <IconCheck className="h-4 w-4" /> : null}
            {saving === 'saving' ? 'Saving…' : saving === 'saved' ? 'Saved' : 'Save'}
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* ================= left panel ================= */}
        <aside className="thin-scroll w-[260px] shrink-0 overflow-y-auto border-r border-ink-300 bg-white p-4">
          <Section title="Tools">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['select', 'Select', '1'],
                  ['draw', 'Draw', '2'],
                  ['grid', 'Grid', '3'],
                ] as [Tool, string, string][]
              ).map(([t, label, key]) => (
                <button
                  key={t}
                  onClick={() => {
                    setTool(t);
                    setDraft([]);
                    setRect(null);
                  }}
                  className={`rounded-lg border px-2 py-2 text-[11px] font-bold transition ${
                    tool === t
                      ? 'border-ink-900 bg-ink-900 text-white'
                      : 'border-ink-300 hover:bg-ink-100'
                  }`}
                >
                  {label}
                  <span className="ml-1 opacity-50">{key}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-ink-500">
              {tool === 'select' && 'Drag to pan. Click a plot to edit it.'}
              {tool === 'draw' && 'Click each corner, then press Enter to close the shape.'}
              {tool === 'grid' && 'Drag a rectangle over a block, then generate rows of plots.'}
            </p>
          </Section>

          <Section title="Project">
            <Input
              label="Name"
              value={project.name}
              onChange={(v) =>
                setProject((p) => ({
                  ...p,
                  name: v,
                  slug: p.slug || v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
                }))
              }
              placeholder="Haathi Greens"
            />
            <Input
              label="URL slug"
              value={project.slug}
              onChange={(v) => setProject((p) => ({ ...p, slug: v }))}
              placeholder="haathi-greens"
              hint={project.slug ? `/p/${project.slug}` : 'lowercase-with-hyphens'}
            />
            <Input
              label="Developer"
              value={project.developer}
              onChange={(v) => setProject((p) => ({ ...p, developer: v }))}
            />
            <Input
              label="Location"
              value={project.location}
              onChange={(v) => setProject((p) => ({ ...p, location: v }))}
            />
            <Input
              label="RERA"
              value={project.rera ?? ''}
              onChange={(v) => setProject((p) => ({ ...p, rera: v }))}
            />
          </Section>

          <Section title="Canvas size (feet)">
            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Width"
                type="number"
                value={String(vw)}
                onChange={(v) =>
                  setProject((p) => ({ ...p, viewBox: [vx, vy, Number(v) || 100, vh] }))
                }
              />
              <Input
                label="Height"
                type="number"
                value={String(vh)}
                onChange={(v) =>
                  setProject((p) => ({ ...p, viewBox: [vx, vy, vw, Number(v) || 100] }))
                }
              />
            </div>
          </Section>

          <Section title={`Zones (${project.zones.length})`}>
            <div className="space-y-1.5">
              {project.zones.map((z) => (
                <div key={z.id} className="flex items-center gap-2">
                  <span
                    className="h-6 w-6 shrink-0 rounded border border-ink-300"
                    style={{ backgroundColor: z.color }}
                  />
                  <input
                    value={z.name}
                    onChange={(e) => updateZone(z.id, { name: e.target.value })}
                    className="w-full rounded-lg border border-ink-300 px-2 py-1.5 text-[12px]"
                  />
                </div>
              ))}
            </div>
            <button
              onClick={addZone}
              className="mt-2 w-full rounded-lg border border-dashed border-ink-400 py-2 text-[11px] font-semibold text-ink-600 hover:bg-ink-100"
            >
              + Add zone
            </button>
          </Section>

          <Section title="Inventory">
            <div className="space-y-1">
              {(['available', 'reserved', 'booked', 'sold'] as PlotStatus[]).map((s) => (
                <div key={s} className="flex items-center gap-2 text-[11px]">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: STATUS_META[s].fill }}
                  />
                  <span className="text-ink-600">{STATUS_META[s].label}</span>
                  <span className="ml-auto font-bold tabular-nums">{tally[s] ?? 0}</span>
                </div>
              ))}
              <div className="mt-2 flex items-center justify-between border-t border-ink-200 pt-2 text-[12px] font-bold">
                <span>Total</span>
                <span className="tabular-nums">{project.plots.length}</span>
              </div>
            </div>
          </Section>
        </aside>

        {/* ================= canvas ================= */}
        <main className="relative min-w-0 flex-1 bg-[#16201b]">
          <div
            ref={containerRef}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="absolute inset-0"
            style={{
              cursor: tool === 'select' ? 'grab' : 'crosshair',
              touchAction: 'none',
            }}
          >
            <svg
              viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
              preserveAspectRatio="xMidYMid meet"
              className="absolute inset-0 h-full w-full"
            >
              {/* site bounds */}
              <rect x={vx} y={vy} width={vw} height={vh} fill="#16201b" />
              <GridLines vx={vx} vy={vy} vw={vw} vh={vh} u={u} />
              <rect
                x={vx}
                y={vy}
                width={vw}
                height={vh}
                fill="none"
                stroke="#3b4a41"
                strokeWidth={u(1.5)}
              />

              {/* plots */}
              {project.plots.map((p) => {
                const isSel = p.id === selectedId;
                const pts = ptsAttr(p.points);
                return (
                  <polygon
                    key={p.id}
                    points={pts}
                    fill={STATUS_META[p.status].fill}
                    fillOpacity={isSel ? 1 : 0.8}
                    stroke={isSel ? '#f0d089' : zoneColor.get(p.zone) ?? '#0b0f0d'}
                    strokeWidth={isSel ? u(3) : u(1)}
                    vectorEffect="non-scaling-stroke"
                    style={{ cursor: tool === 'select' ? 'pointer' : 'crosshair' }}
                    onPointerUp={() => {
                      if (tool === 'select' && !wasDrag()) setSelectedId(p.id);
                    }}
                  />
                );
              })}

              {/* plot labels when zoomed in */}
              {scale * 30 >= 22 &&
                project.plots.map((p) => {
                  const c = centroid(p.points);
                  return (
                    <text
                      key={`t-${p.id}`}
                      x={c.x}
                      y={c.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={u(10)}
                      fontWeight={700}
                      fill="#0b0f0d"
                      style={{ pointerEvents: 'none' }}
                    >
                      {p.id}
                    </text>
                  );
                })}

              {/* draft polygon */}
              {draft.length >= 2 && (
                <>
                  <polyline
                    points={ptsAttr(draft)}
                    fill="rgba(240,208,137,.25)"
                    stroke="#f0d089"
                    strokeWidth={u(2)}
                  />
                  {Array.from({ length: draft.length / 2 }, (_, i) => (
                    <circle
                      key={i}
                      cx={draft[i * 2]}
                      cy={draft[i * 2 + 1]}
                      r={u(4)}
                      fill="#f0d089"
                    />
                  ))}
                </>
              )}

              {/* grid drag rectangle + preview cells */}
              {rect && rect.w > 0 && rect.h > 0 && (
                <>
                  <rect
                    x={rect.x}
                    y={rect.y}
                    width={rect.w}
                    height={rect.h}
                    fill="rgba(240,208,137,.12)"
                    stroke="#f0d089"
                    strokeWidth={u(2)}
                    strokeDasharray={`${u(6)} ${u(4)}`}
                  />
                  {previewCells(rect, gridForm).map((c, i) => (
                    <rect
                      key={i}
                      x={c.x}
                      y={c.y}
                      width={c.w}
                      height={c.h}
                      fill={STATUS_META[gridForm.status].fill}
                      fillOpacity={0.35}
                      stroke="#0b0f0d"
                      strokeWidth={u(0.8)}
                    />
                  ))}
                </>
              )}
            </svg>
          </div>

          {/* canvas controls */}
          <div className="absolute right-3 top-3 flex flex-col gap-1.5">
            <button
              onClick={() => zoomBy(1.35)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink-700 bg-ink-950/90 text-white hover:bg-ink-800"
            >
              <IconPlus />
            </button>
            <button
              onClick={() => zoomBy(1 / 1.35)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink-700 bg-ink-950/90 text-white hover:bg-ink-800"
            >
              <IconMinus />
            </button>
            <button
              onClick={reset}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink-700 bg-ink-950/90 text-white hover:bg-ink-800"
            >
              <IconTarget />
            </button>
          </div>

          {/* draw tool confirm */}
          {tool === 'draw' && draft.length >= 6 && (
            <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2 rounded-xl border border-ink-700 bg-ink-950/95 p-2 backdrop-blur">
              <button
                onClick={finishPolygon}
                className="rounded-lg bg-gold-500 px-4 py-2 text-[12px] font-bold text-ink-950"
              >
                Create plot ({draft.length / 2} points)
              </button>
              <button
                onClick={() => setDraft([])}
                className="rounded-lg border border-ink-700 px-3 py-2 text-[12px] font-semibold text-white"
              >
                Cancel
              </button>
            </div>
          )}

          {/* grid tool form */}
          {tool === 'grid' && rect && rect.w > 10 && rect.h > 10 && (
            <div className="absolute bottom-4 left-1/2 w-[560px] max-w-[92%] -translate-x-1/2 rounded-xl border border-ink-700 bg-ink-950/95 p-3 backdrop-blur">
              <div className="grid grid-cols-4 gap-2">
                <MiniInput
                  label="Prefix"
                  value={gridForm.prefix}
                  onChange={(v) => setGridForm({ ...gridForm, prefix: v })}
                />
                <MiniInput
                  label="Start #"
                  type="number"
                  value={String(gridForm.startNumber)}
                  onChange={(v) => setGridForm({ ...gridForm, startNumber: Number(v) || 1 })}
                />
                <MiniInput
                  label="Columns"
                  type="number"
                  value={String(gridForm.cols)}
                  onChange={(v) => setGridForm({ ...gridForm, cols: Math.max(1, Number(v) || 1) })}
                />
                <MiniInput
                  label="Rows"
                  type="number"
                  value={String(gridForm.rows)}
                  onChange={(v) => setGridForm({ ...gridForm, rows: Math.max(1, Number(v) || 1) })}
                />
                <MiniSelect
                  label="Zone"
                  value={gridForm.zone}
                  onChange={(v) => setGridForm({ ...gridForm, zone: v })}
                  options={project.zones.map((z) => ({ value: z.id, label: z.name }))}
                />
                <MiniSelect
                  label="Status"
                  value={gridForm.status}
                  onChange={(v) => setGridForm({ ...gridForm, status: v as PlotStatus })}
                  options={(['available', 'reserved', 'booked', 'sold'] as PlotStatus[]).map((s) => ({
                    value: s,
                    label: STATUS_META[s].label,
                  }))}
                />
                <MiniInput
                  label="₹ / sqft"
                  type="number"
                  value={String(gridForm.ratePerSqft)}
                  onChange={(v) => setGridForm({ ...gridForm, ratePerSqft: Number(v) || 0 })}
                />
                <MiniInput
                  label="Gap (ft)"
                  type="number"
                  value={String(gridForm.gap)}
                  onChange={(v) => setGridForm({ ...gridForm, gap: Number(v) || 0 })}
                />
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  onClick={generateGrid}
                  className="flex-1 rounded-lg bg-gold-500 px-4 py-2.5 text-[12px] font-bold text-ink-950"
                >
                  Generate {gridForm.cols * gridForm.rows} plots
                </button>
                <button
                  onClick={() => setRect(null)}
                  className="rounded-lg border border-ink-700 px-3 py-2.5 text-[12px] font-semibold text-white"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </main>

        {/* ================= right panel ================= */}
        <aside className="thin-scroll w-[270px] shrink-0 overflow-y-auto border-l border-ink-300 bg-white p-4">
          {selected ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Plot {selected.id}</h2>
                <button
                  onClick={() => setSelectedId(null)}
                  className="rounded p-1 text-ink-500 hover:bg-ink-100"
                >
                  <IconClose />
                </button>
              </div>

              <div className="mt-4 space-y-3">
                <Input
                  label="Plot number"
                  value={selected.id}
                  onChange={(v) => {
                    if (!v || project.plots.some((p) => p.id === v && p.id !== selected.id)) return;
                    updatePlot(selected.id, { id: v });
                    setSelectedId(v);
                  }}
                />
                <Select
                  label="Status"
                  value={selected.status}
                  onChange={(v) => updatePlot(selected.id, { status: v as PlotStatus })}
                  options={(['available', 'reserved', 'booked', 'sold'] as PlotStatus[]).map((s) => ({
                    value: s,
                    label: STATUS_META[s].label,
                  }))}
                />
                <Select
                  label="Zone"
                  value={selected.zone}
                  onChange={(v) => updatePlot(selected.id, { zone: v })}
                  options={project.zones.map((z) => ({ value: z.id, label: z.name }))}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Area (sqft)"
                    type="number"
                    value={String(selected.areaSqft)}
                    onChange={(v) => updatePlot(selected.id, { areaSqft: Number(v) || 0 })}
                  />
                  <Input
                    label="Dimensions"
                    value={selected.dimensions ?? ''}
                    onChange={(v) => updatePlot(selected.id, { dimensions: v })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Facing"
                    value={selected.facing ?? ''}
                    onChange={(v) => updatePlot(selected.id, { facing: v })}
                  />
                  <Input
                    label="₹ / sqft"
                    type="number"
                    value={String(selected.ratePerSqft ?? 0)}
                    onChange={(v) => updatePlot(selected.id, { ratePerSqft: Number(v) || 0 })}
                  />
                </div>
                <Input
                  label="Highlights (comma separated)"
                  value={(selected.highlights ?? []).join(', ')}
                  onChange={(v) =>
                    updatePlot(selected.id, {
                      highlights: v
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="Corner Plot, Park Facing"
                />

                <div className="rounded-lg bg-ink-100 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-500">
                    Total price
                  </p>
                  <p className="mt-0.5 text-lg font-bold">
                    {plotPrice(selected)
                      ? `₹${formatINR(plotPrice(selected)!)}`
                      : 'Price on request'}
                  </p>
                </div>

                <button
                  onClick={() => deletePlot(selected.id)}
                  className="w-full rounded-lg border border-red-300 bg-red-50 py-2.5 text-[12px] font-bold text-red-700 hover:bg-red-100"
                >
                  Delete plot
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-sm font-bold">All plots ({project.plots.length})</h2>
              {project.plots.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-ink-300 p-5 text-center">
                  <p className="text-[12px] font-semibold text-ink-700">No plots yet</p>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-ink-500">
                    Pick the <b>Grid</b> tool, drag a rectangle over a block on the canvas, then
                    generate a whole row of plots at once.
                  </p>
                </div>
              ) : (
                <div className="mt-3 space-y-1">
                  {project.plots.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedId(p.id)}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-ink-100"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-sm"
                        style={{ backgroundColor: STATUS_META[p.status].fill }}
                      />
                      <span className="text-[12px] font-semibold">{p.id}</span>
                      <span className="ml-auto text-[11px] text-ink-500">{p.areaSqft} sqft</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  helpers                                                            */
/* ------------------------------------------------------------------ */

function ptsAttr(pts: number[]) {
  let s = '';
  for (let i = 0; i < pts.length; i += 2) s += `${pts[i]},${pts[i + 1]} `;
  return s.trim();
}

function nextId(plots: Plot[], prefix: string, start: number) {
  const taken = new Set(plots.map((p) => p.id));
  let n = start;
  while (taken.has(`${prefix}-${n}`)) n += 1;
  return `${prefix}-${n}`;
}

function previewCells(
  rect: { x: number; y: number; w: number; h: number },
  g: { cols: number; rows: number; gap: number }
) {
  const cellW = (rect.w - g.gap * (g.cols - 1)) / g.cols;
  const cellH = (rect.h - g.gap * (g.rows - 1)) / g.rows;
  if (cellW <= 0 || cellH <= 0) return [];
  const out: { x: number; y: number; w: number; h: number }[] = [];
  for (let r = 0; r < g.rows; r++) {
    for (let c = 0; c < g.cols; c++) {
      out.push({
        x: rect.x + c * (cellW + g.gap),
        y: rect.y + r * (cellH + g.gap),
        w: cellW,
        h: cellH,
      });
    }
  }
  return out;
}

function GridLines({
  vx,
  vy,
  vw,
  vh,
  u,
}: {
  vx: number;
  vy: number;
  vw: number;
  vh: number;
  u: (n: number) => number;
}) {
  const step = 100;
  const lines: React.ReactNode[] = [];
  for (let x = vx; x <= vx + vw; x += step) {
    lines.push(
      <line key={`x${x}`} x1={x} y1={vy} x2={x} y2={vy + vh} stroke="#25302a" strokeWidth={u(1)} />
    );
  }
  for (let y = vy; y <= vy + vh; y += step) {
    lines.push(
      <line key={`y${y}`} x1={vx} y1={y} x2={vx + vw} y2={y} stroke="#25302a" strokeWidth={u(1)} />
    );
  }
  return <g style={{ pointerEvents: 'none' }}>{lines}</g>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-5 border-b border-ink-200 pb-5 last:border-0">
      <h3 className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">
        {title}
      </h3>
      {children}
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  hint?: string;
}) {
  return (
    <div className="mb-2.5">
      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-ink-500">
        {label}
      </label>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-ink-300 px-2.5 py-1.5 text-[12px] outline-none focus:border-ink-900"
      />
      {hint && <p className="mt-1 text-[10px] text-ink-500">{hint}</p>}
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="mb-2.5">
      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-ink-500">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-ink-300 bg-white px-2.5 py-1.5 text-[12px] outline-none focus:border-ink-900"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function MiniInput({
  label,
  value,
  onChange,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-[9px] font-bold uppercase tracking-wider text-ink-400">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-ink-700 bg-ink-900 px-2 py-1.5 text-[12px] text-white outline-none focus:border-gold-600"
      />
    </div>
  );
}

function MiniSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <label className="mb-1 block text-[9px] font-bold uppercase tracking-wider text-ink-400">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-ink-700 bg-ink-900 px-2 py-1.5 text-[12px] text-white outline-none focus:border-gold-600"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
