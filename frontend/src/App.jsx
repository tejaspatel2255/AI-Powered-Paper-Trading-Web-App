import React, { Suspense, lazy, useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { FeedbackProvider } from './context/FeedbackContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ConsentBanner from './components/ConsentBanner'
import OnboardingModal from './components/OnboardingModal'
import ErrorBoundary from './components/ErrorBoundary'
import PWAInstallBanner from './components/PWAInstallBanner'
import AIChatAssistant from './components/AIChatAssistant'
import { Loader2 } from 'lucide-react'
import { supabase } from './supabaseClient'
import { API_BASE_URL } from './config'
import { fetchWithTimeout, warmUpBackend } from './utils/api'
import { runOneTimePurge } from './utils/cache'
import { getAnalyticsConsent, setAnalyticsConsent } from './utils/analytics'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const Login = lazy(() => import('./pages/Login'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'))
const TermsPage = lazy(() => import('./pages/TermsPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const WatchlistPage = lazy(() => import('./pages/WatchlistPage'))
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'))
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'))
const AlertsPage = lazy(() => import('./pages/AlertsPage'))
const JournalPage = lazy(() => import('./pages/JournalPage'))
const CopyTradingPage = lazy(() => import('./pages/CopyTradingPage'))
const PortfolioPage = lazy(() => import('./pages/PortfolioPage'))
const ScreenerPage = lazy(() => import('./pages/ScreenerPage'))
const EarningsPage = lazy(() => import('./pages/EarningsPage'))
const MarketSummaryPage = lazy(() => import('./pages/MarketSummaryPage'))
const ComparePage = lazy(() => import('./pages/ComparePage'))
const HeatmapPage = lazy(() => import('./pages/HeatmapPage'))
const GuidePage = lazy(() => import('./pages/GuidePage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

const API_URL = API_BASE_URL

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-center px-4">
      <Loader2 className="animate-spin text-[#00d4a8]" size={30} />
      <span className="text-xs text-[#94a3b8] font-medium">Loading view...</span>
    </div>
  )
}

function AppContent() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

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
  const [isWakingUp, setIsWakingUp] = useState(false)
  const [showConsentBanner, setShowConsentBanner] = useState(() => getAnalyticsConsent() === null)

  const isMockMode = !import.meta.env.PROD && import.meta.env.VITE_USE_MOCK === 'true'

  useEffect(() => {
    runOneTimePurge()
    warmUpBackend()
    let wasHealthy = false
    const wakeupTimer = setTimeout(() => {
      if (!wasHealthy) setIsWakingUp(true)
    }, 2000)

    fetchWithTimeout(`${API_URL}/health`)
      .then(() => {
        wasHealthy = true
        setIsWakingUp(false)
      })
      .catch(() => {
        setIsWakingUp(false)
      })
      .finally(() => {
        clearTimeout(wakeupTimer)
      })

    return () => clearTimeout(wakeupTimer)
  }, [])

  useEffect(() => {
    const checkOnboarding = async () => {
      if (localStorage.getItem('onboarding_dismissed') === 'permanent') return
      if (sessionStorage.getItem('onboarding_snoozed') === 'true') return
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const token = session?.access_token
        if (!token) return
        const res = await fetchWithTimeout(`${API_URL}/api/onboarding/status`, {
          headers: { Authorization: 'Bearer ' + token },
        })
        if (res.ok) {
          const data = await res.json()
          if (!data.completed) setShowOnboarding(true)
        }
      } catch (e) {
        console.error('Onboarding check failed:', e)
      }
    }

    if (user) {
      const timer = setTimeout(checkOnboarding, 1500)
      return () => clearTimeout(timer)
    }
  }, [user])

  const handleTabChange = (tab) => {
    const targetPath = tab === 'dashboard' ? '/dashboard' : `/${tab}`
    navigate(targetPath)
  }

  const reopenConsent = () => {
    setAnalyticsConsent(null)
    setShowConsentBanner(true)
  }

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

  const mockBanner = isMockMode ? (
    <div
      role="status"
      className="bg-[#ffa502] text-[#0a0f1e] text-center text-xs font-extrabold tracking-wider uppercase py-1.5 px-4"
    >
      MOCK DATA — Development Mock API Interceptor Active (Not Live Market Data)
    </div>
  ) : null

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0a0f1e] flex flex-col justify-between">
        {mockBanner}
        <div className="flex-1">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route
                path="/login"
                element={
                  <div className="py-12">
                    <Login onNavigateToSignup={() => navigate('/register')} />
                  </div>
                }
              />
              <Route
                path="/register"
                element={
                  <div className="py-12">
                    <RegisterPage onNavigateToLogin={() => navigate('/login')} />
                  </div>
                }
              />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/guide" element={<GuidePage />} />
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
          </Suspense>
        </div>
        <Footer onOpenConsent={reopenConsent} />
        <ConsentBanner visible={showConsentBanner} onResolve={() => setShowConsentBanner(false)} />
        <PWAInstallBanner />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0a0f1e] flex flex-col justify-between">
      {mockBanner}
      <div>
        <Navbar activeTab={activeTab} setActiveTab={handleTabChange} />

        <main className="w-full">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/login" element={<Navigate to="/dashboard" replace />} />
              <Route path="/register" element={<Navigate to="/dashboard" replace />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />

              <Route path="/dashboard" element={<DashboardPage initialTicker={selectedTicker} onTickerChange={setSelectedTicker} />} />
              <Route
                path="/watchlist"
                element={
                  <WatchlistPage
                    onSelectTicker={(ticker) => {
                      setSelectedTicker(ticker)
                      handleTabChange('dashboard')
                    }}
                  />
                }
              />
              <Route path="/alerts" element={<AlertsPage />} />
              <Route path="/journal" element={<JournalPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/leaderboard" element={<LeaderboardPage />} />
              <Route path="/copy-trading" element={<CopyTradingPage />} />
              <Route
                path="/portfolio"
                element={
                  <PortfolioPage
                    onSelectTicker={(ticker) => {
                      setSelectedTicker(ticker)
                      handleTabChange('dashboard')
                    }}
                  />
                }
              />
              <Route
                path="/screener"
                element={
                  <ScreenerPage
                    onSelectTicker={(ticker) => {
                      setSelectedTicker(ticker)
                      handleTabChange('dashboard')
                    }}
                  />
                }
              />
              <Route
                path="/earnings"
                element={
                  <EarningsPage
                    onSelectTicker={(ticker) => {
                      setSelectedTicker(ticker)
                      handleTabChange('dashboard')
                    }}
                  />
                }
              />
              <Route path="/market-summary" element={<MarketSummaryPage />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/heatmap" element={<HeatmapPage />} />
              <Route path="/guide" element={<GuidePage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </main>
      </div>

      {showOnboarding && <OnboardingModal onComplete={() => setShowOnboarding(false)} />}

      <Footer onOpenConsent={reopenConsent} />
      <ConsentBanner visible={showConsentBanner} onResolve={() => setShowConsentBanner(false)} />
      <AIChatAssistant tickerContext={activeTab === 'dashboard' ? selectedTicker : ''} />
      <PWAInstallBanner />
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <FeedbackProvider>
            <AppContent />
          </FeedbackProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
