import React, { useState } from 'react'
import { supabase } from '../supabaseClient'
import { API_BASE_URL } from '../config'

export default function OnboardingModal({ onClose }) {
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)

  const markComplete = async () => {
    localStorage.setItem('onboarding_dismissed', 'permanent')
    setLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (token) {
        await fetch(`${API_BASE_URL}/api/onboarding/complete`, {
          method: "PATCH",
          headers: { Authorization: "Bearer " + token }
        })
      }
    } catch (err) {
      console.error("Failed to set onboarding as completed:", err)
    } finally {
      setLoading(false)
      onClose()
    }
  }

  const handlePermanentDismiss = async () => {
    localStorage.setItem('onboarding_dismissed', 'permanent')
    await markComplete() // reuse existing markComplete function
    onClose()           // reuse existing onClose/close function
  }

  const handleSnoozeDismiss = () => {
    sessionStorage.setItem('onboarding_snoozed', 'true')
    onClose()
  }

  const handleSkip = () => {
    onClose()
  }

  const nextStep = () => {
    if (step < 5) {
      setStep(prev => prev + 1)
    } else {
      markComplete()
    }
  }

  const prevStep = () => {
    if (step > 1) {
      setStep(prev => prev - 1)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-[#111827] border border-[#1e2d45] rounded-2xl p-8 shadow-2xl relative flex flex-col justify-between min-h-[480px] text-white">

        {/* Header: Progress & Step Counter */}
        <div className="flex items-center justify-between mb-6">
          {/* Progress dots */}
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <span
                key={s}
                className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${s <= step ? 'bg-[#00d4a8] scale-110' : 'bg-[#1a2234] border border-[#1e2d45]'
                  }`}
              />
            ))}
          </div>
          {/* Step text */}
          <span className="text-xs font-bold text-[#94a3b8] font-mono">
            Step {step} of 5
          </span>
        </div>

        {/* Step Contents */}
        <div className="flex-1 flex flex-col justify-center transition-all duration-300">
          {step === 1 && (
            <div className="text-center space-y-4 animate-fade-in">
              <h2 className="text-2xl font-bold font-heading text-[#f1f5f9]">Welcome to StockSensei! 🚀</h2>
              <div className="text-5xl my-6">📈</div>
              <p className="text-[#94a3b8] text-sm leading-relaxed max-w-sm mx-auto">
                Practice stock trading with <span className="text-[#00d4a8] font-bold font-mono">₹10,00,000</span> of virtual money.
                No real money. No risk. Just pure market learning.
              </p>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-xl font-bold font-heading text-[#f1f5f9] text-center">What is Paper Trading? 📚</h2>
              <p className="text-[#94a3b8] text-xs text-center leading-relaxed mb-4">
                Paper trading means buying and selling stocks with virtual money at real market prices. It's how beginners learn trading without any financial risk.
              </p>
              <div className="space-y-2">
                <div className="flex items-center gap-3 p-3 bg-[#1a2234]/40 rounded-xl border border-[#1e2d45]">
                  <span className="text-base text-[#00d4a8]">✅</span>
                  <span className="text-xs text-[#f1f5f9] font-medium">Real NSE/BSE stock prices streaming live</span>
                </div>
                <div className="flex items-center gap-3 p-3 bg-[#1a2234]/40 rounded-xl border border-[#1e2d45]">
                  <span className="text-base text-[#00d4a8]">✅</span>
                  <span className="text-xs text-[#f1f5f9] font-medium">Virtual ₹10,00,000 starting cash balance</span>
                </div>
                <div className="flex items-center gap-3 p-3 bg-[#1a2234]/40 rounded-xl border border-[#1e2d45]">
                  <span className="text-base text-[#00d4a8]">✅</span>
                  <span className="text-xs text-[#f1f5f9] font-medium">AI signals to guide your market trades</span>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-xl font-bold font-heading text-[#f1f5f9] text-center">Make Your First Trade 💰</h2>
              <p className="text-[#94a3b8] text-xs text-center leading-relaxed mb-4">
                Follow this simple step-by-step flow to start trading:
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-[#1a2234]/40 border border-[#1e2d45] rounded-xl flex flex-col justify-between">
                  <span className="text-[#94a3b8] font-bold mb-1">Step A: 🔍</span>
                  <span className="text-[#f1f5f9] font-semibold">Search any stock (e.g. RELIANCE, TCS, INFY)</span>
                </div>
                <div className="p-3 bg-[#1a2234]/20 border border-[#1e2d45]/70 rounded-xl flex flex-col justify-between">
                  <span className="text-[#94a3b8] font-bold mb-1">Step B: 📊</span>
                  <span className="text-[#f1f5f9] font-semibold">Check the AI signal (BUY / HOLD / SELL)</span>
                </div>
                <div className="p-3 bg-[#1a2234]/20 border border-[#1e2d45]/70 rounded-xl flex flex-col justify-between">
                  <span className="text-[#94a3b8] font-bold mb-1">Step C: 💵</span>
                  <span className="text-[#f1f5f9] font-semibold">Enter quantity & click buy to execute</span>
                </div>
                <div className="p-3 bg-[#1a2234]/20 border border-[#1e2d45]/70 rounded-xl flex flex-col justify-between">
                  <span className="text-[#94a3b8] font-bold mb-1">Step D: 📈</span>
                  <span className="text-[#f1f5f9] font-semibold">Track P&L and watch your portfolio grow!</span>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-xl font-bold font-heading text-[#f1f5f9] text-center">Understanding AI Signals 🤖</h2>
              <p className="text-[#94a3b8] text-xs text-center leading-relaxed">
                Our Random Forest AI analyzes 5 technical indicators to predict the best time to trade.
              </p>
              <div className="grid grid-cols-3 gap-2 py-2">
                <div className="p-2.5 bg-[#00d4a8]/10 border border-[#00d4a8]/20 rounded-xl text-center">
                  <div className="text-base mb-1">🟢</div>
                  <span className="font-bold text-[10px] text-[#00d4a8] block mb-0.5 font-mono">BUY</span>
                  <p className="text-[9px] text-[#94a3b8] leading-tight">Strong buying opportunity</p>
                </div>
                <div className="p-2.5 bg-[#ffa502]/10 border border-[#ffa502]/20 rounded-xl text-center">
                  <div className="text-base mb-1">🟡</div>
                  <span className="font-bold text-[10px] text-[#ffa502] block mb-0.5 font-mono">HOLD</span>
                  <p className="text-[9px] text-[#94a3b8] leading-tight">Wait and monitor market</p>
                </div>
                <div className="p-2.5 bg-[#ff4757]/10 border border-[#ff4757]/20 rounded-xl text-center">
                  <div className="text-base mb-1">🔴</div>
                  <span className="font-bold text-[10px] text-[#ff4757] block mb-0.5 font-mono">SELL</span>
                  <p className="text-[9px] text-[#94a3b8] leading-tight">Consider exiting position</p>
                </div>
              </div>
              <p className="text-[10px] text-[#475569] text-center leading-normal mt-2">
                💡 Click <span className="text-[#00d4a8] font-semibold">"Why this signal?"</span> on any stock to view detailed technical explanations powered by Groq LLaMA.
              </p>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-xl font-bold font-heading text-[#f1f5f9] text-center">You're All Set! 🎉</h2>
              <p className="text-[#94a3b8] text-xs text-center leading-relaxed">
                Your virtual portfolio of ₹10,00,000 is ready. Start exploring features:
              </p>
              <div className="grid grid-cols-2 gap-2 text-[10px] py-1">
                <div className="p-2.5 bg-[#1a2234]/40 border border-[#1e2d45] rounded-xl">
                  <span className="font-bold text-[#f1f5f9] block mb-0.5">📰 Live News</span>
                  <p className="text-[#94a3b8]">Stay updated with stock news</p>
                </div>
                <div className="p-2.5 bg-[#1a2234]/40 border border-[#1e2d45] rounded-xl">
                  <span className="font-bold text-[#f1f5f9] block mb-0.5">⭐ Watchlist</span>
                  <p className="text-[#94a3b8]">Track your favorite stocks</p>
                </div>
                <div className="p-2.5 bg-[#1a2234]/40 border border-[#1e2d45] rounded-xl">
                  <span className="font-bold text-[#f1f5f9] block mb-0.5">🔔 Alerts</span>
                  <p className="text-[#94a3b8]">Get notified on price targets</p>
                </div>
                <div className="p-2.5 bg-[#1a2234]/40 border border-[#1e2d45] rounded-xl">
                  <span className="font-bold text-[#f1f5f9] block mb-0.5">📓 Journal</span>
                  <p className="text-[#94a3b8]">Track your trading psychology</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="mt-8 space-y-4">
          <div className="flex gap-3">
            {step > 1 && (
              <button
                onClick={prevStep}
                className="px-5 py-2.5 bg-[#1a2234] hover:bg-[#1e2d45] border border-[#1e2d45] rounded-xl font-bold text-xs cursor-pointer transition-colors text-[#94a3b8] hover:text-[#f1f5f9]"
              >
                ← Back
              </button>
            )}
            <button
              onClick={nextStep}
              disabled={loading}
              className="flex-1 py-2.5 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold rounded-xl text-xs cursor-pointer shadow-lg shadow-[#00d4a8]/10 transition-colors text-center"
            >
              {loading ? 'FINISHING...' : step === 5 ? "Start Trading! 🚀" : "Next →"}
            </button>
          </div>

          <div className="flex flex-col items-center gap-3 mt-4">
            <div className="flex gap-3">
              <button
                onClick={handlePermanentDismiss}
                className="px-4 py-2 bg-[#1a2234] border border-[#1e2d45] hover:border-[#00d4a8]/30 hover:bg-[#1e2d45] text-[#94a3b8] hover:text-[#f1f5f9] text-xs font-bold rounded-lg cursor-pointer transition-colors"
              >
                Don't show again
              </button>
              <button
                onClick={handleSnoozeDismiss}
                className="px-4 py-2 bg-[#1a2234] border border-[#1e2d45] hover:border-[#00d4a8]/30 hover:bg-[#1e2d45] text-[#94a3b8] hover:text-[#f1f5f9] text-xs font-bold rounded-lg cursor-pointer transition-colors"
              >
                Remind me later
              </button>
            </div>
            <button
              onClick={handleSkip}
              className="text-[#475569] hover:text-[#94a3b8] text-xs underline cursor-pointer transition-colors"
            >
              Skip for now
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}
