import React, { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { KeyRound, Mail, User, AlertTriangle, CheckCircle, TrendingUp } from 'lucide-react'

export default function Signup({ onNavigateToLogin }) {
  const { signUp } = useAuth()
  
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      await signUp(email, password, username)
      setSuccess(true)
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
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md glass-panel p-8 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/10 shadow-2xl relative overflow-hidden">
        
        {/* Glow Effects */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Logo Head */}
        <div className="flex flex-col items-center mb-8 relative">
          <div className="bg-gradient-to-tr from-emerald-500 to-teal-400 p-3 rounded-2xl text-slate-950 mb-3 shadow-lg glow-green/20">
            <TrendingUp size={28} className="stroke-[2.5]" />
          </div>
          <h2 className="text-xl font-bold font-heading text-white m-0">Join StockSensei</h2>
          <p className="text-xs text-slate-500 mt-1">Get ₹10,00,000 virtual cash instantly on signup</p>
        </div>

        {/* Success Alert */}
        {success ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-400 flex items-start gap-2.5">
              <CheckCircle size={18} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-bold mb-1">Registration Initiated!</p>
                <p className="text-slate-400 font-medium">Please check your email inbox to confirm your account, then click the button below to sign in.</p>
              </div>
            </div>
            <button
              onClick={onNavigateToLogin}
              className="w-full py-3 rounded-xl bg-slate-900 border border-white/10 hover:border-emerald-500/30 text-white font-bold text-xs tracking-wider uppercase transition-all cursor-pointer"
            >
              Back to Login
            </button>
          </div>
        ) : (
          <>
            {/* Error Alert */}
            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-semibold text-rose-400 flex items-start gap-2.5">
                <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Signup Form */}
            <form onSubmit={handleSubmit} className="space-y-4 relative">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                  Trader Username
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="supertrader"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-950/80 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition-all font-semibold"
                    required
                  />
                  <User className="absolute left-3.5 top-3.5 text-slate-600" size={16} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950/80 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition-all font-semibold"
                    required
                  />
                  <Mail className="absolute left-3.5 top-3.5 text-slate-600" size={16} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                  Password
                </label>
                <div className="relative">
                  <input
                    type="password"
                    placeholder="Min. 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950/80 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition-all font-semibold"
                    required
                  />
                  <KeyRound className="absolute left-3.5 top-3.5 text-slate-600" size={16} />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-bold text-xs tracking-wider uppercase transition-all shadow-lg shadow-emerald-500/20 cursor-pointer mt-2"
              >
                {loading ? 'Creating Account...' : 'Register'}
              </button>
            </form>

            {/* Footer Link */}
            <div className="text-center mt-6 text-xs text-slate-400 relative">
              Already have an account?{' '}
              <button
                onClick={onNavigateToLogin}
                className="text-emerald-400 font-bold hover:underline cursor-pointer"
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
