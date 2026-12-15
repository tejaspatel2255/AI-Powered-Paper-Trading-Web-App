import React, { useState } from 'react'
import DividendHistoryModal from './DividendHistoryModal'
import { useWebSocketPrices } from '../hooks/useWebSocketPrices'

export default function HoldingsTable({ holdings, onSelectTicker, onExitTrade, exitingTicker }) {
  const [selectedDivTicker, setSelectedDivTicker] = useState(null)
  const holdingsTickers = holdings ? holdings.map((h) => h.ticker) : []
  const { livePrices, flashingTickers, connected, delayed } = useWebSocketPrices(holdingsTickers)

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  return (
    <div className="p-6 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl hover:border-[#00d4a8]/30 transition-all duration-300">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-[#f1f5f9] font-heading flex items-center gap-2">
          Active Holdings
          <span className={`w-2 h-2 rounded-full ${connected ? 'bg-[#00d4a8] animate-ping' : 'bg-gray-500'}`} title={connected ? 'WebSocket Live Stream Active' : 'Connecting WebSocket...'} />
        </h3>
        {connected && (
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-[#94a3b8] font-mono">
              Prices delayed ~15 min
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#00d4a8]/10 text-[#00d4a8] border border-[#00d4a8]/30 font-semibold font-mono uppercase tracking-wider">
              ⚡ Live WS Stream
            </span>
          </div>
        )}
      </div>

      {!holdings || holdings.length === 0 ? (
        <div className="text-center py-10 px-4 bg-[#1a2234]/40 rounded-xl border border-[#1e2d45] text-[#94a3b8] text-sm flex flex-col items-center justify-center gap-2">
          <span className="text-3xl">💼</span>
          <span className="font-semibold text-[#f1f5f9]">No holdings in portfolio</span>
          <span className="text-xs text-[#475569] max-w-sm">Search for a stock ticker above to buy your first shares!</span>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed min-w-[700px]">
            <thead>
              <tr className="border-b border-[#1e2d45] bg-[#1a2234] text-[10px] font-bold text-[#94a3b8] tracking-wider uppercase font-heading">
                <th className="py-2.5 pb-2.5 text-left w-[16%] pl-3">Ticker</th>
                <th className="py-2.5 pb-2.5 text-right w-[10%] pr-3">Quantity</th>
                <th className="py-2.5 pb-2.5 text-right w-[14%] pr-3">Avg. Cost</th>
                <th className="py-2.5 pb-2.5 text-right w-[12%] pr-3">LTP</th>
                <th className="py-2.5 pb-2.5 text-right w-[14%] pr-3">Invested</th>
                <th className="py-2.5 pb-2.5 text-right w-[14%] pr-3">Current Value</th>
                <th className="py-2.5 pb-2.5 text-right w-[12%] pr-3">P&L (%)</th>
                <th className="py-2.5 pb-2.5 text-center w-[12%] pr-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e2d45]/50 text-xs">
              {holdings.map((holding) => {
                const liveData = livePrices[holding.ticker]
                const hasLive = liveData && typeof liveData.price === 'number'
                const ltp = hasLive ? liveData.price : holding.currentPrice
                const priceAvailable = hasLive || (holding.priceAvailable !== false && typeof ltp === 'number')
                const isStale = Boolean(!hasLive && holding.is_stale)
                const flash = flashingTickers[holding.ticker]
                
                const currVal = priceAvailable ? holding.quantity * ltp : null
                const pnl = currVal !== null ? currVal - holding.investedValue : null
                const pnlPct = pnl !== null && holding.investedValue > 0 ? (pnl / holding.investedValue) * 100 : null
                const isGain = pnl !== null ? pnl >= 0 : true

                return (
                  <tr key={holding.id} className="hover:bg-[#1a2234]/40 transition-colors duration-200">
                    <td className="py-3 text-left pl-3 font-semibold text-[#f1f5f9]">
                      <div className="flex flex-col items-start justify-center">
                        <button
                          onClick={() => onSelectTicker(holding.ticker)}
                          className="hover:underline text-xs font-bold text-[#00d4a8] text-left cursor-pointer font-mono"
                        >
                          {holding.ticker}
                        </button>
                        <button
                          onClick={() => setSelectedDivTicker(holding.ticker)}
                          className="mt-1 px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 text-[9px] font-bold text-emerald-400 flex items-center gap-1 transition-all cursor-pointer"
                          title="View Dividends"
                        >
                          <span>🪙</span>
                          <span>Divs</span>
                        </button>
                      </div>
                    </td>
                    <td className="py-3 text-right pr-3 font-medium text-[#94a3b8] font-mono">
                      {holding.quantity}
                    </td>
                    <td className="py-3 text-right pr-3 font-medium text-[#94a3b8] price font-mono">
                      {formatCurrency(holding.avgBuyPrice)}
                    </td>
                    <td className={`py-3 text-right pr-3 font-bold font-mono transition-all duration-300 ${
                      flash === 'up' 
                        ? 'bg-emerald-500/20 text-emerald-400 rounded' 
                        : flash === 'down' 
                        ? 'bg-rose-500/20 text-rose-400 rounded' 
                        : 'text-[#f1f5f9]'
                    }`}>
                      {priceAvailable ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <span>{formatCurrency(ltp)}</span>
                          {isStale && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#ffa502]/15 text-[#ffa502] border border-[#ffa502]/30 uppercase">
                              Stale
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[10px] text-[#ffa502] font-semibold">Price unavailable</span>
                      )}
                    </td>
                    <td className="py-3 text-right pr-3 text-[#475569] price font-mono">
                      {formatCurrency(holding.investedValue)}
                    </td>
                    <td className="py-3 text-right pr-3 font-semibold text-[#f1f5f9] price font-mono">
                      {currVal !== null ? formatCurrency(currVal) : <span className="text-[#94a3b8]">—</span>}
                    </td>
                    <td className={`py-3 text-right pr-3 font-bold font-mono ${pnl === null ? 'text-[#94a3b8]' : isGain ? 'text-[#00d4a8]' : 'text-[#ff4757]'}`}>
                      {pnl !== null ? (
                        <>
                          <div>{isGain ? '+' : ''}{formatCurrency(pnl)}</div>
                          <div className="text-[10px] font-medium">{isGain ? '▲' : '▼'} {pnlPct.toFixed(2)}%</div>
                        </>
                      ) : (
                        <span>—</span>
                      )}
                    </td>
                    <td className="py-3 text-center pr-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => onSelectTicker(holding.ticker)}
                          className="px-2 py-1 rounded bg-[#1a2234] border border-[#1e2d45] hover:border-[#00d4a8]/30 text-[10px] font-bold text-[#f1f5f9] hover:text-[#00d4a8] transition-colors cursor-pointer"
                        >
                          TRADE
                        </button>
                        <button
                          onClick={() => onExitTrade(holding.ticker)}
                          disabled={exitingTicker === holding.ticker}
                          className={`px-2 py-1 rounded text-[10px] font-bold 
                          border transition-all flex items-center justify-center 
                          gap-1 cursor-pointer
                          ${exitingTicker === holding.ticker
                            ? 'border-[#1e2d45] text-[#475569] cursor-not-allowed'
                            : 'border-[#ff4757] text-[#ff4757] hover:bg-[#ff4757] hover:text-white'
                          }`}
                        >
                          {exitingTicker === holding.ticker ? (
                            <span className="w-3 h-3 border-2 border-[#475569] border-t-transparent rounded-full animate-spin" />
                          ) : (
                            '🚪 Exit'
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Dividend History Modal */}
      <DividendHistoryModal
        ticker={selectedDivTicker}
        isOpen={Boolean(selectedDivTicker)}
        onClose={() => setSelectedDivTicker(null)}
      />
    </div>
  )
}

