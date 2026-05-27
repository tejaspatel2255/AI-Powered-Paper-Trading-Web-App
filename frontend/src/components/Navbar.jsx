import React from 'react'
import { useAuth } from '../context/AuthContext'
import { TrendingUp, Award, LogOut, User, Star, BarChart3 } from 'lucide-react'

export default function Navbar({ activeTab, setActiveTab }) {
  const { user, signOut } = useAuth()

  // Extract username from metadata or email
  const username = user?.user_metadata?.username || user?.email?.split('@')[0] || 'Trader'

  return (
    <nav className="sticky top-0 z-50 glass-panel border-b border-white/5 px-6 py-4 mb-6">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Logo */}
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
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
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
              }`}
            >
              <TrendingUp size={16} />
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('watchlist')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'watchlist'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
              }`}
            >
              <Star size={16} />
              Watchlist
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'analytics'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
              }`}
            >
              <BarChart3 size={16} />
              Analytics
            </button>
            <button
              onClick={() => setActiveTab('leaderboard')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'leaderboard'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
              }`}
            >
              <Award size={16} />
              Leaderboard
            </button>
          </div>
        )}

        {/* User Info & Actions */}
        {user ? (
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 bg-slate-900/60 border border-white/5 px-3 py-1.5 rounded-lg text-xs">
              <User size={14} className="text-emerald-400" />
              <span className="text-slate-300 font-medium">{username}</span>
            </div>
            <button
              onClick={signOut}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 border border-transparent hover:border-rose-500/20 transition-all"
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
