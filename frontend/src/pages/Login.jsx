import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { KeyRound, Mail, AlertTriangle } from 'lucide-react'

export default function Login({ onNavigateToSignup }) {
  const { signIn } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      await signIn(email, password)
      // Success will trigger AuthContext session state update which flips routing in App.jsx
    } catch (err) {
      setError(err.message || 'Invalid login credentials. Please try again.')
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
          <p className="text-xs text-[#94a3b8] mt-1">Sign in to resume virtual stock trading</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-[#ff4757]/10 border border-[#ff4757]/20 text-xs font-semibold text-[#ff4757] flex items-start gap-2.5">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4 relative">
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
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#1a2234] border border-[#1e2d45] text-[#f1f5f9] placeholder-[#475569] focus:border-[#00d4a8] focus:ring-1 focus:ring-[#00d4a8] rounded-xl h-12 pl-10 pr-4 text-sm font-semibold focus:outline-none transition-all"
                required
              />
              <KeyRound className="absolute left-3.5 top-3.5 text-[#475569]" size={16} />
            </div>
            <div className="flex justify-end mt-1.5">
              <Link to="/forgot-password" className="text-xs text-[#00d4a8] hover:text-[#00c896] font-semibold">
                Forgot password?
              </Link>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold rounded-xl transition-colors shadow-lg shadow-[#00d4a8]/20 cursor-pointer mt-2"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {/* Footer Link */}
        <div className="text-center mt-6 text-xs text-[#94a3b8] relative">
          Don't have an account?{' '}
          <button
            onClick={onNavigateToSignup}
            className="text-[#00d4a8] hover:text-[#00c896] font-bold cursor-pointer"
          >
            Create account
          </button>
        </div>

      </div>
    </div>
  )
}
