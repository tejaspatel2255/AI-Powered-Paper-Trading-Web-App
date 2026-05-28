import React from 'react'

export default function HoldingsTable({ holdings, onSelectTicker }) {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  return (
    <div className="glass-panel p-6 rounded-2xl shadow-xl bg-gradient-to-br from-slate-900 to-slate-950">
      <h3 className="text-lg font-bold text-white mb-4">
        Active Holdings
      </h3>

      {!holdings || holdings.length === 0 ? (
        <div className="text-center py-10 px-4 bg-slate-900/40 rounded-xl border border-white/5 text-slate-400 text-sm flex flex-col items-center justify-center gap-2">
          <span className="text-3xl">💼</span>
          <span className="font-semibold text-slate-350">No holdings in portfolio</span>
          <span className="text-xs text-slate-500 max-w-sm">Search for a stock ticker above to buy your first shares!</span>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed min-w-[700px]">
            <thead>
              <tr className="border-b border-gray-700 text-xs font-semibold text-gray-400 tracking-wider">
                <th className="pb-4 text-left w-[16%] pl-2">Ticker</th>
                <th className="pb-4 text-right w-[10%] pr-2">Quantity</th>
                <th className="pb-4 text-right w-[14%] pr-2">Avg. Cost</th>
                <th className="pb-4 text-right w-[12%] pr-2">LTP</th>
                <th className="pb-4 text-right w-[14%] pr-2">Invested</th>
                <th className="pb-4 text-right w-[14%] pr-2">Current Value</th>
                <th className="pb-4 text-right w-[12%] pr-2">P&L (%)</th>
                <th className="pb-4 text-center w-[8%] pr-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm">
              {holdings.map((holding) => {
                const isGain = holding.pnl >= 0
                return (
                  <tr key={holding.id} className="hover:bg-gray-800/50 transition-colors duration-200">
                    <td className="py-4 text-left pl-2 font-semibold text-white truncate">
                      <button
                        onClick={() => onSelectTicker(holding.ticker)}
                        className="hover:underline text-sm font-semibold text-green-400 text-left cursor-pointer"
                      >
                        {holding.ticker}
                      </button>
                    </td>
                    <td className="py-4 text-right pr-2 font-medium text-slate-300">
                      {holding.quantity}
                    </td>
                    <td className="py-4 text-right pr-2 font-medium text-slate-300">
                      {formatCurrency(holding.avgBuyPrice)}
                    </td>
                    <td className="py-4 text-right pr-2 font-medium text-slate-300">
                      {formatCurrency(holding.currentPrice)}
                    </td>
                    <td className="py-4 text-right pr-2 text-slate-400">
                      {formatCurrency(holding.investedValue)}
                    </td>
                    <td className="py-4 text-right pr-2 font-semibold text-white">
                      {formatCurrency(holding.currentValue)}
                    </td>
                    <td className={`py-4 text-right pr-2 font-bold ${isGain ? 'text-emerald-400' : 'text-rose-400'}`}>
                      <div>{isGain ? '+' : ''}{formatCurrency(holding.pnl)}</div>
                      <div className="text-[10px] font-medium">{isGain ? '▲' : '▼'} {holding.pnlPercent.toFixed(2)}%</div>
                    </td>
                    <td className="py-4 text-center pr-2">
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
