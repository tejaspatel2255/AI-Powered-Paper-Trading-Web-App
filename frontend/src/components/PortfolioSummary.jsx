import React from 'react'
import { Wallet, Briefcase, BarChart3, TrendingUp, TrendingDown } from 'lucide-react'

export default function PortfolioSummary({ portfolio }) {
  if (!portfolio) return null

  const { cash, totalInvested, totalCurrentValue, portfolioValue, totalPnl, totalPnlPercent } = portfolio
  const isProfit = totalPnl >= 0

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(amount)
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      
      {/* Portfolio Value */}
      <div className="glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950">
        <div className="flex justify-between items-start text-slate-400 mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider">Net Worth</span>
          <div className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400">
            <Briefcase size={16} />
          </div>
        </div>
        <div className="text-2xl font-bold font-heading text-white tracking-tight">
          {formatCurrency(portfolioValue)}
        </div>
        <div className="text-[10px] text-slate-500 mt-1 font-medium">
          Cash + Holdings value
        </div>
      </div>

      {/* Invested Value */}
      <div className="glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950">
        <div className="flex justify-between items-start text-slate-400 mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider">Invested</span>
          <div className="p-1.5 bg-amber-500/10 rounded-lg text-amber-400">
            <BarChart3 size={16} />
          </div>
        </div>
        <div className="text-2xl font-bold font-heading text-white tracking-tight">
          {formatCurrency(totalInvested)}
        </div>
        <div className="text-[10px] text-slate-500 mt-1 font-medium">
          Current holdings at cost: {formatCurrency(totalCurrentValue)}
        </div>
      </div>

      {/* Available Cash */}
      <div className="glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950">
        <div className="flex justify-between items-start text-slate-400 mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider">Virtual Cash</span>
          <div className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-400">
            <Wallet size={16} />
          </div>
        </div>
        <div className="text-2xl font-bold font-heading text-white tracking-tight">
          {formatCurrency(cash)}
        </div>
        <div className="text-[10px] text-slate-500 mt-1 font-medium">
          Available trading limit
        </div>
      </div>

      {/* Total P&L */}
      <div className={`glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950 ${isProfit ? 'glow-green/5' : 'glow-red/5'}`}>
        <div className="flex justify-between items-start text-slate-400 mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider">Total Returns</span>
          <div className={`p-1.5 rounded-lg ${isProfit ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
            {isProfit ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
          </div>
        </div>
        <div className={`text-2xl font-bold font-heading tracking-tight ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
          {isProfit ? '+' : ''}{formatCurrency(totalPnl)}
        </div>
        <div className={`text-xs font-semibold mt-1 flex items-center gap-1 ${isProfit ? 'text-emerald-400/90' : 'text-rose-400/90'}`}>
          <span>{isProfit ? '▲' : '▼'} {totalPnlPercent.toFixed(2)}%</span>
          <span className="text-[10px] text-slate-500 font-normal">(vs initial ₹10L)</span>
        </div>
      </div>

    </div>
  )
}
