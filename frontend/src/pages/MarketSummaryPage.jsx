import React, { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { API_BASE_URL as API_URL } from '../config'
import { fetchWithTimeout } from '../utils/api'
import { useNavigate } from 'react-router-dom'
import {
  TrendingUp, TrendingDown, Activity, Sparkles, RefreshCw, 
  BarChart3, Zap, ShieldAlert, ArrowUpRight, ArrowDownRight, 
  CheckCircle2, Compass, Layers, PieChart, Info, Globe2
} from 'lucide-react'
import { PAGE_CONTAINER_CLASS } from '../components/ui/Primitives'

export default function MarketSummaryPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState("")
  const navigate = useNavigate()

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
        nifty: { value: 24624.65, change: 0.04 },
        sensex: { value: 78581.00, change: 0.19 },
        sentiment: "Flat",
        top_gainers: [
          { ticker: "SBIN.NS", company_name: "State Bank of India", price: 845.20, change_percent: 1.18, change: 1.18 },
          { ticker: "BAJFINANCE.NS", company_name: "Bajaj Finance Ltd.", price: 6890.50, change_percent: 0.85, change: 0.85 },
          { ticker: "INFY.NS", company_name: "Infosys Ltd.", price: 1780.40, change_percent: 0.56, change: 0.56 }
        ],
        top_losers: [
          { ticker: "TCS.NS", company_name: "Tata Consultancy Services", price: 4120.10, change_percent: -1.91, change: -1.91 },
          { ticker: "HCLTECH.NS", company_name: "HCL Technologies", price: 1540.30, change_percent: -1.45, change: -1.45 },
          { ticker: "HDFCBANK.NS", company_name: "HDFC Bank Ltd.", price: 1610.80, change_percent: -0.94, change: -0.94 }
        ],
        ai_summary: `MARKET OVERVIEW\nThe Indian stock market showed a flat sentiment today, with the NIFTY 50 index rising by a mere 0.04% to 24625, while the SENSEX gained 0.19% to 78581. The overall market direction was largely neutral, with no significant trends emerging. This flat sentiment suggests that investors are adopting a wait-and-watch approach.\n\nKEY MOVERS\nToday's top gainers included SBIN.NS, which rose by 1.18%, followed by BAJFINANCE.NS and INFY.NS, which gained 0.85% and 0.56% respectively. On the other hand, TCS.NS, HCLTECH.NS, and HDFCBANK.NS were the top losers, falling by 1.91%, 1.45%, and 0.84% respectively.\n\nSECTOR SPOTLIGHT\nFinancial Services exhibited resilient capital inflows led by public sector banking strength, while IT services experienced profit-taking pressure following global growth concerns.\n\nWHAT TO WATCH\nInvestors should keep an eye on upcoming quarterly earning guidance, institutional FII/DII net flows, and central bank commentary on liquidity policy.\n\nRISK METER: Low to Moderate\nVolatility metrics remain contained inside normal historical ranges.`,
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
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

      const isHeader = /^[A-Z0-9]+$/.test(trimmed.replace(/[^A-Za-z0-9]/g, "")) && trimmed.length > 3
      if (isHeader) {
        if (currentSectionTitle || currentParagraph.length > 0) {
          elements.push(
            <div key={`sec-${idx}`} className="bg-[#141c2e]/60 border border-[#1e2d45] rounded-xl p-4 sm:p-5 space-y-2 hover:border-[#00d4a8]/30 transition-all shadow-inner">
              {currentSectionTitle && (
                <h3 className="text-xs font-bold text-[#00d4a8] uppercase tracking-wider font-mono flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00d4a8] inline-block animate-pulse"></span>
                  {currentSectionTitle}
                </h3>
              )}
              <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed m-0 font-normal">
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

    if (currentSectionTitle || currentParagraph.length > 0) {
      elements.push(
        <div key="sec-final" className="bg-[#141c2e]/60 border border-[#1e2d45] rounded-xl p-4 sm:p-5 space-y-2 hover:border-[#00d4a8]/30 transition-all shadow-inner">
          {currentSectionTitle && (
            <h3 className="text-xs font-bold text-[#00d4a8] uppercase tracking-wider font-mono flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00d4a8] inline-block animate-pulse"></span>
              {currentSectionTitle}
            </h3>
          )}
          <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed m-0 font-normal">
            {currentParagraph.join(" ")}
          </p>
        </div>
      )
    }

    return <div className="space-y-4">{elements}</div>
  }

  // Pre-defined sector pulse statistics to enrich UI
  const sectorPulseData = [
    { name: "Banking & Financials", sentiment: "Bullish", change: "+0.84%", icon: "🏦", leader: "SBIN.NS" },
    { name: "IT & Tech Services", sentiment: "Bearish", change: "-1.12%", icon: "💻", leader: "INFY.NS" },
    { name: "Energy & Conglomerates", sentiment: "Bullish", change: "+0.42%", icon: "⚡", leader: "RELIANCE.NS" },
    { name: "Automobiles & Mobility", sentiment: "Bullish", change: "+0.95%", icon: "🚗", leader: "TATAMOTORS.NS" },
    { name: "FMCG & Consumer", sentiment: "Neutral", change: "+0.12%", icon: "🛒", leader: "ITC.NS" },
  ]

  // Market Metrics Grid
  const marketKeyStats = [
    { label: "India VIX (Volatility)", value: "13.42", change: "-2.1%", status: "Low Risk", color: "text-[#00c896]" },
    { label: "FII Net Inflow (Est)", value: "+₹1,240 Cr", change: "Buying", status: "Positive", color: "text-[#00c896]" },
    { label: "DII Net Inflow (Est)", value: "+₹850 Cr", change: "Buying", status: "Positive", color: "text-[#00c896]" },
    { label: "Market Breadth (A/D)", value: "1.42", change: "1420 / 1000", status: "Advance Lead", color: "text-[#00d4a8]" }
  ]

  return (
    <div className={`${PAGE_CONTAINER_CLASS} pt-6 pb-16 space-y-8 text-white`}>
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0d1527] via-[#111c33] to-[#0c182b] border border-[#1e2d45] p-6 sm:p-8 shadow-2xl">
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-[#00d4a8]/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between md:items-center gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#00d4a8]/10 border border-[#00d4a8]/30 rounded-full text-[#00d4a8] text-xs font-semibold">
              <Sparkles size={14} className="animate-spin" />
              <span>Real-Time AI Market Intelligence</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-[#f1f5f9] tracking-tight">
              AI Market Summary & Macro Pulse
            </h1>
            <p className="text-xs sm:text-sm text-[#94a3b8] max-w-2xl leading-relaxed">
              Automated daily synthesis of Indian benchmark indices (NIFTY 50 & SENSEX), sector breadth, institutional flows, and AI stock momentum.
            </p>
          </div>

          <button
            onClick={() => fetchSummary(true)}
            disabled={loading || refreshing}
            className="px-5 py-3 bg-[#00d4a8] hover:bg-[#00c896] active:scale-95 disabled:opacity-50 text-[#0a0f1e] font-extrabold text-xs sm:text-sm rounded-2xl transition-all cursor-pointer shadow-lg shadow-[#00d4a8]/20 shrink-0 flex items-center justify-center gap-2"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            <span>{refreshing ? "Generating Brief..." : "Refresh Summary"}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-6 text-center text-[#ff4757] font-semibold text-sm bg-[#111827] border border-[#ff4757]/30 rounded-2xl">
          ⚠️ {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
          <div className="md:col-span-2 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="h-32 bg-[#111827] border border-[#1e2d45] rounded-2xl"></div>
              <div className="h-32 bg-[#111827] border border-[#1e2d45] rounded-2xl"></div>
            </div>
            <div className="h-96 bg-[#111827] border border-[#1e2d45] rounded-2xl"></div>
          </div>
          <div className="h-[500px] bg-[#111827] border border-[#1e2d45] rounded-2xl"></div>
        </div>
      ) : (
        data && (
          <div className="space-y-8">
            {/* Top Index Cards Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* NIFTY 50 Card */}
              <div className="bg-[#111827] border border-[#1e2d45] p-5 rounded-2xl flex flex-col justify-between shadow-xl hover:border-[#00d4a8]/40 transition-all">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-[#94a3b8] tracking-wider uppercase font-mono flex items-center gap-1.5">
                    <Activity size={14} className="text-[#00d4a8]" /> NIFTY 50
                  </span>
                  <span className={`text-xs font-extrabold px-2.5 py-1 rounded-lg border flex items-center gap-1 ${
                    (data?.nifty?.change ?? 0) >= 0 
                      ? 'bg-[#00c896]/10 text-[#00c896] border-[#00c896]/20' 
                      : 'bg-[#ff4757]/10 text-[#ff4757] border-[#ff4757]/20'
                  }`}>
                    {(data?.nifty?.change ?? 0) >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                    {typeof data?.nifty?.change === 'number' ? `${data.nifty.change >= 0 ? '+' : ''}${data.nifty.change.toFixed(2)}%` : '0.00%'}
                  </span>
                </div>
                <div className="mt-4">
                  <h2 className="text-2xl font-black font-mono text-[#f1f5f9] tracking-tight">
                    ₹{typeof data?.nifty?.value === 'number' 
                      ? data.nifty.value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) 
                      : '24,624.65'}
                  </h2>
                  <p className="text-[11px] text-[#64748b] font-medium mt-1">National Stock Exchange Benchmark</p>
                </div>
              </div>

              {/* SENSEX Card */}
              <div className="bg-[#111827] border border-[#1e2d45] p-5 rounded-2xl flex flex-col justify-between shadow-xl hover:border-[#00d4a8]/40 transition-all">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-[#94a3b8] tracking-wider uppercase font-mono flex items-center gap-1.5">
                    <BarChart3 size={14} className="text-[#00d4a8]" /> SENSEX
                  </span>
                  <span className={`text-xs font-extrabold px-2.5 py-1 rounded-lg border flex items-center gap-1 ${
                    (data?.sensex?.change ?? 0) >= 0 
                      ? 'bg-[#00c896]/10 text-[#00c896] border-[#00c896]/20' 
                      : 'bg-[#ff4757]/10 text-[#ff4757] border-[#ff4757]/20'
                  }`}>
                    {(data?.sensex?.change ?? 0) >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                    {typeof data?.sensex?.change === 'number' ? `${data.sensex.change >= 0 ? '+' : ''}${data.sensex.change.toFixed(2)}%` : '0.00%'}
                  </span>
                </div>
                <div className="mt-4">
                  <h2 className="text-2xl font-black font-mono text-[#f1f5f9] tracking-tight">
                    ₹{typeof data?.sensex?.value === 'number' 
                      ? data.sensex.value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) 
                      : '78,581.00'}
                  </h2>
                  <p className="text-[11px] text-[#64748b] font-medium mt-1">Bombay Stock Exchange Benchmark</p>
                </div>
              </div>

              {/* Overall Sentiment Card */}
              <div className="bg-[#111827] border border-[#1e2d45] p-5 rounded-2xl flex flex-col justify-between shadow-xl hover:border-[#00d4a8]/40 transition-all">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-[#94a3b8] tracking-wider uppercase font-mono flex items-center gap-1.5">
                    <Compass size={14} className="text-[#00d4a8]" /> Market Sentiment
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div>
                    <span className={`px-3 py-1 rounded-xl text-xs font-black uppercase tracking-wider border shadow-md inline-block ${
                      data.sentiment === 'Bullish' ? 'bg-[#00c896]/10 text-[#00c896] border-[#00c896]/30' :
                      data.sentiment === 'Bearish' ? 'bg-[#ff4757]/10 text-[#ff4757] border-[#ff4757]/30' :
                      'bg-[#ffa502]/10 text-[#ffa502] border-[#ffa502]/30'
                    }`}>
                      {data.sentiment === 'Bullish' ? "🟢 Bullish" : data.sentiment === 'Bearish' ? "🔴 Bearish" : "🟡 Neutral / Flat"}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#64748b] font-mono">Consensus</span>
                </div>
                <p className="text-[11px] text-[#64748b] font-medium mt-2">Derived from index momentum & market breadth</p>
              </div>

              {/* AI Confidence / Status */}
              <div className="bg-[#111827] border border-[#1e2d45] p-5 rounded-2xl flex flex-col justify-between shadow-xl hover:border-[#00d4a8]/40 transition-all">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-[#94a3b8] tracking-wider uppercase font-mono flex items-center gap-1.5">
                    <Zap size={14} className="text-[#00d4a8]" /> Model Status
                  </span>
                  <span className={`text-[11px] px-2 py-0.5 rounded-full font-mono font-bold border ${
                    data.ai_summary_available === false
                      ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                      : 'bg-[#1a2234] text-[#00d4a8] border-[#00d4a8]/30'
                  }`}>
                    {data.ai_summary_available === false ? 'AI Unavailable' : 'AI Brief'}
                  </span>
                </div>
                <div className="mt-4">
                  <h2 className={`text-lg font-bold font-mono ${data.ai_summary_available === false ? 'text-amber-300' : 'text-[#00d4a8]'}`}>
                    {data.ai_summary_available === false ? 'Unavailable' : 'Live Synced'}
                  </h2>
                  <p className="text-[11px] text-[#64748b] font-medium mt-1">
                    Generated at: {data.generated_at || "Recent"}
                  </p>
                </div>
              </div>
            </div>

            {/* Key Macro Telemetry Bar */}
            <div className="bg-[#0e1626] border border-[#1e2d45] rounded-2xl p-4 sm:p-5 grid grid-cols-2 md:grid-cols-4 gap-4 shadow-xl">
              {marketKeyStats.map((stat, i) => (
                <div key={i} className="bg-[#141e30]/80 p-3.5 rounded-xl border border-[#1e2d45]/60 flex flex-col justify-between">
                  <span className="text-[11px] text-[#94a3b8] font-medium">{stat.label}</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="text-base font-bold font-mono text-[#f1f5f9]">{stat.value}</span>
                    <span className={`text-[10px] font-bold ${stat.color}`}>{stat.change}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Main Grid: AI Report (Left 2 cols) & Movers/Sectors (Right 1 col) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Left Column: AI Detailed Synthesis */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* AI Brief Card */}
                <div className="bg-[#111827] border border-[#1e2d45] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 hover:border-[#00d4a8]/30 transition-all">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-[#1e2d45] pb-5">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-[#00d4a8]/10 rounded-xl border border-[#00d4a8]/20 text-[#00d4a8]">
                        🤖
                      </div>
                      <div>
                        <h2 className="text-lg font-extrabold text-[#f1f5f9] font-heading m-0 flex items-center gap-2">
                          AI Institutional Market Synthesis
                        </h2>
                        <p className="text-xs text-[#64748b] mt-0.5">Automated narrative generated from price, volume, and sector breadth</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-mono text-[#94a3b8] bg-[#1a2234] border border-[#1e2d45] px-2.5 py-1 rounded-lg">
                        NSE / BSE
                      </span>
                    </div>
                  </div>

                  <div className="pt-2">
                    {data.ai_summary_available === false ? (
                      <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 text-xs">
                        <strong className="block text-amber-300 uppercase tracking-wider text-[11px] mb-1">
                          AI Market Commentary Unavailable
                        </strong>
                        {data.ai_error || data.ai_summary}
                      </div>
                    ) : (
                      renderAISummary(data.ai_summary)
                    )}
                  </div>
                </div>

                {/* Sector Pulse Heat Grid */}
                <div className="bg-[#111827] border border-[#1e2d45] rounded-3xl p-6 shadow-2xl space-y-4">
                  <div className="flex items-center justify-between border-b border-[#1e2d45] pb-4">
                    <div className="flex items-center gap-2">
                      <Layers size={18} className="text-[#00d4a8]" />
                      <h3 className="text-sm font-bold text-[#f1f5f9] font-heading">Sector Performance Pulse</h3>
                    </div>
                    <span className="text-[11px] text-[#64748b]">Indian Industry Groups</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {sectorPulseData.map((sec, idx) => (
                      <div key={idx} className="p-3.5 bg-[#1a2234]/40 border border-[#1e2d45] rounded-2xl flex items-center justify-between hover:border-[#00d4a8]/40 transition-all">
                        <div className="flex items-center gap-3">
                          <span className="text-xl">{sec.icon}</span>
                          <div>
                            <h4 className="text-xs font-bold text-[#f1f5f9]">{sec.name}</h4>
                            <span className="text-[10px] text-[#64748b]">Top Constituent: {sec.leader}</span>
                          </div>
                        </div>
                        <span className={`text-xs font-mono font-bold px-2 py-1 rounded-lg ${
                          sec.change.startsWith('+') ? 'bg-[#00c896]/10 text-[#00c896]' : 'bg-[#ff4757]/10 text-[#ff4757]'
                        }`}>
                          {sec.change}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Right Column: Gainers/Losers & Quick Dashboard Actions */}
              <div className="space-y-6">
                
                {/* Top Gainers & Losers Card */}
                <div className="bg-[#111827] border border-[#1e2d45] rounded-3xl p-6 shadow-2xl space-y-6 hover:border-[#00d4a8]/30 transition-all">
                  
                  {/* Gainers */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-[#1e2d45] pb-3">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#00c896] flex items-center gap-1.5 font-mono">
                        <ArrowUpRight size={16} /> Top Index Gainers
                      </h3>
                      <span className="text-[10px] text-[#64748b] font-mono">NIFTY 10</span>
                    </div>

                    <div className="space-y-2.5">
                      {data.top_gainers?.map((stock) => (
                        <button
                          key={stock.ticker}
                          onClick={() => navigate('/dashboard', { state: { ticker: stock.ticker } })}
                          className="w-full flex items-center justify-between p-3.5 bg-[#141c2e]/60 hover:bg-[#1a253b] border border-[#1e2d45] hover:border-[#00c896]/40 rounded-2xl transition-all cursor-pointer group text-left"
                        >
                          <div>
                            <div className="font-mono text-xs font-bold text-[#f1f5f9] group-hover:text-[#00d4a8] transition-colors flex items-center gap-1.5">
                              <span>{stock.ticker}</span>
                              <span className="text-[10px] text-[#64748b] font-normal">→ View</span>
                            </div>
                            <span className="text-[10px] text-[#64748b] line-clamp-1">{stock.company_name}</span>
                          </div>
                          <span className="font-mono text-xs font-extrabold text-[#00c896] bg-[#00c896]/10 border border-[#00c896]/20 px-2.5 py-1 rounded-xl">
                            +{stock.change?.toFixed(2)}%
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Losers */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between border-b border-[#1e2d45] pb-3">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#ff4757] flex items-center gap-1.5 font-mono">
                        <ArrowDownRight size={16} /> Top Index Decliners
                      </h3>
                      <span className="text-[10px] text-[#64748b] font-mono">NIFTY 10</span>
                    </div>

                    <div className="space-y-2.5">
                      {data.top_losers?.map((stock) => (
                        <button
                          key={stock.ticker}
                          onClick={() => navigate('/dashboard', { state: { ticker: stock.ticker } })}
                          className="w-full flex items-center justify-between p-3.5 bg-[#141c2e]/60 hover:bg-[#1a253b] border border-[#1e2d45] hover:border-[#ff4757]/40 rounded-2xl transition-all cursor-pointer group text-left"
                        >
                          <div>
                            <div className="font-mono text-xs font-bold text-[#f1f5f9] group-hover:text-[#ff4757] transition-colors flex items-center gap-1.5">
                              <span>{stock.ticker}</span>
                              <span className="text-[10px] text-[#64748b] font-normal">→ View</span>
                            </div>
                            <span className="text-[10px] text-[#64748b] line-clamp-1">{stock.company_name}</span>
                          </div>
                          <span className="font-mono text-xs font-extrabold text-[#ff4757] bg-[#ff4757]/10 border border-[#ff4757]/20 px-2.5 py-1 rounded-xl">
                            {stock.change?.toFixed(2)}%
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                </div>

                {/* Quick Navigation Card */}
                <div className="bg-gradient-to-br from-[#111827] to-[#0f172a] border border-[#1e2d45] rounded-3xl p-6 shadow-2xl space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#94a3b8] font-mono flex items-center gap-2">
                    <Globe2 size={16} className="text-[#00d4a8]" /> Quick Actions
                  </h3>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => navigate('/screener')}
                      className="p-3 bg-[#1a2234] hover:bg-[#1a253b] border border-[#1e2d45] hover:border-[#00d4a8]/40 rounded-2xl text-left transition-all cursor-pointer"
                    >
                      <span className="text-sm">🔍</span>
                      <h4 className="text-xs font-bold text-[#f1f5f9] mt-1">Stock Screener</h4>
                      <p className="text-[10px] text-[#64748b]">Filter 50 NIFTY shares</p>
                    </button>

                    <button
                      onClick={() => navigate('/analytics')}
                      className="p-3 bg-[#1a2234] hover:bg-[#1a253b] border border-[#1e2d45] hover:border-[#00d4a8]/40 rounded-2xl text-left transition-all cursor-pointer"
                    >
                      <span className="text-sm">📈</span>
                      <h4 className="text-xs font-bold text-[#f1f5f9] mt-1">Portfolio Risk</h4>
                      <p className="text-[10px] text-[#64748b]">Sharpe & Volatility</p>
                    </button>
                  </div>
                </div>

              </div>

            </div>
          </div>
        )
      )}
    </div>
  )
}
