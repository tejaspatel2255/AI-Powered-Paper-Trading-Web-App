import React from 'react'
import { Wallet, Briefcase, BarChart3, TrendingUp, TrendingDown } from 'lucide-react'

export default function PortfolioSummary({ portfolio }) {
  if (!portfolio) return null

  const { cash, totalInvested, totalCurrentValue, portfolioValue, totalPnl, totalPnlPercent, partial, has_stale } = portfolio
  
  // Normalize negative zero or tiny floating point errors to positive zero
  const displayPnl = Math.abs(totalPnl) < 0.01 ? 0 : totalPnl
  const isProfit = displayPnl >= 0

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(Math.abs(amount) < 0.01 ? 0 : amount)
  }

  const formatPnl = (val) => {
    const formatted = formatCurrency(Math.abs(val))
    if (val > 0) return `+${formatted}`
    if (val < 0) return `-${formatted}`
    return formatted
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
      
      {/* Portfolio Value */}
      <div className="p-6 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl min-h-28 hover:border-[#00d4a8]/30 hover:shadow-[#00d4a8]/5 transition-all duration-300">
        <div className="flex justify-between items-start text-[#94a3b8] mb-3">
          <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider font-heading">Net Worth</span>
          <div className="text-2xl mb-2 text-[#3b82f6]">
            <Briefcase size={24} />
          </div>
        </div>
        <div className="text-2xl font-extrabold text-[#f1f5f9] mt-1 font-mono">
          {formatCurrency(portfolioValue)}
        </div>
        <div className="text-[10px] text-[#475569] mt-1 font-semibold flex items-center gap-1.5 flex-wrap">
          <span>Cash + Holdings value</span>
          {partial && (
            <span className="px-1.5 py-0.5 rounded bg-[#ffa502]/15 text-[#ffa502] border border-[#ffa502]/30">
              Partial
            </span>
          )}
          {has_stale && (
            <span className="px-1.5 py-0.5 rounded bg-[#ffa502]/15 text-[#ffa502] border border-[#ffa502]/30">
              Stale
            </span>
          )}
        </div>
      </div>

      {/* Invested Value */}
      <div className="p-6 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl min-h-28 hover:border-[#00d4a8]/30 hover:shadow-[#00d4a8]/5 transition-all duration-300">
        <div className="flex justify-between items-start text-[#94a3b8] mb-3">
          <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider font-heading">Invested</span>
          <div className="text-2xl mb-2 text-[#ffa502]">
            <BarChart3 size={24} />
          </div>
        </div>
        <div className="text-2xl font-extrabold text-[#f1f5f9] mt-1 font-mono">
          {formatCurrency(totalInvested)}
        </div>
        <div className="text-[10px] text-[#475569] mt-1 font-semibold">
          Current valuation: <span className="font-mono">{formatCurrency(totalCurrentValue)}</span>
        </div>
      </div>

      {/* Available Cash */}
      <div className="p-6 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl min-h-28 hover:border-[#00d4a8]/30 hover:shadow-[#00d4a8]/5 transition-all duration-300">
        <div className="flex justify-between items-start text-[#94a3b8] mb-3">
          <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider font-heading">Virtual Cash</span>
          <div className="text-2xl mb-2 text-[#00d4a8]">
            <Wallet size={24} />
          </div>
        </div>
        <div className="text-2xl font-extrabold text-[#f1f5f9] mt-1 font-mono">
          {formatCurrency(cash)}
        </div>
        <div className="text-[10px] text-[#475569] mt-1 font-semibold">
          Available trading limit
        </div>
      </div>

      {/* Total P&L */}
      <div className={`p-6 bg-[#111827] border rounded-2xl shadow-xl min-h-28 transition-all duration-300 ${
        isProfit 
          ? 'border-[#00d4a8]/25 hover:border-[#00d4a8]/60 shadow-[#00d4a8]/5' 
          : 'border-[#ff4757]/25 hover:border-[#ff4757]/60 shadow-[#ff4757]/5'
      }`}>
        <div className="flex justify-between items-start text-[#94a3b8] mb-3">
          <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider font-heading">Total Returns</span>
          <div className={`text-2xl mb-2 ${isProfit ? 'text-[#00d4a8]' : 'text-[#ff4757]'}`}>
            {isProfit ? <TrendingUp size={24} /> : <TrendingDown size={24} />}
          </div>
        </div>
        <div className={`text-2xl font-extrabold mt-1 font-mono ${isProfit ? 'text-[#00d4a8]' : 'text-[#ff4757]'}`}>
          {formatPnl(displayPnl)}
        </div>
        <div className={`text-xs font-semibold mt-1 flex items-center gap-1 font-mono ${isProfit ? 'text-[#00d4a8]' : 'text-[#ff4757]'}`}>
          <span>{isProfit ? '▲' : '▼'} {Math.abs(totalPnlPercent).toFixed(2)}%</span>
          <span className="text-[10px] text-[#475569] font-normal">(vs initial ₹10L)</span>
        </div>
      </div>

    </div>
  )
}
