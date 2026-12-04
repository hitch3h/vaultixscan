import React, { useMemo, useState } from 'react';
import type { ChartPoint } from '../../types/vaultix';

interface SingleSeriesProps {
  points: ChartPoint[];
  currency?: string;
  positive?: boolean;
  height?: number;
  hoverHint?: string;
}

export function formatAssetPrice(value: number | null | undefined, currency = 'USD'): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  const maxDigits = abs >= 1000 ? 2 : abs >= 1 ? 2 : abs >= 0.01 ? 4 : 6;
  const formatted = value.toLocaleString('en-US', {
    minimumFractionDigits: abs >= 1 ? 2 : 2,
    maximumFractionDigits: maxDigits,
  });
  return currency === 'USD' ? `$${formatted}` : `${formatted} ${currency}`;
}

export const PriceChartSvg: React.FC<SingleSeriesProps> = ({
  points,
  currency = 'USD',
  positive = true,
  height = 220,
  hoverHint,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 680;
  const padX = 12;
  const padY = 18;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const { minVal, maxVal, linePath, areaPath, coords, xLabels, yLabels } = useMemo(() => {
    if (!points || points.length === 0) {
      return {
        minVal: 0,
        maxVal: 0,
        linePath: '',
        areaPath: '',
        coords: [] as Array<{ x: number; y: number; point: ChartPoint }>,
        xLabels: [] as Array<{ x: number; label: string }>,
        yLabels: [] as Array<{ y: number; label: string }>,
      };
    }

    const vals = points.map((p) => p.value);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = max - min || Math.max(Math.abs(max) * 0.01, 0.0001);

    const mapped = points.map((pt, idx) => {
      const x =
        points.length === 1
          ? padX + usableW / 2
          : padX + (idx / (points.length - 1)) * usableW;
      const y = padY + usableH - ((pt.value - min) / span) * usableH;
      return { x, y, point: pt };
    });

    const d = mapped
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(2)} ${c.y.toFixed(2)}`)
      .join(' ');

    const area =
      mapped.length > 0
        ? `${d} L ${mapped[mapped.length - 1].x.toFixed(2)} ${(height - padY).toFixed(2)} L ${mapped[0].x.toFixed(2)} ${(height - padY).toFixed(2)} Z`
        : '';

    const labelIndices = [0, Math.floor(points.length * 0.25), Math.floor(points.length * 0.5), Math.floor(points.length * 0.75), points.length - 1];
    const uniqueIdx = Array.from(new Set(labelIndices)).filter((i) => i >= 0 && i < points.length);
    const spanSec = points[points.length - 1].time - points[0].time;

    const xLabs = uniqueIdx.map((idx) => {
      const dt = new Date(points[idx].time * 1000);
      const label =
        spanSec <= 172_800
          ? dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
          : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return { x: mapped[idx].x, label };
    });

    const yLabs = [0, 0.5, 1].map((t) => {
      const val = min + span * (1 - t);
      return {
        y: padY + usableH * t,
        label: formatAssetPrice(val, currency),
      };
    });

    return {
      minVal: min,
      maxVal: max,
      linePath: d,
      areaPath: area,
      coords: mapped,
      xLabels: xLabs,
      yLabels: yLabs,
    };
  }, [points, usableW, usableH, height, currency]);

  if (!points || points.length === 0) {
    return null;
  }

  const activeCoord =
    hoverIdx !== null && coords[hoverIdx] ? coords[hoverIdx] : coords[coords.length - 1];
  const strokeColor = positive ? '#10b981' : '#f43f5e';
  const gradId = positive ? 'vaultixChartGreen' : 'vaultixChartRed';

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || coords.length === 0) return;
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    let closest = 0;
    let minDist = Infinity;
    for (let i = 0; i < coords.length; i++) {
      const dist = Math.abs(coords[i].x - relX);
      if (dist < minDist) {
        minDist = dist;
        closest = i;
      }
    }
    setHoverIdx(closest);
  };

  return (
    <div className="relative select-none" dir="ltr">
      <svg
        viewBox={`0 0 ${width} ${height + 24}`}
        className="w-full h-auto overflow-visible cursor-crosshair"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.34" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal subtle grid lines */}
        {yLabels.map((yl, i) => (
          <g key={i}>
            <line
              x1={padX}
              x2={width - padX}
              y1={yl.y}
              y2={yl.y}
              stroke="rgba(147, 167, 199, 0.12)"
              strokeDasharray="3 3"
            />
            <text
              x={width - padX - 2}
              y={yl.y - 4}
              textAnchor="end"
              fill="#6f84a6"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {yl.label}
            </text>
          </g>
        ))}

        {/* Area & Line */}
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Hover Crosshair & Active Point */}
        {activeCoord && (
          <g>
            <line
              x1={activeCoord.x}
              x2={activeCoord.x}
              y1={padY}
              y2={height - padY}
              stroke="rgba(53, 213, 232, 0.35)"
              strokeDasharray="3 3"
            />
            <circle
              cx={activeCoord.x}
              cy={activeCoord.y}
              r="4.5"
              fill={strokeColor}
              stroke="#060913"
              strokeWidth="2"
            />
          </g>
        )}

        {/* X Axis Labels */}
        {xLabels.map((xl, i) => (
          <text
            key={i}
            x={xl.x}
            y={height + 12}
            textAnchor={i === 0 ? 'start' : i === xLabels.length - 1 ? 'end' : 'middle'}
            fill="#6f84a6"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            {xl.label}
          </text>
        ))}
      </svg>

      {activeCoord && (
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#93a7c7] font-mono tabular-nums">
          <span>
            {formatAssetPrice(activeCoord.point.value, currency)} ·{' '}
            {new Date(activeCoord.point.time * 1000).toLocaleString('en-GB', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
          <span className="text-[#6f84a6]">
            {hoverHint || `Range: ${formatAssetPrice(minVal, currency)} – ${formatAssetPrice(maxVal, currency)}`}
          </span>
        </div>
      )}
    </div>
  );
};
