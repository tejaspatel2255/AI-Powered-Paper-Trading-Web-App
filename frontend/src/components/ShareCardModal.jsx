import React, { useState, useEffect } from 'react'
import { X, Loader2 } from 'lucide-react'
import html2canvas from 'html2canvas'
import { supabase } from '../supabaseClient'
import { API_BASE_URL } from '../config'

export default function ShareCardModal({ isOpen, onClose }) {
  const [cardData, setCardData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [downloading, setDownloading] = useState(false)

  const fetchCardData = async () => {
    setLoading(true)
    // Use pre-interceptor fetch to always reach the real backend
    const realFetch = window.__ss_original_fetch || window.fetch
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return

      const response = await realFetch(`${API_BASE_URL}/api/portfolio/sharecard`, {
        headers: { Authorization: "Bearer " + token }
      })
      if (response.ok) {
        const data = await response.json()
        setCardData(data)
      }
    } catch (err) {
      console.error('Failed to fetch share card details:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchCardData()
    }
  }, [isOpen])

  if (!isOpen) return null

  // Generate canvas and return as blob + dataURL
  const generateCardImage = async () => {
    const cardEl = document.getElementById('share-card')
    const canvas = await html2canvas(cardEl, {
      backgroundColor: '#0a0f1e',
      scale: 2,
      useCORS: true,
      logging: false
    })
    const dataUrl = canvas.toDataURL('image/png')
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
    return { dataUrl, blob }
  }

  const handleDownload = async () => {
    setDownloading(true)
    try {
      const { dataUrl } = await generateCardImage()
      const link = document.createElement('a')
      link.download = `StockSensei-${cardData?.full_name || 'trader'}-Portfolio.png`
      link.href = dataUrl
      link.click()
    } catch (err) {
      console.error('Download failed:', err)
    } finally {
      setDownloading(false)
    }
  }

  const handleWhatsAppShare = async () => {
    if (!cardData) return
    setSharing(true)

    const siteUrl = import.meta.env.VITE_SITE_URL || window.location.origin
    const shareText = `📈 My StockSensei Portfolio Performance\n\n` +
      `👤 ${cardData.full_name}\n` +
      `💰 Portfolio Value: ₹${Number(cardData.total_value).toLocaleString('en-IN')}\n` +
      `${cardData.total_return_percent >= 0 ? '🟢' : '🔴'} Return: ${cardData.total_return_percent >= 0 ? '+' : ''}${Number(cardData.total_return_percent).toFixed(2)}%\n` +
      `💹 P&L: ${cardData.total_profit_loss >= 0 ? '+' : ''}₹${Math.abs(cardData.total_profit_loss).toLocaleString('en-IN')}\n\n` +
      `Try paper trading at ${siteUrl} 🚀`

    try {
      // Try Web Share API with image file (works on mobile Chrome/Safari)
      if (navigator.canShare) {
        const { blob } = await generateCardImage()
        const file = new File([blob], 'StockSensei-Portfolio.png', { type: 'image/png' })

        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: 'My StockSensei Portfolio',
            text: shareText
          })
          setSharing(false)
          return
        }
      }

      // Fallback for desktop: download image then open WhatsApp
      const { dataUrl } = await generateCardImage()
      // Trigger download so user has the image
      const link = document.createElement('a')
      link.download = 'StockSensei-Portfolio.png'
      link.href = dataUrl
      link.click()

      // Small delay then open WhatsApp with text
      setTimeout(() => {
        window.open('https://wa.me/?text=' + encodeURIComponent(shareText), '_blank')
      }, 800)

    } catch (err) {
      // User cancelled share or error — fallback to text only
      console.warn('Share failed, falling back to text:', err)
      window.open('https://wa.me/?text=' + encodeURIComponent(shareText), '_blank')
    } finally {
      setSharing(false)
    }
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 max-w-lg w-full relative text-white shadow-2xl">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-heading font-bold text-lg text-[#f1f5f9]">
            📤 Share Your Performance
          </h3>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-[#1a2234] rounded-lg text-[#94a3b8] hover:text-[#f1f5f9] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content & Card Area */}
        {loading ? (
          <div className="min-h-[300px] flex flex-col items-center justify-center gap-3">
            <Loader2 className="animate-spin text-[#00d4a8]" size={32} />
            <span className="text-sm text-[#94a3b8] font-medium">Loading card statistics...</span>
          </div>
        ) : cardData ? (
          <div className="space-y-6">
            {/* Card Preview */}
            <div 
              id="share-card"
              style={{ 
                background: 'linear-gradient(135deg, #0a0f1e 0%, #0d1f3c 50%, #0a0f1e 100%)',
                border: '1px solid #1e2d45',
                borderRadius: '16px',
                padding: '24px',
                width: '100%',
                boxSizing: 'border-box',
                fontFamily: 'sans-serif'
              }}
            >
              {/* Card Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e2d45', paddingBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <img src="/stocksensei_logo.png" alt="StockSensei" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />
                  <span style={{ color: '#00d4a8', fontWeight: 700, fontSize: '16px' }}>StockSensei</span>
                </div>
                <span style={{ color: '#94a3b8', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px' }}>
                  NSE/BSE Paper Trade
                </span>
              </div>

              {/* Card Body */}
              <div style={{ padding: '20px 0' }}>
                <div style={{ color: '#94a3b8', fontSize: '12px', fontWeight: 600, textTransform: 'uppercase' }}>
                  {cardData.full_name}'s Portfolio
                </div>
                <div style={{ color: '#f1f5f9', fontSize: '28px', fontWeight: 800, fontFamily: 'monospace', margin: '8px 0' }}>
                  {formatCurrency(cardData.total_value)}
                </div>
                <div style={{ color: '#475569', fontSize: '11px', fontWeight: 500 }}>
                  Total Portfolio Value
                </div>

                <div style={{ display: 'flex', gap: '32px', margin: '20px 0', borderTop: '1px solid #1e2d45', borderBottom: '1px solid #1e2d45', padding: '12px 0' }}>
                  <div>
                    <div style={{ color: cardData.total_return_percent >= 0 ? '#00d4a8' : '#ff4757', fontSize: '18px', fontWeight: 800 }}>
                      {cardData.total_return_percent >= 0 ? '+' : ''}{cardData.total_return_percent.toFixed(2)}%
                    </div>
                    <div style={{ color: '#94a3b8', fontSize: '10px', marginTop: '4px', textTransform: 'uppercase' }}>
                      Total Return
                    </div>
                  </div>
                  <div>
                    <div style={{ color: cardData.total_profit_loss >= 0 ? '#00d4a8' : '#ff4757', fontSize: '18px', fontWeight: 800 }}>
                      {cardData.total_profit_loss >= 0 ? '+' : ''}{formatCurrency(cardData.total_profit_loss)}
                    </div>
                    <div style={{ color: '#94a3b8', fontSize: '10px', marginTop: '4px', textTransform: 'uppercase' }}>
                      Profit / Loss
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '12px' }}>
                  <div>
                    <span style={{ color: '#475569', fontWeight: 600, textTransform: 'uppercase', fontSize: '10px' }}>🏆 Best Performer</span>
                    {cardData.best_holding ? (
                      <div style={{ color: '#00c896', fontWeight: 700, marginTop: '4px' }}>
                        {cardData.best_holding.ticker} (+{cardData.best_holding.gain_percent}%)
                      </div>
                    ) : (
                      <div style={{ color: '#475569', marginTop: '4px' }}>N/A</div>
                    )}
                  </div>
                  <div>
                    <span style={{ color: '#475569', fontWeight: 600, textTransform: 'uppercase', fontSize: '10px' }}>📉 Worst Performer</span>
                    {cardData.worst_holding ? (
                      <div style={{ color: '#ff4757', fontWeight: 700, marginTop: '4px' }}>
                        {cardData.worst_holding.ticker} ({cardData.worst_holding.gain_percent}%)
                      </div>
                    ) : (
                      <div style={{ color: '#475569', marginTop: '4px' }}>N/A</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Card Footer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #1e2d45', paddingTop: '12px', marginTop: '16px', color: '#475569', fontSize: '11px' }}>
                <span>Generated {cardData.generated_at}</span>
                <span style={{ color: '#00d4a8', fontWeight: 700 }}>stocksensei.vercel.app</span>
                <span>Trades: {cardData.total_trades}</span>
              </div>
            </div>

            {/* Sharing buttons */}
            <div className="flex flex-col gap-3">
              <div className="flex gap-3">
                <button
                  onClick={handleDownload}
                  disabled={downloading}
                  className="flex-1 py-3 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold rounded-xl text-xs cursor-pointer shadow-lg shadow-[#00d4a8]/10 transition-colors flex items-center justify-center gap-2"
                >
                  {downloading ? (
                    <>
                      <Loader2 className="animate-spin" size={14} />
                      Downloading...
                    </>
                  ) : (
                    '⬇️ Download PNG'
                  )}
                </button>

                <button
                  onClick={handleWhatsAppShare}
                  disabled={sharing}
                  className="flex-1 py-3 bg-[#25d366] hover:bg-[#20ba5a] text-white font-bold rounded-xl text-xs cursor-pointer transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {sharing ? (
                    <>
                      <Loader2 className="animate-spin" size={14} />
                      Preparing...
                    </>
                  ) : (
                    '📲 Share on WhatsApp'
                  )}
                </button>
              </div>

              {/* Desktop hint */}
              <p className="text-[10px] text-[#475569] text-center">
                📱 On mobile, the image is shared directly. On desktop, the PNG is downloaded first — then attach it in WhatsApp.
              </p>

              <button
                onClick={onClose}
                className="py-3 bg-[#1a2234] border border-[#1e2d45] text-[#94a3b8] hover:text-[#f1f5f9] hover:bg-[#1e2d45] font-bold rounded-xl text-xs cursor-pointer transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <div className="min-h-[150px] flex items-center justify-center text-[#ff4757] font-semibold text-sm">
            Failed to load statistics
          </div>
        )}
      </div>
    </div>
  )
}
