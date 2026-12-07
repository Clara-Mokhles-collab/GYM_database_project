import { useState } from 'react';
import { formatEGPCompact } from '../lib/format';

interface BarPoint {
  label: string;
  value: number;
  sublabel?: string;
}

export function VerticalBarChart({
  data,
  valueFormatter = (v) => String(v),
  accentColor = '#2589F4',
  emptyText = 'No chart records available yet.',
  height = 220,
}: {
  data: BarPoint[];
  valueFormatter?: (v: number) => string;
  accentColor?: string;
  emptyText?: string;
  height?: number;
}) {
  const [hovered, setHovered] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center text-sm text-[#A5B8CC]">
        {emptyText}
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const svgWidth = Math.max(data.length * 76, 420);
  const padTop = 28;
  const padBottom = 38;
  const padLeft = 16;
  const padRight = 16;
  const chartHeight = height - padTop - padBottom;
  const slotWidth = (svgWidth - padLeft - padRight) / data.length;
  const barWidth = Math.min(38, slotWidth * 0.56);

  return (
    <div className="relative w-full">
      {hovered !== null && data[hovered] && (
        <div className="mb-2 flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-[#102943] border border-[#24435F]">
          <span className="text-[#F4F8FF] font-medium">
            {data[hovered].label}
            {data[hovered].sublabel ? ` · ${data[hovered].sublabel}` : ''}
          </span>
          <span className="font-mono-num text-[#7DD3FC] font-semibold">
            {valueFormatter(data[hovered].value)}
          </span>
        </div>
      )}
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${height}`}
          className="w-full h-auto min-w-[360px]"
          role="img"
        >
          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padTop + chartHeight * (1 - ratio);
            return (
              <line
                key={ratio}
                x1={padLeft}
                x2={svgWidth - padRight}
                y1={y}
                y2={y}
                stroke="#24435F"
                strokeDasharray="3 4"
                strokeWidth="1"
              />
            );
          })}
          {data.map((d, idx) => {
            const barH = Math.max((d.value / maxVal) * chartHeight, d.value > 0 ? 4 : 0);
            const x = padLeft + idx * slotWidth + (slotWidth - barWidth) / 2;
            const y = padTop + chartHeight - barH;
            const isActive = hovered === idx;

            return (
              <g
                key={`${d.label}-${idx}`}
                onMouseEnter={() => setHovered(idx)}
                onMouseLeave={() => setHovered(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={padTop}
                  width={barWidth}
                  height={chartHeight}
                  rx="6"
                  fill="#0B1D32"
                  opacity="0.7"
                />
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barH}
                  rx="6"
                  fill={isActive ? '#7DD3FC' : accentColor}
                  className="transition-colors duration-150"
                />
                <text
                  x={x + barWidth / 2}
                  y={Math.max(y - 7, 14)}
                  textAnchor="middle"
                  fill="#F4F8FF"
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {d.value > 0 ? (d.value >= 1000 ? `${(d.value / 1000).toFixed(1)}k` : d.value) : '0'}
                </text>
                <text
                  x={x + barWidth / 2}
                  y={height - 12}
                  textAnchor="middle"
                  fill="#A5B8CC"
                  fontSize="11"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {d.label.length > 10 ? `${d.label.slice(0, 9)}…` : d.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function HorizontalProgressChart({
  items,
  unit = '',
  emptyText = 'No records available.',
}: {
  items: Array<{ label: string; value: number; max?: number; meta?: string; highlight?: boolean }>;
  unit?: string;
  emptyText?: string;
}) {
  if (items.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-[#A5B8CC]">{emptyText}</div>
    );
  }

  const fallbackMax = Math.max(...items.map((i) => i.value), 1);

  return (
    <div className="space-y-3.5">
      {items.map((item, idx) => {
        const denom = item.max && item.max > 0 ? item.max : fallbackMax;
        const pct = Math.min(100, Math.round((item.value / denom) * 100));
        return (
          <div key={`${item.label}-${idx}`} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <span className="text-[#F4F8FF] font-medium truncate block">{item.label}</span>
                {item.meta && <span className="text-[#A5B8CC]">{item.meta}</span>}
              </div>
              <span className="font-mono-num text-[#F4F8FF] shrink-0">
                {item.value}
                {item.max ? ` / ${item.max}` : unit}
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#0B1D32] border border-[#24435F] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${pct}%`,
                  backgroundColor: item.highlight ? '#7DD3FC' : '#2589F4',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DonutBreakdownChart({
  segments,
  centerLabel,
  centerValue,
  emptyText = 'No records available.',
}: {
  segments: Array<{ label: string; value: number; color: string }>;
  centerLabel: string;
  centerValue: string | number;
  emptyText?: string;
}) {
  const total = segments.reduce((acc, s) => acc + s.value, 0);

  if (total === 0) {
    return (
      <div className="py-10 text-center text-sm text-[#A5B8CC]">{emptyText}</div>
    );
  }

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let offsetAccumulator = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 144 144" className="w-36 h-36 -rotate-90">
          <circle
            cx="72"
            cy="72"
            r={radius}
            fill="none"
            stroke="#0B1D32"
            strokeWidth="16"
          />
          {segments.map((seg, idx) => {
            const fraction = seg.value / total;
            const dashLength = fraction * circumference;
            const dashOffset = -offsetAccumulator;
            offsetAccumulator += dashLength;
            if (seg.value <= 0) return null;
            return (
              <circle
                key={`${seg.label}-${idx}`}
                cx="72"
                cy="72"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="16"
                strokeDasharray={`${dashLength} ${circumference - dashLength}`}
                strokeDashoffset={dashOffset}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-bold font-mono-num text-[#F4F8FF]">{centerValue}</span>
          <span className="text-[11px] text-[#A5B8CC]">{centerLabel}</span>
        </div>
      </div>
      <div className="flex-1 w-full space-y-2.5">
        {segments.map((seg) => {
          const pct = Math.round((seg.value / total) * 100);
          return (
            <div key={seg.label} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-[#F4F8FF] truncate">{seg.label}</span>
              </div>
              <span className="font-mono-num text-[#A5B8CC] shrink-0">
                {seg.value} · {pct}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function RevenueBarTooltipNote(val: number) {
  return formatEGPCompact(val);
}
