import React from 'react'

export default function ExitedTradesTable({ exitedTrades }) {
  const formatCurrency = (amount) => {
    if (amount === undefined || amount === null || isNaN(Number(amount))) {
      return '₹0.00'
    }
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
    <div className="p-4 sm:p-6 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl hover:border-[#00d4a8]/30 transition-all duration-300 w-full min-w-0 overflow-hidden">
      <h3 className="text-lg font-bold text-[#f1f5f9] mb-4 font-heading flex items-center gap-2">
        <span>🚪</span> Exited Positions
      </h3>

      {!Array.isArray(exitedTrades) || exitedTrades.length === 0 ? (
        <div className="text-center py-10 px-4 bg-[#1a2234]/40 rounded-xl border border-[#1e2d45] text-[#94a3b8] text-sm flex flex-col items-center justify-center gap-2">
          <span className="text-3xl">📤</span>
          <span className="font-semibold text-[#f1f5f9]">No exited trades yet</span>
          <span className="text-xs text-[#475569] max-w-sm">Positions you close entirely in one click will show their realized metrics here.</span>
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[300px]">
          <table className="w-full text-left border-collapse table-fixed min-w-[700px]">
            <thead>
              <tr className="border-b border-[#1e2d45] text-[10px] font-bold text-[#94a3b8] tracking-wider uppercase sticky top-0 bg-[#111827] backdrop-blur-sm font-heading">
                <th className="py-2.5 pb-2.5 text-left w-[25%] pl-3">Closed Time</th>
                <th className="py-2.5 pb-2.5 text-left w-[12%]">Ticker</th>
                <th className="py-2.5 pb-2.5 text-right w-[10%] pr-3">Quantity</th>
                <th className="py-2.5 pb-2.5 text-right w-[15%] pr-3">Avg Buy</th>
                <th className="py-2.5 pb-2.5 text-right w-[15%] pr-3">Exit Price</th>
                <th className="py-2.5 pb-2.5 text-right w-[23%] pr-3">Realized P&L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e2d45]/50 text-xs">
              {exitedTrades.map((trade) => {
                const isProfit = trade.profit_loss >= 0
                return (
                  <tr key={trade.id} className="hover:bg-[#1a2234]/40 transition-colors duration-200">
                    <td className="py-3 text-left pl-3 text-xs text-[#475569] font-medium font-mono truncate">
                      {formatTimestamp(trade.closed_at || trade.timestamp)}
                    </td>
                    <td className="py-3 text-left font-semibold text-[#f1f5f9] font-mono truncate">
                      {trade.ticker}
                    </td>
                    <td className="py-3 text-right pr-3 text-[#94a3b8] font-medium font-mono">
                      {trade.quantity}
                    </td>
                    <td className="py-3 text-right pr-3 text-[#94a3b8] font-medium font-mono">
                      {formatCurrency(trade.avg_buy_price)}
                    </td>
                    <td className="py-3 text-right pr-3 text-[#94a3b8] font-medium font-mono">
                      {formatCurrency(trade.exit_price)}
                    </td>
                    <td className="py-3 text-right pr-3 font-mono">
                      <span className={`font-bold ${isProfit ? 'text-[#00c896]' : 'text-[#ff4757]'}`}>
                        {isProfit ? '+' : ''}{formatCurrency(trade.profit_loss)}
                      </span>
                      <span className={`text-[10px] ml-1.5 ${isProfit ? 'text-[#00c896]' : 'text-[#ff4757]'}`}>
                        ({isProfit ? '+' : ''}{parseFloat(trade.profit_loss_percent || 0).toFixed(2)}%)
                      </span>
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
