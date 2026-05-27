import React, { useState, useEffect } from 'react'
import { Trophy, Award, Loader2, RefreshCw } from 'lucide-react'

export default function Leaderboard() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchLeaderboard = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/leaderboard`)
      if (!response.ok) throw new Error('Failed to load leaderboard data')
      const result = await response.json()
      setData(result)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLeaderboard()
  }, [])

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
  }

  const getRankBadge = (rank) => {
    if (rank === 1) return <span className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20">1</span>
    if (rank === 2) return <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-300 text-slate-950 font-bold text-xs shadow-lg shadow-slate-400/20">2</span>
    if (rank === 3) return <span className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-600 text-white font-bold text-xs shadow-lg shadow-amber-700/20">3</span>
    return <span className="text-slate-400 font-semibold">{rank}</span>
  }

  return (
    <div className="max-w-4xl mx-auto px-4 pb-12 space-y-6">
      
      {/* Title Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-400/10 rounded-xl text-amber-400">
            <Trophy size={24} className="stroke-[2]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold font-heading text-white tracking-tight m-0">
              Global Leaderboard
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Top performing traders ranked by percentage return on virtual assets
            </p>
          </div>
        </div>

        <button
          onClick={fetchLeaderboard}
          disabled={loading}
          className="p-2 bg-slate-900 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white border border-white/5 transition-all cursor-pointer flex items-center justify-center"
          title="Refresh rankings"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin text-emerald-400' : ''} />
        </button>
      </div>

      {/* Main Leaderboard Table */}
      {loading ? (
        <div className="h-[300px] flex flex-col items-center justify-center gap-3 glass-panel">
          <Loader2 className="animate-spin text-emerald-400" size={32} />
          <span className="text-sm text-slate-400 font-medium">Computing returns and ranking traders...</span>
        </div>
      ) : error ? (
        <div className="p-8 text-center glass-panel border-rose-500/10 text-rose-400 text-sm font-semibold">
          ⚠️ {error}
        </div>
      ) : data.length === 0 ? (
        <div className="text-center py-12 glass-panel text-slate-500 text-xs">
          No registered traders found.
        </div>
      ) : (
        <div className="glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  <th className="pb-3 text-center w-12">Rank</th>
                  <th className="pb-3 pl-4">Trader</th>
                  <th className="pb-3 text-right">Net Worth</th>
                  <th className="pb-3 text-right">Cash</th>
                  <th className="pb-3 text-right">Holdings</th>
                  <th className="pb-3 text-right pr-4">Total Return %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {data.map((user) => {
                  const isProfit = user.totalReturnPercent >= 0
                  return (
                    <tr key={user.rank} className="hover:bg-white/2.5 transition-colors">
                      <td className="py-4 text-center font-bold">
                        <div className="flex justify-center">{getRankBadge(user.rank)}</div>
                      </td>
                      <td className="py-4 pl-4 font-bold text-white flex items-center gap-2">
                        {user.rank <= 3 && <Award size={14} className="text-amber-400 shrink-0" />}
                        <span>{user.username}</span>
                      </td>
                      <td className="py-4 text-right font-semibold text-white">
                        {formatCurrency(user.portfolioValue)}
                      </td>
                      <td className="py-4 text-right text-slate-400">
                        {formatCurrency(user.cash)}
                      </td>
                      <td className="py-4 text-right text-slate-400">
                        {formatCurrency(user.holdingsValue)}
                      </td>
                      <td className={`py-4 text-right pr-4 font-bold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isProfit ? '▲ +' : '▼ '}{user.totalReturnPercent.toFixed(2)}%
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  )
}
