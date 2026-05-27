import React, { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, 
  BarChart, Bar, CartesianGrid 
} from 'recharts'
import { BarChart3, TrendingUp, Award, Flame, Activity, ShieldAlert, Loader2 } from 'lucide-react'

const PIE_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f43f5e', '#14b8a6']

export default function Analytics() {
  const { getToken } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchAnalytics = async () => {
    setLoading(true)
    setError('')
    try {
      const token = await getToken()
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/analytics`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      if (!response.ok) throw new Error('Failed to load portfolio analytics.')
      const result = await response.json()
      setData(result)
    } catch (err) {
      setError(err.message || 'Failed to fetch analytics.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAnalytics()
  }, [])

  if (loading) {
    return (
      <div className="h-[500px] flex flex-col justify-center items-center gap-3">
        <Loader2 className="animate-spin text-emerald-400" size={36} />
        <span className="text-slate-400 text-sm">Computing analytics and building diagrams...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="p-4 bg-red-950/20 border border-red-500/30 rounded-xl text-red-400 text-sm">
          {error}
        </div>
      </div>
    )
  }

  const { stats, sectorAllocation, bestPerformers, worstPerformers, portfolioHistory } = data

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
          <BarChart3 className="text-emerald-400" size={28} />
          Portfolio Analytics
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Gain deeper insights into your trading behaviors, performance, and asset allocations
        </p>
      </div>

      {/* 4 Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
        <div className="glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Trades Made</span>
            <span className="text-2xl font-extrabold text-white mt-1 block">{stats.totalTrades}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20 text-blue-400">
            <Activity size={20} />
          </div>
        </div>

        <div className="glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Win Rate %</span>
            <span className="text-2xl font-extrabold text-white mt-1 block">{stats.winRate.toFixed(1)}%</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 text-emerald-400">
            <Award size={20} />
          </div>
        </div>

        <div className="glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Best Single Trade</span>
            <span className="text-2xl font-extrabold text-emerald-400 mt-1 block">+{stats.bestTrade.toFixed(1)}%</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 text-emerald-400">
            <Flame size={20} />
          </div>
        </div>

        <div className="glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Worst Single Trade</span>
            <span className={`text-2xl font-extrabold mt-1 block ${stats.worstTrade < 0 ? 'text-rose-400' : 'text-white'}`}>
              {stats.worstTrade.toFixed(1)}%
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center border border-rose-500/20 text-rose-400">
            <ShieldAlert size={20} />
          </div>
        </div>
      </div>

      {/* Main Charts Row: Portfolio Value History */}
      <div className="grid grid-cols-1 gap-6 mb-8">
        <div className="glass-panel p-6 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 rounded-2xl">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-6 flex items-center gap-2">
            <TrendingUp size={16} className="text-emerald-400" />
            Net Worth Progression (Last 30 Days)
          </h3>
          <div className="h-80 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={portfolioHistory} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="valGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis 
                  dataKey="date" 
                  stroke="#475569" 
                  tickLine={false} 
                  dy={10}
                />
                <YAxis 
                  stroke="#475569" 
                  tickLine={false} 
                  tickFormatter={(v) => `₹${(v/100000).toFixed(1)}L`}
                  dx={-10}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#090d16', 
                    borderColor: 'rgba(255,255,255,0.08)',
                    borderRadius: '12px',
                    color: '#fff'
                  }}
                  formatter={(val) => [`₹${val.toLocaleString('en-IN')}`, 'Portfolio Value']}
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#10b981" 
                  strokeWidth={2.5}
                  fillOpacity={1} 
                  fill="url(#valGrad)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Grid for Sector Pie & Best vs Worst Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sector Allocation */}
        <div className="glass-panel p-6 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 rounded-2xl flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4">
              Sector Allocation
            </h3>
            {sectorAllocation.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-slate-500 text-xs">
                No active equity holdings to display.
              </div>
            ) : (
              <div className="h-64 w-full flex items-center justify-center text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sectorAllocation}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                      nameKey="sector"
                    >
                      {sectorAllocation.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#090d16', borderColor: 'rgba(255,255,255,0.08)', borderRadius: '12px' }}
                      formatter={(val, name) => [`₹${val.toLocaleString('en-IN')}`, name]}
                    />
                    <Legend 
                      verticalAlign="bottom" 
                      height={36} 
                      iconSize={10} 
                      iconType="circle"
                      formatter={(val, entry, index) => <span className="text-[10px] text-slate-300 font-semibold">{val} ({sectorAllocation[index]?.percentage}%)</span>}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Best vs Worst Performers */}
        <div className="glass-panel p-6 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 rounded-2xl flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4">
              Equities Performance Comparison (%)
            </h3>
            {bestPerformers.length === 0 && worstPerformers.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-slate-500 text-xs">
                No equities in portfolio.
              </div>
            ) : (
              <div className="h-64 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={[...bestPerformers, ...worstPerformers.filter(w => !bestPerformers.some(b => b.ticker === w.ticker))]}
                    margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" horizontal={true} vertical={false} />
                    <XAxis type="number" stroke="#475569" tickLine={false} tickFormatter={(v) => `${v}%`} />
                    <YAxis type="category" dataKey="ticker" stroke="#475569" tickLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#090d16', borderColor: 'rgba(255,255,255,0.08)', borderRadius: '12px' }}
                      formatter={(val) => [`${val}%`, 'Return']}
                    />
                    <Bar dataKey="pnlPercent" radius={[0, 4, 4, 0]}>
                      {[...bestPerformers, ...worstPerformers.filter(w => !bestPerformers.some(b => b.ticker === w.ticker))].map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={entry.pnlPercent >= 0 ? 'rgba(16, 185, 129, 0.85)' : 'rgba(244, 63, 94, 0.85)'} 
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
