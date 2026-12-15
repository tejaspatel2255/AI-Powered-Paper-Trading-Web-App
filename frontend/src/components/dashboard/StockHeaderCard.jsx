import React from 'react'
import { Bell, Loader2, Star } from 'lucide-react'
import AIDisclaimer from '../AIDisclaimer'
import DataFreshnessBadge from '../DataFreshnessBadge'
import { Chip, StatCell } from '../ui/Primitives'

export default function StockHeaderCard({
  stockData,
  aiSignal,
  loadingSignal,
  isWatched,
  showAlertPanel,
  onToggleWatch,
  onToggleAlertPanel,
  onRetrySignal,
}) {
  const getSignalIndicatorColor = (sig) => {
    if (sig === 'BUY') return 'bg-emerald-400 glow-green'
    if (sig === 'SELL') return 'bg-rose-400 glow-red'
    return 'bg-amber-400 glow-yellow'
  }

  const getSignalPillClass = (sig) => {
    if (sig === 'BUY') return 'bg-[#00d4a8]/15 border border-[#00d4a8] text-[#00d4a8]'
    if (sig === 'SELL') return 'bg-[#ff4757]/15 border border-[#ff4757] text-[#ff4757]'
    return 'bg-amber-500/15 border border-amber-500 text-amber-400'
  }

  const isMarketOpen = stockData.market_status === 'open'
  const marketLabel =
    stockData.market_status === 'open'
      ? 'Market Open'
      : stockData.market_status === 'weekend'
        ? 'Weekend'
        : 'Market Closed'

  return (
    <div className="space-y-4 min-w-0">
      {/* Row A: Identity (left) + Watch/Alert actions (right on md+, stacked on mobile) */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 min-w-0">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-[#f1f5f9] leading-tight min-w-0 break-words">
              {stockData.name}
            </h1>
            <Chip tone="neutral" className="font-mono">
              {stockData.ticker}
            </Chip>
            {stockData.market_status && (
              <Chip tone={isMarketOpen ? 'emerald' : 'neutral'} uppercase>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isMarketOpen ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                  }`}
                />
                {marketLabel}
              </Chip>
            )}
            <DataFreshnessBadge
              asOf={stockData.as_of}
              isStale={Boolean(stockData.is_stale)}
              marketStatus={stockData.market_status}
            />
          </div>
          {(stockData.sector || stockData.industry) && (
            <p className="text-xs text-[#94a3b8] leading-snug">
              {[stockData.sector, stockData.industry].filter(Boolean).join(' • ')}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleWatch}
            className={`h-8 px-3 text-xs font-medium rounded-lg border transition-colors inline-flex items-center gap-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#00d4a8]/60 ${
              isWatched
                ? 'border-[#00d4a8] text-[#00d4a8] bg-[#00d4a8]/10'
                : 'border-[#1e2d45] text-[#cbd5e1] bg-[#1a2234]/50 hover:border-[#00d4a8] hover:text-[#00d4a8]'
            }`}
          >
            <Star size={13} className={isWatched ? 'fill-[#00d4a8] text-[#00d4a8]' : ''} />
            <span>{isWatched ? 'Watching' : 'Watch'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleAlertPanel}
            aria-expanded={showAlertPanel}
            className={`h-8 px-3 text-xs font-medium rounded-lg border transition-colors inline-flex items-center gap-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#00d4a8]/60 ${
              showAlertPanel
                ? 'border-[#00d4a8] text-[#00d4a8] bg-[#00d4a8]/10'
                : 'border-[#1e2d45] text-[#cbd5e1] bg-[#1a2234]/50 hover:border-[#00d4a8] hover:text-[#00d4a8]'
            }`}
          >
            <Bell size={13} />
            <span>Alert</span>
          </button>
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-[#1e2d45]" />

      {/* Row B: Two top-aligned columns (Price + AI Predictor) with vertical divider on md+ */}
      <div className="grid grid-cols-1 md:grid-cols-[minmax(190px,auto)_1fr] gap-4 md:gap-0 items-start min-w-0">
        {/* Left column: Price & Change */}
        <div className="md:pr-6 flex flex-col items-start min-w-0">
          <div className="text-3xl font-bold text-[#f1f5f9] price tabular-nums leading-none">
            ₹{Number(stockData.price ?? 0).toFixed(2)}
          </div>
          <div
            className={`text-sm font-medium mt-2 flex items-center gap-1 price tabular-nums leading-snug ${
              Number(stockData.change ?? 0) >= 0 ? 'text-[#00d4a8]' : 'text-[#ff4757]'
            }`}
          >
            <span>{Number(stockData.change ?? 0) >= 0 ? '▲' : '▼'}</span>
            <span>
              {Math.abs(Number(stockData.change ?? 0)).toFixed(2)} ({Number(stockData.changePercent ?? 0).toFixed(2)}%)
            </span>
          </div>
        </div>

        {/* Right column: AI Predictor */}
        <div className="md:pl-6 md:border-l md:border-[#1e2d45] pt-4 md:pt-0 border-t md:border-t-0 border-[#1e2d45] flex flex-col items-start gap-2.5 min-w-0">
          <div className="text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider leading-none">
            AI Predictor
          </div>

          {loadingSignal ? (
            <div className="flex flex-col items-start gap-2 min-w-0">
              <div className="h-7 inline-flex items-center gap-2 text-xs text-[#cbd5e1] font-medium">
                <Loader2 size={14} className="animate-spin text-[#00d4a8]" />
                <span>Training / evaluating signal...</span>
              </div>
              <AIDisclaimer variant="inline" />
            </div>
          ) : aiSignal && aiSignal.success !== false && !aiSignal.error ? (
            <div className="flex flex-col items-start gap-2 min-w-0 w-full">
              <div className="flex items-center gap-2 flex-wrap">
                <div
                  className={`h-7 px-3 text-xs font-bold rounded-full inline-flex items-center gap-2 leading-none cursor-default ${getSignalPillClass(
                    aiSignal.signal,
                  )}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${getSignalIndicatorColor(aiSignal.signal)}`} />
                  <span>
                    {aiSignal.signal}{' '}
                    <span className="font-medium opacity-85 font-mono tabular-nums" title="Calibrated model probability">
                      ({aiSignal.model_probability ?? aiSignal.confidence}%)
                    </span>
                  </span>
                </div>

                {aiSignal.low_confidence && (
                  <Chip tone="amber" size="lg" className="font-semibold">
                    Low confidence
                  </Chip>
                )}
              </div>

              {aiSignal.validation_accuracy !== undefined && aiSignal.validation_accuracy !== null && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <StatCell label="Val acc" value={`${aiSignal.validation_accuracy}%`} />
                  {aiSignal.majority_baseline !== undefined && aiSignal.majority_baseline !== null && (
                    <>
                      <span className="text-[#475569]" aria-hidden="true">
                        &bull;
                      </span>
                      <StatCell label="Baseline" value={`${aiSignal.majority_baseline}%`} />
                    </>
                  )}
                  {aiSignal.validation_samples ? (
                    <>
                      <span className="text-[#475569]" aria-hidden="true">
                        &bull;
                      </span>
                      <StatCell label="Samples" value={`n=${aiSignal.validation_samples}`} />
                    </>
                  ) : null}
                </div>
              )}

              <AIDisclaimer variant="inline" />
            </div>
          ) : (
            <div className="flex flex-col items-start gap-2 min-w-0 w-full">
              <div className="flex items-center gap-2" title={aiSignal?.error || 'AI prediction unavailable'}>
                <span className="h-7 px-3 rounded-full bg-[#1a2234] border border-[#1e2d45] text-xs text-[#cbd5e1] font-medium inline-flex items-center gap-1.5 leading-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#64748b]" />
                  <span>Unavailable</span>
                </span>
                <button
                  type="button"
                  onClick={onRetrySignal}
                  className="h-7 px-2.5 text-[11px] font-semibold rounded-md bg-[#1e2d45] hover:bg-[#2a3c5a] text-[#00d4a8] transition-colors inline-flex items-center leading-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#00d4a8]/60"
                >
                  Retry
                </button>
              </div>
              <AIDisclaimer variant="inline" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
