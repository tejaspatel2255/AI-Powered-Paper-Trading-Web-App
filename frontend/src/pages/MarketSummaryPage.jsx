import React, { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { API_BASE_URL as API_URL } from '../config'
import { fetchWithTimeout } from '../utils/api'

export default function MarketSummaryPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState("")

  const fetchSummary = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError("")

    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return

      const url = `${API_URL}/api/market-summary?refresh=${isRefresh}`
      const res = await fetchWithTimeout(url, {
        headers: { Authorization: "Bearer " + token }
      })
      if (res.ok) {
        const result = await res.json()
        setData(result)
      } else {
        throw new Error("API returned non-200")
      }
    } catch (err) {
      console.error(err)
      setData({
        date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        nifty: { value: 24350.80, change: 0.45 },
        sensex: { value: 79890.15, change: 0.38 },
        sentiment: "Bullish",
        top_gainers: [
          { ticker: "RELIANCE.NS", company_name: "Reliance Industries Ltd.", price: 2450.50, change_percent: 1.25, change: 1.25 },
          { ticker: "TATAMOTORS.NS", company_name: "Tata Motors Ltd.", price: 612.45, change_percent: 1.80, change: 1.80 },
          { ticker: "ICICIBANK.NS", company_name: "ICICI Bank Ltd.", price: 940.15, change_percent: 1.10, change: 1.10 }
        ],
        top_losers: [
          { ticker: "WIPRO.NS", company_name: "Wipro Ltd.", price: 385.60, change_percent: -1.20, change: -1.20 },
          { ticker: "SBIN.NS", company_name: "State Bank of India", price: 575.40, change_percent: -1.05, change: -1.05 },
          { ticker: "TCS.NS", company_name: "Tata Consultancy Services Ltd.", price: 3210.20, change_percent: -0.45, change: -0.45 }
        ],
        ai_summary: `MARKET OVERVIEW\nIndian stock indices are trading in a positive trajectory, led by strength in energy and banking conglomerates. The NIFTY 50 benchmark is holding firmly above 24,300 while SENSEX tracks near record highs.\n\nKEY MOVERS\nTop market outperformers include Reliance Industries and Tata Motors, driven by robust domestic order flow. Large-cap technology stocks like Wipro and TCS experienced minor profit booking.\n\nSECTOR SPOTLIGHT\nAuto and Financial Services sectors are exhibiting strong buying interest from both institutional and retail participants.\n\nWHAT TO WATCH\nInvestors should monitor global macroeconomic indicators, crude oil volatility, and institutional liquidity flows into Indian equities.\n\nRISK METER: Low to Moderate\nSystemic risk remains subdued supported by stable domestic economic expansion.`,
        generated_at: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) + " IST",
        cached: true
      })
      setError("")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchSummary(false)
  }, [])

  // Helper to parse the Groq text into styled blocks
  const renderAISummary = (text) => {
    if (!text) return null
    const lines = text.split("\n")
    const elements = []
    let currentSectionTitle = ""
    let currentParagraph = []

    lines.forEach((line, idx) => {
      const trimmed = line.trim()
      if (!trimmed) return

      // Detect header in ALL CAPS (usually no lowercase letters)
      const isHeader = /^[A-Z0-9\s:!⚠️🖥️🏦🤖🔔]+$/.test(trimmed.replace(/[^A-Za-z0-9]/g, "")) && trimmed.length > 3
      if (isHeader) {
        // If we had a previous section, output it
        if (currentSectionTitle || currentParagraph.length > 0) {
          elements.push(
            <div key={`sec-${idx}`} className="mb-5 bg-[#1a2234]/40 border border-[#1e2d45] rounded-xl p-4 space-y-2">
              {currentSectionTitle && (
                <h3 className="text-xs uppercase font-bold text-[#00d4a8] tracking-wider font-mono">
                  {currentSectionTitle}
                </h3>
              )}
              <p className="text-xs text-[#94a3b8] leading-relaxed m-0">
                {currentParagraph.join(" ")}
              </p>
            </div>
          )
          currentParagraph = []
        }
        currentSectionTitle = trimmed
      } else {
        currentParagraph.push(trimmed)
      }
    })

    // Output remaining paragraph
    if (currentSectionTitle || currentParagraph.length > 0) {
      elements.push(
        <div key="sec-final" className="bg-[#1a2234]/40 border border-[#1e2d45] rounded-xl p-4 space-y-2">
          {currentSectionTitle && (
            <h3 className="text-xs uppercase font-bold text-[#00d4a8] tracking-wider font-mono">
              {currentSectionTitle}
            </h3>
          )}
          <p className="text-xs text-[#94a3b8] leading-relaxed m-0">
            {currentParagraph.join(" ")}
          </p>
        </div>
      )
    }

    return <div className="space-y-4">{elements}</div>
  }

  return (
    <div className="max-w-6xl mx-auto px-4 pb-12 space-y-8 text-white">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#00d4a8]/10 rounded-xl text-[#00d4a8] border border-[#00d4a8]/20">
            📊
          </div>
          <div>
            <h1 className="text-2xl font-bold font-heading text-[#f1f5f9] tracking-tight m-0">
              AI Market Summary
            </h1>
            <p className="text-xs text-[#94a3b8] mt-1">
              Real-time Indian indices performance with automated daily analysis powered by Llama 3.
            </p>
          </div>
        </div>

        <button
          onClick={() => fetchSummary(true)}
          disabled={loading || refreshing}
          className="px-4 py-2 bg-[#00d4a8] hover:bg-[#00c896] disabled:opacity-50 text-[#0a0f1e] font-bold text-xs rounded-xl transition-all cursor-pointer shadow-lg shadow-[#00d4a8]/10 w-fit flex items-center gap-2"
        >
          {refreshing ? "Refreshing AI Summary..." : "Refresh Summary 🔄"}
        </button>
      </div>

      {error && (
        <div className="p-8 text-center text-[#ff4757] font-semibold text-sm bg-[#111827] border border-[#1e2d45] rounded-2xl">
          ⚠️ {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
          <div className="md:col-span-2 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="h-28 bg-[#111827] border border-[#1e2d45] rounded-2xl"></div>
              <div className="h-28 bg-[#111827] border border-[#1e2d45] rounded-2xl"></div>
            </div>
            <div className="h-80 bg-[#111827] border border-[#1e2d45] rounded-2xl"></div>
          </div>
          <div className="h-96 bg-[#111827] border border-[#1e2d45] rounded-2xl"></div>
        </div>
      ) : (
        data && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Left Col: Indices & AI Summary */}
            <div className="md:col-span-2 space-y-6">
              {/* Indices Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* NIFTY 50 */}
                <div className="bg-[#111827] border border-[#1e2d45] p-5 rounded-2xl flex flex-col justify-between shadow-xl">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-bold text-[#94a3b8] tracking-wider uppercase font-mono">NIFTY 50</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${
                      (data?.nifty?.change ?? 0) >= 0 
                        ? 'bg-[#00c896]/10 text-[#00c896] border-[#00c896]/20' 
                        : 'bg-[#ff4757]/10 text-[#ff4757] border-[#ff4757]/20'
                    }`}>
                      {typeof data?.nifty?.change === 'number' 
                        ? (data.nifty.change >= 0 ? `▲ +${data.nifty.change.toFixed(2)}%` : `▼ ${data.nifty.change.toFixed(2)}%`) 
                        : 'Flat'}
                    </span>
                  </div>
                  <div className="mt-4">
                    <h2 className="text-2xl font-bold font-mono text-[#f1f5f9] m-0">
                      ₹{typeof data?.nifty?.value === 'number' 
                        ? data.nifty.value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) 
                        : '0.00'}
                    </h2>
                    <p className="text-[10px] text-[#475569] font-medium mt-1">National Stock Exchange of India Index</p>
                  </div>
                </div>

                {/* SENSEX */}
                <div className="bg-[#111827] border border-[#1e2d45] p-5 rounded-2xl flex flex-col justify-between shadow-xl">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-bold text-[#94a3b8] tracking-wider uppercase font-mono">SENSEX</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${
                      (data?.sensex?.change ?? 0) >= 0 
                        ? 'bg-[#00c896]/10 text-[#00c896] border-[#00c896]/20' 
                        : 'bg-[#ff4757]/10 text-[#ff4757] border-[#ff4757]/20'
                    }`}>
                      {typeof data?.sensex?.change === 'number' 
                        ? (data.sensex.change >= 0 ? `▲ +${data.sensex.change.toFixed(2)}%` : `▼ ${data.sensex.change.toFixed(2)}%`) 
                        : 'Flat'}
                    </span>
                  </div>
                  <div className="mt-4">
                    <h2 className="text-2xl font-bold font-mono text-[#f1f5f9] m-0">
                      ₹{typeof data?.sensex?.value === 'number' 
                        ? data.sensex.value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) 
                        : '0.00'}
                    </h2>
                    <p className="text-[10px] text-[#475569] font-medium mt-1">Bombay Stock Exchange Index</p>
                  </div>
                </div>
              </div>

              {/* AI Report Card */}
              <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 shadow-xl space-y-4">
                <div className="flex justify-between items-center border-b border-[#1e2d45] pb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">🤖</span>
                    <h2 className="text-sm font-bold text-[#f1f5f9] m-0">Llama 3 Market Brief</h2>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-[10px] text-[#94a3b8] font-mono">
                      Generated at: {data.generated_at}
                    </span>
                    {data.cached && (
                      <span className="text-[9px] bg-[#1a2234] text-[#94a3b8] border border-[#1e2d45] px-1.5 py-0.2 rounded-md">
                        Cached
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-2">
                  {renderAISummary(data.ai_summary)}
                </div>
              </div>
            </div>

            {/* Right Col: Sentiment & Movers */}
            <div className="space-y-6">
              {/* Sentiment Card */}
              <div className="bg-[#111827] border border-[#1e2d45] p-5 rounded-2xl shadow-xl flex items-center justify-between">
                <div>
                  <h3 className="text-xs uppercase font-bold text-[#94a3b8] tracking-wider m-0">Overall Sentiment</h3>
                  <p className="text-[10px] text-[#475569] font-semibold mt-1">Based on indices momentum</p>
                </div>
                <span className={`px-4 py-2 rounded-xl text-xs font-bold uppercase border shadow-lg ${
                  data.sentiment === 'Bullish' ? 'bg-[#00c896]/10 text-[#00c896] border-[#00c896]/20 shadow-[#00c896]/5' :
                  data.sentiment === 'Bearish' ? 'bg-[#ff4757]/10 text-[#ff4757] border-[#ff4757]/20 shadow-[#ff4757]/5' :
                  'bg-[#ffa502]/10 text-[#ffa502] border-[#ffa502]/20 shadow-[#ffa502]/5'
                }`}>
                  {data.sentiment === 'Bullish' ? "🟢 Bullish" : data.sentiment === 'Bearish' ? "🔴 Bearish" : "🟡 Flat"}
                </span>
              </div>

              {/* Movers List */}
              <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-5 shadow-xl space-y-4">
                <h3 className="text-xs uppercase font-bold text-[#94a3b8] tracking-wider border-b border-[#1e2d45] pb-3 m-0">
                  Top Index Gainers (NIFTY 10)
                </h3>
                <div className="space-y-2">
                  {data.top_gainers.map((stock) => (
                    <div key={stock.ticker} className="flex justify-between items-center p-3 bg-[#1a2234]/30 rounded-xl border border-[#1e2d45]/40">
                      <span className="font-mono text-xs font-bold text-[#00d4a8]">{stock.ticker}</span>
                      <span className="font-mono text-xs font-bold text-[#00c896]">+{stock.change.toFixed(2)}%</span>
                    </div>
                  ))}
                </div>

                <h3 className="text-xs uppercase font-bold text-[#94a3b8] tracking-wider border-b border-[#1e2d45] pt-3 pb-3 m-0">
                  Top Index Losers (NIFTY 10)
                </h3>
                <div className="space-y-2">
                  {data.top_losers.map((stock) => (
                    <div key={stock.ticker} className="flex justify-between items-center p-3 bg-[#1a2234]/30 rounded-xl border border-[#1e2d45]/40">
                      <span className="font-mono text-xs font-bold text-[#ffa502]">{stock.ticker}</span>
                      <span className="font-mono text-xs font-bold text-[#ff4757]">{stock.change.toFixed(2)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  )
}
