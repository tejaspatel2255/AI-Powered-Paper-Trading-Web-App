import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { fetchWithTimeout } from '../utils/api'

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000"

export default function HeatmapPage() {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const fetchHeatmap = async () => {
      setLoading(true)
      setError("")
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const token = session?.access_token
        if (!token) return

        const res = await fetchWithTimeout(`${API_URL}/api/heatmap`, {
          headers: { Authorization: "Bearer " + token }
        })
        if (res.ok) {
          const result = await res.json()
          setData(result)
        } else {
          setError("Failed to fetch market heatmap data")
        }
      } catch (err) {
        console.error(err)
        setError("An error occurred while loading the heatmap data.")
      } finally {
        setLoading(false)
      }
    }

    fetchHeatmap()
  }, [])

  // Helper to determine color class based on daily change
  const getColorClass = (change) => {
    if (change > 2.0) return "bg-[#00c896] text-[#0a0f1e]"
    if (change > 0.0) return "bg-[#00c896]/20 text-[#00c896] border-[#00c896]/30"
    if (change === 0.0) return "bg-[#1a2234] text-[#94a3b8] border-[#1e2d45]"
    if (change >= -2.0) return "bg-[#ff4757]/20 text-[#ff4757] border-[#ff4757]/30"
    return "bg-[#ff4757] text-white"
  }

  return (
    <div className="max-w-6xl mx-auto px-4 pb-12 space-y-8 text-white">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#00d4a8]/10 rounded-xl text-[#00d4a8] border border-[#00d4a8]/20">
            🟩
          </div>
          <div>
            <h1 className="text-2xl font-bold font-heading text-[#f1f5f9] tracking-tight m-0">
              NSE Sector Heatmap
            </h1>
            <p className="text-xs text-[#94a3b8] mt-1">
              Visual performance representation of NIFTY stocks categorized by sector and colored by daily percentage changes.
            </p>
          </div>
        </div>

        {data && (
          <div className="flex items-center gap-3 bg-[#111827] border border-[#1e2d45] px-4 py-2 rounded-xl shadow-md">
            <div>
              <span className="text-[10px] uppercase font-bold text-[#94a3b8] tracking-wider block">Avg Market Change</span>
              <span className={`font-mono text-sm font-bold ${data.market_change >= 0 ? 'text-[#00c896]' : 'text-[#ff4757]'}`}>
                {data.market_change >= 0 ? `▲ +${data.market_change.toFixed(2)}%` : `▼ ${data.market_change.toFixed(2)}%`}
              </span>
            </div>
            <div className="border-l border-[#1e2d45] pl-3 text-[10px] text-[#475569] font-mono leading-tight">
              Generated:<br/>{data.generated_at}
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="p-8 text-center text-[#ff4757] font-semibold text-sm bg-[#111827] border border-[#1e2d45] rounded-2xl">
          ⚠️ {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
          {[1, 2, 4, 5].map((idx) => (
            <div key={idx} className="h-64 bg-[#111827] border border-[#1e2d45] rounded-2xl p-5 space-y-4">
              <div className="h-4 bg-[#1a2234] rounded w-1/3"></div>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 4, 5, 6, 7, 8].map(j => (
                  <div key={j} className="h-12 bg-[#1a2234] rounded-lg"></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        data && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {data.sectors.map((sec) => (
              <div key={sec.name} className="bg-[#111827] border border-[#1e2d45] p-5 rounded-2xl shadow-xl flex flex-col justify-between gap-4">
                {/* Sector Header */}
                <div className="flex justify-between items-center border-b border-[#1e2d45]/40 pb-3">
                  <h3 className="text-sm font-bold text-[#f1f5f9] m-0">{sec.name}</h3>
                  <span className={`font-mono text-xs font-bold ${sec.avg_change >= 0 ? 'text-[#00c896]' : 'text-[#ff4757]'}`}>
                    {sec.avg_change >= 0 ? `+${sec.avg_change.toFixed(2)}%` : `${sec.avg_change.toFixed(2)}%`}
                  </span>
                </div>

                {/* Heatmap Grid */}
                <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2">
                  {sec.stocks.map((stock) => (
                    <div
                      key={stock.ticker}
                      onClick={() => navigate('/dashboard', { state: { ticker: stock.ticker } })}
                      title={`${stock.ticker} - ₹${stock.current_price.toFixed(2)}`}
                      className={`p-3 rounded-lg border text-center cursor-pointer transition-all hover:scale-105 ${getColorClass(stock.change_percent)}`}
                    >
                      <div className="font-mono font-bold text-[10px] tracking-tight">{stock.short_name}</div>
                      <div className="font-mono text-[9px] font-semibold mt-1">
                        {stock.change_percent >= 0 ? `+${stock.change_percent.toFixed(1)}%` : `${stock.change_percent.toFixed(1)}%`}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Legend Map */}
      <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-4 flex flex-wrap justify-center items-center gap-6 text-[10px] font-bold text-[#94a3b8] tracking-wider uppercase font-mono shadow-md">
        <span>Legend:</span>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-[#ff4757]" />
          <span>&lt; -2%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-[#ff4757]/20 border border-[#ff4757]/30" />
          <span>-2% to 0%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-[#1a2234] border border-[#1e2d45]" />
          <span>0%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-[#00c896]/20 border border-[#00c896]/30" />
          <span>0% to +2%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-[#00c896]" />
          <span>&gt; +2%</span>
        </div>
      </div>
    </div>
  )
}
