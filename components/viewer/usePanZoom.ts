'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface View { x: number; y: number; w: number; h: number }
export type Box = { x: number; y: number; w: number; h: number };

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Pan / zoom for an SVG whose viewBox we drive directly.
 *
 * The view height is always kept at the container's aspect ratio, so
 * `preserveAspectRatio="xMidYMid meet"` never letterboxes and the
 * screen <-> layout coordinate transform stays a plain linear map.
 */
export function usePanZoom(
  containerRef: React.RefObject<HTMLElement | null>,
  content: Box,
  opts: { maxZoom?: number; minZoom?: number } = {}
) {
  const { maxZoom = 14, minZoom = 0.85 } = opts;

  const [view, setView] = useState<View>({ x: content.x, y: content.y, w: content.w, h: content.h });
  const [size, setSize] = useState({ w: 1, h: 1 });
  const [isPanning, setIsPanning] = useState(false);

  const viewRef = useRef(view);
  viewRef.current = view;
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const rafRef = useRef<number | null>(null);
  const fitWRef = useRef(content.w);

  /** The view that exactly contains `box` at the current aspect ratio. */
  const fitBox = useCallback((box: Box, pad = 1): View => {
    const { w: cw, h: ch } = sizeRef.current;
    const aspect = cw / ch;
    const bw = box.w * pad;
    const bh = box.h * pad;
    let w: number;
    let h: number;
    if (bw / bh > aspect) {
      w = bw;
      h = w / aspect;
    } else {
      h = bh;
      w = h * aspect;
    }
    return { x: box.x + box.w / 2 - w / 2, y: box.y + box.h / 2 - h / 2, w, h };
  }, []);

  /* ---- track container size ---- */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const apply = () => {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      setSize((prev) => {
        if (Math.abs(prev.w - r.width) < 0.5 && Math.abs(prev.h - r.height) < 0.5) return prev;
        return { w: r.width, h: r.height };
      });
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, [containerRef]);

  /* ---- fit on first paint, keep centre + zoom on later resizes ---- */
  const didInit = useRef(false);
  useEffect(() => {
    if (size.w <= 1) return;
    const aspect = size.w / size.h;
    if (!didInit.current) {
      const v = fitBox(content, 1.06);
      fitWRef.current = v.w;
      setView(v);
      didInit.current = true;
    } else {
      const v = viewRef.current;
      const cx = v.x + v.w / 2;
      const cy = v.y + v.h / 2;
      const h = v.w / aspect;
      setView({ x: cx - v.w / 2, y: cy - h / 2, w: v.w, h });
      fitWRef.current = fitBox(content, 1.06).w;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, size.h]);

  const scale = size.w / view.w;

  /** Screen (client) coordinates -> layout coordinates. */
  const screenToSvg = useCallback(
    (clientX: number, clientY: number) => {
      const el = containerRef.current;
      const v = viewRef.current;
      if (!el) return { x: 0, y: 0 };
      const r = el.getBoundingClientRect();
      return {
        x: v.x + ((clientX - r.left) / r.width) * v.w,
        y: v.y + ((clientY - r.top) / r.height) * v.h,
      };
    },
    [containerRef]
  );

  const clamp = useCallback(
    (v: View): View => {
      const minW = fitWRef.current / maxZoom;
      const maxW = fitWRef.current * (1 / minZoom);
      const w = Math.min(Math.max(v.w, minW), maxW);
      const aspect = sizeRef.current.w / sizeRef.current.h;
      const h = w / aspect;
      const slackX = content.w * 0.35;
      const slackY = content.h * 0.35;
      const cx = Math.min(
        Math.max(v.x + v.w / 2, content.x - slackX),
        content.x + content.w + slackX
      );
      const cy = Math.min(
        Math.max(v.y + v.h / 2, content.y - slackY),
        content.y + content.h + slackY
      );
      return { x: cx - w / 2, y: cy - h / 2, w, h };
    },
    [content.x, content.y, content.w, content.h, maxZoom, minZoom]
  );

  const stopAnim = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  /** Smoothly move the view so `box` fills the screen. */
  const flyTo = useCallback(
    (box: Box, { pad = 3.2, duration = 520 }: { pad?: number; duration?: number } = {}) => {
      stopAnim();
      const from = { ...viewRef.current };
      const to = clamp(fitBox(box, pad));
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / duration);
        const e = easeOutCubic(t);
        setView({
          x: from.x + (to.x - from.x) * e,
          y: from.y + (to.y - from.y) * e,
          w: from.w + (to.w - from.w) * e,
          h: from.h + (to.h - from.h) * e,
        });
        if (t < 1) rafRef.current = requestAnimationFrame(step);
        else rafRef.current = null;
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [clamp, fitBox, stopAnim]
  );

  const reset = useCallback(() => flyTo(content, { pad: 1.06 }), [flyTo, content]);

  /** Zoom by `factor` (>1 zooms in) about a screen point, or the view centre. */
  const zoomBy = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      stopAnim();
      const el = containerRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = clientX ?? r.left + r.width / 2;
      const py = clientY ?? r.top + r.height / 2;
      const v = viewRef.current;
      const relX = (px - r.left) / r.width;
      const relY = (py - r.top) / r.height;
      const anchor = { x: v.x + relX * v.w, y: v.y + relY * v.h };
      const nw = v.w / factor;
      const nh = v.h / factor;
      setView(clamp({ x: anchor.x - relX * nw, y: anchor.y - relY * nh, w: nw, h: nh }));
    },
    [clamp, containerRef, stopAnim]
  );

  /* ---- wheel zoom ---- */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomBy(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [containerRef, zoomBy]);

  /* ---- pointer drag + pinch ---- */
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragStart = useRef<{ x: number; y: number; view: View; moved: number } | null>(null);
  const pinchStart = useRef<{ dist: number; view: View; cx: number; cy: number } | null>(null);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      try {
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      } catch {
        // Some browsers throw if the pointer is no longer active; capture is an
        // optimisation here, not a requirement.
      }
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stopAnim();
      if (pointers.current.size === 1) {
        dragStart.current = { x: e.clientX, y: e.clientY, view: { ...viewRef.current }, moved: 0 };
      } else if (pointers.current.size === 2) {
        const [a, b] = [...pointers.current.values()];
        pinchStart.current = {
          dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          view: { ...viewRef.current },
          cx: (a.x + b.x) / 2,
          cy: (a.y + b.y) / 2,
        };
        dragStart.current = null;
      }
    },
    [stopAnim]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!pointers.current.has(e.pointerId)) return;
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const el = containerRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();

      if (pointers.current.size >= 2 && pinchStart.current) {
        const [a, b] = [...pointers.current.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const ps = pinchStart.current;
        const ratio = dist / ps.dist;
        const nw = ps.view.w / ratio;
        const nh = ps.view.h / ratio;
        const relX = (ps.cx - r.left) / r.width;
        const relY = (ps.cy - r.top) / r.height;
        const anchor = { x: ps.view.x + relX * ps.view.w, y: ps.view.y + relY * ps.view.h };
        setView(clamp({ x: anchor.x - relX * nw, y: anchor.y - relY * nh, w: nw, h: nh }));
        return;
      }

      const ds = dragStart.current;
      if (!ds) return;
      const dx = e.clientX - ds.x;
      const dy = e.clientY - ds.y;
      ds.moved = Math.max(ds.moved, Math.hypot(dx, dy));
      if (ds.moved < 4) return;
      setIsPanning(true);
      setView(
        clamp({
          ...ds.view,
          x: ds.view.x - (dx / r.width) * ds.view.w,
          y: ds.view.y - (dy / r.height) * ds.view.h,
        })
      );
    },
    [clamp, containerRef]
  );

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
    if (pointers.current.size === 0) {
      setIsPanning(false);
    }
  }, []);

  /** True when the gesture that just ended was a drag rather than a tap. */
  const wasDrag = useCallback(() => (dragStart.current?.moved ?? 0) > 4, []);

  useEffect(() => stopAnim, [stopAnim]);

  return {
    view,
    scale,
    size,
    isPanning,
    screenToSvg,
    flyTo,
    reset,
    zoomBy,
    wasDrag,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
}
