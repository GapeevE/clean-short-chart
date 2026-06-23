import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import ReactApexChart from 'react-apexcharts';
import type { ApexOptions } from 'apexcharts';
import { useChartLogs } from '../api/chartLog';
import './ChartLogChart.css';

// Colors mirror the reference design.
const COLORS = {
  cost: '#e6d85f', // banana-yellow area fill
  costLine: '#f5e63a', // brighter banana for the Cost line/stroke
  cpa: '#2f7bf6', // blue
  roi: '#1f7a1f', // dark green
  conversion: '#a020f0', // purple
};

const ROI_WIDTH = 4; // ROI is drawn wider…
// (ROI shrinks to width 3 on hover — applied via CSS, see ChartLogChart.css.)

// Series indexes (must match the `series` array order below).
const SI = { cpa: 0, cost: 1, roi: 2, conversion: 3 } as const;

// Lines that get a hover halo + marker. `color` tints both the translucent
// halo and the solid marker; `shape` is the marker drawn on hover.
const HALO_SERIES: {
  si: number;
  color: string;
  shape: 'circle' | 'diamond' | 'square';
}[] = [
  { si: SI.cost, color: COLORS.costLine, shape: 'circle' },
  { si: SI.roi, color: COLORS.roi, shape: 'diamond' },
  { si: SI.conversion, color: COLORS.conversion, shape: 'square' },
];

/** SVG marker shape centered at (0,0), sized by `s` (half-extent). */
function markerShape(shape: 'circle' | 'diamond' | 'square', s: number) {
  if (shape === 'circle')
    return { tag: 'circle' as const, props: { r: s } };
  if (shape === 'square')
    return {
      tag: 'rect' as const,
      props: { x: -s, y: -s, width: s * 2, height: s * 2, rx: 1 },
    };
  // diamond = square rotated 45° (rotation applied via CSS so it composes
  // with the scale transition; see `.is-diamond` in the stylesheet).
  return {
    tag: 'rect' as const,
    props: { x: -s, y: -s, width: s * 2, height: s * 2 },
  };
}

// Tooltip rows, in the order shown on the reference card.
const TOOLTIP_META: {
  key: 'cost' | 'cpa' | 'roi_confirmed' | 'conversion';
  label: string;
  color: string;
}[] = [
  { key: 'cost', label: 'Cost', color: COLORS.cost },
  { key: 'cpa', label: 'CPA', color: COLORS.cpa },
  { key: 'roi_confirmed', label: 'ROI confirmed', color: COLORS.roi },
  { key: 'conversion', label: 'Conversions', color: COLORS.conversion },
];

