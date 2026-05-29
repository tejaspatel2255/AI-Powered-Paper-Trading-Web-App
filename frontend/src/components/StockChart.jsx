import React, { useState } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar
} from 'recharts'

export default function StockChart({ chartData, isUp }) {
  const [chartType, setChartType] = useState('area') // 'area' or 'line'
  
  if (!chartData || chartData.length === 0) {
    return (
      <div className="h-[360px] flex items-center justify-center border border-white/5 rounded-xl bg-slate-900/20 text-slate-400">
        No chart data available
      </div>
    )
  }

  // Detect if the dataset is intraday (span of less than 2 days)
  const firstDate = chartData[0]?.date ? new Date(chartData[0].date) : null
  const lastDate = chartData[chartData.length - 1]?.date ? new Date(chartData[chartData.length - 1].date) : null
  const isIntraday = firstDate && lastDate && (lastDate - firstDate < 2 * 24 * 60 * 60 * 1000)

  // Determine colors based on price change
  const colorPrimary = isUp ? '#10b981' : '#f43f5e'
  const gradientId = isUp ? 'colorUp' : 'colorDown'

  // Format Y-Axis values to standard Indian formatting
  const formatYAxis = (val) => {
    return `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      const date = new Date(data.date)
      const formattedLabel = isIntraday 
        ? date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) + ' ' + date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })
        : date.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })

      return (
        <div className="glass-panel p-3 border border-white/10 text-xs shadow-2xl bg-slate-950/90 rounded-lg">
          <p className="text-emerald-400 font-semibold mb-2">{formattedLabel}</p>
          <div className="space-y-1">
            <p className="text-slate-200">
              Close: <span className="font-bold text-white">₹{data.close.toFixed(2)}</span>
            </p>
            <p className="text-slate-300">
              Open: <span className="text-slate-200">₹{data.open.toFixed(2)}</span>
            </p>
            <p className="text-slate-300">
              High: <span className="text-emerald-400">₹{data.high.toFixed(2)}</span>
            </p>
            <p className="text-slate-300">
              Low: <span className="text-rose-400">₹{data.low.toFixed(2)}</span>
            </p>
            <p className="text-slate-400">
              Volume: <span className="text-slate-200">{data.volume.toLocaleString('en-IN')}</span>
            </p>
          </div>
        </div>
      )
    }
    return null
  }

  return (
    <div className="space-y-4">
      {/* Price Chart */}
      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 5, left: 10, bottom: 0 }}>
            <defs>
              <linearGradient id="colorUp" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorDown" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
            <XAxis 
              dataKey="date" 
              stroke="#64748b" 
              fontSize={10}
              tickLine={false}
              axisLine={false}
              dy={10}
              tickFormatter={(dateStr) => {
                const date = new Date(dateStr)
                if (isIntraday) {
                  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })
                }
                return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
              }}
            />
            <YAxis 
              stroke="#64748b" 
              fontSize={10}
              tickLine={false}
              axisLine={false}
              domain={['auto', 'auto']}
              tickFormatter={formatYAxis}
              orientation="right"
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255, 255, 255, 0.1)', strokeWidth: 1 }} />
            <Area 
              type="monotone" 
              dataKey="close" 
              stroke={colorPrimary} 
              strokeWidth={2.5}
              fillOpacity={1} 
              fill={`url(#${gradientId})`} 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Volume Chart */}
      <div className="h-[80px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 0, right: 5, left: 10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
            <XAxis dataKey="date" hide={true} />
            <Tooltip 
              cursor={{ fill: 'rgba(255,255,255,0.03)' }}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="glass-panel p-2 border border-white/10 text-xs">
                      <p className="text-slate-400">
                        Volume: <span className="font-semibold text-white">{payload[0].value.toLocaleString('en-IN')}</span>
                      </p>
                    </div>
                  )
                }
                return null
              }}
            />
            <Bar 
              dataKey="volume" 
              fill={colorPrimary} 
              opacity={0.3} 
              radius={[2, 2, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
