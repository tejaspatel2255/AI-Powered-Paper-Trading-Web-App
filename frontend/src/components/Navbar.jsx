import React, { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import { TrendingUp, Award, LogOut, User, Star, BarChart3, Bell, BookOpen, Users, Briefcase, X } from 'lucide-react'
import { API_BASE_URL } from '../config'

export default function Navbar({ activeTab, setActiveTab }) {
  const { user, signOut } = useAuth()
  
  // In-app notifications states
  const [notifications, setNotifications] = useState([])
  const [showNotifPanel, setShowNotifPanel] = useState(false)
  const [showMoreDropdown, setShowMoreDropdown] = useState(false)
  const unreadCount = notifications.filter(n => !n.is_read).length

  // Extract username from metadata or email
  const username = user?.user_metadata?.username || user?.email?.split('@')[0] || 'Trader'

  const fetchNotifications = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return
      const res = await fetch(`${API_BASE_URL}/api/notifications`, {
        headers: { Authorization: "Bearer " + token }
      })
      if (res.ok) {
        const data = await res.json()
        setNotifications(data)
      }
    } catch (e) {
      console.error("Failed to fetch notifications:", e)
    }
  }

  const markAllRead = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return
      await fetch(`${API_BASE_URL}/api/notifications/read`, {
        method: "PATCH",
        headers: { Authorization: "Bearer " + token }
      })
      setNotifications(prev => prev.map(n => ({...n, is_read: true})))
    } catch (e) {
      console.error("Failed to mark notifications as read:", e)
    }
  }

  const deleteNotification = async (id) => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return
      await fetch(`${API_BASE_URL}/api/notifications/${id}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token }
      })
      setNotifications(prev => prev.filter(n => n.id !== id))
    } catch (e) {
      console.error("Failed to delete notification:", e)
    }
  }

  const timeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return "Just now"
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    return `${Math.floor(hrs / 24)}d ago`
  }

  useEffect(() => {
    if (user) {
      fetchNotifications()
      const interval = setInterval(fetchNotifications, 60000)
      return () => clearInterval(interval)
    }
  }, [user])

  return (
    <nav className="sticky top-0 z-50 bg-[#0a0f1e] border-b border-[#1e2d45] px-6 py-4 mb-6">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        
        {/* Logo */}
        <div className="flex items-center gap-2 cursor-pointer flex-shrink-0" onClick={() => setActiveTab('dashboard')}>
          <div className="bg-[#00d4a8]/10 p-2 rounded-lg text-[#00d4a8]">
            <TrendingUp size={22} className="stroke-[2.5]" />
          </div>
          <span className="font-heading font-bold text-xl text-[#00d4a8] tracking-tight">
            StockSensei
          </span>
          <span className="bg-[#00d4a8]/10 text-[#00d4a8] border border-[#00d4a8]/30 text-xs px-2 py-0.5 rounded-md font-medium">
            NSE/BSE
          </span>
        </div>

        {/* Navigation Tabs */}
        {user && (
          <div className="flex items-center gap-1 py-1 px-1">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors flex-shrink-0 cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'text-[#00d4a8] border-b-2 border-[#00d4a8] pb-0.5 rounded-none'
                  : 'text-[#94a3b8] hover:text-[#f1f5f9]'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('portfolio')}
              className={`px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors flex-shrink-0 cursor-pointer ${
                activeTab === 'portfolio'
                  ? 'text-[#00d4a8] border-b-2 border-[#00d4a8] pb-0.5 rounded-none'
                  : 'text-[#94a3b8] hover:text-[#f1f5f9]'
              }`}
            >
              Portfolio
            </button>
            <button
              onClick={() => setActiveTab('watchlist')}
              className={`px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors flex-shrink-0 cursor-pointer ${
                activeTab === 'watchlist'
                  ? 'text-[#00d4a8] border-b-2 border-[#00d4a8] pb-0.5 rounded-none'
                  : 'text-[#94a3b8] hover:text-[#f1f5f9]'
              }`}
            >
              Watchlist
            </button>
            <button
              onClick={() => setActiveTab('alerts')}
              className={`px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors flex-shrink-0 cursor-pointer ${
                activeTab === 'alerts'
                  ? 'text-[#00d4a8] border-b-2 border-[#00d4a8] pb-0.5 rounded-none'
                  : 'text-[#94a3b8] hover:text-[#f1f5f9]'
              }`}
            >
              Alerts
            </button>
            <button
              onClick={() => setActiveTab('journal')}
              className={`px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors flex-shrink-0 cursor-pointer ${
                activeTab === 'journal'
                  ? 'text-[#00d4a8] border-b-2 border-[#00d4a8] pb-0.5 rounded-none'
                  : 'text-[#94a3b8] hover:text-[#f1f5f9]'
              }`}
            >
              Journal
            </button>
            <button
              onClick={() => setActiveTab('copy-trading')}
              className={`px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors flex-shrink-0 cursor-pointer ${
                activeTab === 'copy-trading'
                  ? 'text-[#00d4a8] border-b-2 border-[#00d4a8] pb-0.5 rounded-none'
                  : 'text-[#94a3b8] hover:text-[#f1f5f9]'
              }`}
            >
              Copy Trading
            </button>
            <div
              className="relative"
              onMouseLeave={() => setShowMoreDropdown(false)}
            >
              <button
                onClick={() => setShowMoreDropdown(!showMoreDropdown)}
                className={`px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors flex-shrink-0 cursor-pointer flex items-center gap-1 ${
                  ['analytics', 'leaderboard', 'screener', 'earnings', 'market-summary', 'compare', 'challenges', 'heatmap'].includes(activeTab)
                    ? 'text-[#00d4a8] border-b-2 border-[#00d4a8] pb-0.5 rounded-none'
                    : 'text-[#94a3b8] hover:text-[#f1f5f9]'
                }`}
              >
                More <span className="text-[10px]">▼</span>
              </button>

              {showMoreDropdown && (
                <div className="absolute left-0 mt-1 w-48 bg-[#111827] border border-[#1e2d45] rounded-xl shadow-2xl py-1.5 z-50">
                  <button
                    onClick={() => {
                      setActiveTab('analytics')
                      setShowMoreDropdown(false)
                    }}
                    className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-[#1a2234] hover:text-[#00d4a8] transition-colors cursor-pointer ${
                      activeTab === 'analytics' ? 'text-[#00d4a8] bg-[#1a2234]/50' : 'text-[#94a3b8]'
                    }`}
                  >
                    Analytics
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('leaderboard')
                      setShowMoreDropdown(false)
                    }}
                    className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-[#1a2234] hover:text-[#00d4a8] transition-colors cursor-pointer ${
                      activeTab === 'leaderboard' ? 'text-[#00d4a8] bg-[#1a2234]/50' : 'text-[#94a3b8]'
                    }`}
                  >
                    Leaderboard
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('screener')
                      setShowMoreDropdown(false)
                    }}
                    className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-[#1a2234] hover:text-[#00d4a8] transition-colors cursor-pointer ${
                      activeTab === 'screener' ? 'text-[#00d4a8] bg-[#1a2234]/50' : 'text-[#94a3b8]'
                    }`}
                  >
                    Screener
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('earnings')
                      setShowMoreDropdown(false)
                    }}
                    className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-[#1a2234] hover:text-[#00d4a8] transition-colors cursor-pointer ${
                      activeTab === 'earnings' ? 'text-[#00d4a8] bg-[#1a2234]/50' : 'text-[#94a3b8]'
                    }`}
                  >
                    Earnings Calendar
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('market-summary')
                      setShowMoreDropdown(false)
                    }}
                    className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-[#1a2234] hover:text-[#00d4a8] transition-colors cursor-pointer ${
                      activeTab === 'market-summary' ? 'text-[#00d4a8] bg-[#1a2234]/50' : 'text-[#94a3b8]'
                    }`}
                  >
                    Market Summary
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('compare')
                      setShowMoreDropdown(false)
                    }}
                    className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-[#1a2234] hover:text-[#00d4a8] transition-colors cursor-pointer ${
                      activeTab === 'compare' ? 'text-[#00d4a8] bg-[#1a2234]/50' : 'text-[#94a3b8]'
                    }`}
                  >
                    Compare Stocks
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('challenges')
                      setShowMoreDropdown(false)
                    }}
                    className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-[#1a2234] hover:text-[#00d4a8] transition-colors cursor-pointer ${
                      activeTab === 'challenges' ? 'text-[#00d4a8] bg-[#1a2234]/50' : 'text-[#94a3b8]'
                    }`}
                  >
                    Trading Challenges
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('heatmap')
                      setShowMoreDropdown(false)
                    }}
                    className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-[#1a2234] hover:text-[#00d4a8] transition-colors cursor-pointer ${
                      activeTab === 'heatmap' ? 'text-[#00d4a8] bg-[#1a2234]/50' : 'text-[#94a3b8]'
                    }`}
                  >
                    Sector Heatmap
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* User Info & Actions */}
        {user ? (
          <div className="flex items-center gap-3 relative flex-shrink-0">
            {/* Notification Bell Icon */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifPanel(!showNotifPanel)
                  if (!showNotifPanel && unreadCount > 0) {
                    markAllRead()
                  }
                }}
                className={`p-2 rounded-lg transition-colors cursor-pointer flex items-center justify-center border hover:bg-[#1a2234] ${
                  showNotifPanel ? 'text-[#00d4a8] border-[#00d4a8]/20 bg-[#00d4a8]/5' : 'text-[#94a3b8] border-transparent'
                }`}
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-[#ff4757] text-white text-[8px] rounded-full min-w-4 h-4 px-1 flex items-center justify-center font-bold border border-slate-950 shadow-lg">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown Panel */}
              {showNotifPanel && (
                <div className="absolute right-0 top-12 w-80 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-2xl z-50 overflow-hidden">
                  <div className="flex justify-between items-center p-4 border-b border-[#1e2d45]">
                    <span className="font-semibold text-[#f1f5f9] text-sm">Notifications</span>
                    <button 
                      onClick={() => setShowNotifPanel(false)} 
                      className="text-[#475569] hover:text-[#ff4757] cursor-pointer p-1 rounded-md hover:bg-[#1a2234]"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="max-h-[300px] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-[#475569] text-xs">
                        No notifications yet
                      </div>
                    ) : (
                      notifications.map(n => (
                        <div 
                          key={n.id}
                          className={`p-3 border-b border-[#1e2d45] hover:bg-[#1a2234] cursor-pointer flex justify-between items-start gap-2 transition-all ${
                            n.is_read ? 'opacity-60 bg-transparent' : 'bg-[#1a2234]'
                          }`}
                        >
                          <div className="flex-1">
                            <p className="text-[#f1f5f9] text-xs font-semibold">{n.title}</p>
                            <p className="text-[#94a3b8] text-[11px] mt-0.5 leading-normal">{n.message}</p>
                            <p className="text-[#475569] text-[9px] mt-1 font-mono">{timeAgo(n.created_at)}</p>
                          </div>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation()
                              deleteNotification(n.id)
                            }}
                            className="text-[#475569] hover:text-[#ff4757] text-xs flex-shrink-0 cursor-pointer p-1 rounded hover:bg-[#1a2234]"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden md:flex items-center gap-2 bg-[#1a2234] border border-[#1e2d45] px-3 py-1.5 rounded-lg text-xs">
              <User size={14} className="text-[#00d4a8]" />
              <span className="text-[#f1f5f9] font-medium">{username}</span>
            </div>
            <button
              onClick={signOut}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#ff4757] hover:text-[#ff6b7a] transition-colors cursor-pointer"
            >
              <LogOut size={14} />
              <span>Logout</span>
            </button>
          </div>
        ) : (
          <div className="text-xs text-[#94a3b8] font-medium">Not Signed In</div>
        )}
      </div>
    </nav>
  )
}
