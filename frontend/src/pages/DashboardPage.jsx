import React, { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAnalytics } from '../hooks/useAnalytics'
import { supabase } from '../supabaseClient'
import { Search, Loader2, TrendingUp, Sparkles, Star, Bell, HelpCircle, X, List } from 'lucide-react'
import PortfolioSummary from '../components/PortfolioSummary'
import StockChart from '../components/StockChart'
import TradePanel from '../components/TradePanel'
import HoldingsTable from '../components/HoldingsTable'
import TradeHistory from '../components/TradeHistory'
import ExitedTradesTable from '../components/ExitedTradesTable'
import NewsSection from '../components/NewsSection'
import AIDisclaimer from '../components/AIDisclaimer'
import { API_BASE_URL } from '../config'
import { fetchWithTimeout, fetchWithRetry } from '../utils/api'
import { getCachedData, setCachedData } from '../utils/cache'

const SUPPORTED_STOCKS = [
  // NIFTY 50 & Heavyweights
  { ticker: "RELIANCE.NS", name: "Reliance Industries Ltd.", sector: "Energy" },
  { ticker: "TCS.NS", name: "Tata Consultancy Services Ltd.", sector: "Technology" },
  { ticker: "INFY.NS", name: "Infosys Ltd.", sector: "Technology" },
  { ticker: "HDFCBANK.NS", name: "HDFC Bank Ltd.", sector: "Financial Services" },
  { ticker: "ICICIBANK.NS", name: "ICICI Bank Ltd.", sector: "Financial Services" },
  { ticker: "SBIN.NS", name: "State Bank of India", sector: "Financial Services" },
  { ticker: "BHARTIARTL.NS", name: "Bharti Airtel Ltd.", sector: "Communication Services" },
  { ticker: "ITC.NS", name: "ITC Ltd.", sector: "Consumer Defensive" },
  { ticker: "HINDUNILVR.NS", name: "Hindustan Unilever Ltd.", sector: "Consumer Defensive" },
  { ticker: "LARSEN.NS", name: "Larsen & Toubro Ltd.", sector: "Industrials" },
  { ticker: "LT.NS", name: "Larsen & Toubro Ltd.", sector: "Industrials" },
  { ticker: "AXISBANK.NS", name: "Axis Bank Ltd.", sector: "Financial Services" },
  { ticker: "KOTAKBANK.NS", name: "Kotak Mahindra Bank Ltd.", sector: "Financial Services" },
  { ticker: "BAJFINANCE.NS", name: "Bajaj Finance Ltd.", sector: "Financial Services" },
  { ticker: "HCLTECH.NS", name: "HCL Technologies Ltd.", sector: "Technology" },
  { ticker: "MARUTI.NS", name: "Maruti Suzuki India Ltd.", sector: "Consumer Cyclical" },
  { ticker: "TATAMOTORS.NS", name: "Tata Motors Ltd.", sector: "Consumer Cyclical" },
  { ticker: "SUNPHARMA.NS", name: "Sun Pharmaceutical Industries", sector: "Healthcare" },
  { ticker: "NTPC.NS", name: "NTPC Ltd.", sector: "Utilities" },
  { ticker: "POWERGRID.NS", name: "Power Grid Corp of India", sector: "Utilities" },
  { ticker: "ONGC.NS", name: "Oil & Natural Gas Corp Ltd.", sector: "Energy" },
  { ticker: "TITAN.NS", name: "Titan Company Ltd.", sector: "Consumer Cyclical" },
  { ticker: "ADANIENT.NS", name: "Adani Enterprises Ltd.", sector: "Industrials" },
  { ticker: "ADANIPORTS.NS", name: "Adani Ports & SEZ Ltd.", sector: "Industrials" },
  { ticker: "ULTRACEMCO.NS", name: "UltraTech Cement Ltd.", sector: "Basic Materials" },
  { ticker: "COALINDIA.NS", name: "Coal India Ltd.", sector: "Energy" },
  { ticker: "TATASTEEL.NS", name: "Tata Steel Ltd.", sector: "Basic Materials" },
  { ticker: "JSWSTEEL.NS", name: "JSW Steel Ltd.", sector: "Basic Materials" },
  { ticker: "HINDALCO.NS", name: "Hindalco Industries Ltd.", sector: "Basic Materials" },
  { ticker: "GRASIM.NS", name: "Grasim Industries Ltd.", sector: "Basic Materials" },
  { ticker: "M&M.NS", name: "Mahindra & Mahindra Ltd.", sector: "Consumer Cyclical" },
  { ticker: "BAJAJ-AUTO.NS", name: "Bajaj Auto Ltd.", sector: "Consumer Cyclical" },
  { ticker: "EICHERMOT.NS", name: "Eicher Motors Ltd.", sector: "Consumer Cyclical" },
  { ticker: "HEROMOTOCO.NS", name: "Hero MotoCorp Ltd.", sector: "Consumer Cyclical" },
  { ticker: "ASIANPAINT.NS", name: "Asian Paints Ltd.", sector: "Consumer Defensive" },
  { ticker: "NESTLEIND.NS", name: "Nestle India Ltd.", sector: "Consumer Defensive" },
  { ticker: "BRITANNIA.NS", name: "Britannia Industries Ltd.", sector: "Consumer Defensive" },
  { ticker: "TATACONSUM.NS", name: "Tata Consumer Products Ltd.", sector: "Consumer Defensive" },
  { ticker: "DABUR.NS", name: "Dabur India Ltd.", sector: "Consumer Defensive" },
  { ticker: "GODREJCP.NS", name: "Godrej Consumer Products Ltd.", sector: "Consumer Defensive" },
  { ticker: "MARICO.NS", name: "Marico Ltd.", sector: "Consumer Defensive" },
  { ticker: "DRREDDY.NS", name: "Dr. Reddy's Laboratories Ltd.", sector: "Healthcare" },
  { ticker: "CIPLA.NS", name: "Cipla Ltd.", sector: "Healthcare" },
  { ticker: "DIVISLAB.NS", name: "Divi's Laboratories Ltd.", sector: "Healthcare" },
  { ticker: "APOLLOHOSP.NS", name: "Apollo Hospitals Enterprise Ltd.", sector: "Healthcare" },
  { ticker: "MANKIND.NS", name: "Mankind Pharma Ltd.", sector: "Healthcare" },
  { ticker: "LUPIN.NS", name: "Lupin Ltd.", sector: "Healthcare" },
  { ticker: "BAJAJFINSV.NS", name: "Bajaj Finserv Ltd.", sector: "Financial Services" },
  { ticker: "INDUSINDBK.NS", name: "IndusInd Bank Ltd.", sector: "Financial Services" },
  { ticker: "BANKBARODA.NS", name: "Bank of Baroda", sector: "Financial Services" },
  { ticker: "PNB.NS", name: "Punjab National Bank", sector: "Financial Services" },
  { ticker: "CANBK.NS", name: "Canara Bank", sector: "Financial Services" },
  { ticker: "IDFCFIRSTB.NS", name: "IDFC First Bank Ltd.", sector: "Financial Services" },
  { ticker: "JIOFIN.NS", name: "Jio Financial Services Ltd.", sector: "Financial Services" },
  { ticker: "HDFCLIFE.NS", name: "HDFC Life Insurance Co. Ltd.", sector: "Financial Services" },
  { ticker: "SBILIFE.NS", name: "SBI Life Insurance Co. Ltd.", sector: "Financial Services" },
  { ticker: "ICICIPRULI.NS", name: "ICICI Prudential Life Insurance", sector: "Financial Services" },
  { ticker: "REC.NS", name: "REC Ltd.", sector: "Financial Services" },
  { ticker: "PFC.NS", name: "Power Finance Corp Ltd.", sector: "Financial Services" },
  { ticker: "SHRIRAMFIN.NS", name: "Shriram Finance Ltd.", sector: "Financial Services" },
  { ticker: "CHOLAFIN.NS", name: "Cholamandalam Investment", sector: "Financial Services" },
  { ticker: "WIPRO.NS", name: "Wipro Ltd.", sector: "Technology" },
  { ticker: "TECHM.NS", name: "Tech Mahindra Ltd.", sector: "Technology" },
  { ticker: "LTIM.NS", name: "LTIMindtree Ltd.", sector: "Technology" },
  { ticker: "MPHASIS.NS", name: "Mphasis Ltd.", sector: "Technology" },
  { ticker: "PERSISTENT.NS", name: "Persistent Systems Ltd.", sector: "Technology" },
  { ticker: "COFORGE.NS", name: "Coforge Ltd.", sector: "Technology" },
  { ticker: "TATAELXSI.NS", name: "Tata Elxsi Ltd.", sector: "Technology" },
  { ticker: "TRENT.NS", name: "Trent Ltd. (Tata)", sector: "Consumer Cyclical" },
  { ticker: "ZOMATO.NS", name: "Zomato Ltd.", sector: "Consumer Cyclical" },
  { ticker: "PAYTM.NS", name: "One97 Communications (Paytm)", sector: "Financial Services" },
  { ticker: "POLICYBZR.NS", name: "PB Fintech (PolicyBazaar)", sector: "Financial Services" },
  { ticker: "NYKAA.NS", name: "FSN E-Commerce (Nykaa)", sector: "Consumer Cyclical" },
  { ticker: "DELHIVERY.NS", name: "Delhivery Ltd.", sector: "Industrials" },
  { ticker: "DMART.NS", name: "Avenue Supermarts (DMart)", sector: "Consumer Defensive" },
  { ticker: "HAL.NS", name: "Hindustan Aeronautics Ltd.", sector: "Industrials" },
  { ticker: "BEL.NS", name: "Bharat Electronics Ltd.", sector: "Industrials" },
  { ticker: "MAZDOCK.NS", name: "Mazagon Dock Shipbuilders", sector: "Industrials" },
  { ticker: "COCHINSHIP.NS", name: "Cochin Shipyard Ltd.", sector: "Industrials" },
  { ticker: "IRCTC.NS", name: "IRCTC Ltd.", sector: "Consumer Services" },
  { ticker: "IRFC.NS", name: "Indian Railway Finance Corp", sector: "Financial Services" },
  { ticker: "RVNL.NS", name: "Rail Vikas Nigam Ltd.", sector: "Industrials" },
  { ticker: "BHEL.NS", name: "Bharat Heavy Electricals Ltd.", sector: "Industrials" },
  { ticker: "DLF.NS", name: "DLF Ltd.", sector: "Real Estate" },
  { ticker: "LODHA.NS", name: "Macrotech Developers (Lodha)", sector: "Real Estate" },
  { ticker: "GODREJPROP.NS", name: "Godrej Properties Ltd.", sector: "Real Estate" },
  { ticker: "OBEROIRLTY.NS", name: "Oberoi Realty Ltd.", sector: "Real Estate" },
  { ticker: "IOC.NS", name: "Indian Oil Corp Ltd.", sector: "Energy" },
  { ticker: "BPCL.NS", name: "Bharat Petroleum Corp Ltd.", sector: "Energy" },
  { ticker: "HPCL.NS", name: "Hindustan Petroleum Corp Ltd.", sector: "Energy" },
  { ticker: "GAIL.NS", name: "GAIL (India) Ltd.", sector: "Utilities" },
  { ticker: "ADANIGREEN.NS", name: "Adani Green Energy Ltd.", sector: "Utilities" },
  { ticker: "ADANIPOWER.NS", name: "Adani Power Ltd.", sector: "Utilities" },
  { ticker: "TATAPOWER.NS", name: "Tata Power Co. Ltd.", sector: "Utilities" },
  { ticker: "SUZLON.NS", name: "Suzlon Energy Ltd.", sector: "Utilities" },
  { ticker: "PIDILITIND.NS", name: "Pidilite Industries Ltd.", sector: "Basic Materials" },
  { ticker: "SIEMENS.NS", name: "Siemens Ltd.", sector: "Industrials" },
  { ticker: "ABB.NS", name: "ABB India Ltd.", sector: "Industrials" },
  { ticker: "HAVELLS.NS", name: "Havells India Ltd.", sector: "Industrials" },
  { ticker: "POLYCAB.NS", name: "Polycab India Ltd.", sector: "Industrials" },
  { ticker: "KEI.NS", name: "KEI Industries Ltd.", sector: "Industrials" },
  { ticker: "VARUN.NS", name: "Varun Beverages Ltd. (VBL)", sector: "Consumer Defensive" },
  { ticker: "VBL.NS", name: "Varun Beverages Ltd.", sector: "Consumer Defensive" },
  { ticker: "VBL.NS", name: "Varun Beverages Ltd.", sector: "Consumer Defensive" },
  { ticker: "TATACOMM.NS", name: "Tata Communications Ltd.", sector: "Communication Services" },
  { ticker: "VOLTAS.NS", name: "Voltas Ltd.", sector: "Industrials" },
  { ticker: "DIXON.NS", name: "Dixon Technologies Ltd.", sector: "Industrials" },
];


