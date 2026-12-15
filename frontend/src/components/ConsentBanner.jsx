import React from 'react'
import { ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { initAnalyticsIfConsented, setAnalyticsConsent } from '../utils/analytics'

export default function ConsentBanner({ visible, onResolve }) {
  if (!visible) return null

  const handleAccept = () => {
    setAnalyticsConsent('granted')
    initAnalyticsIfConsented()
    if (onResolve) onResolve('granted')
  }

  const handleDecline = () => {
    setAnalyticsConsent('denied')
    if (onResolve) onResolve('denied')
  }

  return (
    <div
      role="region"
      aria-label="Analytics consent"
      className="fixed bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-md z-[65] bg-[#111827] border border-[#1e2d45] rounded-2xl p-4 shadow-2xl text-xs text-[#cbd5e1]"
    >
      <div className="flex items-start gap-2.5">
        <ShieldCheck size={18} className="text-[#00d4a8] shrink-0 mt-0.5" />
        <div className="space-y-2">
          <p className="font-bold text-[#f1f5f9]">Privacy & Optional Analytics</p>
          <p className="text-[#94a3b8] leading-relaxed">
            StockSensei uses essential storage for authentication and caching. With your consent, we send privacy-safe feature telemetry (no email or autocapture).{' '}
            <Link to="/privacy" className="text-[#00d4a8] underline">
              Privacy Policy
            </Link>
          </p>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleAccept}
              className="px-3.5 py-1.5 rounded-lg bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold cursor-pointer"
            >
              Accept Analytics
            </button>
            <button
              type="button"
              onClick={handleDecline}
              className="px-3.5 py-1.5 rounded-lg bg-[#1a2234] hover:bg-[#1e2d45] text-[#cbd5e1] border border-[#1e2d45] font-semibold cursor-pointer"
            >
              Decline
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
