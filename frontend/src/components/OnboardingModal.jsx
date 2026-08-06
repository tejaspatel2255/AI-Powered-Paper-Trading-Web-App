import React, { useState } from 'react'
import { supabase } from '../supabaseClient'
import { API_BASE_URL } from '../config'
import { fetchWithTimeout } from '../utils/api'

export default function OnboardingModal({ onComplete }) {
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const totalSteps = 5

  const markComplete = async () => {
    setLoading(true)
    try {
      localStorage.setItem('onboarding_dismissed', 'permanent')
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (token) {
        await fetchWithTimeout(`${API_BASE_URL}/api/onboarding/complete`, {
          method: "PATCH",
          headers: { Authorization: "Bearer " + token }
        })
      }
    } catch (err) {
      console.error("Failed to mark onboarding complete:", err)
    } finally {
      setLoading(false)
    }
  }

  const handlePermanentDismiss = async () => {
    await markComplete()
    onComplete()
  }

  const handleSnoozeDismiss = () => {
    sessionStorage.setItem('onboarding_snoozed', 'true')
    onComplete()
  }

  const nextStep = async () => {
    if (step < totalSteps) {
      setStep(prev => prev + 1)
    } else {
      await markComplete()
      onComplete()
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-8 max-w-md w-full max-h-screen overflow-y-auto relative text-white shadow-2xl flex flex-col justify-between min-h-[480px]">
        
        {/* Header: Progress & Step Counter */}
        <div className="flex items-center justify-between mb-6">
          {/* Progress dots */}
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                onClick={() => setStep(s)}
                className={`w-2.5 h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                  s <= step ? 'bg-[#00d4a8] scale-110' : 'bg-[#1e2d45]'
                }`}
                title={`Go to step ${s}`}
              />
            ))}
          </div>
          {/* Step text */}
          <span className="text-xs text-[#475569] font-semibold">
            Step {step} of 5
          </span>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 min-h-[260px] py-4">
          
          {step === 1 && (
            <div className="space-y-4">
              <div className="text-6xl text-center">📈</div>
              <h2 className="text-2xl font-bold text-[#f1f5f9]">Welcome to StockSensei! 🚀</h2>
              <p className="text-[#94a3b8] text-sm leading-relaxed">
                Practice stock trading with ₹10,00,000 of virtual money.
                No real money. No risk. Just pure market learning.
              </p>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="text-6xl text-center">📚</div>
              <h2 className="text-2xl font-bold text-[#f1f5f9]">What is Paper Trading?</h2>
              <p className="text-[#94a3b8] text-sm leading-relaxed mb-4">
                Paper trading means buying and selling stocks with virtual money at real market prices. Learn trading strategies without any financial risk.
              </p>
              <div className="flex flex-col gap-2 w-full text-xs">
                <div className="bg-[#1a2234] border border-[#1e2d45] rounded-lg py-2.5 px-4 font-bold text-[#f1f5f9]">
                  ✅ Real NSE/BSE Prices
                </div>
                <div className="bg-[#1a2234] border border-[#1e2d45] rounded-lg py-2.5 px-4 font-bold text-[#f1f5f9]">
                  ✅ Virtual ₹10,00,000
                </div>
                <div className="bg-[#1a2234] border border-[#1e2d45] rounded-lg py-2.5 px-4 font-bold text-[#f1f5f9]">
                  ✅ AI-Powered Signals
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 w-full">
              <div className="text-6xl text-center">💰</div>
              <h2 className="text-2xl font-bold text-[#f1f5f9]">Make Your First Trade</h2>
              <div className="space-y-3 text-left max-w-xs mx-auto">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#1e2d45] border border-[#00d4a8] text-[#00d4a8] flex items-center justify-center text-xs font-bold shrink-0">1</span>
                  <span className="text-xs text-[#94a3b8]">🔍 Search any stock (RELIANCE, TCS, INFY)</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#1e2d45] border border-[#00d4a8] text-[#00d4a8] flex items-center justify-center text-xs font-bold shrink-0">2</span>
                  <span className="text-xs text-[#94a3b8]">🤖 Check the AI signal (BUY / HOLD / SELL)</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#1e2d45] border border-[#00d4a8] text-[#00d4a8] flex items-center justify-center text-xs font-bold shrink-0">3</span>
                  <span className="text-xs text-[#94a3b8]">💵 Enter quantity and click BUY</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#1e2d45] border border-[#00d4a8] text-[#00d4a8] flex items-center justify-center text-xs font-bold shrink-0">4</span>
                  <span className="text-xs text-[#94a3b8]">📈 Track your portfolio growth!</span>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4 w-full">
              <div className="text-6xl text-center">🤖</div>
              <h2 className="text-2xl font-bold text-[#f1f5f9]">Understanding AI Signals</h2>
              <p className="text-[#94a3b8] text-xs leading-relaxed">
                Our AI analyzes 5 technical indicators to predict the best time to buy or sell any stock.
              </p>
              <div className="grid grid-cols-3 gap-2 py-1">
                <div className="p-2.5 bg-[#00c896]/10 border border-[#00c896] rounded-xl text-center">
                  <div className="text-base mb-1">🟢</div>
                  <span className="font-bold text-[10px] text-[#00c896] block font-mono">BUY</span>
                  <p className="text-[9px] text-[#94a3b8] leading-tight mt-1">Strong buying opportunity</p>
                </div>
                <div className="p-2.5 bg-[#ffa502]/10 border border-[#ffa502] rounded-xl text-center">
                  <div className="text-base mb-1">🟡</div>
                  <span className="font-bold text-[10px] text-[#ffa502] block font-mono">HOLD</span>
                  <p className="text-[9px] text-[#94a3b8] leading-tight mt-1">Wait and monitor</p>
                </div>
                <div className="p-2.5 bg-[#ff4757]/10 border border-[#ff4757] rounded-xl text-center">
                  <div className="text-base mb-1">🔴</div>
                  <span className="font-bold text-[10px] text-[#ff4757] block font-mono">SELL</span>
                  <p className="text-[9px] text-[#94a3b8] leading-tight mt-1">Consider exiting</p>
                </div>
              </div>
              <p className="text-[10px] text-[#475569] mt-2">
                Click 'Why this signal?' for full AI analysis
              </p>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4 w-full">
              <div className="text-6xl text-center">🎉</div>
              <h2 className="text-2xl font-bold text-[#f1f5f9]">You're All Set!</h2>
              <p className="text-[#94a3b8] text-xs mb-2">
                Your ₹10,00,000 virtual portfolio is ready. Start exploring and making trades!
              </p>
              <div className="grid grid-cols-2 gap-2 text-left">
                <div className="bg-[#0a0f1e] border border-[#1e2d45] rounded-xl p-3">
                  <span className="font-bold text-[#f1f5f9] text-[10px] block">📰 Live News</span>
                  <p className="text-[#94a3b8] text-[9px] mt-0.5">Stock news for every search</p>
                </div>
                <div className="bg-[#0a0f1e] border border-[#1e2d45] rounded-xl p-3">
                  <span className="font-bold text-[#f1f5f9] text-[10px] block">⭐ Watchlist</span>
                  <p className="text-[#94a3b8] text-[9px] mt-0.5">Track favorite stocks</p>
                </div>
                <div className="bg-[#0a0f1e] border border-[#1e2d45] rounded-xl p-3">
                  <span className="font-bold text-[#f1f5f9] text-[10px] block">🔔 Alerts</span>
                  <p className="text-[#94a3b8] text-[9px] mt-0.5">Price target notifications</p>
                </div>
                <div className="bg-[#0a0f1e] border border-[#1e2d45] rounded-xl p-3">
                  <span className="font-bold text-[#f1f5f9] text-[10px] block">📓 Journal</span>
                  <p className="text-[#94a3b8] text-[9px] mt-0.5">Track your psychology</p>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Action Button & Bottom Options */}
        <div className="mt-6 space-y-4">
          <button
            onClick={nextStep}
            disabled={loading}
            className="bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold px-8 py-3 rounded-xl w-full transition-colors text-sm cursor-pointer"
          >
            {step === 1 && "Let's Start →"}
            {step > 1 && step < 5 && "Next →"}
            {step === 5 && (loading ? "Finishing..." : "Start Trading! 🚀")}
          </button>

          <div className="flex flex-col items-center gap-2 mt-4 pt-4 border-t border-[#1e2d45]">
            <div className="flex gap-3">
              <button
                onClick={handlePermanentDismiss}
                className="px-4 py-2 bg-[#1a2234] border border-[#1e2d45] text-[#94a3b8] text-xs rounded-lg hover:border-[#00d4a8] hover:text-[#00d4a8] transition-colors cursor-pointer"
              >
                Don't show again
              </button>
              <button
                onClick={handleSnoozeDismiss}
                className="px-4 py-2 bg-[#1a2234] border border-[#1e2d45] text-[#94a3b8] text-xs rounded-lg hover:border-[#00d4a8] hover:text-[#00d4a8] transition-colors cursor-pointer"
              >
                Remind me later
              </button>
            </div>
            <button
              onClick={() => onComplete()}
              className="text-[#475569] hover:text-[#94a3b8] text-xs underline transition-colors cursor-pointer"
            >
              Skip for now
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}
