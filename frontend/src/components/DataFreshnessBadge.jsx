import React from 'react'
import { Clock } from 'lucide-react'

const formatIST = (isoString) => {
  if (!isoString) return ''
  try {
    const d = new Date(isoString)
    if (Number.isNaN(d.getTime())) return ''
    return (
      d.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }) + ' IST'
    )
  } catch {
    return ''
  }
}

export default function DataFreshnessBadge({
  asOf = null,
  isStale = false,
  compact = false,
  className = '',
}) {
  const formattedTime = formatIST(asOf)
  if (!isStale && !formattedTime) return null

  return (
    <span
      title={formattedTime ? `Quote timestamp: ${formattedTime}` : 'Quote data may be delayed or stale'}
      className={`inline-flex items-center gap-1 rounded font-mono ${
        compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'
      } ${
        isStale
          ? 'bg-[#ffa502]/15 text-[#ffa502] border border-[#ffa502]/30 uppercase font-bold'
          : 'bg-[#1a2234] text-[#94a3b8] border border-[#1e2d45]'
      } ${className}`}
    >
      <Clock size={compact ? 9 : 11} className="shrink-0" />
      {isStale ? 'Data delayed / stale' : 'As of'}
      {formattedTime ? ` · ${formattedTime}` : ''}
    </span>
  )
}
