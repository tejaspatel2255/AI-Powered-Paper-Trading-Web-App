import React from 'react'

export default function HoldingsTable({ holdings, onSelectTicker }) {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  return (
    <div className="glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4">
        Active Holdings
      </h3>

      {!holdings || holdings.length === 0 ? (
        <div className="text-center py-8 text-slate-500 text-xs">
          No holdings in portfolio. Search for a stock above to buy your first shares!
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/5 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                <th className="pb-3">Ticker</th>
                <th className="pb-3 text-right">Quantity</th>
                <th className="pb-3 text-right">Avg. Cost</th>
                <th className="pb-3 text-right">LTP</th>
                <th className="pb-3 text-right">Invested</th>
                <th className="pb-3 text-right">Current Value</th>
                <th className="pb-3 text-right">P&L (%)</th>
                <th className="pb-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {holdings.map((holding) => {
                const isGain = holding.pnl >= 0
                return (
                  <tr key={holding.id} className="hover:bg-white/2.5 transition-colors">
                    <td className="py-3 font-semibold text-white">
                      <button
                        onClick={() => onSelectTicker(holding.ticker)}
                        className="hover:underline text-emerald-400 text-left font-bold cursor-pointer"
                      >
                        {holding.ticker}
                      </button>
                    </td>
                    <td className="py-3 text-right font-medium text-slate-300">
                      {holding.quantity}
                    </td>
                    <td className="py-3 text-right font-medium text-slate-300">
                      {formatCurrency(holding.avgBuyPrice)}
                    </td>
                    <td className="py-3 text-right font-medium text-slate-300">
                      {formatCurrency(holding.currentPrice)}
                    </td>
                    <td className="py-3 text-right text-slate-400">
                      {formatCurrency(holding.investedValue)}
                    </td>
                    <td className="py-3 text-right font-semibold text-white">
                      {formatCurrency(holding.currentValue)}
                    </td>
                    <td className={`py-3 text-right font-bold ${isGain ? 'text-emerald-400' : 'text-rose-400'}`}>
                      <div>{isGain ? '+' : ''}{formatCurrency(holding.pnl)}</div>
                      <div className="text-[10px] font-medium">{isGain ? '▲' : '▼'} {holding.pnlPercent.toFixed(2)}%</div>
                    </td>
                    <td className="py-3 text-center">
                      <button
                        onClick={() => onSelectTicker(holding.ticker)}
                        className="px-2.5 py-1 rounded bg-slate-900 border border-white/5 hover:border-emerald-500/30 text-[10px] font-bold text-slate-300 hover:text-emerald-400 transition-all cursor-pointer"
                      >
                        TRADE
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
