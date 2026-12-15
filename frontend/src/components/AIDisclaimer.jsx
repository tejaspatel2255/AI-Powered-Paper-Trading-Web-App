import React from 'react'
import { AlertCircle } from 'lucide-react'

export const AI_DISCLAIMER_TEXT =
  'Educational paper trading. Not investment advice. Signals are model outputs and can be wrong.'

export default function AIDisclaimer({ compact = false, className = '' }) {
  return (
    <div
      role="note"
      aria-label="AI disclaimer"
      className={`flex items-center gap-2 rounded-xl border border-[#ffa502]/25 bg-[#ffa502]/5 text-[#cbd5e1] ${
        compact ? 'px-2.5 py-1.5 text-[10px]' : 'px-3.5 py-2 text-xs'
      } ${className}`}
    >
      <AlertCircle size={compact ? 12 : 14} className="text-[#ffa502] shrink-0" />
      <span>{AI_DISCLAIMER_TEXT}</span>
    </div>
  )
}
