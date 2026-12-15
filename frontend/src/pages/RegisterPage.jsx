import React, { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useAnalytics } from '../hooks/useAnalytics'
import { KeyRound, Mail, User, AlertTriangle, CheckCircle } from 'lucide-react'

export default function RegisterPage({ onNavigateToLogin }) {
  const { signUp } = useAuth()
  const { track, identify } = useAnalytics()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()

    const cleanUsername = username.trim()
    const reserved = new Set([
      'admin', 'administrator', 'root', 'system', 'support',
      'moderator', 'mod', 'stocksensei', 'api', 'null',
      'undefined', 'anonymous', 'trader', 'help', 'security',
    ])
    if (!/^[A-Za-z0-9_]{3,20}$/.test(cleanUsername)) {
      setError('Username must be 3-20 characters using only letters, numbers, and underscores.')
      return
    }
    if (reserved.has(cleanUsername.toLowerCase())) {
      setError('That username is reserved. Please choose another.')
      return
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      const data = await signUp(email, password, cleanUsername)
      setSuccess(true)

      // Track user registration (never send email in identify)
      const registeredUser = data?.user
      if (registeredUser) {
        track('user_registered')
        identify(registeredUser.id)
      } else {
        track('user_registered')
      }

      // Reset form
      setUsername('')
      setEmail('')
      setPassword('')
    } catch (err) {
      setError(err.message || 'Failed to complete registration. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4" style={{ background: 'radial-gradient(ellipse at top, #0d1f3c 0%, #0a0f1e 70%)' }}>
      <div className="w-full max-w-md bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-2xl shadow-black/50 p-8 relative overflow-hidden">

        {/* Glow Effects */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-[#00d4a8]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-[#3b82f6]/10 rounded-full blur-3xl pointer-events-none" />

        {/* Logo */}
        <div className="flex flex-col items-center mb-8 relative">
          <div className="relative mb-4">
            <div className="absolute inset-0 bg-[#00d4a8]/15 blur-2xl scale-110 rounded-full" />
            <img 
              src="/stocksensei_logo.png" 
              alt="StockSensei Logo" 
              className="relative h-32 w-32 object-contain drop-shadow-2xl" 
            />
          </div>
          <h2 className="text-[#00d4a8] text-2xl font-bold font-heading m-0 tracking-tight">StockSensei</h2>
          <p className="text-xs text-[#94a3b8] mt-1">Get ₹10,00,000 virtual cash instantly on signup</p>
        </div>

        {/* Success Alert */}
        {success ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-[#00c896]/20 text-xs font-semibold text-[#00c896] flex items-start gap-2.5">
              <CheckCircle size={18} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-bold mb-1">Registration Initiated!</p>
                <p className="text-[#94a3b8] font-medium">Please check your email inbox to confirm your account, then click the button below to sign in.</p>
              </div>
            </div>
            <button
              onClick={onNavigateToLogin}
              className="w-full h-12 bg-[#1a2234] border border-[#1e2d45] hover:border-[#00d4a8]/30 text-[#f1f5f9] font-bold text-xs tracking-wider uppercase transition-all cursor-pointer rounded-xl"
            >
              Back to Login
            </button>
          </div>
        ) : (
          <>
            {/* Error Alert */}
            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-[#ff4757]/10 border border-[#ff4757]/20 text-xs font-semibold text-[#ff4757] flex items-start gap-2.5">
                <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Signup Form */}
            <form onSubmit={handleSubmit} className="space-y-4 relative">
              <div>
                <label className="block text-[#94a3b8] text-sm font-medium mb-1">
                  Trader Username
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="supertrader"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-[#1a2234] border border-[#1e2d45] text-[#f1f5f9] placeholder-[#475569] focus:border-[#00d4a8] focus:ring-1 focus:ring-[#00d4a8] rounded-xl h-12 pl-10 pr-4 text-sm font-semibold focus:outline-none transition-all"
                    required
                  />
                  <User className="absolute left-3.5 top-3.5 text-[#475569]" size={16} />
                </div>
              </div>

              <div>
                <label className="block text-[#94a3b8] text-sm font-medium mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#1a2234] border border-[#1e2d45] text-[#f1f5f9] placeholder-[#475569] focus:border-[#00d4a8] focus:ring-1 focus:ring-[#00d4a8] rounded-xl h-12 pl-10 pr-4 text-sm font-semibold focus:outline-none transition-all"
                    required
                  />
                  <Mail className="absolute left-3.5 top-3.5 text-[#475569]" size={16} />
                </div>
              </div>

              <div>
                <label className="block text-[#94a3b8] text-sm font-medium mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type="password"
                    minLength={8}
                    placeholder="Min. 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#1a2234] border border-[#1e2d45] text-[#f1f5f9] placeholder-[#475569] focus:border-[#00d4a8] focus:ring-1 focus:ring-[#00d4a8] rounded-xl h-12 pl-10 pr-4 text-sm font-semibold focus:outline-none transition-all"
                    required
                  />
                  <KeyRound className="absolute left-3.5 top-3.5 text-[#475569]" size={16} />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold rounded-xl transition-colors shadow-lg shadow-[#00d4a8]/20 cursor-pointer mt-2"
              >
                {loading ? 'Creating Account...' : 'Register'}
              </button>
            </form>

            {/* Footer Link */}
            <div className="text-center mt-6 text-xs text-[#94a3b8] relative">
              Already have an account?{' '}
              <button
                onClick={onNavigateToLogin}
                className="text-[#00d4a8] hover:text-[#00c896] font-bold cursor-pointer bg-transparent border-none p-0"
              >
                Sign In
              </button>
            </div>
          </>
        )}

      </div>
    </div>
  )
}
