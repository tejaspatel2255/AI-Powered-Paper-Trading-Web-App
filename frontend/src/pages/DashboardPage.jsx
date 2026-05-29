import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import { Search, Loader2, TrendingUp, Sparkles, Star, Bell } from 'lucide-react'
import PortfolioSummary from '../components/PortfolioSummary'
import StockChart from '../components/StockChart'
import TradePanel from '../components/TradePanel'
import HoldingsTable from '../components/HoldingsTable'
import TradeHistory from '../components/TradeHistory'
import NewsSection from '../components/NewsSection'

export default function DashboardPage({ initialTicker }) {
  const { getToken } = useAuth()
  const navigate = useNavigate()

  // Search state
  const [searchQuery, setSearchQuery] = useState('RELIANCE')
  const [currentTicker, setCurrentTicker] = useState('RELIANCE.NS')
  const [chartPeriod, setChartPeriod] = useState('3M')

  // Data states
  const [stockData, setStockData] = useState(null)
  const [aiSignal, setAiSignal] = useState(null)
  const [portfolio, setPortfolio] = useState(null)
  const [tradeHistory, setTradeHistory] = useState([])
  const [watchedTickers, setWatchedTickers] = useState([])
  const [toastMsg, setToastMsg] = useState("")
  const [showToastFlag, setShowToastFlag] = useState(false)

  // Phase 2 states
  const [explainData, setExplainData] = useState(null)
  const [loadingExplain, setLoadingExplain] = useState(false)
  const [isExplainExpanded, setIsExplainExpanded] = useState(false)

  const [showAlertPanel, setShowAlertPanel] = useState(false)
  const [alertTargetPrice, setAlertTargetPrice] = useState("")
  const [alertCondition, setAlertCondition] = useState("above") // 'above' or 'below'

  const [showJournalToast, setShowJournalToast] = useState(false)

  // Loading & error states
  const [loadingStock, setLoadingStock] = useState(false)
  const [loadingSignal, setLoadingSignal] = useState(false)
  const [loadingPortfolio, setLoadingPortfolio] = useState(true)
  const [stockError, setStockError] = useState(null)

  // Fetch watchlist data
  const fetchWatchlist = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return
      const res = await fetch("http://localhost:8000/api/watchlist", {
        headers: { Authorization: "Bearer " + token }
      })
      if (res.ok) {
        const data = await res.json()
        setWatchedTickers(data.map(item => item.ticker))
      }
    } catch (e) {
      console.error("Failed to load watchlist on dashboard:", e)
    }
  }

  // Toggle watchlist state
  const handleWatchToggle = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) {
        alert("Please log in again.")
        return
      }
      console.log("Token found:", token.substring(0, 20) + "...")
      console.log("Current ticker:", currentTicker)
      console.log("Is currently watched:", isWatched)

      if (!isWatched) {
        const res = await fetch("http://localhost:8000/api/watchlist", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + token
          },
          body: JSON.stringify({
            ticker: currentTicker,
            company_name: stockData?.company_name || stockData?.name || currentTicker
          })
        })
        console.log("POST /api/watchlist status:", res.status)
        if (res.ok) {
          setWatchedTickers(prev => [...prev, currentTicker])
          showToast("Added to watchlist ★")
        } else {
          const err = await res.text()
          console.error("POST failed:", err)
          showToast("Failed to add. Check console.")
        }
      } else {
        const res = await fetch(
          "http://localhost:8000/api/watchlist/" + currentTicker,
          {
            method: "DELETE",
            headers: { "Authorization": "Bearer " + token }
          }
        )
        console.log("DELETE /api/watchlist status:", res.status)
        if (res.ok) {
          setWatchedTickers(prev => prev.filter(t => t !== currentTicker))
          showToast("Removed from watchlist")
        } else {
          const err = await res.text()
          console.error("DELETE failed:", err)
        }
      }
    } catch (error) {
      console.error("Watch toggle error:", error)
      showToast("Something went wrong")
    }
  }

  const showToast = (msg) => {
    setToastMsg(msg)
    setShowToastFlag(true)
    setTimeout(() => setShowToastFlag(false), 4000)
  }

  // Fetch portfolio data
  const fetchPortfolio = async () => {
    try {
      const token = await getToken()
      if (token) {
        localStorage.setItem('sb-token', token)
      }

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/portfolio`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (!response.ok) throw new Error('Failed to fetch portfolio')
      const data = await response.json()
      setPortfolio(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingPortfolio(false)
    }
  }

  // Fetch trade history
  const fetchTradeHistory = async () => {
    try {
      const token = await getToken()
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/trades`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (!response.ok) throw new Error('Failed to fetch trades')
      const data = await response.json()
      setTradeHistory(data)
    } catch (err) {
      console.error(err)
    }
  }

  // Fetch stock and AI data
  const fetchStockData = async (tickerToFetch, periodOverride) => {
    setLoadingStock(true)
    setStockError(null)
    setAiSignal(null)
    setExplainData(null)
    setShowAlertPanel(false)

    try {
      const activePeriodParam = periodOverride || chartPeriod
      const periodMap = {
        'Current Day': 'current_day',
        '1D': '1d',
        '1W': '1wk',
        '1M': '1mo',
        '3M': '3mo',
        '6M': '6mo'
      }
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/stock/${tickerToFetch}?period=${periodMap[activePeriodParam]}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Ticker not found')
      }

      setStockData(data)
      setCurrentTicker(data.ticker)

      // Parallel / sequence calls
      fetchAiSignal(data.ticker)
      fetchExplainData(data.ticker)
    } catch (err) {
      setStockError(err.message)
      setStockData(null)
    } finally {
      setLoadingStock(false)
    }
  }

  // Fetch AI Signal
  const fetchAiSignal = async (tickerToFetch) => {
    setLoadingSignal(true)
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/stock/${tickerToFetch}/signal`)
      if (!response.ok) throw new Error()
      const data = await response.json()
      setAiSignal(data)
    } catch (err) {
      setAiSignal({
        signal: 'HOLD',
        confidence: 50.0,
        error: 'Failed to generate prediction'
      })
    } finally {
      setLoadingSignal(false)
    }
  }

  // Fetch AI Signal explanation
  const fetchExplainData = async (tickerToFetch) => {
    setLoadingExplain(true)
    try {
      const response = await fetch(`http://localhost:8000/api/signal/explain/${tickerToFetch}`)
      if (response.ok) {
        const data = await response.json()
        setExplainData(data)
      } else {
        setExplainData(null)
      }
    } catch (err) {
      console.error("Failed to fetch explanation:", err)
      setExplainData(null)
    } finally {
      setLoadingExplain(false)
    }
  }

  // Set Price Alert handler
  const handleSetAlert = async () => {
    if (!alertTargetPrice || isNaN(Number(alertTargetPrice))) {
      showToast("Please enter a valid target price")
      return
    }
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) {
        showToast("Please log in to set alerts")
        return
      }
      const response = await fetch("http://localhost:8000/api/alerts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + token
        },
        body: JSON.stringify({
          ticker: currentTicker,
          company_name: stockData?.name || currentTicker,
          target_price: Number(alertTargetPrice),
          condition: alertCondition
        })
      })
      if (response.ok) {
        showToast(`✅ Alert set! You'll get an email when ${currentTicker} goes ${alertCondition} ₹${alertTargetPrice}`)
        setShowAlertPanel(false)
        setAlertTargetPrice("")
      } else {
        const err = await response.json()
        showToast(err.detail || "Failed to set alert")
      }
    } catch (err) {
      console.error(err)
      showToast("Failed to set alert")
    }
  }

  useEffect(() => {
    const loadWatchlist = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const token = session?.access_token
        if (!token) return
        const res = await fetch("http://localhost:8000/api/watchlist", {
          headers: { Authorization: "Bearer " + token }
        })
        if (res.ok) {
          const data = await res.json()
          setWatchedTickers(data.map(item => item.ticker))
        }
      } catch (e) {
        console.error("Failed to load watchlist on dashboard:", e)
      }
    }
    loadWatchlist()
  }, [])

  // Handle Search submit
  const handleSearch = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      fetchStockData(searchQuery.trim())
    }
  }

  // Select stock from holdings or search shortcuts
  const selectTicker = (ticker) => {
    setSearchQuery(ticker.replace('.NS', '').replace('.BO', ''))
    fetchStockData(ticker)
  }

  // On mount or initialTicker change, load stock and portfolio data
  useEffect(() => {
    const targetTicker = initialTicker || 'RELIANCE.NS'
    setSearchQuery(targetTicker.replace('.NS', '').replace('.BO', ''))
    fetchStockData(targetTicker)
    fetchPortfolio()
    fetchTradeHistory()
    fetchWatchlist()
  }, [initialTicker])

  const handleTradeSuccess = () => {
    fetchPortfolio()
    fetchTradeHistory()
    setShowJournalToast(true)
  }

  const getSignalColor = (sig) => {
    if (sig === 'BUY') return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
    if (sig === 'SELL') return 'bg-rose-500/10 text-rose-400 border-rose-500/30'
    return 'bg-amber-500/10 text-amber-400 border-amber-500/30'
  }

  const getSignalIndicatorColor = (sig) => {
    if (sig === 'BUY') return 'bg-emerald-500 glow-green'
    if (sig === 'SELL') return 'bg-rose-500 glow-red'
    return 'bg-amber-500 glow-yellow'
  }

  const isWatched = watchedTickers.includes(currentTicker)

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-8 relative">

      {/* Toast Notification */}
      {showToastFlag && (
        <div className="fixed bottom-6 right-6 bg-green-600 text-white px-5 py-3 rounded-xl shadow-2xl z-50 text-sm font-medium animate-fade-in">
          {toastMsg}
        </div>
      )}

      {/* Journal Entry Toast Prompt */}
      {showJournalToast && (
        <div className="fixed bottom-24 right-6 bg-slate-900 border border-emerald-500/30 text-white px-5 py-4 rounded-xl shadow-2xl z-50 flex flex-col gap-3 min-w-[300px] animate-fade-in">
          <p className="text-sm font-semibold flex items-center gap-1.5 text-white">
            <span>Trade successful! ✍️</span>
            <span className="text-gray-400">Write a journal entry?</span>
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setShowJournalToast(false)
                navigate('/journal')
              }}
              className="flex-1 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs cursor-pointer"
            >
              Write Entry
            </button>
            <button
              onClick={() => setShowJournalToast(false)}
              className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-350 font-semibold rounded-lg text-xs cursor-pointer border border-white/5"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Top Search & Stock Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search Bar */}
        <form onSubmit={handleSearch} className="flex gap-2 w-full md:max-w-xl">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Search stock ticker (e.g. RELIANCE, TCS, INFY)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-white/5 rounded-xl pl-12 pr-4 h-14 text-lg px-5 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-semibold"
            />
            <Search className="absolute left-4 top-4.5 text-slate-500" size={20} />
          </div>
          <button
            type="submit"
            className="px-8 py-3 text-base font-semibold h-14 bg-emerald-500 text-slate-950 rounded-xl hover:bg-emerald-400 transition-all cursor-pointer font-heading"
          >
            Search
          </button>
        </form>

        {/* Shortcuts */}
        <div className="flex flex-col mt-4 gap-3">
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">
            Popular Stocks
          </p>
          <div className="flex flex-wrap gap-3">
            {['RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HDFCBANK.NS', 'TATAMOTORS.NS'].map((shortcut) => (
              <button
                key={shortcut}
                onClick={() => selectTicker(shortcut)}
                className="px-4 py-2 text-sm rounded-full font-medium bg-slate-900 border border-white/5 hover:border-emerald-500/30 text-slate-350 hover:text-emerald-400 font-semibold transition-all cursor-pointer"
              >
                {shortcut.replace('.NS', '')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Stock Analysis Section */}
      {loadingStock ? (
        <div className="h-[400px] flex flex-col items-center justify-center gap-3 glass-panel">
          <Loader2 className="animate-spin text-emerald-400" size={32} />
          <span className="text-sm text-slate-400 font-medium">Fetching market quotes and trading data...</span>
        </div>
      ) : stockError ? (
        <div className="p-8 text-center glass-panel border-rose-500/10 text-rose-400 text-sm font-semibold">
          ⚠️ {stockError}
        </div>
      ) : stockData ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Chart & Stock Info (Span 2) */}
          <div className="lg:col-span-2 glass-panel p-6 bg-gradient-to-b from-slate-900/60 to-slate-950/60 flex flex-col justify-between rounded-2xl shadow-xl mb-8">
            {/* Header Details */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold text-white tracking-tight font-heading m-0">{stockData.name}</h1>
                  <span className="px-3 py-1 text-sm rounded-lg bg-gray-700 text-gray-300 font-mono">
                    {stockData.ticker}
                  </span>

                  {/* Watchlist Toggle Button */}
                  <button
                    onClick={handleWatchToggle}
                    className={`flex items-center gap-1 px-4 py-2 text-sm rounded-lg border
                    font-medium transition-all duration-200 cursor-pointer
                    ${isWatched
                        ? "bg-yellow-500 border-yellow-500 text-black"
                        : "bg-transparent border-gray-500 text-gray-300 hover:border-yellow-400"
                      }`}
                  >
                    {isWatched ? "★ WATCHING" : "☆ WATCH"}
                  </button>

                  {/* Price Alert Toggle Button */}
                  <button
                    onClick={() => setShowAlertPanel(!showAlertPanel)}
                    className={`flex items-center gap-1 px-4 py-2 text-sm rounded-lg border font-medium transition-all duration-200 cursor-pointer ${showAlertPanel
                        ? "bg-emerald-500 border-emerald-500 text-black"
                        : "bg-transparent border-gray-500 text-gray-300 hover:border-emerald-400"
                      }`}
                  >
                    🔔 Alert
                  </button>
                </div>
                <p className="text-sm text-gray-400 mt-1">
                  {stockData.sector} • {stockData.industry}
                </p>
              </div>

              {/* Price Details */}
              <div className="flex items-end gap-3">
                <div className="text-right">
                  <div className="text-4xl font-bold text-white">
                    ₹{stockData.price.toFixed(2)}
                  </div>
                  <div className={`text-lg font-medium flex items-center gap-1 ${stockData.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    <span>{stockData.change >= 0 ? '▲' : '▼'}</span>
                    <span>{Math.abs(stockData.change).toFixed(2)} ({stockData.changePercent.toFixed(2)}%)</span>
                  </div>
                </div>

                {/* AI Signal Badge */}
                <div className="border-l border-white/10 pl-3">
                  <div className="text-[9px] uppercase tracking-wider font-bold text-slate-500 mb-1">
                    AI Predictor
                  </div>
                  {loadingSignal ? (
                    <div className="flex items-center gap-1 text-xs text-slate-400 font-medium py-1">
                      <Loader2 size={12} className="animate-spin text-emerald-400" /> Training...
                    </div>
                  ) : aiSignal ? (
                    <div className={`flex items-center gap-2 px-5 py-2 text-base font-bold rounded-full border ${getSignalColor(aiSignal.signal)}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${getSignalIndicatorColor(aiSignal.signal)}`} />
                      <span>{aiSignal.signal} ({aiSignal.confidence}%)</span>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Price Alert Form Panel */}
            {showAlertPanel && (
              <div className="mb-4 bg-slate-950/80 border border-emerald-500/20 rounded-xl p-4 flex flex-col gap-3 max-w-sm animate-fade-in">
                <span className="text-xs font-bold text-slate-350">
                  Set Price Alert for {currentTicker}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Target:</span>
                  <input
                    type="number"
                    step="any"
                    value={alertTargetPrice}
                    onChange={(e) => setAlertTargetPrice(e.target.value)}
                    placeholder="Enter target price in ₹"
                    className="flex-1 bg-slate-900 border border-white/10 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAlertCondition("above")}
                    className={`flex-1 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${alertCondition === "above"
                        ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
                        : "border-gray-700 text-slate-400 hover:text-slate-350"
                      }`}
                  >
                    Above
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlertCondition("below")}
                    className={`flex-1 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${alertCondition === "below"
                        ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
                        : "border-gray-700 text-slate-400 hover:text-slate-350"
                      }`}
                  >
                    Below
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleSetAlert}
                    className="flex-1 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs cursor-pointer"
                  >
                    Set Alert
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAlertPanel(false)}
                    className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold rounded-lg text-xs cursor-pointer border border-white/5"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* AI Signal Explainer Card */}
            {(loadingExplain || explainData) && (
              <div className="mb-4 bg-slate-950/60 border border-white/5 p-5 rounded-2xl transition-all shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-350 flex items-center gap-1.5">
                    <span>🤖</span> Why this signal?
                  </span>
                  <button
                    onClick={() => setIsExplainExpanded(!isExplainExpanded)}
                    className="text-slate-400 hover:text-white p-1 focus:outline-none cursor-pointer text-xs"
                  >
                    {isExplainExpanded ? "▲ Hide Details" : "▼ Explain Why"}
                  </button>
                </div>

                {isExplainExpanded && (
                  <div className="mt-3 border-t border-white/5 pt-3 animate-fade-in">
                    {loadingExplain ? (
                      <div className="space-y-2 animate-pulse py-1">
                        <div className="h-3.5 bg-slate-800 rounded w-5/6"></div>
                        <div className="h-3.5 bg-slate-800 rounded w-4/5"></div>
                        <div className="h-3.5 bg-slate-800 rounded w-2/3"></div>
                      </div>
                    ) : (
                      <>
                        <p className="text-xs text-gray-300 italic mb-3 leading-relaxed">
                          "{explainData.summary}"
                        </p>
                        <div className="space-y-1">
                          {explainData.indicators?.map((ind, idx) => {
                            let dotColor = "bg-yellow-400 rounded-full w-2 h-2 mt-1.5 flex-shrink-0"
                            if (ind.sentiment === "bullish") {
                              dotColor = "bg-green-400 rounded-full w-2 h-2 mt-1.5 flex-shrink-0"
                            } else if (ind.sentiment === "bearish") {
                              dotColor = "bg-red-400 rounded-full w-2 h-2 mt-1.5 flex-shrink-0"
                            }
                            return (
                              <div key={idx} className="flex items-start gap-3 py-3 border-b border-gray-700 last:border-b-0">
                                <span className={dotColor}></span>
                                <div>
                                  <span className="text-sm font-semibold text-white">{ind.name}</span>
                                  <span className="text-gray-400 text-xs ml-2">{ind.value} — {ind.label}</span>
                                  <p className="text-sm text-gray-400 mt-1 leading-normal">{ind.interpretation}</p>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Chart Period Selector */}
            <div className="flex gap-2 mb-4">
              {['Current Day', '1D', '1W', '1M', '3M', '6M'].map(period => (
                <button
                  key={period}
                  onClick={() => {
                    setChartPeriod(period)
                    fetchStockData(currentTicker, period)
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold 
                  transition-colors cursor-pointer ${
                    chartPeriod === period
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>

            {/* Interactive Chart */}
            <div className="min-h-96 p-6 rounded-2xl bg-slate-950/40 border border-white/5 shadow-xl mb-4">
              <StockChart chartData={stockData.chartData} isUp={stockData.change >= 0} />
            </div>

            {/* News Feed Section */}
            <NewsSection ticker={stockData.ticker} />

            {/* Business Summary */}
            <div className="mt-6 border-t border-white/5 pt-4">
              <h4 className="text-sm font-bold uppercase tracking-wider text-slate-350 mb-3 flex items-center gap-1.5">
                <Sparkles size={14} className="text-emerald-400" /> Company Profile
              </h4>
              <p className="text-sm text-slate-300 leading-relaxed max-h-[220px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-800">
                {stockData.summary}
              </p>
            </div>
          </div>

          {/* Trade Order Panel (Span 1) */}
          <div className="lg:col-span-1">
            <TradePanel
              stock={stockData}
              portfolio={portfolio}
              onTradeSuccess={handleTradeSuccess}
            />
          </div>

        </div>
      ) : null}

      {/* Portfolio Performance Summary */}
      {loadingPortfolio ? (
        <div className="h-20 flex items-center justify-center">
          <Loader2 className="animate-spin text-emerald-400" />
        </div>
      ) : portfolio ? (
        <div className="space-y-6">
          <PortfolioSummary portfolio={portfolio} />

          {/* Holdings & Trade Logs Split Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Holdings Table (Span 2) */}
            <div className="lg:col-span-2">
              <HoldingsTable
                holdings={portfolio.holdings}
                onSelectTicker={selectTicker}
              />
            </div>

            {/* Trade Logs Table (Span 1) */}
            <div className="lg:col-span-1">
              <TradeHistory trades={tradeHistory} />
            </div>

          </div>
        </div>
      ) : null}

    </div>
  )
}
