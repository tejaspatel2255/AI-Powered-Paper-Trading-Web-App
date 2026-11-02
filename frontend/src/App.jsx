import React, { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'
import DashboardPage from './pages/DashboardPage'
import LeaderboardPage from './pages/LeaderboardPage'
import WatchlistPage from './pages/WatchlistPage'
import AnalyticsPage from './pages/AnalyticsPage'
import AlertsPage from './pages/AlertsPage'
import JournalPage from './pages/JournalPage'
import CopyTradingPage from './pages/CopyTradingPage'
import PortfolioPage from './pages/PortfolioPage'
import Login from './pages/Login'
import RegisterPage from './pages/RegisterPage'
import OnboardingModal from './components/OnboardingModal'
import { Loader2 } from 'lucide-react'
import { supabase } from './supabaseClient'
import { API_BASE_URL } from './config'
import { fetchWithTimeout, warmUpBackend } from './utils/api'
import { runOneTimePurge } from './utils/cache'

// Import 6 new Phase 4 pages
import ScreenerPage from './pages/ScreenerPage'
import EarningsPage from './pages/EarningsPage'
import MarketSummaryPage from './pages/MarketSummaryPage'
import ComparePage from './pages/ComparePage'
import HeatmapPage from './pages/HeatmapPage'
import GuidePage from './pages/GuidePage'


// Import new elements
import ErrorBoundary from './components/ErrorBoundary'
import LandingPage from './pages/LandingPage'
import NotFoundPage from './pages/NotFoundPage'
import PWAInstallBanner from './components/PWAInstallBanner'
import AIChatAssistant from './components/AIChatAssistant'


const API_URL = API_BASE_URL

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
    if (path === '/copy-trading') return 'copy-trading'
    if (path === '/portfolio') return 'portfolio'
    if (path === '/screener') return 'screener'
    if (path === '/earnings') return 'earnings'
    if (path === '/market-summary') return 'market-summary'
    if (path === '/compare') return 'compare'
    if (path === '/heatmap') return 'heatmap'
    if (path === '/guide') return 'guide'
    return 'dashboard'
  })()
  
  const [selectedTicker, setSelectedTicker] = useState('RELIANCE.NS')
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [onboardingChecked, setOnboardingChecked] = useState(false)
  const [isWakingUp, setIsWakingUp] = useState(false)

  useEffect(() => {
    runOneTimePurge()
    warmUpBackend()
    let wasHealthy = false
    const wakeupTimer = setTimeout(() => {
      if (!wasHealthy) {
        setIsWakingUp(true)
      }
    }, 2000)

    fetchWithTimeout(`${API_URL}/health`)
      .then(() => {
        wasHealthy = true
        setIsWakingUp(false)
      })
      .catch(() => {
        // Even on error, clear the state since we finished waiting
        setIsWakingUp(false)
      })
      .finally(() => {
        clearTimeout(wakeupTimer)
      })

    return () => clearTimeout(wakeupTimer)
  }, [])

  useEffect(() => {
    const checkOnboarding = async () => {
      // Check localStorage first (permanent dismiss)
      if (localStorage.getItem('onboarding_dismissed') === 'permanent') {
        setOnboardingChecked(true)
        return
      }
      // Check sessionStorage (snoozed for session)
      if (sessionStorage.getItem('onboarding_snoozed') === 'true') {
        setOnboardingChecked(true)
        return
      }
      // Check API status
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const token = session?.access_token
        if (!token) {
          setOnboardingChecked(true)
          return
        }
        const res = await fetchWithTimeout(`${API_URL}/api/onboarding/status`, {
          headers: { Authorization: "Bearer " + token }
        })
        if (res.ok) {
          const data = await res.json()
          if (!data.completed) {
            setShowOnboarding(true)
          }
        }
      } catch (e) {
        console.error('Onboarding check failed:', e)
      }
      setOnboardingChecked(true)
    }
    
    // Only check if user is logged in
    // Run after a short delay to let auth initialize
    if (user) {
      const timer = setTimeout(checkOnboarding, 1500)
      return () => clearTimeout(timer)
    }
  }, [user])

  const handleTabChange = (tab) => {
    const targetPath = tab === 'dashboard' ? '/dashboard' : `/${tab}`
    navigate(targetPath)
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0f1e] flex flex-col items-center justify-center gap-3 text-center px-4">
        <Loader2 className="animate-spin text-[#00d4a8]" size={36} />
        <span className="text-sm text-[#94a3b8] font-medium tracking-wide">Connecting to trading platform...</span>
        {isWakingUp && (
          <span className="text-xs text-[#ffa502] font-semibold mt-2 max-w-md animate-pulse">
            ⚠️ Waking up the server, this can take up to a minute on first load.
          </span>
        )}
      </div>
    )
  }

  // Unauthenticated Flow
  if (!user) {
    return (
      <div className="min-h-screen bg-[#0a0f1e]">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={
            <div className="py-12">
              <Login onNavigateToSignup={() => navigate('/register')} />
            </div>
          } />
          <Route path="/register" element={
            <div className="py-12">
              <RegisterPage onNavigateToLogin={() => navigate('/login')} />
            </div>
          } />
          <Route path="/guide" element={<div className="container mx-auto px-4 py-8"><GuidePage /></div>} />
          <Route path="/dashboard" element={<Navigate to="/login" replace />} />
          <Route path="/watchlist" element={<Navigate to="/login" replace />} />
          <Route path="/alerts" element={<Navigate to="/login" replace />} />
          <Route path="/journal" element={<Navigate to="/login" replace />} />
          <Route path="/analytics" element={<Navigate to="/login" replace />} />
          <Route path="/leaderboard" element={<Navigate to="/login" replace />} />
          <Route path="/copy-trading" element={<Navigate to="/login" replace />} />
          <Route path="/portfolio" element={<Navigate to="/login" replace />} />
          <Route path="/screener" element={<Navigate to="/login" replace />} />
          <Route path="/earnings" element={<Navigate to="/login" replace />} />
          <Route path="/market-summary" element={<Navigate to="/login" replace />} />
          <Route path="/compare" element={<Navigate to="/login" replace />} />
          <Route path="/heatmap" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        <PWAInstallBanner />
      </div>
    )
  }

  // Authenticated Flow
  return (
    <div className="min-h-screen bg-[#0a0f1e]">
      <Navbar activeTab={activeTab} setActiveTab={handleTabChange} />
      
      <main className="container mx-auto">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<Navigate to="/dashboard" replace />} />
          <Route path="/register" element={<Navigate to="/dashboard" replace />} />
          
          <Route path="/dashboard" element={<DashboardPage initialTicker={selectedTicker} />} />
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
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/copy-trading" element={<CopyTradingPage />} />
          <Route path="/portfolio" element={
            <PortfolioPage 
              onSelectTicker={(ticker) => {
                setSelectedTicker(ticker)
                handleTabChange('dashboard')
              }}
            />
          } />
          <Route path="/screener" element={
            <ScreenerPage 
              onSelectTicker={(ticker) => {
                setSelectedTicker(ticker)
                handleTabChange('dashboard')
              }} 
            />
          } />
          <Route path="/earnings" element={
            <EarningsPage 
              onSelectTicker={(ticker) => {
                setSelectedTicker(ticker)
                handleTabChange('dashboard')
              }} 
            />
          } />
          <Route path="/market-summary" element={<MarketSummaryPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/heatmap" element={<HeatmapPage />} />
          <Route path="/guide" element={<GuidePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      {showOnboarding && (

        <OnboardingModal 
          onComplete={() => setShowOnboarding(false)} 
        />
      )}

      <AIChatAssistant />
      <PWAInstallBanner />
    </div>
  )
}


export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
