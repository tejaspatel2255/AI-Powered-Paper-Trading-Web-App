import React, { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { Loader2, RefreshCw, Share2, Download, ExternalLink, X } from 'lucide-react'
import html2canvas from 'html2canvas'
import PortfolioSummary from '../components/PortfolioSummary'
import HoldingsTable from '../components/HoldingsTable'
import TradeHistory from '../components/TradeHistory'
import { API_BASE_URL } from '../config'

export default function PortfolioPage({ onSelectTicker }) {
  const [portfolio, setPortfolio] = useState(null)
  const [tradeHistory, setTradeHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  // Share Card Modal State
  const [showShareModal, setShowShareModal] = useState(false)
  const [shareData, setShareData] = useState(null)
  const [loadingShare, setLoadingShare] = useState(false)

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

  const handleOpenShare = async () => {
    setShowShareModal(true)
    setLoadingShare(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return

      const res = await fetch(`${API_BASE_URL}/api/portfolio/sharecard`, {
        headers: { Authorization: "Bearer " + token }
      })
      if (res.ok) {
        const data = await res.json()
        setShareData(data)
      }
    } catch (err) {
      console.error("Failed to load share card details:", err)
    } finally {
      setLoadingShare(false)
    }
  }

  const handleDownloadCard = () => {
    const cardEl = document.getElementById("share-card-container")
    if (!cardEl) return

    html2canvas(cardEl, {
      scale: 2.5,
      useCORS: true,
      backgroundColor: null
    }).then(canvas => {
      const link = document.createElement("a")
      link.download = `${shareData?.full_name.replace(/\s+/g, '_') || 'trader'}_performance_card.png`
      link.href = canvas.toDataURL("image/png")
      link.click()
    }).catch(err => {
      console.error("Failed to convert html to image:", err)
    })
  }

  useEffect(() => {
    fetchPortfolioData()
  }, [])

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
  }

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
            onClick={handleOpenShare}
            className="flex items-center gap-2 px-4 py-2 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold rounded-lg text-xs transition-colors cursor-pointer shadow-lg shadow-[#00d4a8]/10"
          >
            <Share2 size={14} />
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

      {/* Share Card modal overlay */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 max-w-[650px] w-full relative text-white shadow-2xl">
            
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-heading font-bold text-base text-[#f1f5f9]">
                Share Performance Card
              </h3>
              <button 
                onClick={() => setShowShareModal(false)}
                className="p-1 hover:bg-[#1e2d45] rounded text-[#94a3b8] hover:text-[#f1f5f9] transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {loadingShare ? (
              <div className="h-[340px] flex flex-col items-center justify-center gap-3">
                <Loader2 className="animate-spin text-[#00d4a8]" size={28} />
                <span className="text-xs text-[#94a3b8]">Generating performance card...</span>
              </div>
            ) : shareData ? (
              <div className="space-y-6 flex flex-col items-center">
                {/* Fixed Size 600px x 340px Card */}
                <div 
                  id="share-card-container" 
                  style={{
                    width: '600px',
                    height: '340px',
                    background: 'linear-gradient(135deg, #0b111e 0%, #111827 50%, #0b111e 100%)',
                    border: '1px solid #1e2d45',
                    borderRadius: '16px',
                    padding: '24px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxSizing: 'border-box'
                  }}
                  className="relative text-white font-sans overflow-hidden select-none"
                >
                  {/* Card Header */}
                  <div className="flex justify-between items-center border-b border-[#1e2d45] pb-3">
                    <div className="flex items-center gap-1.5">
                      <div className="bg-[#00d4a8] p-1.5 rounded text-[#0a0f1e]">
                        📈
                      </div>
                      <span className="font-bold text-sm bg-clip-text text-transparent bg-gradient-to-r from-[#00d4a8] to-teal-200">
                        StockSensei
                      </span>
                    </div>
                    <span className="text-[10px] font-bold font-mono text-[#475569] tracking-widest uppercase">
                      Performance Card
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="flex-1 flex flex-col justify-center gap-4 py-3">
                    <div className="flex justify-between items-end">
                      <div>
                        <span className="text-[10px] font-semibold text-[#475569] uppercase tracking-wider block">Trader</span>
                        <span className="text-sm font-bold text-[#f1f5f9] mt-0.5 block">{shareData.full_name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-semibold text-[#475569] uppercase tracking-wider block">Net Worth</span>
                        <span className="text-lg font-black font-mono text-[#f1f5f9] mt-0.5 block">{formatCurrency(shareData.total_value)}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 bg-[#0a0f1e]/40 border border-[#1e2d45] rounded-xl p-3.5">
                      <div>
                        <span className="text-[9px] font-semibold text-[#475569] uppercase tracking-wider block">Total Return</span>
                        <span className={`text-base font-black mt-0.5 block ${shareData.total_return_percent >= 0 ? 'text-[#00d4a8]' : 'text-[#ff4757]'}`}>
                          {shareData.total_return_percent >= 0 ? '▲ +' : '▼ '}{shareData.total_return_percent.toFixed(2)}%
                        </span>
                      </div>
                      <div>
                        <span className="text-[9px] font-semibold text-[#475569] uppercase tracking-wider block">Total Profit/Loss</span>
                        <span className={`text-base font-black mt-0.5 block ${shareData.total_profit_loss >= 0 ? 'text-[#00d4a8]' : 'text-[#ff4757]'}`}>
                          {shareData.total_profit_loss >= 0 ? '₹' : '-₹'}{Math.abs(shareData.total_profit_loss).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-[10px]">
                      <div>
                        <span className="text-[#475569] font-semibold block uppercase tracking-wider">Best Performer</span>
                        {shareData.best_holding ? (
                          <span className="font-bold text-[#00d4a8] mt-0.5 block">
                            {shareData.best_holding.ticker} (+{shareData.best_holding.gain_percent}%)
                          </span>
                        ) : (
                          <span className="text-[#475569] font-mono block mt-0.5">N/A</span>
                        )}
                      </div>
                      <div>
                        <span className="text-[#475569] font-semibold block uppercase tracking-wider">Worst Performer</span>
                        {shareData.worst_holding ? (
                          <span className={`font-bold mt-0.5 block ${shareData.worst_holding.gain_percent >= 0 ? 'text-[#00d4a8]' : 'text-[#ff4757]'}`}>
                            {shareData.worst_holding.ticker} ({shareData.worst_holding.gain_percent >= 0 ? '+' : ''}{shareData.worst_holding.gain_percent}%)
                          </span>
                        ) : (
                          <span className="text-[#475569] font-mono block mt-0.5">N/A</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="border-t border-[#1e2d45] pt-2.5 flex justify-between items-center text-[9px] text-[#475569] font-medium">
                    <span>Generated on {shareData.generated_at}</span>
                    <span className="text-[10px] text-[#00d4a8]/80 font-bold font-mono">stocksensei.app</span>
                    <span>Trades Completed: {shareData.total_trades}</span>
                  </div>
                </div>

                {/* Sharing Options */}
                <div className="flex gap-3 w-full">
                  <button
                    onClick={handleDownloadCard}
                    className="flex-1 py-2.5 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold rounded-xl text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-[#00d4a8]/10"
                  >
                    <Download size={14} />
                    ⬇️ Download Card
                  </button>

                  <a
                    href={`https://wa.me/?text=Check out my StockSensei portfolio! I'm up ${shareData.total_return_percent.toFixed(2)}% 🚀 Try paper trading at stocksensei.app`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 bg-[#1a2234] hover:bg-[#1e2d45] text-[#f1f5f9] font-bold rounded-xl text-xs border border-[#1e2d45] transition-colors flex items-center justify-center gap-1.5 cursor-pointer text-center"
                  >
                    <ExternalLink size={14} />
                    Share on WhatsApp
                  </a>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-rose-400 text-sm font-semibold">
                ⚠️ Failed to load share card details
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  )
}
