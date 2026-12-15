import React, { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAnalytics } from '../hooks/useAnalytics'
import { useFeedback } from '../context/FeedbackContext'
import { useDashboardData } from '../hooks/useDashboardData'
import { Loader2, Sparkles } from 'lucide-react'
import PortfolioSummary from '../components/PortfolioSummary'
import StockChart from '../components/StockChart'
import TradePanel from '../components/TradePanel'
import HoldingsTable from '../components/HoldingsTable'
import TradeHistory from '../components/TradeHistory'
import ExitedTradesTable from '../components/ExitedTradesTable'
import NewsSection from '../components/NewsSection'
import AIDisclaimer from '../components/AIDisclaimer'
import DataFreshnessBadge from '../components/DataFreshnessBadge'
import StockSearchHeader from '../components/dashboard/StockSearchHeader'
import AllStocksModal from '../components/dashboard/AllStocksModal'
import ExitResultModal from '../components/dashboard/ExitResultModal'
import SignalExplainerCard from '../components/dashboard/SignalExplainerCard'

export default function DashboardPage({ initialTicker }) {
  const { getToken } = useAuth()
  const { track } = useAnalytics()
  const { showToast, confirmAction } = useFeedback()
  const navigate = useNavigate()
  const location = useLocation()

  const [showSuggestions, setShowSuggestions] = useState(false)
  const [showAllStocksModal, setShowAllStocksModal] = useState(false)
  const suggestionsRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const {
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
    handleTradeSuccess,
  } = useDashboardData({
    initialTicker,
    location,
    getToken,
    track,
    showToast,
    confirmAction,
  })

  const selectTicker = (ticker) => {
    setSearchQuery(ticker.replace('.NS', '').replace('.BO', ''))
    fetchStockData(ticker)
  }

  const handleSearch = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      fetchStockData(searchQuery.trim())
    }
  }

  const getSignalIndicatorColor = (sig) => {
    if (sig === 'BUY') return 'bg-emerald-500 glow-green'
    if (sig === 'SELL') return 'bg-rose-500 glow-red'
    return 'bg-amber-500 glow-yellow'
  }

  const isWatched = watchedTickers.includes(currentTicker)
  const activeHolding = portfolio?.holdings?.find((h) => h.ticker === currentTicker)

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-8 relative">
      {showJournalToast && (
        <div className="fixed bottom-24 right-6 bg-slate-900 border border-emerald-500/30 text-white px-5 py-4 rounded-xl shadow-2xl z-50 flex flex-col gap-3 min-w-[300px] animate-fade-in">
          <p className="text-sm font-semibold flex items-center gap-1.5 text-white">
            <span>Trade successful! ✍️</span>
            <span className="text-gray-400">Write a journal entry?</span>
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setShowJournalToast(false)
                navigate('/journal')
              }}
              className="flex-1 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs cursor-pointer"
            >
              Write Entry
            </button>
            <button
              type="button"
              onClick={() => setShowJournalToast(false)}
              className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-lg text-xs cursor-pointer border border-white/5"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <StockSearchHeader
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        showSuggestions={showSuggestions}
        setShowSuggestions={setShowSuggestions}
        suggestionsRef={suggestionsRef}
        onSearchSubmit={handleSearch}
        onSelectTicker={selectTicker}
        onFetchDirectTicker={(q) => fetchStockData(q)}
        onOpenAllStocks={() => setShowAllStocksModal(true)}
      />

      <AllStocksModal
        isOpen={showAllStocksModal}
        onClose={() => setShowAllStocksModal(false)}
        onSelectTicker={selectTicker}
      />

      {loadingStock ? (
        <div className="h-[400px] flex flex-col items-center justify-center gap-3 bg-[#111827] border border-[#1e2d45] rounded-2xl">
          <Loader2 className="animate-spin text-[#00d4a8]" size={32} />
          <span className="text-sm text-[#94a3b8] font-medium">Fetching market quotes and trading data...</span>
        </div>
      ) : stockError ? (
        <div className="p-8 text-center bg-[#111827] border border-[#ff4757]/20 text-[#ff4757] text-sm font-semibold rounded-2xl">
          ⚠️ {stockError}
        </div>
      ) : stockData ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full min-w-0">
          <div className="lg:col-span-2 space-y-4 min-w-0 w-full">
            <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-4 sm:p-5 flex flex-col justify-between h-full hover:border-[#00d4a8]/30 transition-all duration-300 w-full min-w-0 overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-lg sm:text-xl font-bold text-[#f1f5f9] leading-tight break-words max-w-[200px] min-[375px]:max-w-[240px] sm:max-w-xs">
                      {stockData.name}
                    </h1>
                    <span className="px-2 py-0.5 text-xs font-medium bg-[#1a2234] text-[#94a3b8] rounded-md inline-flex items-center shrink-0">
                      {stockData.ticker}
                    </span>
                    {stockData.market_status && (
                      <span
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded-md uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 ${
                          stockData.market_status === 'open'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            stockData.market_status === 'open' ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                          }`}
                        />
                        {stockData.market_status === 'open'
                          ? 'Market Open'
                          : stockData.market_status === 'weekend'
                            ? 'Weekend'
                            : 'Market Closed'}
                      </span>
                    )}
                    <DataFreshnessBadge asOf={stockData.as_of} isStale={Boolean(stockData.is_stale)} />
                  </div>

                  <div className="flex items-center gap-2 mt-2">
                    <button
                      type="button"
                      onClick={handleWatchToggle}
                      className={`cursor-pointer transition-colors flex items-center gap-1.5 ${
                        isWatched
                          ? 'px-3 py-1.5 text-xs font-medium rounded-lg border border-[#00d4a8] text-[#00d4a8] bg-[#00d4a8]/10'
                          : 'px-3 py-1.5 text-xs font-medium rounded-lg border border-[#1e2d45] text-[#94a3b8] bg-transparent hover:border-[#00d4a8] hover:text-[#00d4a8]'
                      }`}
                    >
                      {isWatched ? '★ WATCHING' : '☆ WATCH'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowAlertPanel(!showAlertPanel)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#1e2d45] text-[#94a3b8] bg-transparent hover:border-[#00d4a8] hover:text-[#00d4a8] transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      🔔 Alert
                    </button>
                  </div>

                  <p className="text-xs text-[#94a3b8] mt-1">
                    {stockData.sector} • {stockData.industry}
                  </p>
                </div>

                <div className="flex items-end gap-3 flex-wrap">
                  <div className="text-right">
                    <div className="text-3xl font-bold text-[#f1f5f9] price">₹{stockData.price.toFixed(2)}</div>
                    <div
                      className={`text-sm font-medium mt-0.5 flex items-center gap-1 ${
                        stockData.change >= 0 ? 'text-[#00d4a8]' : 'text-[#ff4757]'
                      }`}
                    >
                      <span>{stockData.change >= 0 ? '▲' : '▼'}</span>
                      <span className="price">
                        {Math.abs(stockData.change).toFixed(2)} ({stockData.changePercent.toFixed(2)}%)
                      </span>
                    </div>
                  </div>

                  <div className="border-l border-[#1e2d45] pl-3">
                    <div className="text-xs text-[#94a3b8] uppercase tracking-wide mb-1">AI Predictor</div>
                    {loadingSignal ? (
                      <div className="flex items-center gap-1 text-xs text-[#94a3b8] font-medium py-1">
                        <Loader2 size={12} className="animate-spin text-[#00d4a8]" /> Loading...
                      </div>
                    ) : aiSignal && aiSignal.success !== false && !aiSignal.error ? (
                      <div className="flex flex-col items-start gap-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <div
                            className={`flex items-center gap-2 cursor-default ${
                              aiSignal.signal === 'BUY'
                                ? 'px-4 py-1.5 text-sm font-bold rounded-full bg-[#00d4a8]/20 border border-[#00d4a8] text-[#00d4a8]'
                                : aiSignal.signal === 'SELL'
                                  ? 'px-4 py-1.5 text-sm font-bold rounded-full bg-[#ff4757]/20 border border-[#ff4757] text-[#ff4757]'
                                  : 'px-4 py-1.5 text-sm font-bold rounded-full bg-amber-500/20 border border-amber-500 text-amber-400'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${getSignalIndicatorColor(aiSignal.signal)}`} />
                            <span>
                              {aiSignal.signal}{' '}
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
                      <div className="flex items-center gap-2 py-1" title={aiSignal?.error || 'AI prediction unavailable'}>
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

              {stockData.is_stale && (
                <div className="mb-4 px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
                  ⚠️ {stockData.stale_reason || 'Data delayed / stale: prices will update when live exchange trading resumes.'}
                </div>
              )}

              {showAlertPanel && (
                <div className="mb-4 bg-[#111827] border border-[#1e2d45] rounded-xl p-4 flex flex-col gap-3 max-w-sm animate-fade-in">
                  <span className="text-xs font-bold text-[#94a3b8]">Set Price Alert for {currentTicker}</span>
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
                      onClick={() => setAlertCondition('above')}
                      className={`flex-1 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                        alertCondition === 'above'
                          ? 'bg-[#00d4a8]/10 border-[#00d4a8] text-[#00d4a8]'
                          : 'border-[#1e2d45] text-[#94a3b8] hover:text-[#f1f5f9]'
                      }`}
                    >
                      Above
                    </button>
                    <button
                      type="button"
                      onClick={() => setAlertCondition('below')}
                      className={`flex-1 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                        alertCondition === 'below'
                          ? 'bg-[#00d4a8]/10 border-[#00d4a8] text-[#00d4a8]'
                          : 'border-[#1e2d45] text-[#94a3b8] hover:text-[#f1f5f9]'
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
                      className="flex-1 py-1.5 bg-[#1a2234] border border-[#1e2d45] text-[#94a3b8] rounded-lg text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <SignalExplainerCard
                aiSignal={aiSignal}
                explainData={explainData}
                loadingExplain={loadingExplain}
                isExpanded={isExplainExpanded}
                onToggleExpand={() => setIsExplainExpanded(!isExplainExpanded)}
              />

              <div className="flex gap-2 mb-3 flex-wrap">
                {['Current Day', '1D', '1W', '1M', '3M', '6M'].map((period) => (
                  <button
                    key={period}
                    type="button"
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

              <div className="min-h-96 p-4 sm:p-6 rounded-2xl bg-[#111827] border border-[#1e2d45] shadow-xl w-full min-w-0 overflow-hidden">
                <StockChart chartData={stockData.chartData} isUp={stockData.change >= 0} />
              </div>
            </div>
          </div>

          <div className="lg:col-span-1 mb-8 self-start space-y-4 min-w-0 w-full">
            <TradePanel
              stock={{ ...stockData, signal: aiSignal?.signal }}
              portfolio={portfolio}
              onTradeSuccess={handleTradeSuccess}
              portfolioLoadedInSession={portfolioLoadedInSession}
            />
            {activeHolding && (
              <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-5 hover:border-[#ff4757]/30 transition-all duration-300">
                <h4 className="text-sm font-bold uppercase tracking-wider text-[#94a3b8] mb-3">Active Position</h4>
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <span className="text-xs text-[#94a3b8]">Held Quantity</span>
                    <p className="text-lg font-bold text-white font-mono">{activeHolding.quantity} Shares</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-[#94a3b8]">Avg Cost / LTP</span>
                    <p className="text-sm font-semibold text-white font-mono">
                      ₹{activeHolding.avgBuyPrice?.toFixed(2)} /{' '}
                      {typeof activeHolding.currentPrice === 'number'
                        ? `₹${activeHolding.currentPrice.toFixed(2)}`
                        : 'Unavailable'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDashboardExit(currentTicker)}
                  disabled={exitingTicker === currentTicker}
                  className={`w-full py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    exitingTicker === currentTicker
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
                    <span>🚪 Exit Entire Position</span>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {loadingPortfolio ? (
        <div className="h-20 flex items-center justify-center">
          <Loader2 className="animate-spin text-[#00d4a8]" />
        </div>
      ) : portfolio ? (
        <div className="space-y-6">
          {(portfolio.partial || portfolio.has_stale) && (
            <div className="p-3.5 rounded-xl bg-[#ffa502]/10 border border-[#ffa502]/30 text-[#ffa502] text-xs font-semibold">
              ⚠️{' '}
              {portfolio.partial
                ? 'Some holding prices are currently unavailable; portfolio valuation is partial.'
                : 'Some holding prices are marked delayed/stale (outside live market bars).'}
            </div>
          )}
          <PortfolioSummary portfolio={portfolio} />

          <div className="space-y-8">
            <HoldingsTable
              holdings={portfolio.holdings}
              onSelectTicker={selectTicker}
              onExitTrade={handleDashboardExit}
              exitingTicker={exitingTicker}
            />
            <TradeHistory trades={tradeHistory} />
            <ExitedTradesTable exitedTrades={exitedTrades} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
              <div className="lg:col-span-2">
                <NewsSection ticker={stockData?.ticker || currentTicker} />
              </div>
              <div className="lg:col-span-1 bg-[#111827] border border-[#1e2d45] p-6 rounded-2xl shadow-xl flex flex-col justify-between hover:border-[#00d4a8]/30 transition-all duration-300">
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-wider text-[#94a3b8] mb-3 flex items-center gap-1.5">
                    <Sparkles size={14} className="text-[#00d4a8]" /> Company Profile
                  </h4>
                  <p className="text-sm text-[#94a3b8] leading-relaxed max-h-[220px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-800">
                    {stockData?.summary || 'No company summary available.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <ExitResultModal
        isOpen={showExitModal}
        exitResult={exitResult}
        onClose={() => {
          setShowExitModal(false)
          setExitResult(null)
        }}
      />
    </div>
  )
}
