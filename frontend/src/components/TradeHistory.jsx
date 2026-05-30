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
    <div className="p-6 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl hover:border-[#00d4a8]/30 transition-all duration-300">
      <h3 className="text-lg font-bold text-[#f1f5f9] mb-4 font-heading">
        Transaction Logs
      </h3>

      {!trades || trades.length === 0 ? (
        <div className="text-center py-10 px-4 bg-[#1a2234]/40 rounded-xl border border-[#1e2d45] text-[#94a3b8] text-sm flex flex-col items-center justify-center gap-2">
          <span className="text-3xl">📜</span>
          <span className="font-semibold text-[#f1f5f9]">No transactions recorded</span>
          <span className="text-xs text-[#475569] max-w-sm">Your completed buy and sell orders will appear here.</span>
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[300px]">
          <table className="w-full text-left border-collapse table-fixed min-w-[600px]">
            <thead>
              <tr className="border-b border-[#1e2d45] text-[10px] font-bold text-[#94a3b8] tracking-wider uppercase sticky top-0 bg-[#111827] backdrop-blur-sm font-heading">
                <th className="py-2.5 pb-2.5 text-left w-[28%] pl-3">Time</th>
                <th className="py-2.5 pb-2.5 text-left w-[15%]">Ticker</th>
                <th className="py-2.5 pb-2.5 text-left w-[13%]">Action</th>
                <th className="py-2.5 pb-2.5 text-right w-[12%] pr-3">Quantity</th>
                <th className="py-2.5 pb-2.5 text-right w-[15%] pr-3">Price</th>
                <th className="py-2.5 pb-2.5 text-right w-[17%] pr-3">Total Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e2d45]/50 text-xs">
              {trades.map((trade) => {
                const isBuy = trade.trade_type === 'BUY'
                return (
                  <tr key={trade.id} className="hover:bg-[#1a2234]/40 transition-colors duration-200">
                    <td className="py-3 text-left pl-3 text-xs text-[#475569] font-medium font-mono truncate">
                      {formatTimestamp(trade.timestamp)}
                    </td>
                    <td className="py-3 text-left font-semibold text-[#f1f5f9] font-mono truncate">
                      {trade.ticker}
                    </td>
                    <td className="py-3 text-left">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold tracking-wider font-mono border ${
                        isBuy 
                          ? 'bg-[#00d4a8]/10 text-[#00d4a8] border-[#00d4a8]/20' 
                          : 'bg-[#ff4757]/10 text-[#ff4757] border-[#ff4757]/20'
                      }`}>
                        {trade.trade_type}
                      </span>
                    </td>
                    <td className="py-3 text-right pr-3 text-[#94a3b8] font-medium font-mono">
                      {trade.quantity}
                    </td>
                    <td className="py-3 text-right pr-3 text-[#94a3b8] font-medium price font-mono">
                      {formatCurrency(trade.price)}
                    </td>
                    <td className="py-3 text-right pr-3 text-[#f1f5f9] font-semibold price font-mono">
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
