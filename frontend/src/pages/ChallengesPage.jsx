import React, { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000"

export default function ChallengesPage() {
  const [challenges, setChallenges] = useState([])
  const [selectedChallengeId, setSelectedChallengeId] = useState(null)
  const [leaderboard, setLeaderboard] = useState([])
  const [myStatus, setMyStatus] = useState(null) // joined or not
  const [loading, setLoading] = useState(true)
  const [leaderboardLoading, setLeaderboardLoading] = useState(false)
  const [error, setError] = useState("")
  const [currentUserId, setCurrentUserId] = useState(null)

  const fetchChallenges = async () => {
    setLoading(true)
    setError("")
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return
      setCurrentUserId(session?.user?.id)

      const res = await fetch(`${API_URL}/api/challenges`, {
        headers: { Authorization: "Bearer " + token }
      })
      if (res.ok) {
        const data = await res.json()
        setChallenges(data)
        if (data.length > 0) {
          // Select first challenge by default
          setSelectedChallengeId(data[0].id)
        }
      } else {
        setError("Failed to load active challenges")
      }
    } catch (err) {
      console.error(err)
      setError("An error occurred while loading challenges.")
    } finally {
      setLoading(false)
    }
  }

  const fetchLeaderboard = async (challengeId) => {
    if (!challengeId) return
    setLeaderboardLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return

      const res = await fetch(`${API_URL}/api/challenges/${challengeId}/leaderboard`, {
        headers: { Authorization: "Bearer " + token }
      })
      if (res.ok) {
        const data = await res.json()
        setLeaderboard(data)
        
        // Find if current user is participant
        const isJoined = data.some(p => p.user_id === session?.user?.id)
        setMyStatus(isJoined ? "joined" : "not_joined")
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLeaderboardLoading(false)
    }
  }

  const handleJoin = async (challengeId) => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return

      const res = await fetch(`${API_URL}/api/challenges/${challengeId}/join`, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json"
        }
      })
      if (res.ok) {
        // Refresh
        fetchLeaderboard(challengeId)
        fetchChallenges()
      } else {
        const errData = await res.json()
        alert(errData.detail || "Failed to join challenge")
      }
    } catch (err) {
      console.error(err)
      alert("Error joining challenge")
    }
  }

  useEffect(() => {
    fetchChallenges()
  }, [])

  useEffect(() => {
    if (selectedChallengeId) {
      fetchLeaderboard(selectedChallengeId)
    }
  }, [selectedChallengeId])

  const activeChallenge = challenges.find(c => c.id === selectedChallengeId)

  return (
    <div className="max-w-6xl mx-auto px-4 pb-12 space-y-8 text-white">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-[#00d4a8]/10 rounded-xl text-[#00d4a8] border border-[#00d4a8]/20">
          🏆
        </div>
        <div>
          <h1 className="text-2xl font-bold font-heading text-[#f1f5f9] tracking-tight m-0">
            Weekly Trading Challenges
          </h1>
          <p className="text-xs text-[#94a3b8] mt-1">
            Join restricted-trading mock leagues, test your strategy with active sector limits, and compete on the global leaderboard.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-8 text-center text-[#ff4757] font-semibold text-sm bg-[#111827] border border-[#1e2d45] rounded-2xl">
          ⚠️ {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
          <div className="space-y-4">
            <div className="h-28 bg-[#111827] border border-[#1e2d45] rounded-2xl"></div>
            <div className="h-28 bg-[#111827] border border-[#1e2d45] rounded-2xl"></div>
          </div>
          <div className="md:col-span-2 h-96 bg-[#111827] border border-[#1e2d45] rounded-2xl"></div>
        </div>
      ) : (
        challenges.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            {/* Left Col: Challenges List */}
            <div className="space-y-4">
              <h3 className="text-xs uppercase font-bold text-[#94a3b8] tracking-wider ml-1 m-0">Active Leagues</h3>
              {challenges.map((c) => {
                const isSelected = c.id === selectedChallengeId
                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedChallengeId(c.id)}
                    className={`p-4 border rounded-2xl cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#1a2234] border-[#00d4a8] shadow-lg shadow-[#00d4a8]/5'
                        : 'bg-[#111827] border-[#1e2d45] hover:border-[#1a2234]'
                    }`}
                  >
                    <h3 className="text-sm font-bold text-[#f1f5f9] mb-1">{c.title}</h3>
                    <p className="text-[11px] text-[#94a3b8] line-clamp-2 leading-relaxed mb-3">
                      {c.description}
                    </p>
                    <div className="flex justify-between items-center text-[10px] text-[#475569] font-mono border-t border-[#1e2d45]/40 pt-3">
                      <span>👥 {c.participant_count} Traders</span>
                      <span className="text-[#ffa502]">⏳ {c.days_remaining} days left</span>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Right Col: Details & Leaderboard */}
            {activeChallenge && (
              <div className="md:col-span-2 space-y-6">
                {/* Rule Card */}
                <div className="bg-[#111827] border border-[#1e2d45] p-6 rounded-2xl shadow-xl space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4">
                    <div>
                      <h2 className="text-md font-bold text-[#f1f5f9] m-0">{activeChallenge.title}</h2>
                      <p className="text-xs text-[#94a3b8] mt-1.5 leading-relaxed">
                        {activeChallenge.description}
                      </p>
                    </div>

                    {myStatus === "not_joined" && (
                      <button
                        onClick={() => handleJoin(activeChallenge.id)}
                        className="px-5 py-2.5 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold text-xs rounded-xl transition-all cursor-pointer shadow-lg shadow-[#00d4a8]/10 self-start"
                      >
                        Join League 🏆
                      </button>
                    )}
                    {myStatus === "joined" && (
                      <span className="px-3.5 py-1.5 bg-[#00c896]/10 text-[#00c896] border border-[#00c896]/20 font-bold text-xs rounded-xl self-start">
                        ✓ Registered Participant
                      </span>
                    )}
                  </div>

                  {activeChallenge.challenge_type === "sector_restricted" && (
                    <div className="bg-[#0a0f1e] border border-[#1e2d45] p-3 rounded-xl">
                      <span className="text-[10px] uppercase font-bold text-[#94a3b8] tracking-wider block mb-1.5">
                        Allowed Tickers:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {activeChallenge.target_tickers.map(tick => (
                          <span key={tick} className="px-2 py-0.5 bg-[#1a2234] border border-[#1e2d45] rounded-md font-mono text-[10px] text-[#00d4a8] font-bold">
                            {tick}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeChallenge.challenge_type === "signal_restricted" && (
                    <div className="bg-[#0a0f1e] border border-[#1e2d45] p-3 rounded-xl text-[11px] text-[#94a3b8]">
                      ⚠️ <strong className="text-[#ffa502]">Signal Constraint:</strong> Trades on any stock will be blocked unless the AI engine currently predicts a <strong className="text-[#00c896]">BUY</strong> signal for that ticker.
                    </div>
                  )}
                </div>

                {/* Leaderboard Table */}
                <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl overflow-hidden">
                  <div className="p-4 border-b border-[#1e2d45] bg-[#111827] flex justify-between items-center">
                    <h3 className="text-xs uppercase font-bold text-[#94a3b8] tracking-wider m-0">Challenge Leaderboard</h3>
                  </div>

                  {leaderboardLoading ? (
                    <div className="p-12 text-center text-xs text-[#94a3b8] animate-pulse">
                      Calculating ranking positions...
                    </div>
                  ) : leaderboard.length === 0 ? (
                    <div className="p-12 text-center text-xs text-[#94a3b8]">
                      No traders have registered for this league yet. Be the first to join!
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#1e2d45] text-[#94a3b8] text-[10px] uppercase font-bold tracking-wider bg-[#0a0f1e]/40">
                            <th className="p-4 w-16 text-center">Rank</th>
                            <th className="p-4">Trader</th>
                            <th className="p-4 text-right">Return %</th>
                            <th className="p-4 text-right">Portfolio Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1e2d45] text-sm">
                          {leaderboard.map((row) => {
                            const isMe = row.user_id === currentUserId
                            return (
                              <tr key={row.user_id} className={`hover:bg-[#1a2234]/30 transition-colors ${isMe ? 'bg-[#00d4a8]/5' : ''}`}>
                                <td className="p-4 text-center font-mono font-bold text-[#94a3b8]">
                                  {row.rank === 1 ? "🥇 1" : row.rank === 2 ? "🥈 2" : row.rank === 3 ? "🥉 3" : row.rank}
                                </td>
                                <td className="p-4">
                                  <span className={`font-semibold ${isMe ? 'text-[#00d4a8]' : 'text-[#f1f5f9]'}`}>
                                    {row.full_name} {isMe ? "(You)" : ""}
                                  </span>
                                </td>
                                <td className={`p-4 text-right font-mono font-bold ${row.return_percent >= 0 ? 'text-[#00c896]' : 'text-[#ff4757]'}`}>
                                  {row.return_percent >= 0 ? `+${row.return_percent.toFixed(2)}%` : `${row.return_percent.toFixed(2)}%`}
                                </td>
                                <td className="p-4 text-right font-mono text-[#f1f5f9] font-medium">
                                  ₹{row.current_value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )
      )}
    </div>
  )
}
