import React, { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { Loader2, Users, RefreshCw, Award, ArrowUpRight, ArrowDownRight, ClipboardList } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function CopyTradingPage() {
  const [following, setFollowing] = useState([])
  const [copiedTrades, setCopiedTrades] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  const fetchCopyTradingData = async () => {
    setLoading(true)
    setError(null)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) throw new Error("No session found. Please log in.")

      // Fetch leaders being followed
      const followRes = await fetch("http://localhost:8000/api/copy-trading/following", {
        headers: { Authorization: "Bearer " + token }
      })
      if (!followRes.ok) throw new Error("Failed to load followed traders")
      const followData = await followRes.ok ? await followRes.json() : []
      setFollowing(followData)

      // Fetch copy trade logs from notifications
      const notifRes = await fetch("http://localhost:8000/api/notifications", {
        headers: { Authorization: "Bearer " + token }
      })
      if (notifRes.ok) {
        const notifData = await notifRes.json()
        // Filter for copy trade notifications: type info and title starts with 🔄 Copy Trade
        const filtered = notifData
          .filter(n => n.type === 'info' && n.title && n.title.startsWith("🔄 Copy Trade"))
          .slice(0, 10)
        setCopiedTrades(filtered)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleUnfollow = async (leaderId, name) => {
    const confirmStop = window.confirm(`Are you sure you want to stop copying trades from ${name}?`)
    if (!confirmStop) return

    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return

      const res = await fetch(`http://localhost:8000/api/copy-trading/unfollow/${leaderId}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token }
      })

      if (res.ok) {
        setFollowing(prev => prev.filter(item => item.leader_id !== leaderId))
        // Refresh counts or status
        fetchCopyTradingData()
      } else {
        alert("Failed to unfollow")
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    fetchCopyTradingData()
  }, [])

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A'
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  return (
    <div className="max-w-6xl mx-auto px-4 pb-12 space-y-8 text-white">
      {/* Title Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
            <Users size={24} className="stroke-[2]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold font-heading text-white tracking-tight m-0">
              👥 Copy Trading
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Automatically mirror trades from top performing traders in real-time
            </p>
          </div>
        </div>

        <button
          onClick={fetchCopyTradingData}
          disabled={loading}
          className="p-2 bg-slate-900 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white border border-white/5 transition-all cursor-pointer flex items-center justify-center"
          title="Refresh statistics"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin text-emerald-400' : ''} />
        </button>
      </div>

      {/* How it Works Banner */}
      <div className="glass-panel p-6 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 rounded-2xl">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
          How It Works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex gap-4 items-start">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-800 text-emerald-400 font-bold border border-white/5 shrink-0 text-sm">
              1
            </div>
            <div>
              <h3 className="font-semibold text-sm mb-1">Find a Top Trader</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Check the Leaderboard to discover high-performing traders with top return percentages.
              </p>
            </div>
          </div>
          <div className="flex gap-4 items-start">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-800 text-emerald-400 font-bold border border-white/5 shrink-0 text-sm">
              2
            </div>
            <div>
              <h3 className="font-semibold text-sm mb-1">Click "Copy Trades"</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Choose to mirror their portfolio decisions by following their profile with a single click.
              </p>
            </div>
          </div>
          <div className="flex gap-4 items-start">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-800 text-emerald-400 font-bold border border-white/5 shrink-0 text-sm">
              3
            </div>
            <div>
              <h3 className="font-semibold text-sm mb-1">Auto-Execute Trades</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Their buy & sell orders are copied automatically into your portfolio scaled to your budget.
              </p>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="h-[300px] flex flex-col items-center justify-center gap-3 glass-panel">
          <Loader2 className="animate-spin text-emerald-400" size={32} />
          <span className="text-sm text-slate-400 font-medium">Loading copy trading dashboard...</span>
        </div>
      ) : error ? (
        <div className="p-8 text-center glass-panel border-rose-500/10 text-rose-400 text-sm font-semibold">
          ⚠️ {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Following List Section */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-base font-bold font-heading text-white flex items-center gap-2">
              <Award size={18} className="text-emerald-400" /> Traders You're Copying ({following.length})
            </h2>

            {following.length === 0 ? (
              <div className="glass-panel p-8 text-center bg-slate-900/60 flex flex-col items-center justify-center gap-4">
                <p className="text-xs text-slate-400">
                  You're not copying anyone yet. Visit the Leaderboard to find top traders.
                </p>
                <button
                  onClick={() => navigate('/leaderboard')}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs transition-all cursor-pointer"
                >
                  Explore Leaderboard
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {following.map((leader) => {
                  const isProfit = leader.return_percent >= 0
                  return (
                    <div 
                      key={leader.leader_id}
                      className="glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 rounded-xl flex flex-col justify-between h-48"
                    >
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <span className="font-bold text-white text-sm block">
                              {leader.full_name}
                            </span>
                            <span className="text-[10px] text-gray-500">
                              Following since {formatDate(leader.followed_since)}
                            </span>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            isProfit ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}>
                            {isProfit ? '+' : ''}{leader.return_percent.toFixed(2)}%
                          </span>
                        </div>

                        <div className="mt-4 flex justify-between items-center text-xs">
                          <span className="text-gray-400">Net Worth:</span>
                          <span className="font-semibold text-white">{formatCurrency(leader.total_value)}</span>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-white/5 flex gap-2">
                        <button
                          onClick={() => handleUnfollow(leader.leader_id, leader.full_name)}
                          className="flex-1 py-1.5 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white font-bold rounded-lg text-xs border border-rose-500/20 hover:border-transparent transition-all cursor-pointer text-center"
                        >
                          Stop Copying
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Recent Copy Trades Section */}
          <div className="lg:col-span-1 space-y-4">
            <h2 className="text-base font-bold font-heading text-white flex items-center gap-2">
              <ClipboardList size={18} className="text-emerald-400" /> Recent Copy Trades
            </h2>

            <div className="glass-panel p-5 bg-gradient-to-b from-slate-900 to-slate-950 border border-white/5 rounded-xl min-h-[300px]">
              {copiedTrades.length === 0 ? (
                <div className="h-[200px] flex items-center justify-center text-center text-slate-500 text-xs">
                  No copy trades executed yet.
                </div>
              ) : (
                <div className="divide-y divide-white/5 space-y-3.5">
                  {copiedTrades.map((trade) => {
                    const isBuy = trade.title.includes("BUY")
                    const ticker = trade.title.split(" ").pop()
                    
                    return (
                      <div key={trade.id} className="pt-3.5 first:pt-0 flex items-start gap-3">
                        <div className={`p-1.5 rounded-lg shrink-0 ${
                          isBuy ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10' : 'bg-rose-500/10 text-rose-400 border border-rose-500/10'
                        } border`}>
                          {isBuy ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-baseline gap-1">
                            <span className="font-bold text-xs text-white uppercase tracking-wide">
                              {ticker}
                            </span>
                            <span className="text-[9px] text-gray-500 font-mono">
                              {formatDate(trade.created_at)}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-300 leading-normal mt-0.5">
                            {trade.message}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
