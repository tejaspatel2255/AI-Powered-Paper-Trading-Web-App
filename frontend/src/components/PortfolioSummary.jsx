import React from 'react'
import { Wallet, Briefcase, BarChart3, TrendingUp, TrendingDown } from 'lucide-react'

export default function PortfolioSummary({ portfolio }) {
  if (!portfolio) return null

  const { cash, totalInvested, totalCurrentValue, portfolioValue, totalPnl, totalPnlPercent } = portfolio
  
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
      <div className="glass-panel p-6 rounded-2xl shadow-xl min-h-28 hover:scale-105 transition-transform duration-200 bg-gradient-to-br from-slate-900 to-slate-950">
        <div className="flex justify-between items-start text-slate-400 mb-3">
          <span className="text-xs text-gray-400 uppercase tracking-wide">Net Worth</span>
          <div className="text-2xl mb-2 text-indigo-400">
            <Briefcase size={24} />
          </div>
        </div>
        <div className="text-2xl font-bold text-white mt-1">
          {formatCurrency(portfolioValue)}
        </div>
        <div className="text-[10px] text-slate-500 mt-1 font-medium">
          Cash + Holdings value
        </div>
      </div>

      {/* Invested Value */}
      <div className="glass-panel p-6 rounded-2xl shadow-xl min-h-28 hover:scale-105 transition-transform duration-200 bg-gradient-to-br from-slate-900 to-slate-950">
        <div className="flex justify-between items-start text-slate-400 mb-3">
          <span className="text-xs text-gray-400 uppercase tracking-wide">Invested</span>
          <div className="text-2xl mb-2 text-amber-400">
            <BarChart3 size={24} />
          </div>
        </div>
        <div className="text-2xl font-bold text-white mt-1">
          {formatCurrency(totalInvested)}
        </div>
        <div className="text-[10px] text-slate-500 mt-1 font-medium">
          Current holdings at cost: {formatCurrency(totalCurrentValue)}
        </div>
      </div>

      {/* Available Cash */}
      <div className="glass-panel p-6 rounded-2xl shadow-xl min-h-28 hover:scale-105 transition-transform duration-200 bg-gradient-to-br from-slate-900 to-slate-950">
        <div className="flex justify-between items-start text-slate-400 mb-3">
          <span className="text-xs text-gray-400 uppercase tracking-wide">Virtual Cash</span>
          <div className="text-2xl mb-2 text-emerald-400">
            <Wallet size={24} />
          </div>
        </div>
        <div className="text-2xl font-bold text-white mt-1">
          {formatCurrency(cash)}
        </div>
        <div className="text-[10px] text-slate-500 mt-1 font-medium">
          Available trading limit
        </div>
      </div>

      {/* Total P&L */}
      <div className={`glass-panel p-6 rounded-2xl shadow-xl min-h-28 hover:scale-105 transition-transform duration-200 bg-gradient-to-br from-slate-900 to-slate-950 ${isProfit ? 'glow-green/5' : 'glow-red/5'}`}>
        <div className="flex justify-between items-start text-slate-400 mb-3">
          <span className="text-xs text-gray-400 uppercase tracking-wide">Total Returns</span>
          <div className={`text-2xl mb-2 ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
            {isProfit ? <TrendingUp size={24} /> : <TrendingDown size={24} />}
          </div>
        </div>
        <div className={`text-2xl font-bold mt-1 ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
          {formatPnl(displayPnl)}
        </div>
        <div className={`text-xs font-semibold mt-1 flex items-center gap-1 ${isProfit ? 'text-emerald-400/90' : 'text-rose-400/90'}`}>
          <span>{isProfit ? '▲' : '▼'} {Math.abs(totalPnlPercent).toFixed(2)}%</span>
          <span className="text-[10px] text-slate-500 font-normal">(vs initial ₹10L)</span>
        </div>
      </div>

    </div>
  )
}
