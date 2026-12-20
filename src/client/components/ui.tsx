import React from 'react';
import { ACCENT_SWATCHES } from '../context/ThemeContext';

export function EduPulseLogo({ size = 38 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="EduPulse Logo"
      style={{ flexShrink: 0 }}
    >
      <defs>
        <linearGradient id="epGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2F4156" />
          <stop offset="100%" stopColor="#567C8B" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#epGrad)" />
      {/* Open Book / Academic Base */}
      <path
        d="M9 14.5C9 13.4 9.9 12.5 11 12.5H17.5C18.9 12.5 20 13.6 20 15V27.5C20 26.7 19.3 26 18.5 26H11C9.9 26 9 25.1 9 24V14.5Z"
        stroke="#C8D9E6"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M31 14.5C31 13.4 30.1 12.5 29 12.5H22.5C21.1 12.5 20 13.6 20 15V27.5C20 26.7 20.7 26 21.5 26H29C30.1 26 31 25.1 31 24V14.5Z"
        stroke="#C8D9E6"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Pulse Wave */}
      <path
        d="M6.5 20.5H13.5L16 15.5L19.5 25L23 17.5L25.5 20.5H33.5"
        stroke="#3EB489"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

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
