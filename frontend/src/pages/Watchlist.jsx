import React, { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { Star, TrendingUp, TrendingDown, Trash2, ArrowUpRight, Loader2, Plus } from 'lucide-react'

export default function Watchlist({ onSelectTicker }) {
  const { getToken } = useAuth()
  const [watchlist, setWatchlist] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [newTicker, setNewTicker] = useState('')
  const [adding, setAdding] = useState(false)

  const fetchWatchlist = async () => {
    setLoading(true)
    setError('')
    try {
      const token = await getToken()
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/watchlist`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      if (!response.ok) throw new Error('Failed to fetch watchlist.')
      const data = await response.json()
      setWatchlist(data)
    } catch (err) {
      setError('Could not retrieve watchlist. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleAddStock = async (e) => {
    e.preventDefault()
    if (!newTicker.trim()) return
    setAdding(true)
    setError('')
    try {
      const token = await getToken()
      const formatted = newTicker.trim().toUpperCase()
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/watchlist`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ticker: formatted })
      })
      if (!response.ok) {
        throw new Error('Failed to add ticker. Make sure it exists on Yahoo Finance.')
      }
      setNewTicker('')
      fetchWatchlist()
    } catch (err) {
      setError(err.message || 'Failed to add stock.')
    } finally {
      setAdding(false)
    }
  }

  const removeStock = async (ticker) => {
    try {
      const token = await getToken()
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/watchlist/${ticker}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      if (response.ok) {
        setWatchlist((prev) => prev.filter((item) => item.ticker !== ticker))
      }
    } catch (err) {
      console.error('Failed to remove stock:', err)
    }
  }

  useEffect(() => {
    fetchWatchlist()
  }, [])

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Star className="text-yellow-400 fill-yellow-400" size={28} />
            My Watchlist
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Monitor and access your favorite Indian market equities in one click
          </p>
        </div>

        {/* Quick Add Stock Form */}
        <form onSubmit={handleAddStock} className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Quick add symbol (e.g. TCS, INFY)"
            value={newTicker}
            onChange={(e) => setNewTicker(e.target.value)}
            className="bg-slate-900 border border-white/5 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-semibold uppercase w-48 md:w-56"
          />
          <button
            type="submit"
            disabled={adding}
            className="px-4 py-2.5 bg-emerald-500 text-slate-950 rounded-xl text-xs font-extrabold hover:bg-emerald-400 transition-all cursor-pointer flex items-center gap-1 disabled:opacity-50"
          >
            <Plus size={14} className="stroke-[3]" />
            {adding ? 'Adding...' : 'Add'}
          </button>
        </form>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-950/20 border border-red-500/30 rounded-xl text-red-400 text-xs font-semibold">
          ⚠️ {error}
        </div>
      )}

      {loading ? (
        <div className="h-64 flex flex-col justify-center items-center gap-3">
          <Loader2 className="animate-spin text-emerald-400" size={32} />
          <span className="text-slate-400 text-sm">Synchronizing watchlist data...</span>
        </div>
      ) : watchlist.length === 0 ? (
        <div className="glass-panel p-16 text-center bg-slate-900/50 rounded-2xl border border-white/5 max-w-lg mx-auto mt-8">
          <div className="w-16 h-16 bg-slate-800/50 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/10">
            <Star className="text-slate-500" size={24} />
          </div>
          <h3 className="text-white font-bold text-lg">No equities watched yet</h3>
          <p className="text-slate-400 text-xs mt-2 max-w-sm mx-auto leading-relaxed">
            Search for stocks on the dashboard or use the quick add input above to start monitoring prices.
          </p>
        </div>
      ) : (
        <div className="glass-panel overflow-hidden border border-white/5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-slate-950/40 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-6">Ticker</th>
                  <th className="py-4 px-6">Company Name</th>
                  <th className="py-4 px-6 text-right">Live Price</th>
                  <th className="py-4 px-6 text-right">Daily Change</th>
                  <th className="py-4 px-6 text-center">AI Signal</th>
                  <th className="py-4 px-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {watchlist.map((stock) => {
                  const isPositive = stock.changePercent >= 0
                  
                  return (
                    <tr 
                      key={stock.id} 
                      className="hover:bg-slate-900/40 transition-colors group cursor-pointer"
                      onClick={() => onSelectTicker(stock.ticker)}
                    >
                      <td className="py-4 px-6">
                        <span className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                          {stock.ticker}
                          <ArrowUpRight size={14} className="opacity-0 group-hover:opacity-100 text-emerald-400 transition-opacity" />
                        </span>
                      </td>
                      <td className="py-4 px-6 text-xs text-slate-300 font-semibold">
                        {stock.name}
                      </td>
                      <td className="py-4 px-6 text-right text-sm font-bold text-white">
                        ₹{stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className={`inline-flex items-center gap-1 text-xs font-bold ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                          {isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center" onClick={(e) => e.stopPropagation()}>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wider uppercase border ${
                          stock.signal === 'BUY' 
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                            : stock.signal === 'SELL'
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                              : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                        }`}>
                          {stock.signal} ({stock.confidence.toFixed(0)}%)
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => removeStock(stock.ticker)}
                          className="p-2 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                          title="Remove from watchlist"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
