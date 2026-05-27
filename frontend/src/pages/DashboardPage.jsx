import React, { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import { Search, Loader2, TrendingUp, Sparkles, Star } from 'lucide-react'
import PortfolioSummary from '../components/PortfolioSummary'
import StockChart from '../components/StockChart'
import TradePanel from '../components/TradePanel'
import HoldingsTable from '../components/HoldingsTable'
import TradeHistory from '../components/TradeHistory'
import NewsSection from '../components/NewsSection'

export default function DashboardPage({ initialTicker }) {
  const { getToken } = useAuth()
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('RELIANCE')
  const [currentTicker, setCurrentTicker] = useState('RELIANCE.NS')
  
  // Data states
  const [stockData, setStockData] = useState(null)
  const [aiSignal, setAiSignal] = useState(null)
  const [portfolio, setPortfolio] = useState(null)
  const [tradeHistory, setTradeHistory] = useState([])
  const [watchedTickers, setWatchedTickers] = useState([])
  const [toastMsg, setToastMsg] = useState("")
  const [showToastFlag, setShowToastFlag] = useState(false)
  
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
    setTimeout(() => setShowToastFlag(false), 3000)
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
  const fetchStockData = async (tickerToFetch) => {
    setLoadingStock(true)
    setStockError(null)
    setAiSignal(null)
    
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/stock/${tickerToFetch}`)
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.detail || 'Ticker not found')
      }
      
      setStockData(data)
      setCurrentTicker(data.ticker)
      
      // Once stock is loaded, fetch AI Signal
      fetchAiSignal(data.ticker)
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
    <div className="max-w-7xl mx-auto px-4 pb-12 space-y-6 relative">
      
      {/* Toast Notification */}
      {showToastFlag && (
        <div className="fixed bottom-6 right-6 bg-green-600 text-white px-5 py-3 rounded-xl shadow-2xl z-50 text-sm font-medium animate-fade-in">
          {toastMsg}
        </div>
      )}

      {/* Top Search & Stock Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search Bar */}
        <form onSubmit={handleSearch} className="relative w-full md:max-w-md">
          <input
            type="text"
            placeholder="Search stock ticker (e.g. RELIANCE, TCS, INFY)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-white/5 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-semibold"
          />
          <Search className="absolute left-3.5 top-3.5 text-slate-500" size={16} />
          <button
            type="submit"
            className="absolute right-2 top-2 px-3 py-1.5 bg-emerald-500 text-slate-950 rounded-lg text-xs font-bold hover:bg-emerald-400 transition-all cursor-pointer"
          >
            Search
          </button>
        </form>

        {/* Shortcuts */}
        <div className="flex flex-wrap gap-2 items-center text-xs text-slate-400">
          <span>Popular:</span>
          {['RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HDFCBANK.NS', 'TATAMOTORS.NS'].map((shortcut) => (
            <button
              key={shortcut}
              onClick={() => selectTicker(shortcut)}
              className="px-2.5 py-1 bg-slate-900 border border-white/5 rounded-lg hover:border-emerald-500/30 text-slate-300 hover:text-emerald-400 font-semibold transition-all cursor-pointer"
            >
              {shortcut.replace('.NS', '')}
            </button>
          ))}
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
          <div className="lg:col-span-2 glass-panel p-6 bg-gradient-to-b from-slate-900/60 to-slate-950/60 flex flex-col justify-between">
            {/* Header Details */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-white tracking-tight font-heading m-0">{stockData.name}</h1>
                  <span className="text-[10px] text-slate-400 font-mono bg-slate-800 px-1.5 py-0.5 rounded border border-white/5">
                    {stockData.ticker}
                  </span>
                  
                  {/* Watchlist Toggle Button */}
                  <button
                    onClick={handleWatchToggle}
                    className={`flex items-center gap-1 px-3 py-1 rounded-lg border 
                    text-sm font-medium transition-all duration-200
                    ${isWatched 
                      ? "bg-yellow-500 border-yellow-500 text-black" 
                      : "bg-transparent border-gray-500 text-gray-300 hover:border-yellow-400"
                    }`}
                  >
                    {isWatched ? "★ WATCHING" : "☆ WATCH"}
                  </button>
                </div>
                <p className="text-xs text-slate-500 font-semibold mt-1">
                  {stockData.sector} • {stockData.industry}
                </p>
              </div>

              {/* Price Details */}
              <div className="flex items-end gap-3">
                <div className="text-right">
                  <div className="text-2xl font-bold font-heading text-white">
                    ₹{stockData.price.toFixed(2)}
                  </div>
                  <div className={`text-xs font-bold flex items-center gap-1 ${stockData.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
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
                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold ${getSignalColor(aiSignal.signal)}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${getSignalIndicatorColor(aiSignal.signal)}`} />
                      <span>{aiSignal.signal} ({aiSignal.confidence}%)</span>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Interactive Chart */}
            <StockChart chartData={stockData.chartData} isUp={stockData.change >= 0} />
            
            {/* News Feed Section */}
            <NewsSection ticker={stockData.ticker} />
            
            {/* Business Summary */}
            <div className="mt-4 border-t border-white/5 pt-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1">
                <Sparkles size={12} className="text-emerald-400" /> Company Profile
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed max-h-[60px] overflow-y-auto pr-1">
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