export default function DashboardPage({ initialTicker }) {
  const { getToken } = useAuth()
  const { track } = useAnalytics()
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
  const [exitedTrades, setExitedTrades] = useState([])
  // Exit trade states
  const [exitingTicker, setExitingTicker] = useState(null)
  const [exitResult, setExitResult] = useState(null)
  const [showExitModal, setShowExitModal] = useState(false)
  const [watchedTickers, setWatchedTickers] = useState([])
  const [toastMsg, setToastMsg] = useState("")
  const [showToastFlag, setShowToastFlag] = useState(false)

  // Suggestions states
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [showAllStocksModal, setShowAllStocksModal] = useState(false)
  const suggestionsRef = useRef(null)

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
  const [portfolioLoadedInSession, setPortfolioLoadedInSession] = useState(false)
  const [stockError, setStockError] = useState(null)

  // Close suggestions on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])


  // Real (pre-interceptor) fetch — bypasses mock interceptor & analytics wrapper
  const realFetch = window.__ss_original_fetch || window.fetch

  // Intercept trade requests to log trade executed events (analytics only)
  useEffect(() => {
    const prevFetch = window.fetch
    window.fetch = async function(...args) {
      const url = args[0]
      const options = args[1]
      const response = await prevFetch.apply(this, args)
      if (typeof url === 'string' && url.includes('/api/trade') && options && options.method === 'POST') {
        try {
          if (response.ok) {
            const body = JSON.parse(options.body)
            const { trade_type, ticker, quantity } = body
            track('trade_executed', { type: trade_type, ticker, quantity })
          }
        } catch (e) {
          console.error('Failed to parse intercepted trade body:', e)
        }
      }
      return response
    }
    return () => { window.fetch = prevFetch }
  }, [track])

  // Fetch watchlist data
  const fetchWatchlist = async () => {
    const cached = getCachedData('watchlist', 60)
    if (cached) {
      setWatchedTickers(cached)
    }
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return
      const res = await fetchWithTimeout(`${API_BASE_URL}/api/watchlist`, {
        headers: { Authorization: "Bearer " + token }
      })
      if (res.ok) {
        const data = await res.json()
        const tickers = data.map(item => item.ticker)
        setWatchedTickers(tickers)
        setCachedData('watchlist', tickers)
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

      if (!isWatched) {
        const res = await fetchWithTimeout(`${API_BASE_URL}/api/watchlist`, {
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
        if (res.ok) {
          const updatedTickers = [...watchedTickers, currentTicker]
          setWatchedTickers(updatedTickers)
          setCachedData('watchlist', updatedTickers)
          showToast("Added to watchlist ★")
        } else {
          showToast("Failed to add. Check console.")
        }
      } else {
        const res = await fetchWithTimeout(
          `${API_BASE_URL}/api/watchlist/${currentTicker}`,
          {
            method: "DELETE",
            headers: { "Authorization": "Bearer " + token }
          }
        )
        if (res.ok) {
          const updatedTickers = watchedTickers.filter(t => t !== currentTicker)
          setWatchedTickers(updatedTickers)
          setCachedData('watchlist', updatedTickers)
          showToast("Removed from watchlist")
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
    const cached = getCachedData('portfolio', 30)
    if (cached) {
      setPortfolio(cached)
      setLoadingPortfolio(false)
    }
    try {
      const token = await getToken()
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/portfolio`, {
        headers: { 'Authorization': `Bearer ${token}` }
      }, 15000, realFetch)
      if (!response.ok) throw new Error('Failed to fetch portfolio')
      const data = await response.json()
      setPortfolio(data)
      setPortfolioLoadedInSession(true)
      setCachedData('portfolio', data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingPortfolio(false)
    }
  }

  // Fetch trade history
  const fetchTradeHistory = async () => {
    const cached = getCachedData('trades', 30)
    if (cached) {
      setTradeHistory(cached)
    }
    try {
      const token = await getToken()
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/trades`, {
        headers: { 'Authorization': `Bearer ${token}` }
      }, 15000, realFetch)
      if (!response.ok) throw new Error('Failed to fetch trades')
      const data = await response.json()
      setTradeHistory(data)
      setCachedData('trades', data)
    } catch (err) {
      console.error(err)
    }
  }

  const fetchExitedTrades = async () => {
    const cached = getCachedData('exited_trades', 30)
    if (cached) {
      setExitedTrades(cached)
    }
    try {
      const token = await getToken()
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/trades/exited`, {
        headers: { 'Authorization': `Bearer ${token}` }
      }, 15000, realFetch)
      if (!response.ok) throw new Error('Failed to fetch exited trades')
      const data = await response.json()
      setExitedTrades(data)
      setCachedData('exited_trades', data)
    } catch (err) {
      console.error(err)
    }
  }

  // Fetch stock and AI data
  const fetchStockData = async (tickerToFetch, periodOverride, silent = false) => {
    const cleanTicker = (tickerToFetch || 'RELIANCE.NS').toUpperCase()
    const activePeriodParam = periodOverride || chartPeriod
    const periodMap = {
      'Current Day': 'current_day',
      '1D': '1d',
      '1W': '1wk',
      '1M': '1mo',
      '3M': '3mo',
      '6M': '6mo',
      '1Y': '1y',
      '5Y': '5y',
      'MAX': 'max'
    }
    const resolvedPeriod = periodMap[activePeriodParam] || '3mo'
    const cacheKey = `stock_${cleanTicker}_${resolvedPeriod}`
    
    const cachedEntry = getCachedData(cacheKey, 60, true)
    if (cachedEntry && cachedEntry.data) {
      setStockData(cachedEntry.data)
      setCurrentTicker(cachedEntry.data.ticker)
      if (!silent) setLoadingStock(false)
    } else if (!silent) {
      setLoadingStock(true)
    }
    setStockError(null)
    setShowAlertPanel(false)

    // Load cached signal/explain or only reset if no cache exists for this cleanTicker
    const cachedSignal = getCachedData(`signal_${cleanTicker}`, 900)
    if (cachedSignal) {
      setAiSignal(cachedSignal)
    } else if (cleanTicker !== currentTicker) {
      setAiSignal(null)
    }

    const cachedExplain = getCachedData(`explain_${cleanTicker}`, 900)
    if (cachedExplain) {
      setExplainData(cachedExplain)
    } else if (cleanTicker !== currentTicker) {
      setExplainData(null)
    }

    // Fire AI signal and explanation in PARALLEL with stock request immediately
    fetchAiSignal(cleanTicker)
    fetchExplainData(cleanTicker)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/stock/${cleanTicker}?period=${resolvedPeriod}`, { headers })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Ticker not found')
      }

      setStockData(data)
      setCurrentTicker(data.ticker)
      setCachedData(cacheKey, data)
      setStockError(null)
      
      // Track successful stock search safely
      try {
        track('stock_searched', { ticker: data.ticker })
      } catch (trackErr) {
        // Analytics failure should never break data flow
      }
    } catch (err) {
      const staleFallback = getCachedData(cacheKey, 604800, true) // up to 7 days stale fallback
      if (staleFallback && staleFallback.data) {
        setStockData({
          ...staleFallback.data,
          is_stale: true,
          stale_reason: "Live market update failed; showing last recorded data."
        })
        setCurrentTicker(staleFallback.data.ticker)
        setStockError(null)
      } else {
        setStockError(err.message || 'Market data temporarily unavailable')
      }
    } finally {
      if (!silent) setLoadingStock(false)
    }
  }

  // Fetch AI Signal with retry and optional cache bypass
  const fetchAiSignal = async (tickerToFetch, bypassCache = false) => {
    const cleanTicker = (tickerToFetch || 'RELIANCE.NS').toUpperCase()
    const cacheKey = `signal_${cleanTicker}`
    
    if (!bypassCache) {
      const cached = getCachedData(cacheKey, 900)
      if (cached) {
        setAiSignal(cached)
        setLoadingSignal(false)
        return
      }
    }
    setLoadingSignal(true)

    try {
      const token = await getToken()
      if (!token) {
        const cached = getCachedData(cacheKey, 900)
        if (!cached || bypassCache) {
          setAiSignal({
            signal: 'HOLD',
            confidence: 50.0,
            error: 'Log in to view live AI signal analysis',
            success: false
          })
        }
        return
      }

      const response = await fetchWithRetry(`${API_BASE_URL}/api/stock/${cleanTicker}/signal`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }, { retries: 2, timeoutMs: 45000 })

      const data = await response.json()
      setAiSignal(data)
      if (data && data.success !== false) {
        setCachedData(cacheKey, data)
      }
    } catch (err) {
      const cached = getCachedData(cacheKey, 900)
      if (!cached || bypassCache) {
        setAiSignal({
          signal: 'HOLD',
          confidence: 50.0,
          error: err.message || 'Failed to generate prediction',
          success: false
        })
      }
    } finally {
      setLoadingSignal(false)
    }
  }

  // Fetch AI Signal explanation
  const fetchExplainData = async (tickerToFetch) => {
    const cleanTicker = (tickerToFetch || 'RELIANCE.NS').toUpperCase()
    const cacheKey = `explain_${cleanTicker}`
    const cached = getCachedData(cacheKey, 900)
    if (cached) {
      setExplainData(cached)
      setLoadingExplain(false)
    } else {
      setLoadingExplain(true)
    }
    try {
      const token = await getToken()
      if (!token) {
        if (!cached) {
          setExplainData(null)
        }
        return
      }
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/signal/explain/${tickerToFetch}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (response.ok) {
        const data = await response.json()
        setExplainData(data)
        setCachedData(cacheKey, data)
      } else {
        if (!cached) {
          setExplainData(null)
        }
      }
    } catch (err) {
      console.error("Failed to fetch explanation:", err)
      if (!cached) {
        setExplainData(null)
      }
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
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/alerts`, {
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchWatchlist()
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

  const location = useLocation()

  // On mount or initialTicker/location.state change, load stock and portfolio data
  useEffect(() => {
    let targetTicker = 'RELIANCE.NS'
    try {
      if (location && location.state && location.state.ticker) {
        targetTicker = location.state.ticker
      } else if (initialTicker) {
        targetTicker = initialTicker
      }
    } catch (e) {
      if (initialTicker) targetTicker = initialTicker
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSearchQuery(targetTicker.replace('.NS', '').replace('.BO', ''))
    fetchStockData(targetTicker)
    fetchPortfolio()
    fetchTradeHistory()
    fetchExitedTrades()
    fetchWatchlist()
  }, [initialTicker, location])

  // Auto-refresh: 30s when market is open, 5m (300s) when closed, only when tab is visible
  useEffect(() => {
    const intervalMs = stockData?.market_status === 'open' ? 30000 : 300000
    const doRefresh = () => {
      if (document.visibilityState === 'visible' && currentTicker) {
        fetchStockData(currentTicker, chartPeriod, true)
        fetchPortfolio()
      }
    }

    const timerId = setInterval(doRefresh, intervalMs)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        doRefresh()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      clearInterval(timerId)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [currentTicker, chartPeriod, stockData?.market_status])

  const formatIST = (isoString) => {
    if (!isoString) return ''
    try {
      const d = new Date(isoString)
      return d.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      }) + ' IST'
    } catch (e) {
      return ''
    }
  }

  const handleTradeSuccess = () => {
    fetchPortfolio()
    fetchTradeHistory()
    fetchExitedTrades()
    setShowJournalToast(true)
  }

  const handleDashboardExit = async (ticker) => {
    const confirmClose = window.confirm(`Are you sure you want to close your entire position in ${ticker}?`)
    if (!confirmClose) return

    setExitingTicker(ticker)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) throw new Error("No session token found. Please log in.")

      const res = await fetchWithTimeout(`${API_BASE_URL}/api/trade/exit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ticker })
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.detail || "Failed to exit trade")
      }

      setExitResult(data)
      setShowExitModal(true)
      
      // Refresh portfolio data, trade history, and exited trades history
      await fetchPortfolio()
      await fetchTradeHistory()
      await fetchExitedTrades()
    } catch (err) {
      alert(`Error exiting trade: ${err.message}`)
    } finally {
      setExitingTicker(null)
    }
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
        <form onSubmit={handleSearch} className="flex gap-2 w-full md:max-w-xl relative" ref={suggestionsRef}>
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Search stock ticker (e.g. RELIANCE, TCS, INFY)"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setShowSuggestions(true)
              }}
              onFocus={() => setShowSuggestions(true)}
              className="w-full bg-[#111827] border border-[#1e2d45] rounded-xl pl-12 pr-4 h-14 text-lg px-5 text-[#f1f5f9] placeholder-[#475569] focus:outline-none focus:border-[#00d4a8] focus:ring-1 focus:ring-[#00d4a8] transition-all font-semibold"
            />
            <Search className="absolute left-4 top-4.5 text-[#475569]" size={20} />

            {/* Autocomplete Suggestions Dropdown */}
            {showSuggestions && (
              <div className="absolute left-0 right-0 mt-2 bg-[#111827] border border-[#1e2d45] rounded-xl shadow-2xl z-50 max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-800">
                {(() => {
                  const q = searchQuery.toLowerCase().trim()
                  const cleanQuery = q.replace(/[^a-z0-9]/g, '')

                  const filteredStocks = SUPPORTED_STOCKS.filter(stock => {
                    if (!q) return true // Show popular list on blank focus

                    const ticker = stock.ticker.toLowerCase()
                    const name = stock.name.toLowerCase()
                    const sector = stock.sector.toLowerCase()

                    const cleanTicker = ticker.replace(/[^a-z0-9]/g, '')
                    const cleanName = name.replace(/[^a-z0-9]/g, '')

                    return (
                      ticker.includes(q) ||
                      name.includes(q) ||
                      sector.includes(q) ||
                      (cleanQuery.length > 0 && (cleanTicker.includes(cleanQuery) || cleanName.includes(cleanQuery)))
                    )
                  })

                  return (
                    <>
                      {filteredStocks.map(stock => (
                        <button
                          key={stock.ticker}
                          type="button"
                          onClick={() => {
                            selectTicker(stock.ticker)
                            setShowSuggestions(false)
                          }}
                          className="w-full text-left px-5 py-3 hover:bg-[#1e2d45] flex items-center justify-between border-b border-[#1e2d45]/50 last:border-b-0 cursor-pointer transition-colors"
                        >
                          <div className="flex flex-col">
                            <span className="text-white font-bold">{stock.ticker.replace('.NS', '').replace('.BO', '')}</span>
                            <span className="text-xs text-[#94a3b8]">{stock.name}</span>
                          </div>
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#00d4a8]/10 text-[#00d4a8]">
                            {stock.sector}
                          </span>
                        </button>
                      ))}

                      {/* Direct Search option for any custom stock ticker entered */}
                      {q && (
                        <button
                          type="button"
                          onClick={() => {
                            fetchStockData(searchQuery.trim())
                            setShowSuggestions(false)
                          }}
                          className="w-full text-left px-5 py-3 bg-[#1a2234] hover:bg-[#1e2d45] flex items-center justify-between border-t border-[#00d4a8]/30 cursor-pointer transition-colors sticky bottom-0 z-10"
                        >
                          <div className="flex items-center gap-2">
                            <Search size={14} className="text-[#00d4a8]" />
                            <span className="text-xs font-bold text-[#00d4a8]">
                              Fetch Live Ticker "{searchQuery.trim().toUpperCase()}"
                            </span>
                          </div>
                          <span className="text-[10px] bg-[#00d4a8]/10 text-[#00d4a8] px-2 py-0.5 rounded font-mono font-bold">
                            NSE / BSE / GLOBAL
                          </span>
                        </button>
                      )}
                    </>
                  )
                })()}
              </div>
            )}
          </div>
          <button
            type="submit"
            className="px-8 py-3 text-base font-semibold h-14 bg-[#00d4a8] text-[#0a0f1e] rounded-xl hover:bg-[#00c896] transition-all cursor-pointer font-heading"
          >
            Search
          </button>
        </form>
 
        {/* Shortcuts */}
        <div className="flex flex-col mt-4 gap-3">
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-[#94a3b8] uppercase tracking-wide font-semibold">
              Popular Stocks
            </p>
            <button
              onClick={() => setShowAllStocksModal(true)}
              className="text-xs text-[#00d4a8] hover:text-[#00c896] font-bold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <List size={14} /> View All Stocks
            </button>
          </div>
          <div className="flex flex-wrap gap-3">
            {['RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HDFCBANK.NS', 'TATAMOTORS.NS', 'BHARTIARTL.NS', 'ICICIBANK.NS', 'SBIN.NS'].map((shortcut) => (
              <button
                key={shortcut}
                onClick={() => selectTicker(shortcut)}
                className="px-4 py-2 text-sm rounded-full font-medium bg-[#111827] border border-[#1e2d45] hover:border-[#00d4a8]/30 text-[#94a3b8] hover:text-[#00d4a8] font-semibold transition-all cursor-pointer"
              >
                {shortcut.replace('.NS', '')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* View All Stocks Modal */}
      {showAllStocksModal && (
        <div className="fixed inset-0 bg-[#060814]/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-[#1e2d45] flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <List className="text-[#00d4a8]" size={22} />
                  Supported Market Assets
                </h3>
                <p className="text-xs text-[#94a3b8] mt-1">
                  Select any stock ticker below to view its real-time quote, chart, AI predictions, and execute paper trades.
                </p>
              </div>
              <button
                onClick={() => setShowAllStocksModal(false)}
                className="p-2 hover:bg-[#1e2d45] rounded-lg text-[#94a3b8] hover:text-white transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 scrollbar-thin scrollbar-thumb-slate-800 bg-[#0a0f1e]/40">
              {SUPPORTED_STOCKS.map(stock => (
                <button
                  key={stock.ticker}
                  onClick={() => {
                    selectTicker(stock.ticker)
                    setShowAllStocksModal(false)
                  }}
                  className="p-3 text-left bg-[#111827] border border-[#1e2d45] hover:border-[#00d4a8]/40 hover:bg-[#1e2d45]/20 rounded-xl transition-all flex flex-col justify-between h-24 cursor-pointer group"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-white font-bold group-hover:text-[#00d4a8] transition-colors">
                      {stock.ticker.replace('.NS', '')}
                    </span>
                    <span className="text-[10px] uppercase font-bold tracking-wide px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                      {stock.sector}
                    </span>
                  </div>
                  <span className="text-xs text-[#94a3b8] line-clamp-1 mt-auto font-medium">
                    {stock.name}
                  </span>
                </button>
              ))}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-[#1e2d45] bg-[#0c1224] flex justify-end">
              <button
                onClick={() => setShowAllStocksModal(false)}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

 
      {/* Main Stock Analysis Section */}
      {loadingStock ? (
        <div className="h-[400px] flex flex-col items-center justify-center gap-3 bg-[#111827] border border-[#1e2d45] rounded-2xl">
          <Loader2 className="animate-spin text-[#00d4a8]" size={32} />
          <span className="text-sm text-[#94a3b8] font-medium">Fetching market quotes and trading data...</span>
        </div>
      ) : stockError ? (
        <div className="p-8 text-center bg-[#111827] border border-[#ff4757]/20 text-[#ff4757] text-sm font-semibold">
          ⚠️ {stockError}
        </div>
      ) : stockData ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full min-w-0">
 
          {/* Chart & Stock Info (Span 2) */}
          <div className="lg:col-span-2 space-y-4 min-w-0 w-full">
            
            {/* Card 1: Stock Details & Chart */}
            <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-4 sm:p-5 flex flex-col justify-between h-full hover:border-[#00d4a8]/30 transition-all duration-300 w-full min-w-0 overflow-hidden">
              {/* Header Details */}
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-lg sm:text-xl font-bold text-[#f1f5f9] leading-tight break-words max-w-[200px] min-[375px]:max-w-[240px] sm:max-w-xs">{stockData.name}</h1>
                    <span className="px-2 py-0.5 text-xs font-medium bg-[#1a2234] text-[#94a3b8] rounded-md inline-flex items-center shrink-0">
                      {stockData.ticker}
                    </span>
                    {stockData.market_status && (
                      <span className={`px-2 py-0.5 text-[11px] font-semibold rounded-md uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 ${
                        stockData.market_status === 'open'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${stockData.market_status === 'open' ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
                        {stockData.market_status === 'open' ? 'Market Open' : stockData.market_status === 'weekend' ? 'Weekend' : 'Market Closed'}
                      </span>
                    )}
                    {stockData.as_of && (
                      <span className="text-[11px] text-[#64748b] font-mono shrink-0">
                        {formatIST(stockData.as_of)}
                      </span>
                    )}
                  </div>
 
                  <div className="flex items-center gap-2 mt-2">
                    {/* Watchlist Toggle Button */}
                    <button
                       onClick={handleWatchToggle}
                       className={`cursor-pointer transition-colors flex items-center gap-1.5 ${
                         isWatched
                           ? "px-3 py-1.5 text-xs font-medium rounded-lg border border-[#00d4a8] text-[#00d4a8] bg-[#00d4a8]/10"
                           : "px-3 py-1.5 text-xs font-medium rounded-lg border border-[#1e2d45] text-[#94a3b8] bg-transparent hover:border-[#00d4a8] hover:text-[#00d4a8]"
                       }`}
                    >
                      {isWatched ? "★ WATCHING" : "☆ WATCH"}
                    </button>
 
                    {/* Price Alert Toggle Button */}
                    <button
                      onClick={() => setShowAlertPanel(!showAlertPanel)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#1e2d45] text-[#94a3b8] bg-transparent hover:border-[#00d4a8] hover:text-[#00d4a8] transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      🔔 Alert
                    </button>
                  </div>
 
                  <p className="text-xs text-[#94a3b8] mt-0.5">
                    {stockData.sector} • {stockData.industry}
                  </p>
                </div>
 
                {/* Price Details */}
                <div className="flex items-end gap-3">
                  <div className="text-right">
                    <div className="text-3xl font-bold text-[#f1f5f9] price">
                      ₹{stockData.price.toFixed(2)}
                    </div>
                    <div className={`text-sm font-medium mt-0.5 flex items-center gap-1 ${stockData.change >= 0 ? 'text-[#00d4a8]' : 'text-[#ff4757]'}`}>
                      <span>{stockData.change >= 0 ? '▲' : '▼'}</span>
                      <span className="price">{Math.abs(stockData.change).toFixed(2)} ({stockData.changePercent.toFixed(2)}%)</span>
                    </div>
                  </div>
 
                  {/* AI Signal Badge */}
                  <div className="border-l border-[#1e2d45] pl-3">
                    <div className="text-xs text-[#94a3b8] uppercase tracking-wide mb-1">
                      AI Predictor
                    </div>
                    {loadingSignal ? (
                      <div className="flex items-center gap-1 text-xs text-[#94a3b8] font-medium py-1">
                        <Loader2 size={12} className="animate-spin text-[#00d4a8]" /> Training...
                      </div>
                    ) : (aiSignal && aiSignal.success !== false && !aiSignal.error) ? (
                      <div className="flex flex-col items-start gap-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className={`flex items-center gap-2 cursor-default ${
                            aiSignal.signal === 'BUY'
                              ? 'px-4 py-1.5 text-sm font-bold rounded-full bg-[#00d4a8]/20 border border-[#00d4a8] text-[#00d4a8]'
                              : aiSignal.signal === 'SELL'
                              ? 'px-4 py-1.5 text-sm font-bold rounded-full bg-[#ff4757]/20 border border-[#ff4757] text-[#ff4757]'
                              : 'px-4 py-1.5 text-sm font-bold rounded-full bg-amber-500/20 border border-amber-500 text-amber-400'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${getSignalIndicatorColor(aiSignal.signal)}`} />
                            <span>
                              {aiSignal.signal}{" "}
                              <span className="text-xs font-normal opacity-80 font-mono" title="Calibrated model probability">
                                ({aiSignal.model_probability ?? aiSignal.confidence}%)
                              </span>
                            </span>
                          </div>
                          {aiSignal.low_confidence && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-[#ffa502]/15 text-[#ffa502] border border-[#ffa502]/30 font-semibold">
                              Low confidence
                            </span>
                          )}
                        </div>
                        {aiSignal.validation_accuracy !== undefined && aiSignal.validation_accuracy !== null && (
                          <div className="text-[10px] text-[#94a3b8] font-mono leading-tight">
                            Val Acc: {aiSignal.validation_accuracy}%
                            {aiSignal.majority_baseline !== undefined && aiSignal.majority_baseline !== null && (
                              <> · Baseline: {aiSignal.majority_baseline}%</>
                            )}
                            {aiSignal.validation_samples ? <> (n={aiSignal.validation_samples})</> : null}
                          </div>
                        )}
                        <AIDisclaimer compact className="mt-1" />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 py-1" title={aiSignal?.error || "AI prediction model temporarily unavailable"}>
                        <span className="text-xs text-[#94a3b8] font-medium flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#64748b]" /> Unavailable
                        </span>
                        <button
                          type="button"
                          onClick={() => fetchAiSignal(currentTicker, true)}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-[#1e2d45] hover:bg-[#2a3c5a] text-[#00d4a8] transition-colors cursor-pointer"
                        >
                          Retry
                        </button>
                      </div>
                    )}
                  </div>
                                </div>
              </div>

              {/* Stale / Delayed Data Banner */}
              {stockData.is_stale && (
                <div className="mb-4 px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center justify-between">
                  <span>
                    ⚠️ Delayed/Cached Market Data {stockData.as_of ? `(last session: ${formatIST(stockData.as_of)})` : ''}. {stockData.stale_reason || 'Prices will update when live exchange trading resumes.'}
                  </span>
                </div>
              )}
              {showAlertPanel && (
                <div className="mb-4 bg-[#111827] border border-[#1e2d45] rounded-xl p-4 flex flex-col gap-3 max-w-sm animate-fade-in">
                  <span className="text-xs font-bold text-[#94a3b8]">
                    Set Price Alert for {currentTicker}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#94a3b8]">Target:</span>
                    <input
                      type="number"
                      step="any"
                      value={alertTargetPrice}
                      onChange={(e) => setAlertTargetPrice(e.target.value)}
                      placeholder="Enter target price in ₹"
                      className="flex-1 bg-[#1a2234] border border-[#1e2d45] rounded-lg px-2 py-1 text-xs text-[#f1f5f9] focus:outline-none focus:border-[#00d4a8]"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAlertCondition("above")}
                      className={`flex-1 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${alertCondition === "above"
                          ? "bg-[#00d4a8]/10 border-[#00d4a8] text-[#00d4a8]"
                          : "border-[#1e2d45] text-[#94a3b8] hover:text-[#f1f5f9]"
                        }`}
                    >
                      Above
                    </button>
                    <button
                      type="button"
                      onClick={() => setAlertCondition("below")}
                      className={`flex-1 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${alertCondition === "below"
                          ? "bg-[#00d4a8]/10 border-[#00d4a8] text-[#00d4a8]"
                          : "border-[#1e2d45] text-[#94a3b8] hover:text-[#f1f5f9]"
                        }`}
                    >
                      Below
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleSetAlert}
                      className="flex-1 py-1.5 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold rounded-lg text-xs cursor-pointer"
                    >
                      Set Alert
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAlertPanel(false)}
                      className="flex-1 py-1.5 bg-[#1a2234] hover:bg-[#1e2d45] text-[#f1f5f9] font-bold rounded-lg text-xs cursor-pointer border border-[#1e2d45]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
 
              {/* Stock Analysis Explainer Panel */}
              {aiSignal && (
                <div className="mb-4 bg-[#111827] border border-[#1e2d45] rounded-xl p-4">
                  <div 
                    onClick={() => setIsExplainExpanded(!isExplainExpanded)} 
                    className="flex items-center justify-between p-3 cursor-pointer hover:bg-[#1a2234] rounded-xl transition-colors"
                  >
                    <div className="text-sm font-medium text-[#94a3b8] flex items-center gap-2">
                      <HelpCircle size={14} className="text-[#00d4a8]" />
                      <span>Why this signal?</span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsExplainExpanded(!isExplainExpanded);
                      }}
                      className="text-xs text-[#00d4a8] hover:text-[#00c896] flex items-center gap-1 transition-colors cursor-pointer font-bold"
                    >
                      {isExplainExpanded ? "▲ Hide Details" : "▼ Explain Why"}
                    </button>
                  </div>
 
                  {isExplainExpanded && (
                    <div className="mt-3 border-t border-[#1e2d45] pt-3 animate-fade-in">
                      {loadingExplain ? (
                        <div className="space-y-2 animate-pulse py-1">
                          <div className="h-3.5 bg-[#1a2234] rounded w-5/6"></div>
                          <div className="h-3.5 bg-[#1a2234] rounded w-4/5"></div>
                          <div className="h-3.5 bg-[#1a2234] rounded w-2/3"></div>
                        </div>
                      ) : (
                        <>
                          <p className="text-xs text-[#f1f5f9] italic mb-3 leading-relaxed">
                            "{explainData?.summary}"
                          </p>
                          <div className="space-y-1">
                            {explainData?.indicators?.map((ind, idx) => {
                              let dotColor = "bg-amber-500 rounded-full w-2 h-2 mt-1.5 flex-shrink-0"
                              if (ind.sentiment === "bullish") {
                                dotColor = "bg-[#00d4a8] rounded-full w-2 h-2 mt-1.5 flex-shrink-0"
                              } else if (ind.sentiment === "bearish") {
                                dotColor = "bg-[#ff4757] rounded-full w-2 h-2 mt-1.5 flex-shrink-0"
                              }
                              return (
                                <div key={idx} className="flex items-start gap-3 py-3 border-b border-[#1e2d45] last:border-b-0">
                                  <span className={dotColor}></span>
                                  <div>
                                    <span className="text-sm font-semibold text-[#f1f5f9]">{ind.name}</span>
                                    <span className="text-[#94a3b8] text-xs ml-2 font-mono">{ind.value} — {ind.label}</span>
                                    <p className="text-sm text-[#94a3b8] mt-1 leading-normal">{ind.interpretation}</p>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                          <AIDisclaimer compact className="mt-3" />
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
 
              {/* Chart Period Selector */}
              <div className="flex gap-2 mb-3 flex-wrap">
                {['Current Day', '1D', '1W', '1M', '3M', '6M'].map(period => (
                  <button
                    key={period}
                    onClick={() => {
                      setChartPeriod(period)
                      fetchStockData(currentTicker, period)
                    }}
                    className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      chartPeriod === period
                        ? 'bg-[#00d4a8] text-[#0a0f1e] font-bold'
                        : 'bg-[#1a2234] border border-[#1e2d45] text-[#94a3b8] hover:text-[#f1f5f9]'
                    }`}
                  >
                    {period}
                  </button>
                ))}
              </div>
 
              {/* Interactive Chart */}
              <div className="min-h-96 p-4 sm:p-6 rounded-2xl bg-[#111827] border border-[#1e2d45] shadow-xl w-full min-w-0 overflow-hidden">
                <StockChart chartData={stockData.chartData} isUp={stockData.change >= 0} />
              </div>
            </div>
 
          </div>
 
          {/* Trade Order Panel (Span 1) */}
          <div className="lg:col-span-1 mb-8 self-start space-y-4 min-w-0 w-full">
            <TradePanel
              stock={{ ...stockData, signal: aiSignal?.signal }}
              portfolio={portfolio}
              onTradeSuccess={handleTradeSuccess}
              portfolioLoadedInSession={portfolioLoadedInSession}
            />
            {portfolio?.holdings?.find(h => h.ticker === currentTicker) && (
              <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-5 hover:border-[#ff4757]/30 transition-all duration-300">
                <h4 className="text-sm font-bold uppercase tracking-wider text-[#94a3b8] mb-3">
                  Active Position
                </h4>
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <span className="text-xs text-[#94a3b8]">Held Quantity</span>
                    <p className="text-lg font-bold text-white font-mono">
                      {portfolio.holdings.find(h => h.ticker === currentTicker).quantity} Shares
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-[#94a3b8]">Avg Cost / LTP</span>
                    <p className="text-sm font-semibold text-white font-mono">
                      ₹{portfolio.holdings.find(h => h.ticker === currentTicker).avgBuyPrice?.toFixed(2)} / ₹{portfolio.holdings.find(h => h.ticker === currentTicker).currentPrice?.toFixed(2)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleDashboardExit(currentTicker)}
                  disabled={exitingTicker === currentTicker}
                  className={`w-full py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer
                    ${exitingTicker === currentTicker
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-[#ff4757] hover:bg-[#ff4757]/90 text-white shadow-lg shadow-[#ff4757]/15'
                    }`}
                >
                  {exitingTicker === currentTicker ? (
                    <>
                      <span className="w-4 h-4 border-2 border-slate-500 border-t-transparent rounded-full animate-spin" />
                      <span>Exiting Position...</span>
                    </>
                  ) : (
                    <>
                      <span>🚪 Exit Entire Position</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
 
        </div>
      ) : null}
 
      {/* Portfolio Performance Summary */}
      {loadingPortfolio ? (
        <div className="h-20 flex items-center justify-center">
          <Loader2 className="animate-spin text-[#00d4a8]" />
        </div>
      ) : portfolio ? (
        <div className="space-y-6">
          {(portfolio.partial || portfolio.has_stale) && (
            <div className="p-3.5 rounded-xl bg-[#ffa502]/10 border border-[#ffa502]/30 text-[#ffa502] text-xs font-semibold">
              ⚠️ {portfolio.partial
                ? 'Some holding prices are currently unavailable; portfolio valuation is partial.'
                : 'Some holding prices are marked stale (delayed outside live market bars).'}
            </div>
          )}
          <PortfolioSummary portfolio={portfolio} />
 
          {/* Holdings & Trade Logs Sections */}
          <div className="space-y-8">
            {/* Holdings Table */}
            <div>
              <HoldingsTable 
                holdings={portfolio.holdings} 
                onSelectTicker={selectTicker} 
                onExitTrade={handleDashboardExit}
                exitingTicker={exitingTicker}
              />
            </div>
 
            {/* Trade Logs Table */}
            <div>
              <TradeHistory trades={tradeHistory} />
            </div>

            {/* Exited Positions Table */}
            <div>
              <ExitedTradesTable exitedTrades={exitedTrades} />
            </div>

            {/* Shifted: News & Company Profile */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
              {/* Card 2: Latest Market Intelligence (Spans 2 columns) */}
              <div className="lg:col-span-2">
                <NewsSection ticker={stockData?.ticker || currentTicker} />
              </div>

              {/* Card 3: Company Profile (Spans 1 column) */}
              <div className="lg:col-span-1 bg-[#111827] border border-[#1e2d45] p-6 rounded-2xl shadow-xl flex flex-col justify-between hover:border-[#00d4a8]/30 transition-all duration-300">
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-wider text-[#94a3b8] mb-3 flex items-center gap-1.5">
                    <Sparkles size={14} className="text-[#00d4a8]" /> Company Profile
                  </h4>
                  <p className="text-sm text-[#94a3b8] leading-relaxed max-h-[220px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-800">
                    {stockData?.summary || "No company summary available."}
                  </p>
                </div>
              </div>
            </div>
 
          </div>
        </div>
      ) : null}

      {/* Exit Result Modal */}
      {showExitModal && exitResult && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-8 max-w-sm w-full text-center text-white">
            <div className="text-5xl mb-4">
              {exitResult.profit_loss >= 0 ? '🟢' : '🔴'}
            </div>
            
            <h2 className="text-xl font-bold text-[#f1f5f9] mb-1">
              Position Closed!
            </h2>
            <p className="text-[#94a3b8] text-sm mb-6">
              {exitResult.ticker} — {exitResult.quantity} shares exited
            </p>
            
            <div className="space-y-3 mb-6">
              <div className="flex justify-between items-center py-2 border-b border-[#1e2d45]">
                <span className="text-[#94a3b8] text-sm">Exit Price</span>
                <span className="text-[#f1f5f9] font-mono font-semibold">
                  ₹{exitResult.exit_price.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-[#1e2d45]">
                <span className="text-[#94a3b8] text-sm">Avg Buy Price</span>
                <span className="text-[#f1f5f9] font-mono font-semibold">
                  ₹{exitResult.avg_buy_price.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-[#1e2d45]">
                <span className="text-[#94a3b8] text-sm">Total Proceeds</span>
                <span className="text-[#f1f5f9] font-mono font-semibold">
                  ₹{exitResult.total_proceeds.toLocaleString('en-IN', {maximumFractionDigits: 2})}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-[#94a3b8] text-sm font-medium">Profit / Loss</span>
                <div className="text-right">
                  <span className={`font-mono font-bold text-lg ${exitResult.profit_loss >= 0 ? 'text-[#00c896]' : 'text-[#ff4757]'}`}>
                    {exitResult.profit_loss >= 0 ? '+' : ''}
                    ₹{Math.abs(exitResult.profit_loss).toLocaleString('en-IN', {maximumFractionDigits: 2})}
                  </span>
                  <p className={`text-xs mt-0.5 ${exitResult.profit_loss >= 0 ? 'text-[#00c896]' : 'text-[#ff4757]'}`}>
                    {exitResult.profit_loss >= 0 ? '+' : ''}
                    {exitResult.profit_loss_percent.toFixed(2)}%
                  </p>
                </div>
              </div>
            </div>
            
            <button
              onClick={() => {
                setShowExitModal(false)
                setExitResult(null)
              }}
              className="w-full py-3 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold rounded-xl transition-colors cursor-pointer"
            >
              Done ✓
            </button>
          </div>
        </div>
      )}
 
      {/* View All Stocks Modal */}
      {showAllStocksModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 max-w-3xl w-full text-white shadow-2xl flex flex-col max-h-[85vh]">
            <div className="flex justify-between items-center pb-4 border-b border-[#1e2d45]">
              <div>
                <h3 className="text-xl font-bold text-[#f1f5f9] flex items-center gap-2">
                  <List className="text-[#00d4a8]" size={20} />
                  Indian Equities & Market Directory ({SUPPORTED_STOCKS.length}+ Preset Companies)
                </h3>
                <p className="text-xs text-[#94a3b8] mt-1">
                  Click any stock to load real-time candlestick charts and technical analysis. You can also type ANY custom stock symbol directly in the main search bar above.
                </p>
              </div>
              <button
                onClick={() => setShowAllStocksModal(false)}
                className="p-2 rounded-lg bg-[#1a2234] hover:bg-[#1e2d45] text-[#94a3b8] hover:text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 my-4 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-800">
              {SUPPORTED_STOCKS.map((stock) => (
                <button
                  key={stock.ticker}
                  onClick={() => {
                    selectTicker(stock.ticker)
                    setShowAllStocksModal(false)
                  }}
                  className="p-3 bg-[#1a2234] hover:bg-[#1e2d45] border border-[#1e2d45] hover:border-[#00d4a8]/40 rounded-xl text-left transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div className="flex justify-between items-start">
                    <span className="font-mono font-bold text-sm text-[#00d4a8] group-hover:text-white transition-colors">
                      {stock.ticker.replace('.NS', '').replace('.BO', '')}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#00d4a8]/10 text-[#00d4a8] font-semibold">
                      {stock.sector}
                    </span>
                  </div>
                  <span className="text-xs text-[#94a3b8] mt-2 line-clamp-1 font-medium">
                    {stock.name}
                  </span>
                </button>
              ))}
            </div>

            <div className="pt-4 border-t border-[#1e2d45] flex justify-between items-center text-xs text-[#94a3b8]">
              <span>Need another company? Type any NSE/BSE symbol like <code className="text-[#00d4a8] bg-[#1a2234] px-1.5 py-0.5 rounded font-mono">TATASTEEL</code> or <code className="text-[#00d4a8] bg-[#1a2234] px-1.5 py-0.5 rounded font-mono">INFY</code> into search!</span>
              <button
                onClick={() => setShowAllStocksModal(false)}
                className="px-5 py-2 bg-[#00d4a8] text-[#0a0f1e] font-bold rounded-xl hover:bg-[#00c896] transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
