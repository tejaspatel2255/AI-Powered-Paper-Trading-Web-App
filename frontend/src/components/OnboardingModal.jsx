import React, { useState } from 'react'
import { supabase } from '../supabaseClient'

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
        await fetch("http://localhost:8000/api/onboarding/complete", {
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
      <div className="max-w-lg w-full bg-gray-800 rounded-2xl p-8 border border-gray-700 shadow-2xl relative flex flex-col justify-between min-h-[480px] text-white">

        {/* Header: Progress & Step Counter */}
        <div className="flex items-center justify-between mb-6">
          {/* Progress dots */}
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <span
                key={s}
                className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${s <= step ? 'bg-emerald-500 scale-110' : 'bg-gray-600'
                  }`}
              />
            ))}
          </div>
          {/* Step text */}
          <span className="text-xs font-semibold text-gray-400">
            Step {step} of 5
          </span>
        </div>

        {/* Step Contents */}
        <div className="flex-1 flex flex-col justify-center transition-all duration-300">
          {step === 1 && (
            <div className="text-center space-y-4 animate-fade-in">
              <h2 className="text-2xl font-bold font-heading">Welcome to StockSensei! 🚀</h2>
              <div className="text-5xl my-6">📈</div>
              <p className="text-gray-300 text-sm leading-relaxed max-w-sm mx-auto">
                Practice stock trading with <span className="text-emerald-400 font-bold">₹10,00,000</span> of virtual money.
                No real money. No risk. Just pure market learning.
              </p>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-xl font-bold font-heading text-center">What is Paper Trading? 📚</h2>
              <p className="text-gray-300 text-xs text-center leading-relaxed mb-4">
                Paper trading means buying and selling stocks with virtual money at real market prices. It's how beginners learn trading without any financial risk.
              </p>
              <div className="space-y-2">
                <div className="flex items-center gap-3 p-3 bg-gray-900/60 rounded-xl border border-white/5">
                  <span className="text-base text-emerald-400">✅</span>
                  <span className="text-xs text-gray-200 font-medium">Real NSE/BSE stock prices streaming live</span>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gray-900/60 rounded-xl border border-white/5">
                  <span className="text-base text-emerald-400">✅</span>
                  <span className="text-xs text-gray-200 font-medium">Virtual ₹10,00,000 starting cash balance</span>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gray-900/60 rounded-xl border border-white/5">
                  <span className="text-base text-emerald-400">✅</span>
                  <span className="text-xs text-gray-200 font-medium">AI signals to guide your market trades</span>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-xl font-bold font-heading text-center">Make Your First Trade 💰</h2>
              <p className="text-gray-300 text-xs text-center leading-relaxed mb-4">
                Follow this simple step-by-step flow to start trading:
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-gray-900/60 rounded-xl border border-white/5 flex flex-col justify-between">
                  <span className="text-gray-400 font-bold mb-1">Step A: 🔍</span>
                  <span className="text-gray-200 font-semibold">Search any stock (e.g. RELIANCE, TCS, INFY)</span>
                </div>
                <div className="p-3 bg-gray-950/40 rounded-xl border border-white/5 flex flex-col justify-between">
                  <span className="text-gray-400 font-bold mb-1">Step B: 📊</span>
                  <span className="text-gray-200 font-semibold">Check the AI signal (BUY / HOLD / SELL)</span>
                </div>
                <div className="p-3 bg-gray-950/40 rounded-xl border border-white/5 flex flex-col justify-between">
                  <span className="text-gray-400 font-bold mb-1">Step C: 💵</span>
                  <span className="text-gray-200 font-semibold">Enter quantity & click buy to execute</span>
                </div>
                <div className="p-3 bg-gray-950/40 rounded-xl border border-white/5 flex flex-col justify-between">
                  <span className="text-gray-400 font-bold mb-1">Step D: 📈</span>
                  <span className="text-gray-200 font-semibold">Track P&L and watch your portfolio grow!</span>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-xl font-bold font-heading text-center">Understanding AI Signals 🤖</h2>
              <p className="text-gray-300 text-xs text-center leading-relaxed">
                Our Random Forest AI analyzes 5 technical indicators to predict the best time to trade.
              </p>
              <div className="grid grid-cols-3 gap-2 py-2">
                <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-center">
                  <div className="text-base mb-1">🟢</div>
                  <span className="font-bold text-[10px] text-emerald-400 block mb-0.5">BUY</span>
                  <p className="text-[9px] text-gray-400 leading-tight">Strong buying opportunity</p>
                </div>
                <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-center">
                  <div className="text-base mb-1">🟡</div>
                  <span className="font-bold text-[10px] text-amber-400 block mb-0.5">HOLD</span>
                  <p className="text-[9px] text-gray-400 leading-tight">Wait and monitor market</p>
                </div>
                <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-xl text-center">
                  <div className="text-base mb-1">🔴</div>
                  <span className="font-bold text-[10px] text-rose-400 block mb-0.5">SELL</span>
                  <p className="text-[9px] text-gray-400 leading-tight">Consider exiting position</p>
                </div>
              </div>
              <p className="text-[10px] text-gray-400 text-center leading-normal mt-2">
                💡 Click <span className="text-emerald-400 font-semibold">"Why this signal?"</span> on any stock to view detailed technical explanations powered by Groq LLaMA.
              </p>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-xl font-bold font-heading text-center">You're All Set! 🎉</h2>
              <p className="text-gray-300 text-xs text-center leading-relaxed">
                Your virtual portfolio of ₹10,00,000 is ready. Start exploring features:
              </p>
              <div className="grid grid-cols-2 gap-2 text-[10px] py-1">
                <div className="p-2.5 bg-gray-905/60 rounded-xl border border-white/5">
                  <span className="font-bold text-white block mb-0.5">📰 Live News</span>
                  <p className="text-gray-400">Stay updated with stock news</p>
                </div>
                <div className="p-2.5 bg-gray-905/60 rounded-xl border border-white/5">
                  <span className="font-bold text-white block mb-0.5">⭐ Watchlist</span>
                  <p className="text-gray-400">Track your favorite stocks</p>
                </div>
                <div className="p-2.5 bg-gray-905/60 rounded-xl border border-white/5">
                  <span className="font-bold text-white block mb-0.5">🔔 Alerts</span>
                  <p className="text-gray-400">Get notified on price targets</p>
                </div>
                <div className="p-2.5 bg-gray-905/60 rounded-xl border border-white/5">
                  <span className="font-bold text-white block mb-0.5">📓 Journal</span>
                  <p className="text-gray-400">Track your trading psychology</p>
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
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-750 border border-white/5 rounded-xl font-semibold text-xs cursor-pointer transition-all"
              >
                ← Back
              </button>
            )}
            <button
              onClick={nextStep}
              disabled={loading}
              className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs cursor-pointer shadow-lg glow-green/10 transition-all text-center"
            >
              {loading ? 'FINISHING...' : step === 5 ? "Start Trading! 🚀" : "Next →"}
            </button>
          </div>

          <div className="flex flex-col items-center gap-3 mt-4">
            <div className="flex gap-3">
              <button
                onClick={handlePermanentDismiss}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 
                text-gray-300 text-sm rounded-lg transition-colors"
              >
                Don't show again
              </button>
              <button
                onClick={handleSnoozeDismiss}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 
                text-gray-300 text-sm rounded-lg transition-colors"
              >
                Remind me later
              </button>
            </div>
            <button
              onClick={handleSkip}
              className="text-gray-500 hover:text-gray-400 text-sm 
              underline transition-colors"
            >
              Skip for now
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}
