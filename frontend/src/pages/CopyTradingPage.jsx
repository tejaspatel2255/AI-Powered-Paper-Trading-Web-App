import React, { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { Loader2, Users, RefreshCw, Award, ArrowUpRight, ArrowDownRight, ClipboardList } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { API_BASE_URL } from '../config'
import { fetchWithTimeout } from '../utils/api'
import { useFeedback } from '../context/FeedbackContext'
import { PAGE_CONTAINER_CLASS } from '../components/ui/Primitives'

export default function CopyTradingPage() {
  const { showToast, confirmAction } = useFeedback()
  const [following, setFollowing] = useState([])
  const [copiedTrades, setCopiedTrades] = useState([])
  const [allowsCopy, setAllowsCopy] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)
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
      const followRes = await fetchWithTimeout(`${API_BASE_URL}/api/copy-trading/following`, {
        headers: { Authorization: "Bearer " + token }
      })
      if (!followRes.ok) throw new Error("Failed to load followed traders")
      const followData = followRes.ok ? await followRes.json() : []
      setFollowing(followData)

      // Fetch current user's copy-trading opt-in setting
      try {
        const settingsRes = await fetchWithTimeout(`${API_BASE_URL}/api/copy-trading/settings`, {
          headers: { Authorization: "Bearer " + token }
        })
        if (settingsRes.ok) {
          const settingsData = await settingsRes.json()
          setAllowsCopy(Boolean(settingsData?.leader_allows_copy))
        }
      } catch (_) {
        // ignore settings fetch error
      }

      // Fetch copy trade logs from notifications
      const notifRes = await fetchWithTimeout(`${API_BASE_URL}/api/notifications`, {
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

  const handleToggleAllowsCopy = async () => {
    setSavingSettings(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return
      const nextVal = !allowsCopy
      const res = await fetchWithTimeout(`${API_BASE_URL}/api/copy-trading/settings`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ leader_allows_copy: nextVal }),
      })
      if (res.ok) {
        setAllowsCopy(nextVal)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setSavingSettings(false)
    }
  }

  const handleUnfollow = async (leaderId, name) => {
    const confirmStop = await confirmAction({
      title: 'Stop Copy Trading',
      message: `Are you sure you want to stop copying trades from ${name}?`,
      confirmText: 'Unfollow',
      danger: true,
    })
    if (!confirmStop) return

    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return

      const res = await fetchWithTimeout(`${API_BASE_URL}/api/copy-trading/unfollow/${leaderId}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token }
      })

      if (res.ok) {
        setFollowing(prev => prev.filter(item => item.leader_id !== leaderId))
        showToast(`Stopped copying ${name}`, 'info')
        // Refresh counts or status
        fetchCopyTradingData()
      } else {
        showToast("Failed to unfollow", 'error')
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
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
    <div className={`${PAGE_CONTAINER_CLASS} pt-6 pb-16 space-y-8 text-white`}>
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#00d4a8]/10 rounded-xl text-[#00d4a8] border border-[#00d4a8]/20">
            <Users size={24} className="stroke-[2]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold font-heading text-[#f1f5f9] tracking-tight m-0">
              👥 Copy Trading
            </h1>
            <p className="text-xs text-[#94a3b8] mt-1">
              Automatically mirror trades from top performing traders in real-time
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleToggleAllowsCopy}
            disabled={savingSettings}
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              allowsCopy
                ? 'bg-[#00d4a8]/15 border-[#00d4a8] text-[#00d4a8]'
                : 'bg-[#1a2234] border-[#1e2d45] text-[#94a3b8] hover:text-[#f1f5f9]'
            }`}
          >
            {allowsCopy ? '✓ Copy-Trading Opted In' : 'Allow Others to Copy Me'}
          </button>

          <button
            onClick={fetchCopyTradingData}
            disabled={loading}
            className="p-2 bg-[#1a2234] hover:bg-[#1e2d45] rounded-lg text-[#94a3b8] hover:text-[#f1f5f9] border border-[#1e2d45] transition-colors cursor-pointer flex items-center justify-center"
            title="Refresh statistics"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin text-[#00d4a8]' : ''} />
          </button>
        </div>
      </div>

      {/* How it Works Banner */}
      <div className="p-6 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl hover:border-[#00d4a8]/30 transition-all duration-300">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#94a3b8] mb-4">
          How It Works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex gap-4 items-start">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[#1a2234] text-[#00d4a8] font-bold border border-[#1e2d45] shrink-0 text-sm font-mono">
              1
            </div>
            <div>
              <h3 className="font-semibold text-sm mb-1">Find a Top Trader</h3>
              <p className="text-xs text-[#94a3b8] leading-relaxed">
                Check the Leaderboard to discover high-performing traders with top return percentages.
              </p>
            </div>
          </div>
          <div className="flex gap-4 items-start">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[#1a2234] text-[#00d4a8] font-bold border border-[#1e2d45] shrink-0 text-sm font-mono">
              2
            </div>
            <div>
              <h3 className="font-semibold text-sm mb-1">Click "Copy Trades"</h3>
              <p className="text-xs text-[#94a3b8] leading-relaxed">
                Choose to mirror their portfolio decisions by following their profile with a single click.
              </p>
            </div>
          </div>
          <div className="flex gap-4 items-start">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[#1a2234] text-[#00d4a8] font-bold border border-[#1e2d45] shrink-0 text-sm font-mono">
              3
            </div>
            <div>
              <h3 className="font-semibold text-sm mb-1">Auto-Execute Trades</h3>
              <p className="text-xs text-[#94a3b8] leading-relaxed">
                Their buy & sell orders are copied automatically into your portfolio scaled to your budget.
              </p>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="h-[300px] flex flex-col items-center justify-center gap-3 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl">
          <Loader2 className="animate-spin text-[#00d4a8]" size={32} />
          <span className="text-sm text-[#94a3b8] font-medium">Loading copy trading dashboard...</span>
        </div>
      ) : error ? (
        <div className="p-8 text-center bg-[#111827] border border-[#ff4757]/20 text-[#ff4757] text-sm font-semibold rounded-2xl shadow-xl">
          ⚠️ {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Following List Section */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-base font-bold font-heading text-[#f1f5f9] flex items-center gap-2">
              <Award size={18} className="text-[#ffa502]" /> Traders You're Copying ({following.length})
            </h2>

            {following.length === 0 ? (
              <div className="p-8 text-center bg-[#111827] border border-[#1e2d45] rounded-2xl flex flex-col items-center justify-center gap-4 shadow-xl">
                <p className="text-xs text-[#94a3b8]">
                  You're not copying anyone yet. Visit the Leaderboard to find top traders.
                </p>
                <button
                  onClick={() => navigate('/leaderboard')}
                  className="px-4 py-2 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold rounded-lg text-xs transition-colors cursor-pointer"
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
                      className="p-5 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl flex flex-col justify-between h-48 hover:border-[#00d4a8]/30 transition-all duration-300"
                    >
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <span className="font-bold text-[#f1f5f9] text-sm block">
                              {leader.full_name}
                            </span>
                            <span className="text-[10px] text-[#475569] font-mono">
                              Following since {formatDate(leader.followed_since)}
                            </span>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider font-mono ${
                            isProfit ? 'bg-[#00d4a8]/10 text-[#00d4a8] border border-[#00d4a8]/20' : 'bg-[#ff4757]/10 text-[#ff4757] border border-[#ff4757]/20'
                          }`}>
                            {isProfit ? '+' : ''}{leader.return_percent.toFixed(2)}%
                          </span>
                        </div>

                        <div className="mt-4 flex justify-between items-center text-xs">
                          <span className="text-[#94a3b8]">Net Worth:</span>
                          <span className="font-semibold text-[#f1f5f9] price font-mono">{formatCurrency(leader.total_value)}</span>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#1e2d45]/50 flex gap-2">
                        <button
                          onClick={() => handleUnfollow(leader.leader_id, leader.full_name)}
                          className="flex-1 py-1.5 bg-[#ff4757]/10 hover:bg-[#ff4757] text-[#ff4757] hover:text-white font-bold rounded-lg text-xs border border-[#ff4757]/20 hover:border-transparent transition-colors cursor-pointer text-center"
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
            <h2 className="text-base font-bold font-heading text-[#f1f5f9] flex items-center gap-2">
              <ClipboardList size={18} className="text-[#00d4a8]" /> Recent Copy Trades
            </h2>

            <div className="p-5 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl min-h-[300px] hover:border-[#00d4a8]/30 transition-all duration-300">
              {copiedTrades.length === 0 ? (
                <div className="h-[200px] flex items-center justify-center text-center text-[#475569] text-xs">
                  No copy trades executed yet.
                </div>
              ) : (
                <div className="divide-y divide-[#1e2d45]/50 space-y-3.5">
                  {copiedTrades.map((trade) => {
                    const isBuy = trade.title.includes("BUY")
                    const ticker = trade.title.split(" ").pop()
                    
                    return (
                      <div key={trade.id} className="pt-3.5 first:pt-0 flex items-start gap-3">
                        <div className={`p-1.5 rounded-lg shrink-0 ${
                          isBuy ? 'bg-[#00d4a8]/10 text-[#00d4a8] border-[#00d4a8]/10' : 'bg-[#ff4757]/10 text-[#ff4757] border-[#ff4757]/10'
                        } border`}>
                          {isBuy ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-baseline gap-1">
                            <span className="font-bold text-xs text-[#f1f5f9] uppercase tracking-wide font-mono">
                              {ticker}
                            </span>
                            <span className="text-[9px] text-[#475569] font-mono">
                              {formatDate(trade.created_at)}
                            </span>
                          </div>
                          <p className="text-[10px] text-[#94a3b8] leading-normal mt-0.5">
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
