import React, { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { Search, Loader2, TrendingUp, Sparkles, HelpCircle, Star } from 'lucide-react'
import PortfolioSummary from '../components/PortfolioSummary'
import StockChart from '../components/StockChart'
import TradePanel from '../components/TradePanel'
import HoldingsTable from '../components/HoldingsTable'
import TradeHistory from '../components/TradeHistory'
import NewsSection from '../components/NewsSection'

export default function Dashboard({ initialTicker }) {
  const { getToken } = useAuth()
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('RELIANCE')
  const [currentTicker, setCurrentTicker] = useState('RELIANCE.NS')
  
  // Data states
  const [stockData, setStockData] = useState(null)
  const [aiSignal, setAiSignal] = useState(null)
  const [portfolio, setPortfolio] = useState(null)
  const [tradeHistory, setTradeHistory] = useState([])
  const [watchlist, setWatchlist] = useState([])
  
  // Loading & error states
  const [loadingStock, setLoadingStock] = useState(false)
  const [loadingSignal, setLoadingSignal] = useState(false)
  const [loadingPortfolio, setLoadingPortfolio] = useState(true)
  const [stockError, setStockError] = useState(null)

  // Fetch watchlist data
  const fetchWatchlist = async () => {
    try {
      const token = await getToken()
      if (!token) return
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/watchlist`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (response.ok) {
        const data = await response.json()
        setWatchlist(data)
      }
    } catch (err) {
      console.error('Error fetching watchlist:', err)
    }
  }

  // Toggle watchlist state
  const toggleWatchlist = async () => {
    try {
      const token = await getToken()
      if (!token) return
      
      const isWatched = watchlist.some(item => item.ticker === currentTicker)
      
      if (isWatched) {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/watchlist/${currentTicker}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
        if (response.ok) {
          setWatchlist(prev => prev.filter(item => item.ticker !== currentTicker))
        }
      } else {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/watchlist`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ ticker: currentTicker })
        })
        if (response.ok) {
          fetchWatchlist()
        }
      }
    } catch (err) {
      console.error('Error toggling watchlist:', err)
    }
  }

  // Fetch portfolio data
  const fetchPortfolio = async () => {
    try {
      const token = await getToken()
      if (token) {
        // Save token to localStorage for use in other subcomponents if needed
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
    // Refresh portfolio and trades after a transaction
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

  const isWatched = watchlist.some(item => item.ticker === currentTicker)

  return (
    <div className="max-w-7xl mx-auto px-4 pb-12 space-y-6">
      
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
          <div className="lg:col-span-2 mb-8 h-full">
            
            {/* Card 1: Stock Details & Chart */}
            <div className="glass-panel p-6 bg-gradient-to-b from-slate-900/60 to-slate-950/60 rounded-2xl border border-white/5 shadow-xl flex flex-col justify-between h-full">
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
                      onClick={toggleWatchlist}
                      className={`ml-2 px-2.5 py-1 rounded-lg text-[10px] font-extrabold tracking-wide uppercase transition-all border flex items-center gap-1 cursor-pointer ${
                        isWatched 
                          ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30 hover:bg-yellow-500/20' 
                          : 'bg-slate-800 border-white/5 text-slate-400 hover:text-white hover:border-white/10'
                      }`}
                    >
                      <Star size={10} className={isWatched ? 'fill-yellow-400 text-yellow-400' : 'text-slate-400'} />
                      {isWatched ? 'Watching' : 'Watch'}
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
              <div className="min-h-96 p-6 rounded-2xl bg-slate-950/40 border border-white/5 shadow-xl">
                <StockChart chartData={stockData.chartData} isUp={stockData.change >= 0} />
              </div>
            </div>

          </div>

          {/* Trade Order Panel (Span 1) */}
          <div className="lg:col-span-1 mb-8 h-full">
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

          {/* Holdings & Trade Logs Sections */}
          <div className="space-y-8">
            {/* Holdings Table */}
            <div>
              <HoldingsTable 
                holdings={portfolio.holdings} 
                onSelectTicker={selectTicker} 
              />
            </div>

            {/* Trade Logs Table */}
            <div>
              <TradeHistory trades={tradeHistory} />
            </div>

            {/* Shifted: News & Company Profile */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
              {/* Card 2: Latest Market Intelligence (Spans 2 columns) */}
              <div className="lg:col-span-2">
                <NewsSection ticker={stockData.ticker} />
              </div>

              {/* Card 3: Company Profile (Spans 1 column) */}
              <div className="lg:col-span-1 glass-panel p-6 bg-gradient-to-b from-slate-900/60 to-slate-950/60 rounded-2xl border border-white/5 shadow-xl flex flex-col justify-between">
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-350 mb-3 flex items-center gap-1.5">
                    <Sparkles size={14} className="text-emerald-400" /> Company Profile
                  </h4>
                  <p className="text-sm text-slate-300 leading-relaxed max-h-[220px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-800">
                    {stockData.summary}
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>
      ) : null}

    </div>
  )
}

