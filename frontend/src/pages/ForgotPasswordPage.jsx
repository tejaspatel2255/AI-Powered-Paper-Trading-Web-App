import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, AlertTriangle, CheckCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function ForgotPasswordPage() {
  const { resetPasswordForEmail } = useAuth()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await resetPasswordForEmail(email.trim())
      setSent(true)
    } catch (err) {
      setError(err.message || 'Unable to send reset email. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-2xl p-8 space-y-5">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#00d4a8]">Reset Password</h1>
          <p className="text-xs text-[#94a3b8] mt-1">
            Enter your account email and we will send you a password reset link
          </p>
        </div>

        {sent ? (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-[#00d4a8]/30 text-xs text-[#00d4a8] flex items-start gap-2.5">
            <CheckCircle size={16} className="shrink-0 mt-0.5" />
            <span>
              If an account exists for that email, a reset link has been sent. Follow the link to set a new password (min. 8 characters).
            </span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-[#ff4757]/10 border border-[#ff4757]/20 text-xs text-[#ff4757] flex items-start gap-2">
                <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            <div>
              <label className="block text-[#94a3b8] text-sm font-medium mb-1">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-[#1a2234] border border-[#1e2d45] text-[#f1f5f9] rounded-xl h-12 pl-10 pr-4 text-sm font-semibold focus:outline-none focus:border-[#00d4a8]"
                />
                <Mail className="absolute left-3.5 top-3.5 text-[#475569]" size={16} />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <div className="text-center text-xs text-[#94a3b8]">
          <Link to="/login" className="text-[#00d4a8] hover:underline font-semibold">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  )
}
