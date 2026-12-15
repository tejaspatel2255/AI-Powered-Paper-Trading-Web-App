import React, { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { Loader2, RefreshCw, Sparkles } from 'lucide-react'
import PortfolioSummary from '../components/PortfolioSummary'
import HoldingsTable from '../components/HoldingsTable'
import TradeHistory from '../components/TradeHistory'
import ExitedTradesTable from '../components/ExitedTradesTable'
import { API_BASE_URL } from '../config'
import ExportPNLButton from '../components/ExportPNLButton'
import ShareCardModal from '../components/ShareCardModal'
import AIPortfolioAuditModal from '../components/AIPortfolioAuditModal'
import { fetchWithTimeout } from '../utils/api'
import { useFeedback } from '../context/FeedbackContext'
import { PAGE_CONTAINER_CLASS } from '../components/ui/Primitives'

export default function PortfolioPage({ onSelectTicker }) {
  const { getToken, user } = useAuth()
  const { showToast, confirmAction } = useFeedback()

  const [portfolio, setPortfolio] = useState(null)
  const [tradeHistory, setTradeHistory] = useState([])
  const [exitedTrades, setExitedTrades] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Share Card Modal State
  const [showShareCard, setShowShareCard] = useState(false)

  // AI Portfolio Audit State
  const [showAuditModal, setShowAuditModal] = useState(false)
  const [auditData, setAuditData] = useState(null)
  const [auditLoading, setAuditLoading] = useState(false)

  const handleRunPortfolioAudit = async () => {
    setShowAuditModal(true)
    if (auditData) return
    setAuditLoading(true)
    try {
      const token = await getToken()
      if (!token) throw new Error("No session token found.")
      const res = await fetchWithTimeout(`${API_BASE_URL}/api/portfolio/audit`, {
        method: 'POST',
        headers: { Authorization: "Bearer " + token }
      })
      if (!res.ok) throw new Error("Failed to generate AI Audit")
      const data = await res.json()
      setAuditData(data)
    } catch (err) {
      console.error('[Portfolio] Audit error:', err)
    } finally {
      setAuditLoading(false)
    }
  }

  const handleReRunAudit = async () => {
    setAuditLoading(true)
    try {
      const token = await getToken()
      if (!token) throw new Error("No session token found.")
      const res = await fetchWithTimeout(`${API_BASE_URL}/api/portfolio/audit`, {
        method: 'POST',
        headers: { Authorization: "Bearer " + token }
      })
      if (!res.ok) throw new Error("Failed to generate AI Audit")
      const data = await res.json()
      setAuditData(data)
    } catch (err) {
      console.error('[Portfolio] Re-audit error:', err)
    } finally {
      setAuditLoading(false)
    }
  }

  // Exit trade states
  const [exitingTicker, setExitingTicker] = useState(null)
  const [exitResult, setExitResult] = useState(null)
  const [showExitModal, setShowExitModal] = useState(false)

  const fetchPortfolioData = async () => {
    setLoading(true)
    setError(null)
    try {
      const token = await getToken()
      if (!token) throw new Error("No session token found. Please log in again.")

      // Fetch Portfolio, Trades, and Exited Trades in parallel with individual resilience
      const [portfolioRes, tradesRes, exitedRes] = await Promise.allSettled([
        fetchWithTimeout(`${API_BASE_URL}/api/portfolio`, {
          headers: { Authorization: "Bearer " + token }
        }),
        fetchWithTimeout(`${API_BASE_URL}/api/trades`, {
          headers: { Authorization: "Bearer " + token }
        }),
        fetchWithTimeout(`${API_BASE_URL}/api/trades/exited`, {
          headers: { Authorization: "Bearer " + token }
        }),
      ])

      // 1. Process Main Portfolio
      if (portfolioRes.status === 'fulfilled' && portfolioRes.value.ok) {
        const portfolioData = await portfolioRes.value.json()
        setPortfolio(portfolioData)
      } else {
        const errDetail = portfolioRes.status === 'fulfilled' 
          ? (await portfolioRes.value.json().catch(() => ({}))).detail 
          : portfolioRes.reason?.message
        throw new Error(errDetail || "Failed to load portfolio statistics")
      }

      // 2. Process Trade History (Graceful Fallback)
      if (tradesRes.status === 'fulfilled' && tradesRes.value.ok) {
        const tradesData = await tradesRes.value.json().catch(() => [])
        setTradeHistory(Array.isArray(tradesData) ? tradesData : [])
      } else {
        setTradeHistory([])
      }

      // 3. Process Exited Trades (Graceful Fallback)
      if (exitedRes.status === 'fulfilled' && exitedRes.value.ok) {
        const exitedData = await exitedRes.value.json().catch(() => [])
        setExitedTrades(Array.isArray(exitedData) ? exitedData : [])
      } else {
        setExitedTrades([])
      }

    } catch (err) {
      console.error('[Portfolio] Fetch error:', err)
      setError(err.message || "An unexpected error occurred while loading your portfolio.")
    } finally {
      setLoading(false)
    }
  }

  const handleExitTrade = async (ticker) => {
    const confirmClose = await confirmAction({
      title: `Close ${ticker} Position`,
      message: `Are you sure you want to close your entire position in ${ticker}?`,
      confirmText: 'Close Position',
      danger: true,
    })
    if (!confirmClose) return

    setExitingTicker(ticker)
    try {
      const token = await getToken()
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
      await fetchPortfolioData()
    } catch (err) {
      showToast(`Error exiting trade: ${err.message}`, 'error')
    } finally {
      setExitingTicker(null)
    }
  }

  // Load when user session is ready
  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchPortfolioData()
    }
  }, [user])

  return (
    <div className={`${PAGE_CONTAINER_CLASS} pt-6 pb-16 space-y-8 text-white`}>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#00d4a8]/10 rounded-xl text-[#00d4a8] border border-[#00d4a8]/20">
            💼
          </div>
          <div>
            <h1 className="text-2xl font-bold font-heading text-[#f1f5f9] tracking-tight m-0">
              My Portfolio
            </h1>
            <p className="text-xs text-[#94a3b8] mt-1">
              Analyze your current virtual holdings and trace transaction records
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleRunPortfolioAudit}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#00d4a8] to-[#3b82f6] hover:from-[#00c896] hover:to-[#2563eb] text-[#0a0f1e] font-bold text-sm rounded-xl transition-all cursor-pointer shadow-lg shadow-[#00d4a8]/20"
          >
            <Sparkles size={16} /> AI Health Check
          </button>

          <ExportPNLButton />

          <button
            onClick={() => setShowShareCard(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#1a2234] hover:bg-[#1e2d45] text-[#f1f5f9] font-bold text-sm rounded-xl border border-[#1e2d45] transition-colors cursor-pointer"
          >
            📤 Share My Performance
          </button>

          <button
            onClick={fetchPortfolioData}
            disabled={loading}
            className="p-2 bg-[#1a2234] hover:bg-[#1e2d45] rounded-lg text-[#94a3b8] hover:text-[#f1f5f9] border border-[#1e2d45] transition-colors cursor-pointer flex items-center justify-center"
            title="Refresh portfolio"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin text-[#00d4a8]' : ''} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-[350px] flex flex-col items-center justify-center gap-3 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl">
          <Loader2 className="animate-spin text-[#00d4a8]" size={32} />
          <span className="text-sm text-[#94a3b8] font-medium">Computing holdings valuation and returns...</span>
        </div>
      ) : error ? (
        <div className="p-8 text-center bg-[#111827] border border-[#ff4757]/20 rounded-2xl shadow-xl flex flex-col items-center gap-4">
          <p className="text-[#ff4757] text-sm font-semibold">⚠️ {error}</p>
          <button
            onClick={fetchPortfolioData}
            className="px-5 py-2 bg-[#1a2234] border border-[#1e2d45] hover:border-[#00d4a8]/30 text-[#f1f5f9] rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            🔄 Retry
          </button>
        </div>
      ) : portfolio ? (
        <div className="space-y-8">
          {(portfolio.partial || portfolio.has_stale) && (
            <div className="p-3.5 rounded-xl bg-[#ffa502]/10 border border-[#ffa502]/30 text-[#ffa502] text-xs font-semibold flex items-center justify-between gap-2">
              <span>
                ⚠️ {portfolio.partial
                  ? 'Some holding prices are currently unavailable; portfolio valuation is partial.'
                  : 'Some holding prices are marked stale (delayed outside live market bars).'}
              </span>
            </div>
          )}
          {/* Summary Cards */}
          <PortfolioSummary portfolio={portfolio} />

          {/* Holdings and History Sections */}
          <div className="space-y-8">
            <div>
              <HoldingsTable
                holdings={portfolio.holdings}
                onSelectTicker={onSelectTicker}
                onExitTrade={handleExitTrade}
                exitingTicker={exitingTicker}
              />
            </div>

            <div>
              <TradeHistory trades={tradeHistory} />
            </div>

            <div>
              <ExitedTradesTable exitedTrades={exitedTrades} />
            </div>
          </div>
        </div>
      ) : null}

      {/* Share Card Modal */}
      <ShareCardModal
        isOpen={showShareCard}
        onClose={() => setShowShareCard(false)}
      />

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
                  ₹{exitResult.total_proceeds.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-[#94a3b8] text-sm font-medium">Profit / Loss</span>
                <div className="text-right">
                  <span className={`font-mono font-bold text-lg ${exitResult.profit_loss >= 0 ? 'text-[#00c896]' : 'text-[#ff4757]'}`}>
                    {exitResult.profit_loss >= 0 ? '+' : ''}
                    ₹{Math.abs(exitResult.profit_loss).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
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

      {/* AI Portfolio Health Audit Modal */}
      <AIPortfolioAuditModal
        isOpen={showAuditModal}
        onClose={() => setShowAuditModal(false)}
        auditData={auditData}
        loading={auditLoading}
        onRunAudit={handleReRunAudit}
      />

    </div>
  )
}
