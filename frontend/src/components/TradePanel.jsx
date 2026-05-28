import React, { useState, useEffect } from 'react'
import { Wallet, Info, CheckCircle2, AlertTriangle } from 'lucide-react'

export default function TradePanel({ stock, portfolio, onTradeSuccess }) {
  const [tradeType, setTradeType] = useState('BUY') // 'BUY' or 'SELL'
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState(null) // { type: 'success' | 'error', text: string }

  // Reset states when ticker changes
  useEffect(() => {
    setQuantity(1)
    setMessage(null)
  }, [stock?.ticker])

  if (!stock || !portfolio) return null

  const currentPrice = stock.price
  const availableCash = portfolio.cash
  
  // Find current holding for this stock
  const holding = portfolio.holdings.find(h => h.ticker === stock.ticker)
  const ownedQuantity = holding ? holding.quantity : 0

  const totalCost = currentPrice * quantity
  const isBuy = tradeType === 'BUY'
  
  // Validation checks
  const canSubmit = quantity > 0 && 
    (isBuy ? totalCost <= availableCash : quantity <= ownedQuantity)

  const handleTrade = async (e) => {
    e.preventDefault()
    if (!canSubmit) return

    setLoading(true)
    setMessage(null)

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/trade`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await (async () => {
            // Fetch token dynamically. Since App.jsx injects token retrieval, we'll get it from local state or direct call
            const sessionStr = localStorage.getItem('sb-token') // Fallback or retrieve from auth
            return sessionStr || ''
          })()}`
        },
        body: JSON.stringify({
          ticker: stock.ticker,
          trade_type: tradeType,
          quantity: Number(quantity)
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to execute trade')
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
      setMessage({
        type: 'error',
        text: err.message
      })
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
    <div className="glass-panel p-6 rounded-2xl shadow-xl bg-gradient-to-br from-slate-900 to-slate-950 flex flex-col h-full justify-between">
      <div>
        <h3 className="text-xl font-bold text-white mb-6">
          Order Window
        </h3>

        {/* Tab Selection */}
        <div className="flex bg-slate-950/80 p-1 rounded-xl mb-5 border border-white/5">
          <button
            type="button"
            onClick={() => { setTradeType('BUY'); setMessage(null); }}
            className={`flex-1 h-12 text-base font-bold rounded-xl transition-all ${
              isBuy 
                ? 'bg-emerald-500 text-slate-950 shadow-lg glow-green/20' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            BUY
          </button>
          <button
            type="button"
            onClick={() => { setTradeType('SELL'); setMessage(null); }}
            className={`flex-1 h-12 text-base font-bold rounded-xl transition-all ${
              !isBuy 
                ? 'bg-rose-500 text-white shadow-lg glow-red/20' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            SELL
          </button>
        </div>

        {/* Live Market Price Info */}
        <div className="flex justify-between items-center mb-4 bg-slate-900/60 p-3 rounded-lg border border-white/5">
          <span className="text-sm font-medium text-gray-300">Market Price</span>
          <span className="text-base font-semibold text-white">{formatCurrency(currentPrice)}</span>
        </div>

        {/* Trade Limits Indicators */}
        <div className="space-y-1.5 mb-5">
          {isBuy ? (
            <div className="flex justify-between text-slate-400">
              <span className="flex items-center gap-1 text-sm font-medium text-gray-300"><Wallet size={12} /> Available Cash</span>
              <span className="text-base font-semibold text-green-400">{formatCurrency(availableCash)}</span>
            </div>
          ) : (
            <div className="flex justify-between text-slate-400">
              <span className="flex items-center gap-1 text-sm font-medium text-gray-300"><Info size={12} /> Owned Quantity</span>
              <span className="text-base font-semibold text-rose-400">{ownedQuantity} Shares</span>
            </div>
          )}
        </div>

        {/* Order Form */}
        <form onSubmit={handleTrade} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              Quantity (Shares)
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                className="w-10 h-12 bg-gray-700 hover:bg-gray-600 
                text-white text-xl rounded-lg transition-colors flex 
                items-center justify-center font-bold"
              >−</button>
              <input
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 0))}
                className="flex-1 h-12 text-lg text-center bg-gray-700 
                border border-gray-600 rounded-xl text-white font-bold"
                required
              />
              <button
                type="button"
                onClick={() => setQuantity(q => q + 1)}
                className="w-10 h-12 bg-gray-700 hover:bg-gray-600 
                text-white text-xl rounded-lg transition-colors flex 
                items-center justify-center font-bold"
              >+</button>
            </div>
          </div>

          <div className="border-t border-white/5 pt-4 space-y-2">
            <div className="flex justify-between py-3 border-t border-gray-700 text-sm font-medium text-gray-300">
              <span>Order Value</span>
              <span className="font-semibold text-white">{formatCurrency(totalCost)}</span>
            </div>
            <div className="flex justify-between py-3 border-t border-gray-700 text-sm font-bold text-white">
              <span>Estimated Total</span>
              <span className="text-base font-bold text-white">{formatCurrency(totalCost)}</span>
            </div>
          </div>

          {/* Feedback Messages */}
          {message && (
            <div className={`p-3 rounded-lg flex items-start gap-2 text-xs border ${
              message.type === 'success' 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
            }`}>
              {message.type === 'success' ? <CheckCircle2 size={16} className="shrink-0" /> : <AlertTriangle size={16} className="shrink-0" />}
              <span>{message.text}</span>
            </div>
          )}

          {/* Action Button */}
          <button
            type="submit"
            disabled={!canSubmit || loading}
            className={`w-full h-14 text-lg font-bold rounded-xl transition-all cursor-pointer ${
              !canSubmit 
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-white/5' 
                : isBuy
                  ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-bold'
                  : 'bg-rose-500 text-white hover:bg-rose-400 font-bold'
            }`}
          >
            {loading 
              ? 'EXECUTING ORDER...' 
              : isBuy 
                ? `BUY ${quantity} SHARES` 
                : `SELL ${quantity} SHARES`}
          </button>
        </form>
      </div>

      <div className="text-[10px] text-slate-500 text-center mt-4 flex items-center justify-center gap-1">
        <Info size={10} /> Instant execution at current market prices
      </div>
    </div>
  )
}
