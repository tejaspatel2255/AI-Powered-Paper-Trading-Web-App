import React, { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'
import DashboardPage from './pages/DashboardPage'
import Leaderboard from './pages/Leaderboard'
import WatchlistPage from './pages/WatchlistPage'
import AnalyticsPage from './pages/AnalyticsPage'
import AlertsPage from './pages/AlertsPage'
import JournalPage from './pages/JournalPage'
import Login from './pages/Login'
import Signup from './pages/Signup'
import { Loader2 } from 'lucide-react'

function AppContent() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  
  // Sync tab status with path
  const activeTab = (() => {
    const path = location.pathname
    if (path === '/watchlist') return 'watchlist'
    if (path === '/analytics') return 'analytics'
    if (path === '/leaderboard') return 'leaderboard'
    if (path === '/alerts') return 'alerts'
    if (path === '/journal') return 'journal'
    return 'dashboard'
  })()
  
  const [authPage, setAuthPage] = useState('login')
  const [selectedTicker, setSelectedTicker] = useState('RELIANCE.NS')

  const handleTabChange = (tab) => {
    const targetPath = tab === 'dashboard' ? '/' : `/${tab}`
    navigate(targetPath)
  }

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
        <Routes>
          <Route path="/" element={<DashboardPage initialTicker={selectedTicker} />} />
          <Route path="/watchlist" element={
            <WatchlistPage 
              onSelectTicker={(ticker) => {
                setSelectedTicker(ticker)
                handleTabChange('dashboard')
              }} 
            />
          } />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="*" element={<DashboardPage initialTicker={selectedTicker} />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  )
}
