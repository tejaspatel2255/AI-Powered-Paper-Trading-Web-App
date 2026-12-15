import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabaseClient'
import { API_BASE_URL } from '../config'
import { fetchWithTimeout, fetchWithRetry } from '../utils/api'
import { getCachedData, setCachedData } from '../utils/cache'

const PERIOD_MAP = {
  'Current Day': 'current_day',
  '1D': '1d',
  '1W': '1wk',
  '1M': '1mo',
  '3M': '3mo',
  '6M': '6mo',
  '1Y': '1y',
  '5Y': '5y',
  MAX: 'max',
}

export function useDashboardData({
  initialTicker,
  location,
  getToken,
  track,
  showToast,
  confirmAction,
}) {
  const initTicker = (location?.state?.ticker || initialTicker || 'RELIANCE.NS')
  const [searchQuery, setSearchQuery] = useState(initTicker.replace('.NS', '').replace('.BO', ''))
  const [currentTicker, setCurrentTicker] = useState(initTicker)
  const [chartPeriod, setChartPeriod] = useState('3M')

  const [stockData, setStockData] = useState(null)
  const [aiSignal, setAiSignal] = useState(null)
  const [portfolio, setPortfolio] = useState(null)
  const [tradeHistory, setTradeHistory] = useState([])
  const [exitedTrades, setExitedTrades] = useState([])

  const [exitingTicker, setExitingTicker] = useState(null)
  const [exitResult, setExitResult] = useState(null)
  const [showExitModal, setShowExitModal] = useState(false)
  const [watchedTickers, setWatchedTickers] = useState([])

  const [explainData, setExplainData] = useState(null)
  const [loadingExplain, setLoadingExplain] = useState(false)
  const [isExplainExpanded, setIsExplainExpanded] = useState(false)

  const [showAlertPanel, setShowAlertPanel] = useState(false)
  const [alertTargetPrice, setAlertTargetPrice] = useState('')
  const [alertCondition, setAlertCondition] = useState('above')
  const [showJournalToast, setShowJournalToast] = useState(false)

  const [loadingStock, setLoadingStock] = useState(false)
  const [loadingSignal, setLoadingSignal] = useState(false)
  const [loadingPortfolio, setLoadingPortfolio] = useState(true)
  const [portfolioLoadedInSession, setPortfolioLoadedInSession] = useState(false)
  const [stockError, setStockError] = useState(null)

  const realFetch = typeof window !== 'undefined' ? window.__ss_original_fetch || window.fetch : fetch

  useEffect(() => {
    const prevFetch = window.fetch
    window.fetch = async function (...args) {
      const url = args[0]
      const options = args[1]
      const response = await prevFetch.apply(this, args)
      if (typeof url === 'string' && url.includes('/api/trade') && options && options.method === 'POST') {
        try {
          if (response.ok && options.body) {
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
    return () => {
      window.fetch = prevFetch
    }
  }, [track])

  const fetchWatchlist = useCallback(async () => {
    const cached = getCachedData('watchlist', 60)
    if (cached) setWatchedTickers(cached)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return
      const res = await fetchWithTimeout(`${API_BASE_URL}/api/watchlist`, {
        headers: { Authorization: 'Bearer ' + token },
      })
      if (res.ok) {
        const data = await res.json()
        const tickers = data.map((item) => item.ticker)
        setWatchedTickers(tickers)
        setCachedData('watchlist', tickers)
      }
    } catch (e) {
      console.error('Failed to load watchlist on dashboard:', e)
    }
  }, [])

  const fetchPortfolio = useCallback(async () => {
    const cached = getCachedData('portfolio', 30)
    if (cached) {
      setPortfolio(cached)
      setLoadingPortfolio(false)
    }
    try {
      const token = await getToken()
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/api/portfolio`,
        { headers: { Authorization: `Bearer ${token}` } },
        15000,
        realFetch,
      )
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
  }, [getToken, realFetch])

  const fetchTradeHistory = useCallback(async () => {
    const cached = getCachedData('trades', 30)
    if (cached) setTradeHistory(cached)
    try {
      const token = await getToken()
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/api/trades`,
        { headers: { Authorization: `Bearer ${token}` } },
        15000,
        realFetch,
      )
      if (!response.ok) throw new Error('Failed to fetch trades')
      const data = await response.json()
      setTradeHistory(data)
      setCachedData('trades', data)
    } catch (err) {
      console.error(err)
    }
  }, [getToken, realFetch])

  const fetchExitedTrades = useCallback(async () => {
    const cached = getCachedData('exited_trades', 30)
    if (cached) setExitedTrades(cached)
    try {
      const token = await getToken()
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/api/trades/exited`,
        { headers: { Authorization: `Bearer ${token}` } },
        15000,
        realFetch,
      )
      if (!response.ok) throw new Error('Failed to fetch exited trades')
      const data = await response.json()
      setExitedTrades(data)
      setCachedData('exited_trades', data)
    } catch (err) {
      console.error(err)
    }
  }, [getToken, realFetch])

  const fetchAiSignal = useCallback(async (tickerToFetch, bypassCache = false) => {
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
            model_probability: 50.0,
            confidence: 50.0,
            error: 'Log in to view live AI signal analysis',
            success: false,
          })
        }
        return
      }

      const response = await fetchWithRetry(
        `${API_BASE_URL}/api/stock/${cleanTicker}/signal`,
        { headers: { Authorization: `Bearer ${token}` } },
        { retries: 2, timeoutMs: 45000 },
      )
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
          model_probability: 50.0,
          confidence: 50.0,
          error: err.message || 'Failed to generate prediction',
          success: false,
        })
      }
    } finally {
      setLoadingSignal(false)
    }
  }, [getToken])

  const fetchExplainData = useCallback(async (tickerToFetch) => {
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
        if (!cached) setExplainData(null)
        return
      }
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/signal/explain/${cleanTicker}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.ok) {
        const data = await response.json()
        setExplainData(data)
        setCachedData(cacheKey, data)
      }
    } catch (err) {
      console.error('Failed to fetch explanation:', err)
    } finally {
      setLoadingExplain(false)
    }
  }, [getToken])

  const fetchStockData = useCallback(async (tickerToFetch, periodOverride, silent = false) => {
    const cleanTicker = (tickerToFetch || 'RELIANCE.NS').toUpperCase()
    const activePeriodParam = periodOverride || chartPeriod
    const resolvedPeriod = PERIOD_MAP[activePeriodParam] || '3mo'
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

    fetchAiSignal(cleanTicker)
    fetchExplainData(cleanTicker)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/stock/${cleanTicker}?period=${resolvedPeriod}`, {
        headers,
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || 'Ticker not found')

      setStockData(data)
      setCurrentTicker(data.ticker)
      setCachedData(cacheKey, data)
      setStockError(null)
      try {
        track('stock_searched', { ticker: data.ticker })
      } catch {
        // empty
      }
    } catch (err) {
      const staleFallback = getCachedData(cacheKey, 604800, true)
      if (staleFallback && staleFallback.data) {
        setStockData({
          ...staleFallback.data,
          is_stale: true,
          stale_reason: 'Live market update failed; showing last recorded data.',
        })
        setCurrentTicker(staleFallback.data.ticker)
        setStockError(null)
      } else {
        setStockError(err.message || 'Market data temporarily unavailable')
      }
    } finally {
      if (!silent) setLoadingStock(false)
    }
  }, [chartPeriod, currentTicker, fetchAiSignal, fetchExplainData, track])

  const handleWatchToggle = async () => {
    const isWatched = watchedTickers.includes(currentTicker)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) {
        showToast('Please log in again.', 'error')
        return
      }
      if (!isWatched) {
        const res = await fetchWithTimeout(`${API_BASE_URL}/api/watchlist`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + token,
          },
          body: JSON.stringify({
            ticker: currentTicker,
            company_name: stockData?.company_name || stockData?.name || currentTicker,
          }),
        })
        if (res.ok) {
          const updated = [...watchedTickers, currentTicker]
          setWatchedTickers(updated)
          setCachedData('watchlist', updated)
          showToast('Added to watchlist ★', 'success')
        } else {
          showToast('Failed to add to watchlist.', 'error')
        }
      } else {
        const res = await fetchWithTimeout(`${API_BASE_URL}/api/watchlist/${currentTicker}`, {
          method: 'DELETE',
          headers: { Authorization: 'Bearer ' + token },
        })
        if (res.ok) {
          const updated = watchedTickers.filter((t) => t !== currentTicker)
          setWatchedTickers(updated)
          setCachedData('watchlist', updated)
          showToast('Removed from watchlist', 'info')
        }
      }
    } catch {
      showToast('Unable to update watchlist right now.', 'error')
    }
  }

  const handleSetAlert = async () => {
    if (!alertTargetPrice || Number.isNaN(Number(alertTargetPrice))) {
      showToast('Please enter a valid target price', 'error')
      return
    }
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) {
        showToast('Please log in to set alerts', 'error')
        return
      }
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/alerts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify({
          ticker: currentTicker,
          company_name: stockData?.name || currentTicker,
          target_price: Number(alertTargetPrice),
          condition: alertCondition,
        }),
      })
      if (response.ok) {
        showToast(`Alert set for ${currentTicker} (${alertCondition} ₹${alertTargetPrice})`, 'success')
        setShowAlertPanel(false)
        setAlertTargetPrice('')
      } else {
        const err = await response.json().catch(() => ({}))
        showToast(err.detail || 'Failed to set alert', 'error')
      }
    } catch {
      showToast('Failed to set alert', 'error')
    }
  }

  const handleDashboardExit = async (ticker) => {
    const confirmed = await confirmAction({
      title: `Close ${ticker} Position`,
      message: `Are you sure you want to close your entire holding in ${ticker} at current market price?`,
      confirmText: 'Close Position',
      danger: true,
    })
    if (!confirmed) return

    setExitingTicker(ticker)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) throw new Error('No session token found. Please log in.')

      const res = await fetchWithTimeout(`${API_BASE_URL}/api/trade/exit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ticker }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Failed to exit trade')

      setExitResult(data)
      setShowExitModal(true)
      await fetchPortfolio()
      await fetchTradeHistory()
      await fetchExitedTrades()
    } catch (err) {
      showToast(`Error exiting trade: ${err.message}`, 'error')
    } finally {
      setExitingTicker(null)
    }
  }

  useEffect(() => {
    const targetTicker = location?.state?.ticker || initialTicker || 'RELIANCE.NS'
    queueMicrotask(() => {
      fetchStockData(targetTicker)
      fetchPortfolio()
      fetchTradeHistory()
      fetchExitedTrades()
      fetchWatchlist()
    })
  }, [initialTicker, location])

  useEffect(() => {
    const intervalMs = stockData?.market_status === 'open' ? 30000 : 300000
    const doRefresh = () => {
      if (document.visibilityState === 'visible' && currentTicker) {
        fetchStockData(currentTicker, chartPeriod, true)
        fetchPortfolio()
      }
    }
    const timerId = setInterval(doRefresh, intervalMs)
    const onVis = () => {
      if (document.visibilityState === 'visible') doRefresh()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(timerId)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [currentTicker, chartPeriod, stockData?.market_status, fetchStockData, fetchPortfolio])

  return {
    searchQuery,
    setSearchQuery,
    currentTicker,
    chartPeriod,
    setChartPeriod,
    stockData,
    aiSignal,
    portfolio,
    tradeHistory,
    exitedTrades,
    exitingTicker,
    exitResult,
    setExitResult,
    showExitModal,
    setShowExitModal,
    watchedTickers,
    explainData,
    loadingExplain,
    isExplainExpanded,
    setIsExplainExpanded,
    showAlertPanel,
    setShowAlertPanel,
    alertTargetPrice,
    setAlertTargetPrice,
    alertCondition,
    setAlertCondition,
    showJournalToast,
    setShowJournalToast,
    loadingStock,
    loadingSignal,
    loadingPortfolio,
    portfolioLoadedInSession,
    stockError,
    fetchStockData,
    fetchAiSignal,
    handleWatchToggle,
    handleSetAlert,
    handleDashboardExit,
    handleTradeSuccess: () => {
      fetchPortfolio()
      fetchTradeHistory()
      fetchExitedTrades()
      setShowJournalToast(true)
    },
  }
}
