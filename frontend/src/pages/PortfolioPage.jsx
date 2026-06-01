import React, { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { Loader2, RefreshCw } from 'lucide-react'
import PortfolioSummary from '../components/PortfolioSummary'
import HoldingsTable from '../components/HoldingsTable'
import TradeHistory from '../components/TradeHistory'
import { API_BASE_URL } from '../config'
import ShareCardModal from '../components/ShareCardModal'

export default function PortfolioPage({ onSelectTicker }) {
  const [portfolio, setPortfolio] = useState(null)
  const [tradeHistory, setTradeHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  // Share Card Modal State
  const [showShareCard, setShowShareCard] = useState(false)

  const fetchPortfolioData = async () => {
    setLoading(true)
    setError(null)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) throw new Error("No session token found. Please log in.")

      // Fetch Portfolio
      const portfolioRes = await fetch(`${API_BASE_URL}/api/portfolio`, {
        headers: { Authorization: "Bearer " + token }
      })
      if (!portfolioRes.ok) throw new Error("Failed to load portfolio")
      const portfolioData = await portfolioRes.json()
      setPortfolio(portfolioData)

      // Fetch Trade History
      const tradesRes = await fetch(`${API_BASE_URL}/api/trades`, {
        headers: { Authorization: "Bearer " + token }
      })
      if (tradesRes.ok) {
        const tradesData = await tradesRes.json()
        setTradeHistory(tradesData)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPortfolioData()
  }, [])

  return (
    <div className="max-w-6xl mx-auto px-4 pb-12 space-y-8 text-white">
      {/* Page Header */}
      <div className="flex items-center justify-between">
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

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowShareCard(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold text-sm rounded-xl transition-colors cursor-pointer"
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
        <div className="p-8 text-center bg-[#111827] border border-[#ff4757]/20 text-[#ff4757] text-sm font-semibold rounded-2xl shadow-xl">
          ⚠️ {error}
        </div>
      ) : portfolio ? (
        <div className="space-y-8">
          {/* Summary Cards */}
          <PortfolioSummary portfolio={portfolio} />

          {/* Holdings and History Sections */}
          <div className="space-y-8">
            <div>
              <HoldingsTable 
                holdings={portfolio.holdings} 
                onSelectTicker={onSelectTicker} 
              />
            </div>

            <div>
              <TradeHistory trades={tradeHistory} />
            </div>
          </div>
        </div>
      ) : null}

      {/* Share Card Modal */}
      <ShareCardModal 
        isOpen={showShareCard} 
        onClose={() => setShowShareCard(false)} 
      />

    </div>
  )
}
