import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { KeyRound, AlertTriangle, CheckCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function ResetPasswordPage() {
  const { updatePassword } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    setError(null)
    try {
      await updatePassword(password)
      setDone(true)
      setTimeout(() => navigate('/login'), 1500)
    } catch (err) {
      setError(err.message || 'Unable to update password. Please request a new reset link.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-2xl p-8 space-y-5">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#00d4a8]">Choose New Password</h1>
          <p className="text-xs text-[#94a3b8] mt-1">Minimum 8 characters required</p>
        </div>

        {done ? (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-[#00d4a8]/30 text-xs text-[#00d4a8] flex items-center gap-2">
            <CheckCircle size={16} />
            <span>Password updated! Redirecting to login...</span>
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
              <label className="block text-[#94a3b8] text-sm font-medium mb-1">New Password</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="w-full bg-[#1a2234] border border-[#1e2d45] text-[#f1f5f9] rounded-xl h-12 pl-10 pr-4 text-sm font-semibold focus:outline-none focus:border-[#00d4a8]"
                />
                <KeyRound className="absolute left-3.5 top-3.5 text-[#475569]" size={16} />
              </div>
            </div>

            <div>
              <label className="block text-[#94a3b8] text-sm font-medium mb-1">Confirm Password</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full bg-[#1a2234] border border-[#1e2d45] text-[#f1f5f9] rounded-xl h-12 pl-10 pr-4 text-sm font-semibold focus:outline-none focus:border-[#00d4a8]"
                />
                <KeyRound className="absolute left-3.5 top-3.5 text-[#475569]" size={16} />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Updating Password...' : 'Update Password'}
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
