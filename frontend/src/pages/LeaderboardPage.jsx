import React, { useState, useEffect } from 'react'
import { Trophy, Award, Loader2, RefreshCw, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import { API_BASE_URL } from '../config'
import { fetchWithTimeout } from '../utils/api'

import BadgesGrid from '../components/BadgesGrid'
import { getCachedData, setCachedData } from '../utils/cache'
import { useFeedback } from '../context/FeedbackContext'
import { PAGE_CONTAINER_CLASS } from '../components/ui/Primitives'

export default function LeaderboardPage() {


  const { user: currentUser } = useAuth()
  const { showToast, confirmAction } = useFeedback()
  const PAGE_SIZE = 50
  const [data, setData] = useState([])
  const [following, setFollowing] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [page, setPage] = useState(0)
  const [period, setPeriod] = useState('all_time')

  const fetchFollowing = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return []
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/copy-trading/following`, {
        headers: { Authorization: "Bearer " + token }
      })
      if (response.ok) {
        const followingData = await response.json()
        return followingData.map(f => f.leader_id)
      }
    } catch (e) {
      console.error("Error fetching following status:", e)
    }
    return []
  }

  const fetchLeaderboard = async (pageIndex = page, activePeriod = period) => {
    const offset = pageIndex * PAGE_SIZE
    const cacheKey = `leaderboard_data_${activePeriod}_${pageIndex}`
    const cached = getCachedData(cacheKey, 1);
    if (cached) {
      setData(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const leaderboardPromise = fetchWithTimeout(`${API_BASE_URL}/api/leaderboard?period=${activePeriod}&limit=${PAGE_SIZE}&offset=${offset}`);
      const followingPromise = fetchFollowing();

      const [leaderboardRes, followingIds] = await Promise.all([
        leaderboardPromise,
        followingPromise
      ]);

      if (!leaderboardRes.ok) throw new Error('Failed to load leaderboard data');
      const result = await leaderboardRes.json();
      
      setData(result);
      setCachedData(cacheKey, result);
      setFollowing(followingIds);
    } catch (err) {
      if (!cached) setError(err.message);
    } finally {
      setLoading(false);
    }
  };


  const handleCopyToggle = async (leaderId, leaderName) => {
    const isCopying = following.includes(leaderId)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return

      if (isCopying) {
        const confirmStop = await confirmAction({
          title: 'Stop Copy Trading',
          message: `Stop copying trades from ${leaderName}?`,
          confirmText: 'Unfollow',
          danger: true,
        })
        if (!confirmStop) return

        const res = await fetchWithTimeout(`${API_BASE_URL}/api/copy-trading/unfollow/${leaderId}`, {
          method: "DELETE",
          headers: { Authorization: "Bearer " + token }
        })
        if (res.ok) {
          setFollowing(prev => prev.filter(id => id !== leaderId))
          // Refresh leaderboard data to update follower counts
          const updatedLeaderboard = await fetchWithTimeout(`${API_BASE_URL}/api/leaderboard?period=${period}&limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`)
          if (updatedLeaderboard.ok) {
            setData(await updatedLeaderboard.json())
          }
        }
      } else {
        const res = await fetchWithTimeout(`${API_BASE_URL}/api/copy-trading/follow/${leaderId}`, {
          method: "POST",
          headers: { Authorization: "Bearer " + token }
        })
        if (res.ok) {
          setFollowing(prev => [...prev, leaderId])
          // Refresh leaderboard data to update follower counts
          const updatedLeaderboard = await fetchWithTimeout(`${API_BASE_URL}/api/leaderboard?period=${period}&limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`)
          if (updatedLeaderboard.ok) {
            setData(await updatedLeaderboard.json())
          }
        } else {
          const errData = await res.json().catch(() => ({}))
          showToast(errData.detail || 'Unable to follow this trader.', 'error')
        }
      }
    } catch (err) {
      console.error("Failed to toggle copy trading:", err)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchLeaderboard(page, period)
  }, [page, period])

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
  }

  const getRankBadge = (rank) => {
    if (rank === 1) return <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#ffa502] text-[#0a0f1e] font-bold text-xs shadow-lg">1</span>
    if (rank === 2) return <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#94a3b8] text-[#0a0f1e] font-bold text-xs shadow-lg">2</span>
    if (rank === 3) return <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#a0522d] text-white font-bold text-xs shadow-lg font-mono">3</span>
    return <span className="text-[#475569] font-semibold font-mono">{rank}</span>
  }

  return (
    <div className={`${PAGE_CONTAINER_CLASS} pt-6 pb-16 space-y-6 text-white`}>
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#ffa502]/10 rounded-xl text-[#ffa502]">
            <Trophy size={24} className="stroke-[2]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold font-heading text-[#f1f5f9] tracking-tight m-0">
              Global Leaderboard
            </h1>
            <p className="text-xs text-[#94a3b8] mt-1">
              {period === 'this_week'
                ? 'This week (Mon 00:00 – Sun 23:59:59 IST) · Min 3 trades or 24h account age'
                : 'All-time percentage return on virtual assets · Min 3 trades or 24h account age'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-[#1a2234] p-1 rounded-xl border border-[#1e2d45]">
            <button
              onClick={() => { setPage(0); setPeriod('all_time'); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                period === 'all_time'
                  ? 'bg-[#00d4a8] text-[#0a0f1e]'
                  : 'text-[#94a3b8] hover:text-[#f1f5f9]'
              }`}
            >
              All Time
            </button>
            <button
              onClick={() => { setPage(0); setPeriod('this_week'); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                period === 'this_week'
                  ? 'bg-[#00d4a8] text-[#0a0f1e]'
                  : 'text-[#94a3b8] hover:text-[#f1f5f9]'
              }`}
            >
              This Week (IST)
            </button>
          </div>

          <button
            onClick={() => fetchLeaderboard(page, period)}
            disabled={loading}
            className="p-2 bg-[#1a2234] hover:bg-[#1e2d45] rounded-lg text-[#94a3b8] hover:text-[#f1f5f9] border border-[#1e2d45] transition-colors cursor-pointer flex items-center justify-center"
            title="Refresh rankings"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin text-[#00d4a8]' : ''} />
          </button>
        </div>
      </div>

      {/* Badges Grid Showcase */}
      <BadgesGrid />

      {/* Main Leaderboard Table */}

      {loading ? (
        <div className="h-[300px] flex flex-col items-center justify-center gap-3 bg-[#111827] border border-[#1e2d45] rounded-2xl">
          <Loader2 className="animate-spin text-[#00d4a8]" size={32} />
          <span className="text-sm text-[#94a3b8] font-medium">Computing returns and ranking traders...</span>
        </div>
      ) : error ? (
        <div className="p-8 text-center bg-[#111827] border border-[#ff4757]/20 text-[#ff4757] text-sm font-semibold rounded-2xl">
          ⚠️ {error}
        </div>
      ) : data.length === 0 ? (
        <div className="text-center py-12 bg-[#111827] border border-[#1e2d45] text-[#475569] text-xs rounded-2xl">
          No registered traders found.
        </div>
      ) : (
        <div className="p-5 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1e2d45] text-[10px] uppercase font-bold text-[#94a3b8] tracking-wider font-heading bg-[#1a2234]">
                  <th className="pb-3 text-center w-12 pt-3">Rank</th>
                  <th className="pb-3 pl-4 pt-3">Trader</th>
                  <th className="pb-3 text-right pt-3">Net Worth</th>
                  <th className="pb-3 text-right pt-3">Cash</th>
                  <th className="pb-3 text-right pt-3">Holdings</th>
                  <th className="pb-3 text-right pt-3">Total Return %</th>
                  <th className="pb-3 text-center w-36 pt-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2d45]/50 text-xs">
                {data.map((user) => {
                  const hasReturn = typeof user.totalReturnPercent === 'number'
                  const isProfit = hasReturn ? user.totalReturnPercent >= 0 : true
                  const isCurrent = currentUser?.id === user.id
                  const isCopying = following.includes(user.id)
                  const isUnavailable = Boolean(user.valuation_unavailable) || typeof user.portfolioValue !== 'number'
                  
                  return (
                    <tr key={user.id} className="hover:bg-[#1a2234]/40 transition-colors">
                      <td className="py-4 text-center font-bold">
                        <div className="flex justify-center">{getRankBadge(user.rank)}</div>
                      </td>
                      <td className="py-4 pl-4 font-bold text-white flex flex-col justify-center">
                        <div className="flex items-center gap-2">
                          {user.rank <= 3 && <Award size={14} className="text-[#ffa502] shrink-0" />}
                          <span>{user.username} {isCurrent && <span className="text-[9px] bg-[#1a2234] text-[#94a3b8] border border-[#1e2d45] px-1.5 py-0.5 rounded">You</span>}</span>
                          {user.is_stale && !isUnavailable && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#ffa502]/15 text-[#ffa502] border border-[#ffa502]/30 uppercase font-mono">
                              Stale
                            </span>
                          )}
                        </div>
                        {user.followersCount > 0 && (
                          <div className="text-[10px] text-[#475569] flex items-center gap-1 mt-0.5 font-medium font-mono">
                            <Users size={10} /> {user.followersCount} follower{user.followersCount !== 1 ? 's' : ''}
                          </div>
                        )}
                      </td>
                      <td className="py-4 text-right font-semibold text-[#f1f5f9] price font-mono">
                        {isUnavailable ? (
                          <span className="text-xs text-[#ffa502] font-semibold">Valuation unavailable</span>
                        ) : (
                          formatCurrency(user.portfolioValue)
                        )}
                      </td>
                      <td className="py-4 text-right text-[#94a3b8] price font-mono">
                        {formatCurrency(user.cash)}
                      </td>
                      <td className="py-4 text-right text-[#94a3b8] price font-mono">
                        {typeof user.holdingsValue === 'number' ? formatCurrency(user.holdingsValue) : '—'}
                      </td>
                      <td className={`py-4 text-right font-bold font-mono ${!hasReturn ? 'text-[#94a3b8]' : isProfit ? 'text-[#00d4a8]' : 'text-[#ff4757]'}`}>
                        {hasReturn ? (
                          <>{isProfit ? '▲ +' : '▼ '}{user.totalReturnPercent.toFixed(2)}%</>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-4 text-center">
                        {!isCurrent ? (
                          <button
                            onClick={() => handleCopyToggle(user.id, user.username)}
                            disabled={!isCopying && user.allowsCopy === false}
                            title={!isCopying && user.allowsCopy === false ? 'This trader has not opted into copy trading' : ''}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                              !isCopying && user.allowsCopy === false
                                ? 'bg-[#1a2234]/50 border border-[#1e2d45] text-[#475569] cursor-not-allowed'
                                : isCopying
                                  ? 'bg-[#00d4a8] text-[#0a0f1e] hover:bg-[#00c896] cursor-pointer'
                                  : 'bg-[#1a2234] border border-[#1e2d45] text-[#f1f5f9] hover:bg-[#1e2d45] hover:border-[#00d4a8]/30 cursor-pointer'
                            }`}
                          >
                            {isCopying ? '✓ Copying' : user.allowsCopy === false ? 'Opt-in Required' : '👥 Copy Trades'}
                          </button>
                        ) : (
                          <span className="text-[10px] text-[#475569] italic font-medium">Self</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between px-6 py-4 border-t border-[#1e2d45] text-xs text-[#94a3b8]">
            <span>Page {page + 1} · Showing up to {PAGE_SIZE} traders</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0 || loading}
                className="px-3 py-1.5 rounded-lg bg-[#1a2234] border border-[#1e2d45] text-[#f1f5f9] disabled:opacity-40 cursor-pointer"
              >
                ← Prev
              </button>
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={data.length < PAGE_SIZE || loading}
                className="px-3 py-1.5 rounded-lg bg-[#1a2234] border border-[#1e2d45] text-[#f1f5f9] disabled:opacity-40 cursor-pointer"
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
