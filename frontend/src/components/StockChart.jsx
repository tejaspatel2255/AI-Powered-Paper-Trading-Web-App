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

// Custom shape component to render candlestick body and high/low wicks
const CandlestickShape = (props) => {
  const { x, y, width, height, payload, yDomain } = props
  if (!payload || payload.open === undefined || payload.close === undefined || payload.high === undefined || payload.low === undefined) {
    return null
  }
  
  const open = payload.open
  const close = payload.close
  const high = payload.high
  const low = payload.low
  
  const isUp = close >= open
  const color = isUp ? '#00d4a8' : '#ff4757'
  
  const maxVal = Math.max(open, close)
  const minVal = Math.min(open, close)
  
  // Calculate relative pixel offsets for high and low wicks
  let highWickY = y
  let lowWickY = y + (height || 2)

  if (yDomain && yDomain[1] > yDomain[0]) {
    // Exact SVG canvas Y coordinate calculation using YAxis domain range
    const domainRange = yDomain[1] - yDomain[0]
    const bodyPx = height || 2
    const priceRange = maxVal - minVal
    
    if (priceRange > 0) {
      const pxPerUnit = bodyPx / priceRange
      highWickY = y - (high - maxVal) * pxPerUnit
      lowWickY = (y + bodyPx) + (minVal - low) * pxPerUnit
    }
  }
  
  const centerX = x + width / 2
  const candleHeight = Math.max(height, 2)
  const candleWidth = Math.max(width - 2, 2)
  const candleX = x + (width - candleWidth) / 2

  return (
    <g>
      {/* Wick line: High to Low */}
      <line 
        x1={centerX} 
        y1={highWickY} 
        x2={centerX} 
        y2={lowWickY} 
        stroke={color} 
        strokeWidth={1.5} 
      />
      {/* Body rectangle: Open to Close */}
      <rect 
        x={candleX} 
        y={y} 
        width={candleWidth} 
        height={candleHeight} 
        fill={color} 
        stroke={color}
        strokeWidth={1}
        rx={1}
      />
    </g>
  )
}

