import React from 'react'
import { HelpCircle } from 'lucide-react'
import AIDisclaimer from '../AIDisclaimer'

export default function SignalExplainerCard({
  aiSignal,
  explainData,
  loadingExplain,
  isExpanded,
  onToggleExpand,
}) {
  if (!aiSignal) return null

  return (
    <div className="bg-[#0d1424]/70 border border-[#1e2d45] rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={onToggleExpand}
        aria-expanded={isExpanded}
        className="w-full flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-[#1a2234]/70 transition-colors text-left focus:outline-none focus:ring-2 focus:ring-[#00d4a8]/60"
      >
        <div className="text-sm font-medium text-[#94a3b8] flex items-center gap-2">
          <HelpCircle size={14} className="text-[#00d4a8] shrink-0" />
          <span>Why this signal?</span>
        </div>
        <span className="text-xs text-[#00d4a8] hover:text-[#00c896] flex items-center gap-1 transition-colors font-bold shrink-0">
          {isExpanded ? '▲ Hide Details' : '▼ Explain Why'}
        </span>
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 border-t border-[#1e2d45] pt-3 animate-fade-in">
          {loadingExplain ? (
            <div className="space-y-2 animate-pulse py-1">
              <div className="h-3.5 bg-[#1a2234] rounded w-5/6" />
              <div className="h-3.5 bg-[#1a2234] rounded w-4/5" />
              <div className="h-3.5 bg-[#1a2234] rounded w-2/3" />
            </div>
          ) : (
            <>
              {explainData?.ai_summary_available === false ? (
                <div className="mb-3 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 flex items-center justify-between gap-2">
                  <span>{explainData?.ai_error || explainData?.summary || 'AI narrative explanation unavailable right now.'}</span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300 shrink-0">
                    AI Unavailable
                  </span>
                </div>
              ) : (
                <p className="text-xs text-[#f1f5f9] italic mb-3 leading-relaxed">
                  &quot;{explainData?.summary || 'Indicator breakdown unavailable.'}&quot;
                </p>
              )}
              <div className="space-y-1">
                {explainData?.indicators?.map((ind, idx) => {
                  let dotColor = 'bg-amber-500 rounded-full w-2 h-2 mt-1.5 flex-shrink-0'
                  if (ind.sentiment === 'bullish') {
                    dotColor = 'bg-[#00d4a8] rounded-full w-2 h-2 mt-1.5 flex-shrink-0'
                  } else if (ind.sentiment === 'bearish') {
                    dotColor = 'bg-[#ff4757] rounded-full w-2 h-2 mt-1.5 flex-shrink-0'
                  }
                  return (
                    <div key={idx} className="flex items-start gap-3 py-3 border-b border-[#1e2d45] last:border-b-0">
                      <span className={dotColor} />
                      <div>
                        <span className="text-sm font-semibold text-[#f1f5f9]">{ind.name}</span>
                        <span className="text-[#94a3b8] text-xs ml-2 font-mono">
                          {ind.value} — {ind.label}
                        </span>
                        <p className="text-sm text-[#94a3b8] mt-1 leading-normal">{ind.interpretation}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
              <AIDisclaimer compact className="mt-3" />
            </>
          )}
        </div>
      )}
    </div>
  )
}
