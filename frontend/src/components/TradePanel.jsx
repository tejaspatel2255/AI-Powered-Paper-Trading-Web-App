import React, { useState, useEffect } from 'react'
import { Wallet, Info, CheckCircle2, AlertTriangle } from 'lucide-react'
import { API_BASE_URL } from '../config'
import { supabase } from '../supabaseClient'
import { fetchWithTimeout } from '../utils/api'

export default function TradePanel({ stock, portfolio, onTradeSuccess, initialType = 'BUY', portfolioLoadedInSession = true }) {
  const [tradeType, setTradeType] = useState(initialType) // 'BUY' or 'SELL'
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState(null) // { type: 'success' | 'error', text: string }
  const [activeChallenges, setActiveChallenges] = useState([])

  // Reset states when ticker changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuantity(1)
    setMessage(null)
    setTradeType(initialType)
  }, [stock?.ticker, initialType])

  // Fetch active challenges user has joined
  useEffect(() => {
    const fetchActiveChallenges = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const token = session?.access_token
        if (!token) return

        const realFetch = window.__ss_original_fetch || window.fetch
        const res = await realFetch(`${API_BASE_URL}/api/user/active-challenges`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (res.ok) {
          const data = await res.json()
          setActiveChallenges(data || [])
        }
      } catch (err) {
        console.error("Failed to load active challenges:", err)
      }
    }
    fetchActiveChallenges()
  }, [])

  if (!stock || !portfolio) return null

  const currentPrice = stock.price
  const availableCash = portfolio.cash
  
  // Find current holding for this stock
  const holding = portfolio.holdings.find(h => h.ticker === stock.ticker)
  const ownedQuantity = holding ? holding.quantity : 0

  const totalCost = currentPrice * quantity
  const isBuy = tradeType === 'BUY'
  
  // Validation checks
  const canSubmit = portfolioLoadedInSession && quantity > 0 && 
    (isBuy ? totalCost <= availableCash : quantity <= ownedQuantity)

  const handleTrade = async (e) => {
    e.preventDefault()
    if (!canSubmit || loading || !portfolioLoadedInSession) return

    setLoading(true)
    setMessage(null)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) throw new Error('No session found. Please log in again.')

      const realFetch = window.__ss_original_fetch || window.fetch
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/trade`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ticker: stock.ticker,
          trade_type: tradeType,
          quantity: Number(quantity)
        })
      }, 30000, realFetch)

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.detail || `Server error (${response.status})`)
      }

      setMessage({
        type: 'success',
        text: `Successfully ${isBuy ? 'bought' : 'sold'} ${quantity} shares of ${stock.name}!`
      })
      
      // Update parent component portfolio state
      if (onTradeSuccess) {
        onTradeSuccess()
      }
    } catch (err) {
      const msg = err.message || ''
      const isNetworkOrTimeout = 
        msg.includes('Cannot reach the server') || 
        msg.includes('taking too long to respond') || 
        msg.includes('Failed to fetch') ||
        err.name === 'AbortError' ||
        err.name === 'TypeError'

      if (isNetworkOrTimeout) {
        setMessage({
          type: 'error',
          text: "We couldn't confirm your order. Check Trade History or Portfolio before trying again."
        })
        onTradeSuccess?.()
      } else {
        setMessage({
          type: 'error',
          text: msg || 'Failed to execute trade'
        })
      }
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  return (
    <div className="bg-[#111827] border border-[#1e2d45] p-4 sm:p-6 rounded-2xl shadow-xl flex flex-col self-start w-full min-w-0 overflow-hidden">
      <div>
        <h3 className="text-lg font-bold text-[#f1f5f9] mb-4">
          Order Window
        </h3>

        {/* Active Challenges Banner */}
        {activeChallenges.length > 0 && (
          <div className="mb-5 p-3.5 bg-[#1a2234] border border-[#1e2d45] rounded-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#f1f5f9] flex items-center gap-1.5 uppercase tracking-wide">
                🏆 Active Challenge{activeChallenges.length > 1 ? 's' : ''} ({activeChallenges.length})
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-[#00d4a8]/10 text-[#00d4a8] font-mono font-semibold" title="Weekly challenges run Monday 00:00 to Sunday 23:59:59 IST; pre-existing holdings are excluded">
                Rules Enforced · Mon–Sun IST
              </span>
            </div>
            
            <div className="space-y-2">
              {activeChallenges.map((ch) => {
                let isCompliant = true
                let statusReason = ""

                if (ch.challenge_type === 'sector_restricted') {
                  const allowed = (ch.target_tickers || []).includes(stock.ticker)
                  isCompliant = allowed
                  statusReason = allowed 
                    ? `✓ '${stock.ticker}' is allowed in target list` 
                    : `✕ '${stock.ticker}' not in target list (${(ch.target_tickers || []).map(t => t.replace('.NS','')).join(', ')})`
                } else if (ch.challenge_type === 'signal_restricted') {
                  const signalIsBuy = stock.signal === 'BUY'
                  isCompliant = signalIsBuy
                  statusReason = signalIsBuy 
                    ? `✓ AI BUY Signal active` 
                    : `✕ Requires AI BUY signal (Current: ${stock.signal || 'HOLD/SELL'})`
                }

                return (
                  <div 
                    key={ch.id || ch.title} 
                    className={`p-2.5 rounded-lg border text-xs flex flex-col gap-1 ${
                      isCompliant 
                        ? 'bg-[#00d4a8]/5 border-[#00d4a8]/30 text-[#f1f5f9]' 
                        : 'bg-[#ff4757]/5 border-[#ff4757]/30 text-[#f1f5f9]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span className="text-white font-bold">{ch.title}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        isCompliant ? 'bg-[#00d4a8]/20 text-[#00d4a8]' : 'bg-[#ff4757]/20 text-[#ff4757]'
                      }`}>
                        {isCompliant ? '✓ Stock Allowed' : '✕ Trade Blocked'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#94a3b8] leading-tight">
                      {ch.description}
                    </p>
                    <div className={`text-[11px] font-medium mt-0.5 ${isCompliant ? 'text-[#00d4a8]' : 'text-[#ff4757]'}`}>
                      {statusReason}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
 
        {/* Tab Selection */}
        <div className="flex gap-2 mb-5 bg-[#1a2234] border border-[#1e2d45] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => { setTradeType('BUY'); setMessage(null); }}
            className={`flex-1 h-11 text-sm font-bold rounded-xl transition-colors cursor-pointer ${
              isBuy 
                ? 'bg-[#00d4a8] text-[#0a0f1e] shadow-lg shadow-[#00d4a8]/10' 
                : 'bg-transparent text-[#94a3b8] hover:text-[#f1f5f9] hover:bg-[#1e2d45]/50'
            }`}
          >
            BUY
          </button>
          <button
            type="button"
            onClick={() => { setTradeType('SELL'); setMessage(null); }}
            className={`flex-1 h-11 text-sm font-bold rounded-xl transition-colors cursor-pointer ${
              !isBuy 
                ? 'bg-[#ff4757] text-white shadow-lg shadow-[#ff4757]/10' 
                : 'bg-transparent text-[#94a3b8] hover:text-[#f1f5f9] hover:bg-[#1e2d45]/50'
            }`}
          >
            SELL
          </button>
        </div>
 
        {/* Live Market Price Info */}
        <div className="flex justify-between items-center mb-4 bg-[#1a2234] p-3 rounded-lg border border-[#1e2d45]">
          <span className="text-xs text-[#94a3b8] font-medium">Market Price</span>
          <span className="text-sm font-semibold text-[#f1f5f9] price">{formatCurrency(currentPrice)}</span>
        </div>
 
        {/* Trade Limits Indicators */}
        <div className="space-y-1.5 mb-5">
          {isBuy ? (
            <div className="flex justify-between text-[#94a3b8]">
              <span className="flex items-center gap-1 text-xs text-[#94a3b8] font-medium"><Wallet size={12} /> Available Cash</span>
              <span className="text-sm font-semibold text-[#00d4a8] price">{formatCurrency(availableCash)}</span>
            </div>
          ) : (
            <div className="flex justify-between text-[#94a3b8]">
              <span className="flex items-center gap-1 text-xs text-[#94a3b8] font-medium"><Info size={12} /> Owned Quantity</span>
              <span className="text-sm font-semibold text-[#ff4757] value">{ownedQuantity} Shares</span>
            </div>
          )}
        </div>
 
        {/* Order Form */}
        <form onSubmit={handleTrade} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94a3b8] font-medium mb-2">
              Quantity (Shares)
            </label>
            <div className="flex items-center gap-2 max-w-[180px] w-full">
              <button
                type="button"
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                className="w-9 h-10 bg-[#1a2234] border border-[#1e2d45] hover:bg-[#1e2d45] text-[#f1f5f9] text-lg rounded-lg transition-colors flex items-center justify-center font-bold flex-shrink-0 cursor-pointer"
              >−</button>
              <input
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 0))}
                className="flex-1 w-full min-w-0 h-10 text-base text-center bg-[#1a2234] border border-[#1e2d45] rounded-lg text-[#f1f5f9] font-semibold focus:outline-none focus:border-[#00d4a8] focus:ring-1 focus:ring-[#00d4a8]"
                required
              />
              <button
                type="button"
                onClick={() => setQuantity(q => q + 1)}
                className="w-9 h-10 bg-[#1a2234] border border-[#1e2d45] hover:bg-[#1e2d45] text-[#f1f5f9] text-lg rounded-lg transition-colors flex items-center justify-center font-bold flex-shrink-0 cursor-pointer"
              >+</button>
            </div>
          </div>
 
          <div className="border-t border-[#1e2d45] pt-4 space-y-2">
            <div className="flex justify-between items-center py-2 border-t border-[#1e2d45]">
              <span className="text-xs text-[#94a3b8]">Order Value</span>
              <span className="text-sm font-semibold text-[#f1f5f9] price">{formatCurrency(totalCost)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-t border-[#1e2d45]">
              <span className="text-xs font-medium text-[#f1f5f9]">Estimated Total</span>
              <span className="text-sm font-bold text-[#f1f5f9] price">{formatCurrency(totalCost)}</span>
            </div>
          </div>
 
          {/* Feedback Messages */}
          {message && (
            <div className={`p-3 rounded-lg flex items-start gap-2 text-xs border ${
              message.type === 'success' 
                ? 'bg-[#00c896]/10 border-[#00c896]/20 text-[#00c896]' 
                : 'bg-[#ff4757]/10 border-[#ff4757]/20 text-[#ff4757]'
            }`}>
              {message.type === 'success' ? <CheckCircle2 size={16} className="shrink-0" /> : <AlertTriangle size={16} className="shrink-0" />}
              <span>{message.text}</span>
            </div>
          )}
 
          {/* Action Button */}
          <button
            type="submit"
            disabled={!canSubmit || loading}
            className={`w-full h-12 text-base font-bold rounded-xl mt-4 transition-colors cursor-pointer ${
              !canSubmit 
                ? 'bg-[#1a2234] text-[#475569] cursor-not-allowed border border-[#1e2d45]' 
                : isBuy
                  ? 'bg-[#00d4a8] text-[#0a0f1e] hover:bg-[#00c896]'
                  : 'bg-[#ff4757] text-white hover:bg-[#ff6b7a]'
            }`}
          >
            {loading 
              ? 'EXECUTING ORDER...' 
              : !portfolioLoadedInSession
                ? 'SYNCING PORTFOLIO...'
                : isBuy 
                  ? `BUY ${quantity} SHARES` 
                  : `SELL ${quantity} SHARES`}
          </button>
        </form>
      </div>
 
      <div className="text-xs text-[#475569] text-center mt-6 flex items-center justify-center gap-1">
        <Info size={10} /> Instant execution at current market prices
      </div>
    </div>
  )
}
