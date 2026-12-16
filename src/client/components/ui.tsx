import React from 'react';
import { ACCENT_SWATCHES } from '../context/ThemeContext';

export function ProgressRing({
  percentage,
  size = 64,
  strokeWidth = 6,
  color = 'var(--teal)',
  label,
}: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div style={{ position: 'relative', width: size, height: size, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--sky-light)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <span style={{ position: 'absolute', fontSize: size * 0.22, fontWeight: 700, color: 'var(--text-main)' }}>
        {label ?? `${Math.round(clamped)}%`}
      </span>
    </div>
  );
}

export function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
      {ACCENT_SWATCHES.map((s) => (
        <button
          key={s.hex}
          type="button"
          title={s.name}
          onClick={() => onChange(s.hex)}
          style={{
            width: 22,
            height: 22,
            borderRadius: '50%',
            backgroundColor: s.hex,
            border: value.toLowerCase() === s.hex.toLowerCase() ? '2.5px solid var(--navy)' : '2px solid transparent',
            cursor: 'pointer',
            transition: 'transform 0.12s',
          }}
        />
      ))}
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Custom colour picker"
        style={{ width: 26, height: 26, border: 'none', background: 'none', cursor: 'pointer', padding: 0 }}
      />
    </div>
  );
}

export function SkeletonCard({ height = 110 }: { height?: number }) {
  return <div className="skeleton" style={{ height, width: '100%' }} />;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)' }}>
      <Icon size={32} style={{ marginBottom: '0.5rem', opacity: 0.6 }} />
      <div style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.2rem' }}>{title}</div>
      <div style={{ fontSize: '0.85rem' }}>{description}</div>
    </div>
  );
}
