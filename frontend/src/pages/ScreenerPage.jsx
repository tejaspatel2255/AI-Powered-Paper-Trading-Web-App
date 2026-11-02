import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { fetchWithTimeout } from '../utils/api'
import { API_BASE_URL as API_URL } from '../config'

const FALLBACK_STOCKS = [
  { ticker: "RELIANCE.NS", company_name: "Reliance Industries Ltd.", sector: "Energy", current_price: 2450.50, change_percent: 1.25, signal: "BUY", confidence: 85.0 },
  { ticker: "TCS.NS", company_name: "Tata Consultancy Services Ltd.", sector: "Technology", current_price: 3210.20, change_percent: -0.45, signal: "HOLD", confidence: 62.0 },
  { ticker: "INFY.NS", company_name: "Infosys Ltd.", sector: "Technology", current_price: 1420.80, change_percent: 0.85, signal: "BUY", confidence: 78.0 },
  { ticker: "HDFCBANK.NS", company_name: "HDFC Bank Ltd.", sector: "Financial Services", current_price: 1560.40, change_percent: 0.15, signal: "BUY", confidence: 80.0 },
  { ticker: "ICICIBANK.NS", company_name: "ICICI Bank Ltd.", sector: "Financial Services", current_price: 940.15, change_percent: 1.10, signal: "BUY", confidence: 88.0 },
  { ticker: "SBIN.NS", company_name: "State Bank of India", sector: "Financial Services", current_price: 575.40, change_percent: -1.05, signal: "SELL", confidence: 70.0 },
  { ticker: "BHARTIARTL.NS", company_name: "Bharti Airtel Ltd.", sector: "Communication Services", current_price: 850.30, change_percent: 2.10, signal: "BUY", confidence: 92.0 },
  { ticker: "TATAMOTORS.NS", company_name: "Tata Motors Ltd.", sector: "Consumer Cyclical", current_price: 612.45, change_percent: 1.80, signal: "BUY", confidence: 84.0 },
  { ticker: "MARUTI.NS", company_name: "Maruti Suzuki India Ltd.", sector: "Consumer Cyclical", current_price: 9620.00, change_percent: -0.30, signal: "HOLD", confidence: 55.0 },
  { ticker: "SUNPHARMA.NS", company_name: "Sun Pharmaceutical Industries", sector: "Healthcare", current_price: 1130.00, change_percent: 0.60, signal: "BUY", confidence: 76.0 },
  { ticker: "ITC.NS", company_name: "ITC Ltd.", sector: "Consumer Defensive", current_price: 435.20, change_percent: 0.40, signal: "HOLD", confidence: 65.0 },
  { ticker: "HINDUNILVR.NS", company_name: "Hindustan Unilever Ltd.", sector: "Consumer Defensive", current_price: 2520.10, change_percent: -0.80, signal: "HOLD", confidence: 58.0 },
  { ticker: "WIPRO.NS", company_name: "Wipro Ltd.", sector: "Technology", current_price: 385.60, change_percent: -1.20, signal: "SELL", confidence: 68.0 },
  { ticker: "HCLTECH.NS", company_name: "HCL Technologies Ltd.", sector: "Technology", current_price: 1160.00, change_percent: 0.50, signal: "BUY", confidence: 74.0 },
  { ticker: "BAJFINANCE.NS", company_name: "Bajaj Finance Ltd.", sector: "Financial Services", current_price: 7150.00, change_percent: 1.40, signal: "BUY", confidence: 82.0 },
  { ticker: "ADANIENT.NS", company_name: "Adani Enterprises Ltd.", sector: "Industrials", current_price: 2480.00, change_percent: 3.10, signal: "BUY", confidence: 86.0 },
  { ticker: "ADANIPORTS.NS", company_name: "Adani Ports & SEZ Ltd.", sector: "Industrials", current_price: 795.00, change_percent: 0.90, signal: "HOLD", confidence: 60.0 },
  { ticker: "ULTRACEMCO.NS", company_name: "UltraTech Cement Ltd.", sector: "Basic Materials", current_price: 8250.00, change_percent: -0.20, signal: "HOLD", confidence: 58.0 },
  { ticker: "TITAN.NS", company_name: "Titan Company Ltd.", sector: "Consumer Cyclical", current_price: 2980.00, change_percent: 1.15, signal: "BUY", confidence: 79.0 },
  { ticker: "ASIANPAINT.NS", company_name: "Asian Paints Ltd.", sector: "Consumer Cyclical", current_price: 3180.00, change_percent: -0.60, signal: "HOLD", confidence: 64.0 },
  { ticker: "NESTLEIND.NS", company_name: "Nestle India Ltd.", sector: "Consumer Defensive", current_price: 21900.00, change_percent: 0.30, signal: "HOLD", confidence: 71.0 },
  { ticker: "POWERGRID.NS", company_name: "Power Grid Corp of India", sector: "Utilities", current_price: 242.00, change_percent: 0.80, signal: "BUY", confidence: 77.0 },
  { ticker: "NTPC.NS", company_name: "NTPC Ltd.", sector: "Utilities", current_price: 218.00, change_percent: 1.05, signal: "BUY", confidence: 83.0 },
  { ticker: "ONGC.NS", company_name: "Oil & Natural Gas Corp", sector: "Energy", current_price: 182.50, change_percent: 1.60, signal: "BUY", confidence: 81.0 },
  { ticker: "COALINDIA.NS", company_name: "Coal India Ltd.", sector: "Energy", current_price: 232.00, change_percent: 0.45, signal: "HOLD", confidence: 63.0 },
  { ticker: "JSWSTEEL.NS", company_name: "JSW Steel Ltd.", sector: "Basic Materials", current_price: 805.00, change_percent: -0.90, signal: "SELL", confidence: 67.0 },
  { ticker: "TATASTEEL.NS", company_name: "Tata Steel Ltd.", sector: "Basic Materials", current_price: 122.00, change_percent: 0.70, signal: "HOLD", confidence: 59.0 },
  { ticker: "HINDALCO.NS", company_name: "Hindalco Industries Ltd.", sector: "Basic Materials", current_price: 478.00, change_percent: 1.30, signal: "BUY", confidence: 75.0 },
  { ticker: "GRASIM.NS", company_name: "Grasim Industries Ltd.", sector: "Basic Materials", current_price: 1820.00, change_percent: 0.10, signal: "HOLD", confidence: 60.0 },
  { ticker: "DRREDDY.NS", company_name: "Dr. Reddy's Laboratories", sector: "Healthcare", current_price: 5240.00, change_percent: 0.95, signal: "BUY", confidence: 80.0 },
  { ticker: "CIPLA.NS", company_name: "Cipla Ltd.", sector: "Healthcare", current_price: 1015.00, change_percent: -0.40, signal: "HOLD", confidence: 66.0 },
  { ticker: "DIVISLAB.NS", company_name: "Divi's Laboratories Ltd.", sector: "Healthcare", current_price: 3640.00, change_percent: 1.50, signal: "BUY", confidence: 78.0 },
  { ticker: "APOLLOHOSP.NS", company_name: "Apollo Hospitals Enterprise", sector: "Healthcare", current_price: 5080.00, change_percent: 2.00, signal: "BUY", confidence: 87.0 },
  { ticker: "BAJAJFINSV.NS", company_name: "Bajaj Finserv Ltd.", sector: "Financial Services", current_price: 1520.00, change_percent: 0.85, signal: "BUY", confidence: 76.0 },
  { ticker: "AXISBANK.NS", company_name: "Axis Bank Ltd.", sector: "Financial Services", current_price: 980.50, change_percent: 0.90, signal: "BUY", confidence: 75.0 },
  { ticker: "KOTAKBANK.NS", company_name: "Kotak Mahindra Bank Ltd.", sector: "Financial Services", current_price: 1840.00, change_percent: -0.50, signal: "HOLD", confidence: 61.0 },
  { ticker: "INDUSINDBK.NS", company_name: "IndusInd Bank Ltd.", sector: "Financial Services", current_price: 1390.00, change_percent: 1.10, signal: "BUY", confidence: 77.0 },
  { ticker: "HDFCLIFE.NS", company_name: "HDFC Life Insurance Co.", sector: "Financial Services", current_price: 605.00, change_percent: 0.30, signal: "HOLD", confidence: 64.0 },
  { ticker: "SBILIFE.NS", company_name: "SBI Life Insurance Co.", sector: "Financial Services", current_price: 1290.00, change_percent: 0.60, signal: "BUY", confidence: 73.0 },
  { ticker: "BRITANNIA.NS", company_name: "Britannia Industries Ltd.", sector: "Consumer Defensive", current_price: 4520.00, change_percent: -0.30, signal: "HOLD", confidence: 68.0 },
  { ticker: "DABUR.NS", company_name: "Dabur India Ltd.", sector: "Consumer Defensive", current_price: 565.00, change_percent: 0.20, signal: "HOLD", confidence: 62.0 },
  { ticker: "GODREJCP.NS", company_name: "Godrej Consumer Products", sector: "Consumer Defensive", current_price: 1010.00, change_percent: 0.75, signal: "BUY", confidence: 72.0 },
  { ticker: "MARICO.NS", company_name: "Marico Ltd.", sector: "Consumer Defensive", current_price: 545.00, change_percent: 0.10, signal: "HOLD", confidence: 60.0 },
  { ticker: "TECHM.NS", company_name: "Tech Mahindra Ltd.", sector: "Technology", current_price: 1210.00, change_percent: -0.80, signal: "HOLD", confidence: 59.0 },
  { ticker: "LTIM.NS", company_name: "LTIMindtree Ltd.", sector: "Technology", current_price: 5100.00, change_percent: 1.20, signal: "BUY", confidence: 81.0 },
  { ticker: "MPHASIS.NS", company_name: "Mphasis Ltd.", sector: "Technology", current_price: 2350.00, change_percent: 0.40, signal: "HOLD", confidence: 63.0 },
  { ticker: "PERSISTENT.NS", company_name: "Persistent Systems Ltd.", sector: "Technology", current_price: 5800.00, change_percent: 2.40, signal: "BUY", confidence: 89.0 },
  { ticker: "TATACONSUM.NS", company_name: "Tata Consumer Products", sector: "Consumer Defensive", current_price: 840.00, change_percent: 0.90, signal: "BUY", confidence: 75.0 },
  { ticker: "EICHERMOT.NS", company_name: "Eicher Motors Ltd.", sector: "Consumer Cyclical", current_price: 3450.00, change_percent: 1.10, signal: "BUY", confidence: 77.0 },
  { ticker: "HEROMOTOCO.NS", company_name: "Hero MotoCorp Ltd.", sector: "Consumer Cyclical", current_price: 3100.00, change_percent: -0.40, signal: "HOLD", confidence: 60.0 }
]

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
        setStocks(Array.isArray(data) && data.length > 0 ? data : FALLBACK_STOCKS)
      } else {
        setStocks(FALLBACK_STOCKS)
      }
    } catch (err) {
      console.error("Screener fetch error:", err)
      setStocks(FALLBACK_STOCKS)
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
    <div className="max-w-6xl mx-auto px-4 pb-12 space-y-8 text-white">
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
        <div className="p-5 border-b border-[#1e2d45] flex justify-between items-center bg-[#111827]">
          <span className="text-xs font-semibold text-[#94a3b8]">
            {loading ? "Scanning..." : `Showing ${filteredStocks.length} of ${stocks.length} stocks`}
          </span>
        </div>

        {error && (
          <div className="p-8 text-center text-[#ff4757] font-semibold text-sm">
            ⚠️ {error}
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
                      ₹{typeof row.current_price === 'number' 
                        ? row.current_price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) 
                        : '0.00'}
                    </td>

                    {/* Change % */}
                    <td className={`p-5 text-right font-mono font-bold ${row.change_percent >= 0 ? 'text-[#00c896]' : 'text-[#ff4757]'}`}>
                      {row.change_percent >= 0 ? '▲ +' : '▼ '}{typeof row.change_percent === 'number' ? Math.abs(row.change_percent).toFixed(2) : '0.00'}%
                    </td>

                    {/* Signal & Confidence */}
                    <td className="p-5">
                      <div className="flex flex-col items-center justify-center gap-1">
                        <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold font-mono border ${
                          row.signal === 'BUY' ? 'bg-[#00c896]/10 text-[#00c896] border-[#00c896]/20' :
                          row.signal === 'SELL' ? 'bg-[#ff4757]/10 text-[#ff4757] border-[#ff4757]/20' :
                          'bg-[#ffa502]/10 text-[#ffa502] border-[#ffa502]/20'
                        }`}>
                          {row.signal}
                        </span>
                        <span className="text-[10px] text-[#475569] font-semibold">
                          {row.confidence}% Conf.
                        </span>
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
