import React from 'react'

export default function TradeHistory({ trades }) {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  const formatTimestamp = (isoStr) => {
    try {
      const date = new Date(isoStr)
      return date.toLocaleDateString('en-IN', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    } catch (e) {
      return isoStr
    }
  }

  return (
    <div className="glass-panel p-6 rounded-2xl shadow-xl bg-gradient-to-br from-slate-900 to-slate-950">
      <h3 className="text-lg font-bold text-white mb-4">
        Transaction Logs
      </h3>

      {!trades || trades.length === 0 ? (
        <div className="text-center py-10 px-4 bg-slate-900/40 rounded-xl border border-white/5 text-slate-400 text-sm flex flex-col items-center justify-center gap-2">
          <span className="text-3xl">📜</span>
          <span className="font-semibold text-slate-350">No transactions recorded</span>
          <span className="text-xs text-slate-500 max-w-sm">Your completed buy and sell orders will appear here.</span>
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[300px]">
          <table className="w-full text-left border-collapse table-fixed min-w-[600px]">
            <thead>
              <tr className="border-b border-gray-700 text-xs font-semibold text-gray-400 tracking-wider sticky top-0 bg-slate-950 py-2">
                <th className="pb-4 text-left w-[28%] pl-2">Time</th>
                <th className="pb-4 text-left w-[15%]">Ticker</th>
                <th className="pb-4 text-left w-[13%]">Action</th>
                <th className="pb-4 text-right w-[12%] pr-2">Quantity</th>
                <th className="pb-4 text-right w-[15%] pr-2">Price</th>
                <th className="pb-4 text-right w-[17%] pr-2">Total Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm">
              {trades.map((trade) => {
                const isBuy = trade.trade_type === 'BUY'
                return (
                  <tr key={trade.id} className="hover:bg-gray-800/50 transition-colors duration-200">
                    <td className="py-4 text-left pl-2 text-sm text-gray-400 font-medium truncate">
                      {formatTimestamp(trade.timestamp)}
                    </td>
                    <td className="py-4 text-left font-semibold text-white truncate">
                      {trade.ticker}
                    </td>
                    <td className="py-4 text-left">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        isBuy 
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' 
                          : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                      }`}>
                        {trade.trade_type}
                      </span>
                    </td>
                    <td className="py-4 text-right pr-2 text-slate-300 font-medium">
                      {trade.quantity}
                    </td>
                    <td className="py-4 text-right pr-2 text-slate-300 font-medium">
                      {formatCurrency(trade.price)}
                    </td>
                    <td className="py-4 text-right pr-2 text-white font-semibold">
                      {formatCurrency(trade.price * trade.quantity)}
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
