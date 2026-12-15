import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { fetchWithTimeout } from '../utils/api'
import { API_BASE_URL as API_URL } from '../config'
import AIDisclaimer from '../components/AIDisclaimer'
import { PAGE_CONTAINER_CLASS } from '../components/ui/Primitives'

export default function ScreenerPage({ onSelectTicker }) {
  const navigate = useNavigate()
  const [stocks, setStocks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  // Filter States
  const [sector, setSector] = useState("All")
  const [signal, setSignal] = useState("All")
  const [minPrice, setMinPrice] = useState("")
  const [maxPrice, setMaxPrice] = useState("")
  const [minChange, setMinChange] = useState("")
  const [maxChange, setMaxChange] = useState("")
  const [computedAt, setComputedAt] = useState(null)

  const fetchScreener = async (applyFilters = false) => {
    setLoading(true)
    setError("")
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token

      let url = `${API_URL}/api/screener?`
      if (applyFilters) {
        if (sector !== "All") url += `sector=${encodeURIComponent(sector)}&`
        if (signal !== "All") url += `signal=${encodeURIComponent(signal)}&`
        if (minPrice) url += `min_price=${minPrice}&`
        if (maxPrice) url += `max_price=${maxPrice}&`
        if (minChange) url += `min_change=${minChange}&`
        if (maxChange) url += `max_change=${maxChange}&`
      }

      const headers = token ? { Authorization: "Bearer " + token } : {}
      const res = await fetchWithTimeout(url, { headers }, 8000)
      
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data)) {
          setStocks(data)
          setComputedAt(null)
        } else if (data && data.available === false) {
          setStocks([])
          setComputedAt(null)
          setError(data.reason || "Live market screener data is currently unavailable.")
        } else {
          setStocks(Array.isArray(data?.results) ? data.results : [])
          setComputedAt(data?.computed_at || null)
        }
      } else {
        setStocks([])
        setError("Live market screener data is currently unavailable. Please try again.")
      }
    } catch (err) {
      console.error("Screener fetch error:", err)
      setStocks([])
      setError("Live market screener data is currently unavailable. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchScreener(false)
  }, [])

  const handleApply = (e) => {
    e.preventDefault()
    setError("")
    if (minPrice && maxPrice && parseFloat(minPrice) > parseFloat(maxPrice)) {
      setError("Minimum Price must be less than or equal to Maximum Price.")
      return
    }
    if (minChange && maxChange && parseFloat(minChange) > parseFloat(maxChange)) {
      setError("Minimum Change % must be less than or equal to Maximum Change %.")
      return
    }
    fetchScreener(true)
  }

  const handleReset = () => {
    setSector("All")
    setSignal("All")
    setMinPrice("")
    setMaxPrice("")
    setMinChange("")
    setMaxChange("")
    fetchScreener(false)
  }

  // Filter stocks locally to guarantee filters work instantly even when using fallback/cached data
  const filteredStocks = stocks.filter(stock => {
    if (sector !== "All" && stock.sector.toLowerCase() !== sector.toLowerCase()) {
      return false
    }
    if (signal !== "All" && stock.signal.toLowerCase() !== signal.toLowerCase()) {
      return false
    }
    if (minPrice && stock.current_price < parseFloat(minPrice)) {
      return false
    }
    if (maxPrice && stock.current_price > parseFloat(maxPrice)) {
      return false
    }
    if (minChange && stock.change_percent < parseFloat(minChange)) {
      return false
    }
    if (maxChange && stock.change_percent > parseFloat(maxChange)) {
      return false
    }
    return true
  })

  return (
    <div className={`${PAGE_CONTAINER_CLASS} pt-6 pb-16 space-y-8 text-white`}>
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-[#00d4a8]/10 rounded-xl text-[#00d4a8] border border-[#00d4a8]/20">
          🔍
        </div>
        <div>
          <h1 className="text-2xl font-bold font-heading text-[#f1f5f9] tracking-tight m-0">
            Stock Screener
          </h1>
          <p className="text-xs text-[#94a3b8] mt-1">
            Filter the top 50 NSE stocks based on sectors, AI signals, price ranges, and daily change percentages.
          </p>
        </div>
      </div>

      {/* Filter Panel */}
      <form onSubmit={handleApply} className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 space-y-4 shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Sector */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] uppercase font-bold text-[#94a3b8] tracking-wider">Sector</label>
            <select
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              className="bg-[#1a2234] border border-[#1e2d45] rounded-lg px-3 py-2 text-sm text-[#f1f5f9] focus:outline-none focus:border-[#00d4a8] w-full"
            >
              <option value="All">All Sectors</option>
              <option value="Technology">Technology</option>
              <option value="Financial Services">Financial Services</option>
              <option value="Energy">Energy</option>
              <option value="Consumer Defensive">Consumer Defensive</option>
              <option value="Healthcare">Healthcare</option>
              <option value="Industrials">Industrials</option>
              <option value="Basic Materials">Basic Materials</option>
              <option value="Communication Services">Communication Services</option>
              <option value="Utilities">Utilities</option>
            </select>
          </div>

          {/* Signal */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] uppercase font-bold text-[#94a3b8] tracking-wider">AI Signal</label>
            <select
              value={signal}
              onChange={(e) => setSignal(e.target.value)}
              className="bg-[#1a2234] border border-[#1e2d45] rounded-lg px-3 py-2 text-sm text-[#f1f5f9] focus:outline-none focus:border-[#00d4a8] w-full"
            >
              <option value="All">All Signals</option>
              <option value="BUY">🟢 BUY</option>
              <option value="HOLD">🟡 HOLD</option>
              <option value="SELL">🔴 SELL</option>
            </select>
          </div>

          {/* Price Range */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] uppercase font-bold text-[#94a3b8] tracking-wider">Price (INR)</label>
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="bg-[#1a2234] border border-[#1e2d45] rounded-lg px-3 py-2 text-sm text-[#f1f5f9] focus:outline-none focus:border-[#00d4a8] w-full"
              />
              <input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="bg-[#1a2234] border border-[#1e2d45] rounded-lg px-3 py-2 text-sm text-[#f1f5f9] focus:outline-none focus:border-[#00d4a8] w-full"
              />
            </div>
          </div>

          {/* Change% Range */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] uppercase font-bold text-[#94a3b8] tracking-wider">Change %</label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.1"
                placeholder="Min%"
                value={minChange}
                onChange={(e) => setMinChange(e.target.value)}
                className="bg-[#1a2234] border border-[#1e2d45] rounded-lg px-3 py-2 text-sm text-[#f1f5f9] focus:outline-none focus:border-[#00d4a8] w-full"
              />
              <input
                type="number"
                step="0.1"
                placeholder="Max%"
                value={maxChange}
                onChange={(e) => setMaxChange(e.target.value)}
                className="bg-[#1a2234] border border-[#1e2d45] rounded-lg px-3 py-2 text-sm text-[#f1f5f9] focus:outline-none focus:border-[#00d4a8] w-full"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-5 py-2 bg-[#1a2234] hover:bg-[#1e2d45] text-[#94a3b8] text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
          <button
            type="submit"
            className="px-5 py-2 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-lg shadow-[#00d4a8]/10"
          >
            Apply Filters
          </button>
        </div>
      </form>

      {/* Results */}
      <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl overflow-hidden">
        <div className="p-5 border-b border-[#1e2d45] flex flex-wrap justify-between items-center gap-2 bg-[#111827]">
          <span className="text-xs font-semibold text-[#94a3b8]">
            {loading ? "Scanning..." : `Showing ${filteredStocks.length} of ${stocks.length} stocks`}
          </span>
          {computedAt && (
            <span className="text-[11px] font-mono text-[#64748b]">
              Signals updated: {new Date(computedAt).toLocaleString('en-IN')}
            </span>
          )}
        </div>
        <div className="px-5 pt-3">
          <AIDisclaimer compact />
        </div>

        {error && (
          <div className="p-8 text-center text-[#ff4757] font-semibold text-sm flex flex-col items-center gap-3">
            <span>⚠️ {error}</span>
            <button
              type="button"
              onClick={() => fetchScreener(false)}
              className="px-4 py-2 bg-[#1a2234] border border-[#1e2d45] text-[#f1f5f9] rounded-lg text-xs font-bold hover:border-[#00d4a8]/30 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="divide-y divide-[#1e2d45]">
            {[1, 2, 3, 4, 5].map((idx) => (
              <div key={idx} className="p-5 animate-pulse flex justify-between items-center">
                <div className="space-y-2 w-1/3">
                  <div className="h-4 bg-[#1a2234] rounded w-24"></div>
                  <div className="h-3 bg-[#1a2234] rounded w-40"></div>
                </div>
                <div className="h-4 bg-[#1a2234] rounded w-20"></div>
                <div className="h-4 bg-[#1a2234] rounded w-16"></div>
                <div className="h-6 bg-[#1a2234] rounded w-16"></div>
              </div>
            ))}
          </div>
        ) : !error && filteredStocks.length === 0 ? (
          <div className="p-12 text-center text-[#94a3b8] text-sm">
            🔍 No stocks match your filters
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1e2d45] text-[#94a3b8] text-[10px] uppercase font-bold tracking-wider bg-[#0a0f1e]/40">
                  <th className="p-5">Stock</th>
                  <th className="p-5">Sector</th>
                  <th className="p-5 text-right">Price</th>
                  <th className="p-5 text-right">Change%</th>
                  <th className="p-5 text-center">AI Signal</th>
                  <th className="p-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2d45] text-sm">
                {filteredStocks.map((row) => (
                  <tr key={row.ticker} className="hover:bg-[#1a2234]/30 transition-colors">
                    {/* Stock Name & Ticker */}
                    <td className="p-5">
                      <div className="flex flex-col gap-1">
                        <span className="font-mono font-bold text-xs bg-[#00d4a8]/10 text-[#00d4a8] border border-[#00d4a8]/20 px-2 py-0.5 rounded-lg w-fit">
                          {row.ticker}
                        </span>
                        <span className="text-[#94a3b8] text-xs font-medium">
                          {row.company_name}
                        </span>
                      </div>
                    </td>

                    {/* Sector */}
                    <td className="p-5 text-xs text-[#94a3b8] font-medium">
                      {row.sector}
                    </td>

                    {/* Price */}
                    <td className="p-5 text-right font-mono font-bold text-[#f1f5f9]">
                      {typeof row.current_price === 'number' ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <span>
                            ₹{row.current_price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                          {row.is_stale && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#ffa502]/15 text-[#ffa502] border border-[#ffa502]/30 uppercase">
                              Stale
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-[#ffa502] font-semibold">Price unavailable</span>
                      )}
                    </td>

                    {/* Change % */}
                    <td className={`p-5 text-right font-mono font-bold ${
                      typeof row.change_percent !== 'number'
                        ? 'text-[#94a3b8]'
                        : row.change_percent >= 0
                          ? 'text-[#00c896]'
                          : 'text-[#ff4757]'
                    }`}>
                      {typeof row.change_percent === 'number'
                        ? `${row.change_percent >= 0 ? '▲ +' : '▼ '}${Math.abs(row.change_percent).toFixed(2)}%`
                        : '—'}
                    </td>

                    {/* Signal & Confidence */}
                    <td className="p-5">
                      <div className="flex flex-col items-center justify-center gap-1">
                        <span
                          title={row.computed_at ? `Computed at ${new Date(row.computed_at).toLocaleString('en-IN')}` : 'Signal pending background computation'}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold font-mono border ${
                            row.signal === 'BUY' ? 'bg-[#00c896]/10 text-[#00c896] border-[#00c896]/20' :
                            row.signal === 'SELL' ? 'bg-[#ff4757]/10 text-[#ff4757] border-[#ff4757]/20' :
                            row.signal === 'HOLD' ? 'bg-[#ffa502]/10 text-[#ffa502] border-[#ffa502]/20' :
                            'bg-[#1a2234] text-[#94a3b8] border-[#1e2d45]'
                          }`}
                        >
                          {row.signal || 'Pending'}
                        </span>
                        {typeof row.confidence === 'number' && (
                          <span className="text-[10px] text-[#475569] font-semibold">
                            {row.confidence}% Conf.
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Action */}
                    <td className="p-5 text-right">
                      <button
                        onClick={() => {
                          if (onSelectTicker) {
                            onSelectTicker(row.ticker)
                          } else {
                            navigate('/dashboard', { state: { ticker: row.ticker } })
                          }
                        }}
                        className="px-3.5 py-1.5 bg-[#1a2234] hover:bg-[#1e2d45] text-[#00d4a8] font-bold text-xs rounded-lg transition-colors cursor-pointer border border-[#1e2d45]"
                      >
                        View →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
