import React, { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import { TrendingUp, Award, LogOut, User, Star, BarChart3, Bell, BookOpen, Users, Briefcase, X } from 'lucide-react'

export default function Navbar({ activeTab, setActiveTab }) {
  const { user, signOut } = useAuth()
  
  // In-app notifications states
  const [notifications, setNotifications] = useState([])
  const [showNotifPanel, setShowNotifPanel] = useState(false)
  const unreadCount = notifications.filter(n => !n.is_read).length

  // Extract username from metadata or email
  const username = user?.user_metadata?.username || user?.email?.split('@')[0] || 'Trader'

  const fetchNotifications = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return
      const res = await fetch("http://localhost:8000/api/notifications", {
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
      await fetch("http://localhost:8000/api/notifications/read", {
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
      await fetch(`http://localhost:8000/api/notifications/${id}`, {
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
    <nav className="sticky top-0 z-50 glass-panel border-b border-white/5 px-6 py-4 mb-6">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        
        {/* Logo */}
        <div className="flex items-center gap-2 cursor-pointer flex-shrink-0" onClick={() => setActiveTab('dashboard')}>
          <div className="bg-gradient-to-tr from-emerald-500 to-teal-400 p-2 rounded-lg text-slate-900">
            <TrendingUp size={22} className="stroke-[2.5]" />
          </div>
          <span className="font-heading font-bold text-xl bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-teal-200 tracking-tight">
            StockSensei
          </span>
          <span className="text-[10px] uppercase font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
            NSE/BSE
          </span>
        </div>

        {/* Navigation Tabs */}
        {user && (
          <div className="flex items-center gap-1 py-1 px-1">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-2.5 py-1.5 rounded-lg text-sm font-semibold transition-all flex-shrink-0 cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.05)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('portfolio')}
              className={`px-2.5 py-1.5 rounded-lg text-sm font-semibold transition-all flex-shrink-0 cursor-pointer ${
                activeTab === 'portfolio'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.05)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
              }`}
            >
              Portfolio
            </button>
            <button
              onClick={() => setActiveTab('watchlist')}
              className={`px-2.5 py-1.5 rounded-lg text-sm font-semibold transition-all flex-shrink-0 cursor-pointer ${
                activeTab === 'watchlist'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.05)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
              }`}
            >
              Watchlist
            </button>
            <button
              onClick={() => setActiveTab('alerts')}
              className={`px-2.5 py-1.5 rounded-lg text-sm font-semibold transition-all flex-shrink-0 cursor-pointer ${
                activeTab === 'alerts'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.05)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
              }`}
            >
              Alerts
            </button>
            <button
              onClick={() => setActiveTab('journal')}
              className={`px-2.5 py-1.5 rounded-lg text-sm font-semibold transition-all flex-shrink-0 cursor-pointer ${
                activeTab === 'journal'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.05)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
              }`}
            >
              Journal
            </button>
            <button
              onClick={() => setActiveTab('copy-trading')}
              className={`px-2.5 py-1.5 rounded-lg text-sm font-semibold transition-all flex-shrink-0 cursor-pointer ${
                activeTab === 'copy-trading'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.05)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
              }`}
            >
              Copy Trading
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-2.5 py-1.5 rounded-lg text-sm font-semibold transition-all flex-shrink-0 cursor-pointer ${
                activeTab === 'analytics'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.05)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
              }`}
            >
              Analytics
            </button>
            <button
              onClick={() => setActiveTab('leaderboard')}
              className={`px-2.5 py-1.5 rounded-lg text-sm font-semibold transition-all flex-shrink-0 cursor-pointer ${
                activeTab === 'leaderboard'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.05)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
              }`}
            >
              Leaderboard
            </button>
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
                className={`p-2 rounded-lg transition-all duration-200 cursor-pointer flex items-center justify-center border hover:bg-white/5 ${
                  showNotifPanel ? 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5' : 'text-slate-400 border-transparent'
                }`}
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-rose-500 text-white text-[8px] rounded-full min-w-4 h-4 px-1 flex items-center justify-center font-bold border border-slate-950 shadow-lg">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown Panel */}
              {showNotifPanel && (
                <div className="absolute right-0 top-12 w-80 bg-slate-950/95 backdrop-blur-lg rounded-2xl shadow-2xl border border-white/10 z-50 overflow-hidden">
                  <div className="flex justify-between items-center p-4 border-b border-white/10">
                    <span className="font-semibold text-white text-sm">Notifications</span>
                    <button 
                      onClick={() => setShowNotifPanel(false)} 
                      className="text-gray-400 hover:text-white cursor-pointer p-1 rounded-md hover:bg-white/5"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="max-h-[300px] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-gray-500 text-xs">
                        No notifications yet
                      </div>
                    ) : (
                      notifications.map(n => (
                        <div 
                          key={n.id}
                          className={`p-3 border-b border-white/5 hover:bg-white/5 cursor-pointer flex justify-between items-start gap-2 transition-all ${
                            n.is_read ? 'opacity-65' : 'bg-emerald-500/[0.03]'
                          }`}
                        >
                          <div className="flex-1">
                            <p className="text-white text-xs font-semibold">{n.title}</p>
                            <p className="text-gray-400 text-[11px] mt-0.5 leading-normal">{n.message}</p>
                            <p className="text-gray-500 text-[9px] mt-1 font-mono">{timeAgo(n.created_at)}</p>
                          </div>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation()
                              deleteNotification(n.id)
                            }}
                            className="text-gray-500 hover:text-rose-400 text-xs flex-shrink-0 cursor-pointer p-1 rounded hover:bg-white/5"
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

            <div className="hidden md:flex items-center gap-2 bg-slate-900/60 border border-white/5 px-3 py-1.5 rounded-lg text-xs">
              <User size={14} className="text-emerald-400" />
              <span className="text-slate-300 font-medium">{username}</span>
            </div>
            <button
              onClick={signOut}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 border border-transparent hover:border-rose-500/20 transition-all cursor-pointer"
            >
              <LogOut size={14} />
              <span>Logout</span>
            </button>
          </div>
        ) : (
          <div className="text-xs text-slate-400 font-medium">Not Signed In</div>
        )}
      </div>
    </nav>
  )
}
