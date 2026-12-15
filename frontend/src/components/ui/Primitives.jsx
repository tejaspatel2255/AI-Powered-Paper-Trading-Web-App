import React from 'react'

export const PAGE_CONTAINER_CLASS = 'mx-auto w-full max-w-7xl px-4 md:px-6'

const CHIP_TONES = {
  neutral: 'bg-[#1a2234] text-[#94a3b8] border border-[#1e2d45]',
  emerald: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25',
  amber: 'bg-[#ffa502]/15 text-[#ffa502] border border-[#ffa502]/30',
  rose: 'bg-[#ff4757]/15 text-[#ff4757] border border-[#ff4757]/30',
}

export function Chip({
  children,
  tone = 'neutral',
  size = 'md',
  uppercase = false,
  className = '',
  title,
}) {
  const sizeClass =
    size === 'sm'
      ? 'h-5 px-2 text-[11px] rounded'
      : size === 'lg'
        ? 'h-7 px-2.5 text-[11px] rounded-md'
        : 'h-6 px-2.5 text-[11px] rounded-md'

  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1.5 font-medium leading-none shrink-0 whitespace-nowrap ${sizeClass} ${
        CHIP_TONES[tone] || CHIP_TONES.neutral
      } ${uppercase ? 'uppercase tracking-wider font-semibold' : ''} ${className}`}
    >
      {children}
    </span>
  )
}

export function StatCell({ label, value, className = '' }) {
  return (
    <span className={`inline-flex items-baseline gap-1.5 text-xs leading-none ${className}`}>
      <span className="text-[#94a3b8] font-medium">{label}</span>
      <span className="text-[#f1f5f9] font-semibold font-mono tabular-nums">{value}</span>
    </span>
  )
}