export default function StockChart({ chartData, isUp }) {
  const [chartType, setChartType] = useState('candlestick') // 'area' or 'candlestick'
  
  if (!chartData || chartData.length === 0) {
    return (
      <div className="h-[360px] flex items-center justify-center border border-[#1e2d45] rounded-xl bg-[#1a2234]/20 text-[#94a3b8] font-heading font-bold text-xs uppercase tracking-wider">
        No chart data available
      </div>
    )
  }

  // Detect if the dataset is intraday (span of less than 2 days)
  const firstDate = chartData[0]?.date ? new Date(chartData[0].date) : null
  const lastDate = chartData[chartData.length - 1]?.date ? new Date(chartData[chartData.length - 1].date) : null
  const isIntraday = firstDate && lastDate && (lastDate - firstDate < 2 * 24 * 60 * 60 * 1000)

  // Map data to range array for Recharts floating bars in candlestick charts
  const formattedData = chartData.map(item => ({
    ...item,
    openCloseRange: [item.open, item.close]
  }))

  // Determine colors based on price change
  const colorPrimary = isUp ? '#00d4a8' : '#ff4757'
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
        <div className="p-3 border border-[#1e2d45] text-xs shadow-2xl bg-[#0a0f1e]/95 rounded-lg">
          <p className="text-[#00d4a8] font-bold mb-2 font-mono">{formattedLabel}</p>
          <div className="space-y-1">
            <p className="text-[#94a3b8]">
              Close: <span className="font-bold text-[#f1f5f9] font-mono">₹{data.close.toFixed(2)}</span>
            </p>
            <p className="text-[#94a3b8]">
              Open: <span className="text-[#f1f5f9] font-mono">₹{data.open.toFixed(2)}</span>
            </p>
            <p className="text-[#94a3b8]">
              High: <span className="text-[#00d4a8] font-bold font-mono">₹{data.high.toFixed(2)}</span>
            </p>
            <p className="text-[#94a3b8]">
              Low: <span className="text-[#ff4757] font-bold font-mono">₹{data.low.toFixed(2)}</span>
            </p>
            <p className="text-[#475569]">
              Volume: <span className="text-[#94a3b8] font-mono">{data.volume.toLocaleString('en-IN')}</span>
            </p>
          </div>
        </div>
      )
    }
    return null
  }

  // Compute Y-Axis min and max bounds to ensure wicks and candle bodies stay cleanly within view
  const prices = chartData.flatMap(d => [d.low, d.high, d.open, d.close]).filter(v => v !== undefined && !isNaN(v))
  const minPrice = prices.length ? Math.min(...prices) : 0
  const maxPrice = prices.length ? Math.max(...prices) : 100
  const pricePadding = (maxPrice - minPrice) * 0.08 || 10
  const yDomain = [Math.floor(minPrice - pricePadding), Math.ceil(maxPrice + pricePadding)]

  const renderChart = () => {
    if (chartType === 'candlestick') {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={formattedData} margin={{ top: 15, right: 5, left: 10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
            <XAxis 
              dataKey="date" 
              stroke="#475569" 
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
              stroke="#475569" 
              fontSize={10}
              tickLine={false}
              axisLine={false}
              domain={yDomain}
              tickFormatter={formatYAxis}
              orientation="right"
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }} />
            <Bar 
              dataKey="openCloseRange" 
              shape={(props) => <CandlestickShape {...props} yDomain={yDomain} />}
            />
          </BarChart>
        </ResponsiveContainer>
      )
    }

    // Default: AreaChart
    return (
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={formattedData} margin={{ top: 10, right: 5, left: 10, bottom: 0 }}>
          <defs>
            <linearGradient id="colorUp" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00d4a8" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#00d4a8" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorDown" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ff4757" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#ff4757" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
          <XAxis 
            dataKey="date" 
            stroke="#475569" 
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
            stroke="#475569" 
            fontSize={10}
            tickLine={false}
            axisLine={false}
            domain={yDomain}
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
    )
  }

  return (
    <div className="space-y-4 w-full min-w-0">
      {/* Chart Switcher Options */}
      <div className="flex flex-wrap justify-between sm:justify-end items-center gap-2 mb-1 w-full min-w-0">
        <span className="text-[10px] text-[#475569] font-extrabold uppercase tracking-wider mr-1 font-heading">Chart Type:</span>
        <button
          onClick={() => setChartType('area')}
          className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
            chartType === 'area'
              ? 'bg-[#00d4a8]/10 text-[#00d4a8] border-[#00d4a8]/30'
              : 'bg-transparent border-[#1e2d45] text-[#94a3b8] hover:text-[#f1f5f9] hover:border-[#475569]'
          }`}
        >
          📈 Area Chart
        </button>
        <button
          onClick={() => setChartType('candlestick')}
          className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
            chartType === 'candlestick'
              ? 'bg-[#00d4a8]/10 text-[#00d4a8] border-[#00d4a8]/30'
              : 'bg-transparent border-[#1e2d45] text-[#94a3b8] hover:text-[#f1f5f9] hover:border-[#475569]'
          }`}
        >
          🕯️ Candlestick
        </button>
      </div>

      {/* Main Chart Rendering Container */}
      <div className="h-[280px] w-full">
        {renderChart()}
      </div>

      {/* Volume Chart */}
      <div className="h-[80px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={formattedData} margin={{ top: 0, right: 5, left: 10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
            <XAxis dataKey="date" hide={true} />
            <Tooltip 
              cursor={{ fill: 'rgba(255,255,255,0.03)' }}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="p-2 bg-[#0a0f1e]/95 border border-[#1e2d45] text-xs rounded-lg">
                      <p className="text-[#94a3b8]">
                        Volume: <span className="font-bold text-[#f1f5f9] font-mono">{payload[0].value.toLocaleString('en-IN')}</span>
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
