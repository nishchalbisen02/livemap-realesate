'use client';

import { memo } from 'react';
import type { Project, Plot } from '@/lib/types';
import { STATUS_META, centroid } from '@/lib/types';
import type { View } from './usePanZoom';

export type ColorMode = 'status' | 'zone';

interface Props {
  project: Project;
  view: View;
  scale: number;
  /** Plot ids that pass the current filters. Others are dimmed + inert. */
  visible: Set<string>;
  selectedId: string | null;
  hoveredId: string | null;
  colorMode: ColorMode;
  gps: { x: number; y: number; accuracy?: number } | null;
  onPlotDown: (plot: Plot) => void;
  onPlotHover: (id: string | null) => void;
}

function pointsAttr(pts: number[]) {
  let s = '';
  for (let i = 0; i < pts.length; i += 2) s += `${pts[i]},${pts[i + 1]} `;
  return s.trim();
}

export const LayoutCanvas = memo(function LayoutCanvas({
  project,
  view,
  scale,
  visible,
  selectedId,
  hoveredId,
  colorMode,
  gps,
  onPlotDown,
  onPlotHover,
}: Props) {
  const [vx, vy, vw, vh] = project.viewBox;
  const zoneColor = new Map(project.zones.map((z) => [z.id, z.color]));

  /** px on screen per layout foot */
  const px = scale;
  /** Sizes we want to stay constant on screen, converted to layout units. */
  const u = (screenPx: number) => screenPx / px;

  const showPlotLabels = px * 30 >= 20;
  const showAreaLabels = px * 30 >= 46;
  const showAmenityLabels = px * 30 >= 8;

  return (
    <svg
      viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
      preserveAspectRatio="xMidYMid meet"
      className="absolute inset-0 h-full w-full select-none"
      style={{ touchAction: 'none' }}
    >
      <defs>
        <pattern id="hh-grass" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill="#121a16" />
          <circle cx="6" cy="6" r="1" fill="#18231d" />
          <circle cx="18" cy="15" r="1" fill="#18231d" />
        </pattern>
        <pattern
          id="hh-sold"
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="8" height="8" fill="transparent" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(0,0,0,.20)" strokeWidth="2" />
        </pattern>
        <filter id="hh-glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation={u(4)} result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* ---------- ground ---------- */}
      <rect
        x={vx - vw}
        y={vy - vh}
        width={vw * 3}
        height={vh * 3}
        fill="#0b0f0d"
      />
      <rect x={vx} y={vy} width={vw} height={vh} fill="url(#hh-grass)" />
      <rect
        x={vx + 20}
        y={vy + 20}
        width={vw - 40}
        height={vh - 40}
        fill="none"
        stroke="#3b4a41"
        strokeWidth={u(1.5)}
        strokeDasharray={`${u(8)} ${u(6)}`}
      />

      {/* ---------- optional layout artwork ---------- */}
      {project.layoutImage && (
        <image
          href={project.layoutImage}
          x={vx}
          y={vy}
          width={vw}
          height={vh}
          opacity={0.55}
          preserveAspectRatio="none"
        />
      )}

      {/* ---------- roads ---------- */}
      <g>
        {project.roads?.map((r, i) => {
          // A closed ring is just a polyline whose last point repeats the first.
          const pts = r.closed ? [...r.points, r.points[0], r.points[1]] : r.points;
          const d = pointsAttr(pts);
          return (
            <g key={i}>
              <polyline
                points={d}
                fill="none"
                stroke="#242b31"
                strokeWidth={r.width}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <polyline
                points={d}
                fill="none"
                stroke="#333c44"
                strokeWidth={Math.max(r.width - 6, 2)}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {r.width >= 50 && (
                <polyline
                  points={d}
                  fill="none"
                  stroke="rgba(255,255,255,.20)"
                  strokeWidth={u(1.5)}
                  strokeDasharray={`${u(10)} ${u(10)}`}
                  strokeLinecap="round"
                />
              )}
            </g>
          );
        })}
      </g>

      {/* ---------- amenity areas ---------- */}
      <g>
        {project.amenities
          ?.filter((a) => a.rect)
          .map((a) => {
            const [x, y, w, h] = a.rect!;
            return (
              <g key={a.id}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx={u(6)}
                  fill="#1d3a2c"
                  stroke="#2f6b4c"
                  strokeWidth={u(1.5)}
                />
                {showAmenityLabels && (
                  <text
                    x={x + w / 2}
                    y={y + h / 2}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#7fd4a6"
                    fontSize={u(11)}
                    fontWeight={600}
                    style={{ pointerEvents: 'none' }}
                  >
                    {a.name}
                  </text>
                )}
              </g>
            );
          })}
      </g>

      {/* ---------- plots ---------- */}
      <g>
        {project.plots.map((p) => {
          const on = visible.has(p.id);
          const isSel = selectedId === p.id;
          const isHov = hoveredId === p.id;
          const meta = STATUS_META[p.status];
          const fill = colorMode === 'zone' ? zoneColor.get(p.zone) ?? meta.fill : meta.fill;

          return (
            <polygon
              key={p.id}
              points={pointsAttr(p.points)}
              fill={fill}
              fillOpacity={on ? (isSel ? 0.98 : isHov ? 0.92 : 0.8) : 0.07}
              stroke={on ? (isSel ? '#f0d089' : meta.stroke) : '#2a3138'}
              strokeWidth={isSel ? u(2.6) : u(1)}
              className={isSel ? 'plot-selected' : undefined}
              vectorEffect="non-scaling-stroke"
              style={{
                cursor: on ? 'pointer' : 'default',
                pointerEvents: on ? 'auto' : 'none',
                transition: 'fill-opacity .15s',
              }}
              onPointerDown={() => on && onPlotDown(p)}
              onPointerEnter={() => on && onPlotHover(p.id)}
              onPointerLeave={() => onPlotHover(null)}
            />
          );
        })}
      </g>

      {/* sold hatch overlay, so status is readable without relying on colour alone */}
      <g style={{ pointerEvents: 'none' }}>
        {project.plots
          .filter((p) => p.status === 'sold' && visible.has(p.id))
          .map((p) => (
            <polygon key={`h-${p.id}`} points={pointsAttr(p.points)} fill="url(#hh-sold)" />
          ))}
      </g>

      {/* ---------- plot labels ---------- */}
      {showPlotLabels && (
        <g style={{ pointerEvents: 'none' }}>
          {project.plots.map((p) => {
            if (!visible.has(p.id)) return null;
            const c = centroid(p.points);
            return (
              <g key={`l-${p.id}`}>
                <text
                  x={c.x}
                  y={showAreaLabels ? c.y - u(4) : c.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#0b0f0d"
                  fontSize={u(11)}
                  fontWeight={700}
                >
                  {p.id}
                </text>
                {showAreaLabels && (
                  <text
                    x={c.x}
                    y={c.y + u(9)}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="rgba(11,15,13,.72)"
                    fontSize={u(8)}
                    fontWeight={600}
                  >
                    {p.areaSqft} sqft
                  </text>
                )}
              </g>
            );
          })}
        </g>
      )}

      {/* ---------- amenity pins ---------- */}
      <g style={{ pointerEvents: 'none' }}>
        {project.amenities
          ?.filter((a) => !a.rect)
          .map((a) => (
            <g key={a.id}>
              <circle cx={a.x} cy={a.y} r={u(9)} fill="#d4a24c" stroke="#0b0f0d" strokeWidth={u(1.5)} />
              <text
                x={a.x}
                y={a.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={u(9)}
                fontWeight={800}
                fill="#0b0f0d"
              >
                {a.name.charAt(0)}
              </text>
              {showAmenityLabels && (
                <text
                  x={a.x}
                  y={a.y + u(18)}
                  textAnchor="middle"
                  fontSize={u(9)}
                  fontWeight={600}
                  fill="#e3b75f"
                >
                  {a.name}
                </text>
              )}
            </g>
          ))}
      </g>

      {/* ---------- live GPS ---------- */}
      {gps && (
        <g style={{ pointerEvents: 'none' }}>
          {gps.accuracy ? (
            <circle
              cx={gps.x}
              cy={gps.y}
              r={gps.accuracy}
              fill="rgba(59,130,246,.16)"
              stroke="rgba(59,130,246,.5)"
              strokeWidth={u(1)}
            />
          ) : null}
          <circle cx={gps.x} cy={gps.y} r={u(11)} fill="#3b82f6" opacity={0.35} className="gps-pulse" />
          <circle cx={gps.x} cy={gps.y} r={u(6)} fill="#3b82f6" stroke="#fff" strokeWidth={u(2)} />
        </g>
      )}
    </svg>
  );
});
