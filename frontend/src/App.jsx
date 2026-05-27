import React, { useState, useEffect } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'
import DashboardPage from './pages/DashboardPage'
import Leaderboard from './pages/Leaderboard'
import WatchlistPage from './pages/WatchlistPage'
import AnalyticsPage from './pages/AnalyticsPage'
import Login from './pages/Login'
import Signup from './pages/Signup'
import { Loader2 } from 'lucide-react'

function AppContent() {
  const { user, loading } = useAuth()
  
  // Sync tab status with window URL path
  const [activeTab, setActiveTab] = useState(() => {
    const path = window.location.pathname
    if (path === '/watchlist') return 'watchlist'
    if (path === '/analytics') return 'analytics'
    if (path === '/leaderboard') return 'leaderboard'
    return 'dashboard'
  })
  
  const [authPage, setAuthPage] = useState('login')
  const [selectedTicker, setSelectedTicker] = useState('RELIANCE.NS')

  // Smooth URL history pushes without full reloads or new router packages
  const handleTabChange = (tab) => {
    setActiveTab(tab)
    const targetPath = tab === 'dashboard' ? '/' : `/${tab}`
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath)
    }
  }

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname
      if (path === '/watchlist') setActiveTab('watchlist')
      else if (path === '/analytics') setActiveTab('analytics')
      else if (path === '/leaderboard') setActiveTab('leaderboard')
      else setActiveTab('dashboard')
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0f19] flex flex-col items-center justify-center gap-3">
        <Loader2 className="animate-spin text-emerald-400" size={36} />
        <span className="text-sm text-slate-400 font-medium tracking-wide">Connecting to trading platform...</span>
      </div>
    )
  }

  // Unauthenticated Flow (Protected router redirection)
  if (!user) {
    return (
      <div className="min-h-screen bg-[#0b0f19] py-12">
        {authPage === 'login' ? (
          <Login onNavigateToSignup={() => setAuthPage('signup')} />
        ) : (
          <Signup onNavigateToLogin={() => setAuthPage('login')} />
        )}
      </div>
    )
  }

  // Authenticated Flow
  return (
    <div className="min-h-screen bg-[#0b0f19]">
      <Navbar activeTab={activeTab} setActiveTab={handleTabChange} />
      
      <main className="container mx-auto">
        {activeTab === 'dashboard' && (
          <DashboardPage initialTicker={selectedTicker} />
        )}
        {activeTab === 'watchlist' && (
          <WatchlistPage 
            onSelectTicker={(ticker) => {
              setSelectedTicker(ticker)
              handleTabChange('dashboard')
            }} 
          />
        )}
        {activeTab === 'analytics' && (
          <AnalyticsPage />
        )}
        {activeTab === 'leaderboard' && (
          <Leaderboard />
        )}
      </main>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
