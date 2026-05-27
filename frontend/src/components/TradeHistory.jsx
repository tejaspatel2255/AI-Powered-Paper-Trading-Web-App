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
    <div className="glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4">
        Transaction Logs
      </h3>

      {!trades || trades.length === 0 ? (
        <div className="text-center py-8 text-slate-500 text-xs">
          No trades executed yet. Completed orders will appear here.
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[300px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/5 text-[10px] uppercase font-bold text-slate-500 tracking-wider sticky top-0 bg-slate-950 py-2">
                <th className="pb-3">Time</th>
                <th className="pb-3">Ticker</th>
                <th className="pb-3">Action</th>
                <th className="pb-3 text-right">Quantity</th>
                <th className="pb-3 text-right">Price</th>
                <th className="pb-3 text-right">Total Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {trades.map((trade) => {
                const isBuy = trade.trade_type === 'BUY'
                return (
                  <tr key={trade.id} className="hover:bg-white/2.5 transition-colors">
                    <td className="py-3 text-slate-400 font-medium">
                      {formatTimestamp(trade.timestamp)}
                    </td>
                    <td className="py-3 font-semibold text-white">
                      {trade.ticker}
                    </td>
                    <td className="py-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isBuy 
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25' 
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/25'
                      }`}>
                        {trade.trade_type}
                      </span>
                    </td>
                    <td className="py-3 text-right text-slate-300 font-medium">
                      {trade.quantity}
                    </td>
                    <td className="py-3 text-right text-slate-300 font-medium">
                      {formatCurrency(trade.price)}
                    </td>
                    <td className="py-3 text-right text-white font-semibold">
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
