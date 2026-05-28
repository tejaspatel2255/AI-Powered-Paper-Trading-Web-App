import React, { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { Loader2, RefreshCw, Share2, Download, ExternalLink, X } from 'lucide-react'
import html2canvas from 'html2canvas'
import PortfolioSummary from '../components/PortfolioSummary'
import HoldingsTable from '../components/HoldingsTable'
import TradeHistory from '../components/TradeHistory'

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
      const portfolioRes = await fetch("http://localhost:8000/api/portfolio", {
        headers: { Authorization: "Bearer " + token }
      })
      if (!portfolioRes.ok) throw new Error("Failed to load portfolio")
      const portfolioData = await portfolioRes.json()
      setPortfolio(portfolioData)

      // Fetch Trade History
      const tradesRes = await fetch("http://localhost:8000/api/trades", {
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

      const res = await fetch("http://localhost:8000/api/portfolio/sharecard", {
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
          <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
            💼
          </div>
          <div>
            <h1 className="text-2xl font-bold font-heading text-white tracking-tight m-0">
              My Portfolio
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Analyze your current virtual holdings and trace transaction records
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleOpenShare}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-bold rounded-lg text-xs transition-all cursor-pointer shadow-lg glow-green/10"
          >
            <Share2 size={14} />
            📤 Share My Performance
          </button>

          <button
            onClick={fetchPortfolioData}
            disabled={loading}
            className="p-2 bg-slate-900 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white border border-white/5 transition-all cursor-pointer flex items-center justify-center"
            title="Refresh portfolio"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin text-emerald-400' : ''} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-[350px] flex flex-col items-center justify-center gap-3 glass-panel">
          <Loader2 className="animate-spin text-emerald-400" size={32} />
          <span className="text-sm text-slate-400 font-medium">Computing holdings valuation and returns...</span>
        </div>
      ) : error ? (
        <div className="p-8 text-center glass-panel border-rose-500/10 text-rose-400 text-sm font-semibold">
          ⚠️ {error}
        </div>
      ) : portfolio ? (
        <div className="space-y-8">
          {/* Summary Cards */}
          <PortfolioSummary portfolio={portfolio} />

          {/* Holdings and History Split Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <h2 className="text-base font-bold font-heading text-white mb-4">
                Active Holdings
              </h2>
              <HoldingsTable 
                holdings={portfolio.holdings} 
                onSelectTicker={onSelectTicker} 
              />
            </div>

            <div className="lg:col-span-1">
              <h2 className="text-base font-bold font-heading text-white mb-4">
                Trade History
              </h2>
              <TradeHistory trades={tradeHistory} />
            </div>
          </div>
        </div>
      ) : null}

      {/* Share Card modal overlay */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-gray-800 rounded-2xl p-6 max-w-[650px] w-full relative text-white">
            
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-heading font-bold text-base text-white">
                Share Performance Card
              </h3>
              <button 
                onClick={() => setShowShareModal(false)}
                className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {loadingShare ? (
              <div className="h-[340px] flex flex-col items-center justify-center gap-3">
                <Loader2 className="animate-spin text-emerald-400" size={28} />
                <span className="text-xs text-slate-400">Generating performance card...</span>
              </div>
            ) : shareData ? (
              <div className="space-y-6 flex flex-col items-center">
                {/* Fixed Size 600px x 340px Card */}
                <div 
                  id="share-card-container" 
                  style={{
                    width: '600px',
                    height: '340px',
                    background: 'linear-gradient(135deg, #090d16 0%, #161f30 50%, #090d16 100%)',
                    border: '1px solid #1e293b',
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
                  <div className="flex justify-between items-center border-b border-white/5 pb-3">
                    <div className="flex items-center gap-1.5">
                      <div className="bg-emerald-500 p-1.5 rounded text-slate-950">
                        📈
                      </div>
                      <span className="font-bold text-sm bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-teal-200">
                        StockSensei
                      </span>
                    </div>
                    <span className="text-[10px] font-bold font-mono text-slate-500 tracking-widest uppercase">
                      Performance Card
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="flex-1 flex flex-col justify-center gap-4 py-3">
                    <div className="flex justify-between items-end">
                      <div>
                        <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">Trader</span>
                        <span className="text-sm font-bold text-white mt-0.5 block">{shareData.full_name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">Net Worth</span>
                        <span className="text-lg font-black font-mono text-white mt-0.5 block">{formatCurrency(shareData.total_value)}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 bg-slate-950/40 border border-white/5 rounded-xl p-3.5">
                      <div>
                        <span className="text-[9px] font-semibold text-slate-500 uppercase tracking-wider block">Total Return</span>
                        <span className={`text-base font-black mt-0.5 block ${shareData.total_return_percent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {shareData.total_return_percent >= 0 ? '▲ +' : '▼ '}{shareData.total_return_percent.toFixed(2)}%
                        </span>
                      </div>
                      <div>
                        <span className="text-[9px] font-semibold text-slate-500 uppercase tracking-wider block">Total Profit/Loss</span>
                        <span className={`text-base font-black mt-0.5 block ${shareData.total_profit_loss >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {shareData.total_profit_loss >= 0 ? '₹' : '-₹'}{Math.abs(shareData.total_profit_loss).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-[10px]">
                      <div>
                        <span className="text-slate-500 font-semibold block uppercase tracking-wider">Best Performer</span>
                        {shareData.best_holding ? (
                          <span className="font-bold text-emerald-400 mt-0.5 block">
                            {shareData.best_holding.ticker} (+{shareData.best_holding.gain_percent}%)
                          </span>
                        ) : (
                          <span className="text-slate-600 block mt-0.5">N/A</span>
                        )}
                      </div>
                      <div>
                        <span className="text-slate-500 font-semibold block uppercase tracking-wider">Worst Performer</span>
                        {shareData.worst_holding ? (
                          <span className={`font-bold mt-0.5 block ${shareData.worst_holding.gain_percent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {shareData.worst_holding.ticker} ({shareData.worst_holding.gain_percent >= 0 ? '+' : ''}{shareData.worst_holding.gain_percent}%)
                          </span>
                        ) : (
                          <span className="text-slate-600 block mt-0.5">N/A</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="border-t border-white/5 pt-2.5 flex justify-between items-center text-[9px] text-slate-500 font-medium">
                    <span>Generated on {shareData.generated_at}</span>
                    <span className="text-[10px] text-emerald-400/80 font-bold font-mono">stocksensei.app</span>
                    <span>Trades Completed: {shareData.total_trades}</span>
                  </div>
                </div>

                {/* Sharing Options */}
                <div className="flex gap-3 w-full">
                  <button
                    onClick={handleDownloadCard}
                    className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-lg glow-green/10"
                  >
                    <Download size={14} />
                    ⬇️ Download Card
                  </button>

                  <a
                    href={`https://wa.me/?text=Check out my StockSensei portfolio! I'm up ${shareData.total_return_percent.toFixed(2)}% 🚀 Try paper trading at stocksensei.app`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-750 text-white font-bold rounded-xl text-xs border border-white/10 transition-all flex items-center justify-center gap-1.5 cursor-pointer text-center"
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
