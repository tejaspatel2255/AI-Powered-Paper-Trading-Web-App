import React, { useState, useEffect } from 'react'
import { Trophy, Award, Loader2, RefreshCw, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'

export default function LeaderboardPage() {
  const { user: currentUser } = useAuth()
  const [data, setData] = useState([])
  const [following, setFollowing] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchFollowing = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return []
      const response = await fetch(`http://localhost:8000/api/copy-trading/following`, {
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

  const fetchLeaderboard = async () => {
    setLoading(true)
    setError(null)
    try {
      const leaderboardPromise = fetch(`http://localhost:8000/api/leaderboard`)
      const followingPromise = fetchFollowing()

      const [leaderboardRes, followingIds] = await Promise.all([
        leaderboardPromise,
        followingPromise
      ])

      if (!leaderboardRes.ok) throw new Error('Failed to load leaderboard data')
      const result = await leaderboardRes.json()
      
      setData(result)
      setFollowing(followingIds)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCopyToggle = async (leaderId, leaderName) => {
    const isCopying = following.includes(leaderId)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return

      if (isCopying) {
        const confirmStop = window.confirm(`Stop copying trades from ${leaderName}?`)
        if (!confirmStop) return

        const res = await fetch(`http://localhost:8000/api/copy-trading/unfollow/${leaderId}`, {
          method: "DELETE",
          headers: { Authorization: "Bearer " + token }
        })
        if (res.ok) {
          setFollowing(prev => prev.filter(id => id !== leaderId))
          // Refresh leaderboard data to update follower counts
          const updatedLeaderboard = await fetch(`http://localhost:8000/api/leaderboard`)
          if (updatedLeaderboard.ok) {
            setData(await updatedLeaderboard.json())
          }
        }
      } else {
        const res = await fetch(`http://localhost:8000/api/copy-trading/follow/${leaderId}`, {
          method: "POST",
          headers: { Authorization: "Bearer " + token }
        })
        if (res.ok) {
          setFollowing(prev => [...prev, leaderId])
          // Refresh leaderboard data to update follower counts
          const updatedLeaderboard = await fetch(`http://localhost:8000/api/leaderboard`)
          if (updatedLeaderboard.ok) {
            setData(await updatedLeaderboard.json())
          }
        }
      }
    } catch (err) {
      console.error("Failed to toggle copy trading:", err)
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
    <div className="max-w-5xl mx-auto px-4 pb-12 space-y-6 text-white">
      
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
                  <th className="pb-3 text-right">Total Return %</th>
                  <th className="pb-3 text-center w-36">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {data.map((user) => {
                  const isProfit = user.totalReturnPercent >= 0
                  const isCurrent = currentUser?.id === user.id
                  const isCopying = following.includes(user.id)
                  
                  return (
                    <tr key={user.id} className="hover:bg-white/2.5 transition-colors">
                      <td className="py-4 text-center font-bold">
                        <div className="flex justify-center">{getRankBadge(user.rank)}</div>
                      </td>
                      <td className="py-4 pl-4 font-bold text-white flex flex-col justify-center">
                        <div className="flex items-center gap-2">
                          {user.rank <= 3 && <Award size={14} className="text-amber-400 shrink-0" />}
                          <span>{user.username} {isCurrent && <span className="text-[9px] bg-slate-800 text-slate-400 border border-white/5 px-1 rounded-sm">You</span>}</span>
                        </div>
                        {user.followersCount > 0 && (
                          <div className="text-[10px] text-gray-500 flex items-center gap-1 mt-0.5 font-medium">
                            <Users size={10} /> {user.followersCount} follower{user.followersCount !== 1 ? 's' : ''}
                          </div>
                        )}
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
                      <td className={`py-4 text-right font-bold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isProfit ? '▲ +' : '▼ '}{user.totalReturnPercent.toFixed(2)}%
                      </td>
                      <td className="py-4 text-center">
                        {!isCurrent ? (
                          <button
                            onClick={() => handleCopyToggle(user.id, user.username)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              isCopying
                                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-md shadow-emerald-500/10'
                                : 'bg-slate-800 hover:bg-slate-750 text-slate-300 border border-white/5'
                            }`}
                          >
                            {isCopying ? '✓ Copying' : '👥 Copy Trades'}
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-500 italic font-medium">Self</span>
                        )}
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
