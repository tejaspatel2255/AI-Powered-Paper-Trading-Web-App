import React, { useState } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import Leaderboard from './pages/Leaderboard'
import Login from './pages/Login'
import Signup from './pages/Signup'
import { Loader2 } from 'lucide-react'

function AppContent() {
  const { user, loading } = useAuth()
  const [activeTab, setActiveTab] = useState('dashboard') // 'dashboard' | 'leaderboard'
  const [authPage, setAuthPage] = useState('login') // 'login' | 'signup'

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0f19] flex flex-col items-center justify-center gap-3">
        <Loader2 className="animate-spin text-emerald-400" size={36} />
        <span className="text-sm text-slate-400 font-medium tracking-wide">Connecting to trading platform...</span>
      </div>
    )
  }

  // Unauthenticated Flow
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
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="container mx-auto">
        {activeTab === 'dashboard' ? (
          <Dashboard />
        ) : (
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