/** Format YYYY-MM-DD as DD.MM.YYYY (matches the reference tooltip). */
function formatDay(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}.${m}.${y}`;
}

type Pt = { x: number; y: number };

export function ChartLogChart() {
  const { logs, isLoading, error } = useChartLogs();

  const wrapRef = useRef<HTMLDivElement>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  // Last hovered index, kept after `hoverIdx` clears so the halo/marker stay
  // positioned while they animate out (otherwise they'd vanish instantly).
  const [lastIdx, setLastIdx] = useState<number>(0);
  // halos[seriesIndex][dataPointIndex] = pixel position within the wrapper.
  const [halos, setHalos] = useState<Record<number, Pt[]>>({});
  // Wrapper pixel size — used to give the overlay SVG a 1:1 coordinate system
  // (without an explicit size/viewBox an inline SVG defaults to 300×150 and
  // stretches, which mis-places the halos horizontally).
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  // "From maximum": each axis top is that series' own max (peak touches top).
  // Computed before the early returns so hooks below can depend on them.
  const maxCost = logs.length ? Math.max(...logs.map((l) => l.cost)) : 1;
  const maxRoi = logs.length
    ? Math.max(...logs.map((l) => l.roi_confirmed))
    : 1;

  /**
   * Compute the on-screen pixel position of every data point analytically
   * from the chart's plot rectangle and each series' axis range. This is
   * robust across line shapes (area / smooth / straight), unlike parsing the
   * rendered SVG path which differs per curve type.
   */
  const measure = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap || logs.length === 0) return;
    const wrapBox = wrap.getBoundingClientRect();
    setSize({ w: wrapBox.width, h: wrapBox.height });

    // The plot area. `.apexcharts-inner` exists even with the grid hidden;
    // fall back to the grid group if needed.
    const grid =
      wrap.querySelector<SVGGElement>('.apexcharts-inner') ||
      wrap.querySelector<SVGGElement>('.apexcharts-grid');
    if (!grid) return;
    const gb = grid.getBoundingClientRect();
    const gx = gb.left - wrapBox.left;
    const gy = gb.top - wrapBox.top;
    const gw = gb.width;
    const gh = gb.height;

    const n = logs.length;

    // X positions: read them straight from the markers ApexCharts actually
    // renders (the Conversions series has a permanent marker per point), so
    // they match the chart exactly regardless of its internal axis padding.
    // Fall back to evenly spread positions if markers aren't found.
    const markerXs: number[] = [];
    const convSeries = [...wrap.querySelectorAll<SVGGElement>('.apexcharts-series')].find(
      (s) => s.getAttribute('seriesName') === 'Conversions',
    );
    convSeries
      ?.querySelectorAll<SVGGraphicsElement>('.apexcharts-marker, marker, rect')
      .forEach((el) => {
        const b = el.getBoundingClientRect();
        if (b.width > 0 && b.width < 30) markerXs.push(b.left + b.width / 2 - wrapBox.left);
      });
    markerXs.sort((a, b) => a - b);

    const xAt = (i: number) =>
      markerXs.length === n ? markerXs[i] : gx + ((i + 0.5) * gw) / n;
    // Map a value within [min,max] to a y pixel (top = max).
    const yAt = (value: number, min: number, max: number) =>
      gy + gh * (1 - (value - min) / (max - min));

    const ranges: Record<number, { min: number; max: number; vals: number[] }> = {
      [SI.cost]: { min: 0, max: maxCost, vals: logs.map((l) => l.cost) },
      [SI.roi]: { min: 0, max: maxRoi, vals: logs.map((l) => l.roi_confirmed) },
      [SI.conversion]: { min: 0, max: 100, vals: logs.map((l) => l.conversion) },
    };

    const next: Record<number, Pt[]> = {};
    for (const { si } of HALO_SERIES) {
      const r = ranges[si];
      next[si] = r.vals.map((v, i) => ({ x: xAt(i), y: yAt(v, r.min, r.max) }));
    }
    setHalos(next);
  }, [logs, maxCost, maxRoi]);

  // Re-measure when the wrapper resizes. Initial measurement is driven by the
  // chart's own `mounted`/`updated` events (see chart options) rather than a
  // timeout race. A ResizeObserver catches layout changes; rAF coalesces the
  // bursts ResizeObserver fires while a window drag is in progress.
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const ro = new ResizeObserver(schedule);
    ro.observe(wrap);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [measure]);

  // Series order = paint order. Columns first (behind), lines on top.
  // Memoized so the chart instance is stable and does NOT re-init on hover.
  const series = useMemo(
    () => [
      { name: 'CPA', type: 'column', data: logs.map((l) => l.cpa) },
      { name: 'Cost', type: 'area', data: logs.map((l) => l.cost) },
      {
        name: 'ROI confirmed',
        type: 'line',
        data: logs.map((l) => l.roi_confirmed),
      },
      {
        name: 'Conversions',
        type: 'line',
        data: logs.map((l) => l.conversion),
      },
    ],
    [logs],
  );

  // Options are memoized (stable reference) so changing `hoverIdx` re-renders
  // only the halo overlay, never the chart — which would otherwise drop the
  // custom tooltip. ROI shrink-on-hover is handled in CSS instead.
  const options = useMemo<ApexOptions>(() => {
    const categories = logs.map((l) => formatDay(l.date));
    return {
    chart: {
      height: 440,
      type: 'line',
      stacked: false,
      toolbar: { show: false },
      zoom: { enabled: false },
      fontFamily: 'inherit',
      animations: { enabled: true },
      events: {
        mounted: () => measure(),
        updated: () => measure(),
        // Track the hovered date so the halo overlay + ROI width can react.
        mouseMove: (_e, _ctx, cfg) => {
          const idx = cfg?.dataPointIndex;
          if (typeof idx === 'number' && idx >= 0) {
            setHoverIdx(idx);
            setLastIdx(idx);
          } else {
            setHoverIdx(null);
          }
        },
        mouseLeave: () => setHoverIdx(null),
      },
    },
    colors: [COLORS.cpa, COLORS.costLine, COLORS.roi, COLORS.conversion],
    stroke: {
      // CPA bars get a white border; Cost smooth; ROI smooth+wide; Conv. line.
      // ROI starts wide; the shrink-on-hover is applied via CSS, not here.
      width: [2, 2, ROI_WIDTH, 3],
      colors: ['#ffffff', COLORS.costLine, COLORS.roi, COLORS.conversion],
      curve: ['straight', 'smooth', 'smooth', 'straight'],
    },
    fill: {
      type: ['solid', 'solid', 'solid', 'solid'],
      // Cost fill is the (slightly duller) banana tone; its line stays brighter.
      colors: [COLORS.cpa, COLORS.cost, COLORS.roi, COLORS.conversion],
      opacity: [1, 1, 1, 1],
    },
    markers: {
      // Conversions keeps a permanent square marker. Halos are drawn by our
      // own overlay layer (ApexCharts won't render hover markers at size 0).
      size: [0, 0, 0, 6],
      shape: ['circle', 'circle', 'circle', 'square'],
      strokeWidth: 0,
      colors: [COLORS.cpa, COLORS.cost, COLORS.roi, COLORS.conversion],
      hover: { size: 0 },
    },
    plotOptions: {
      // CPA columns with a white border (border color set via stroke above).
      bar: { columnWidth: '28%', borderRadius: 2 },
    },
    states: {
      hover: { filter: { type: 'none' } },
      active: { filter: { type: 'none' } },
    },
    dataLabels: { enabled: false },
    // ── Clean canvas: no grid, no axis ticks/labels, no legend ──
    grid: { show: false, padding: { top: 0, right: 0, bottom: 0, left: 0 } },
    legend: { show: false },
    xaxis: {
      categories,
      labels: { show: false },
      axisBorder: { show: false },
      axisTicks: { show: false },
      tooltip: { enabled: false },
      // Remove the dashed vertical crosshair line shown on hover.
      crosshairs: { show: false },
    },
    yaxis: [
      // CPA: scale 0..100 ("from 100.00") → short bars along the baseline.
      { seriesName: 'CPA', show: false, min: 0, max: 100 },
      // Cost: scaled "from maximum" — peak touches the top.
      { seriesName: 'Cost', show: false, min: 0, max: maxCost },
      // ROI: scaled "from maximum" — peak touches the top.
      { seriesName: 'ROI confirmed', show: false, min: 0, max: maxRoi },
      // Conversions: measured "from 100.00".
      { seriesName: 'Conversions', show: false, min: 0, max: 100 },
    ],
    tooltip: {
      shared: true,
      intersect: false,
      // Sit next to the hovered date (no `fixed`, no crosshair).
      followCursor: true,
      custom: ({ dataPointIndex }) => {
        const log = logs[dataPointIndex];
        // ApexCharts can momentarily report an index outside the data range
        // (e.g. during resize/update); bail rather than crash the render.
        if (!log) return '';
        const day = formatDay(log.date);
        const rows = TOOLTIP_META.map((m) => {
          const value = log[m.key];
          const shown = m.key === 'conversion' ? value : value.toFixed(2);
          return `
            <div class="tip-row">
              <span class="tip-dot" style="background:${m.color}"></span>
              <span class="tip-label">${m.label}:</span>
              <span class="tip-value">${shown}</span>
            </div>`;
        }).join('');
        return `
          <div class="tip-card">
            <div class="tip-date">${day}</div>
            ${rows}
          </div>`;
      },
    },
    };
  }, [logs, measure]);

  if (isLoading) return <div className="chart-state">Loading…</div>;
  if (error)
    return <div className="chart-state chart-error">Failed to load: {error.message}</div>;
  if (logs.length === 0)
    return <div className="chart-state">No data yet. Run the seed script.</div>;

  return (
    <div
      className={`chart-wrap${hoverIdx !== null ? ' is-hovering' : ''}`}
      ref={wrapRef}
    >
      <ReactApexChart options={options} series={series} type="line" height={440} />

      {/* Halo + marker overlay. Groups stay mounted and positioned at the
          last hovered point; the `.show` class toggles scale+opacity so they
          animate in AND out. The explicit width/height + viewBox give a 1:1
          pixel coordinate system matching the wrapper. */}
      <svg
        className="halo-layer"
        width={size.w}
        height={size.h}
        viewBox={`0 0 ${size.w} ${size.h}`}
        aria-hidden
      >
        {HALO_SERIES.map(({ si, color, shape }) => {
          const pt = halos[si]?.[lastIdx];
          if (!pt) return null;
          const dot = markerShape(shape, 6);
          const DotEl = dot.tag as 'circle' | 'rect';
          return (
            <g
              key={si}
              className={`halo-group${hoverIdx !== null ? ' show' : ''}${shape === 'diamond' ? ' is-diamond' : ''}`}
              transform={`translate(${pt.x} ${pt.y})`}
            >
              {/* Halo is ALWAYS a circle, regardless of marker shape. */}
              <circle className="halo" fill={color} r={13} />
              {/* solid marker with white outline; only this varies in shape */}
              <DotEl
                className="halo-dot"
                fill={color}
                stroke="#ffffff"
                strokeWidth={2}
                {...(dot.props as any)}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
