import React from 'react'
import { AlertCircle, Info } from 'lucide-react'

export const AI_DISCLAIMER_TEXT =
  'Educational paper trading. Not investment advice. Signals are model outputs and can be wrong.'

export default function AIDisclaimer({ compact = false, variant = 'box', className = '' }) {
  if (variant === 'inline') {
    return (
      <div
        role="note"
        aria-label="AI disclaimer"
        className={`flex items-start gap-1.5 text-[11px] leading-snug text-[#94a3b8] min-w-0 max-w-full ${className}`}
      >
        <Info size={13} className="text-[#94a3b8] shrink-0 mt-0.5" />
        <span className="min-w-0 break-words">{AI_DISCLAIMER_TEXT}</span>
      </div>
    )
  }

  return (
    <div
      role="note"
      aria-label="AI disclaimer"
      className={`flex items-center gap-2 rounded-xl border border-[#ffa502]/25 bg-[#ffa502]/5 text-[#cbd5e1] ${
        compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs'
      } ${className}`}
    >
      <AlertCircle size={compact ? 13 : 14} className="text-[#ffa502] shrink-0" />
      <span>{AI_DISCLAIMER_TEXT}</span>
    </div>
  )
}
