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
  Bar,
  Line,
  ComposedChart
} from 'recharts'
import { Activity, Sliders } from 'lucide-react'

// Technical indicator calculation helpers for Recharts
function computeIndicators(data) {
  if (!data || data.length === 0) return []

  const closes = data.map(d => Number(d.close))
  
  // Calculate EMA with full-length fallback
  const calcEMA = (period) => {
    const k = 2 / (period + 1)
    let ema = closes[0]
    return closes.map((val, idx) => {
      if (idx === 0) return val
      ema = val * k + ema * (1 - k)
      return ema
    })
  }

  const ema20 = calcEMA(20)
  const ema50 = calcEMA(50)

  // Calculate Bollinger Bands
  const p = Math.min(20, closes.length)
  const bollingerUpper = []
  const bollingerLower = []
  const bollingerMiddle = []

  for (let i = 0; i < closes.length; i++) {
    const startIdx = Math.max(0, i - p + 1)
    const slice = closes.slice(startIdx, i + 1)
    const mean = slice.reduce((a, b) => a + b, 0) / slice.length
    const stdDev = Math.sqrt(slice.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / slice.length) || 1
    bollingerMiddle.push(mean)
    bollingerUpper.push(mean + 2 * stdDev)
    bollingerLower.push(mean - 2 * stdDev)
  }

  // Calculate RSI
  const rsi = []
  let gainSum = 0
  let lossSum = 0
  const rsiPeriod = Math.min(14, Math.max(2, Math.floor(closes.length / 2)))

  for (let i = 1; i <= rsiPeriod && i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1]
    if (diff >= 0) gainSum += diff
    else lossSum -= diff
  }

  let avgGain = gainSum / rsiPeriod || 0
  let avgLoss = lossSum / rsiPeriod || 0

  rsi.push(...Array(rsiPeriod).fill(50))

  for (let i = rsiPeriod; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1]
    const gain = diff >= 0 ? diff : 0
    const loss = diff < 0 ? -diff : 0
    avgGain = (avgGain * (rsiPeriod - 1) + gain) / rsiPeriod
    avgLoss = (avgLoss * (rsiPeriod - 1) + loss) / rsiPeriod
    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss
    rsi.push(100 - (100 / (1 + rs)))
  }

  // Calculate MACD
  const ema12 = calcEMA(Math.min(12, Math.floor(closes.length / 3) || 1))
  const ema26 = calcEMA(Math.min(26, Math.floor(closes.length / 2) || 1))
  const macdLine = ema12.map((v, idx) => v - ema26[idx])

  const macdSignal = []
  let sigEma = macdLine[0] || 0

  macdLine.forEach((v, idx) => {
    if (idx === 0) {
      macdSignal.push(v)
    } else {
      const k = 2 / (9 + 1)
      sigEma = v * k + sigEma * (1 - k)
      macdSignal.push(sigEma)
    }
  })

  const macdHist = macdLine.map((v, idx) => v - macdSignal[idx])

  return data.map((item, i) => ({
    ...item,
    openCloseRange: [item.open, item.close],
    ema20: ema20[i],
    ema50: ema50[i],
    bbUpper: bollingerUpper[i],
    bbLower: bollingerLower[i],
    bbMiddle: bollingerMiddle[i],
    rsi: rsi[i],
    macd: macdLine[i],
    macdSignal: macdSignal[i],
    macdHist: macdHist[i]
  }))
}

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
  
  let highWickY = y
  let lowWickY = y + (height || 2)

  if (yDomain && yDomain[1] > yDomain[0]) {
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
      <line x1={centerX} y1={highWickY} x2={centerX} y2={lowWickY} stroke={color} strokeWidth={1.5} />
      <rect x={candleX} y={y} width={candleWidth} height={candleHeight} fill={color} stroke={color} strokeWidth={1} rx={1} />
    </g>
  )
}

const ChartTooltip = ({ active, payload, isIntraday, indicators }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload
    const date = new Date(data.date)
    const formattedLabel = isIntraday 
      ? date.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', month: 'short', day: 'numeric' }) + ' ' + date.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false })
      : date.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric', month: 'short', day: 'numeric' })

    return (
      <div className="p-3 border border-[#1e2d45] text-xs shadow-2xl bg-[#0a0f1e]/95 rounded-lg">
        <p className="text-[#00d4a8] font-bold mb-2 font-mono">{formattedLabel}</p>
        <div className="space-y-1 font-mono">
          <p className="text-[#94a3b8]">Close: <span className="font-bold text-[#f1f5f9]">₹{data.close.toFixed(2)}</span></p>
          <p className="text-[#94a3b8]">Open: <span className="text-[#f1f5f9]">₹{data.open.toFixed(2)}</span></p>
          <p className="text-[#94a3b8]">High: <span className="text-[#00d4a8] font-bold">₹{data.high.toFixed(2)}</span></p>
          <p className="text-[#94a3b8]">Low: <span className="text-[#ff4757] font-bold">₹{data.low.toFixed(2)}</span></p>
          {indicators?.ema20 && data.ema20 && <p className="text-[#f59e0b]">EMA 20: <span>₹{data.ema20.toFixed(2)}</span></p>}
          {indicators?.ema50 && data.ema50 && <p className="text-[#3b82f6]">EMA 50: <span>₹{data.ema50.toFixed(2)}</span></p>}
          {indicators?.rsi && data.rsi && <p className="text-[#ec4899]">RSI (14): <span>{data.rsi.toFixed(1)}</span></p>}
        </div>
      </div>
    )
  }
  return null
}

export default function StockChart({ chartData, isUp }) {
  const [chartType, setChartType] = useState('candlestick') // 'area' or 'candlestick'
  const [indicators, setIndicators] = useState({
    ema20: false,
    ema50: false,
    bollinger: false,
    rsi: false,
    macd: false
  })

  const toggleIndicator = (key) => {
    setIndicators(prev => ({ ...prev, [key]: !prev[key] }))
  }

  if (!chartData || chartData.length === 0) {
    return (
      <div className="h-[360px] flex items-center justify-center border border-[#1e2d45] rounded-xl bg-[#1a2234]/20 text-[#94a3b8] font-heading font-bold text-xs uppercase tracking-wider">
        No chart data available
      </div>
    )
  }

  const formattedData = computeIndicators(chartData)

  const firstDate = chartData[0]?.date ? new Date(chartData[0].date) : null
  const lastDate = chartData[chartData.length - 1]?.date ? new Date(chartData[chartData.length - 1].date) : null
  const isIntraday = firstDate && lastDate && (lastDate - firstDate < 2 * 24 * 60 * 60 * 1000)

  const colorPrimary = isUp ? '#00d4a8' : '#ff4757'
  const gradientId = isUp ? 'colorUp' : 'colorDown'

  const formatYAxis = (val) => `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`

  const prices = chartData.flatMap(d => [d.low, d.high, d.open, d.close]).filter(v => v !== undefined && !isNaN(v))
  const minPrice = prices.length ? Math.min(...prices) : 0
  const maxPrice = prices.length ? Math.max(...prices) : 100
  const pricePadding = (maxPrice - minPrice) * 0.08 || 10
  const yDomain = [Math.floor(minPrice - pricePadding), Math.ceil(maxPrice + pricePadding)]


  return (
    <div className="space-y-4 w-full min-w-0 bg-[#0a0f1e]/40 border border-[#1e2d45] rounded-2xl p-4 shadow-xl">
      {/* Chart Toolbar Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1e2d45]">
        
        {/* Left: View Mode Toggle */}
        <div className="flex items-center gap-1.5 bg-[#1a2234] p-1 rounded-xl border border-[#1e2d45]">
          <button
            onClick={() => setChartType('candlestick')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all cursor-pointer ${
              chartType === 'candlestick'
                ? 'bg-[#00d4a8] text-[#0a0f1e] shadow-md'
                : 'text-[#94a3b8] hover:text-[#f1f5f9]'
            }`}
          >
            🕯️ Candlestick
          </button>
          <button
            onClick={() => setChartType('area')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all cursor-pointer ${
              chartType === 'area'
                ? 'bg-[#00d4a8] text-[#0a0f1e] shadow-md'
                : 'text-[#94a3b8] hover:text-[#f1f5f9]'
            }`}
          >
            📈 Area Line
          </button>
        </div>

        {/* Right: Technical Indicator Overlays */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-[#94a3b8] font-bold uppercase tracking-wider mr-1 flex items-center gap-1">
            <Sliders size={13} className="text-[#00d4a8]" /> Indicators:
          </span>

          <button
            onClick={() => toggleIndicator('ema20')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono border transition-all cursor-pointer shadow-sm ${
              indicators.ema20
                ? 'bg-[#f59e0b] text-[#0a0f1e] border-[#f59e0b] font-extrabold'
                : 'bg-[#161f30] text-[#cbd5e1] border-[#2a3b5c] hover:border-[#f59e0b] hover:text-[#f59e0b]'
            }`}
          >
            EMA 20
          </button>

          <button
            onClick={() => toggleIndicator('ema50')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono border transition-all cursor-pointer shadow-sm ${
              indicators.ema50
                ? 'bg-[#3b82f6] text-[#ffffff] border-[#3b82f6] font-extrabold'
                : 'bg-[#161f30] text-[#cbd5e1] border-[#2a3b5c] hover:border-[#3b82f6] hover:text-[#3b82f6]'
            }`}
          >
            EMA 50
          </button>

          <button
            onClick={() => toggleIndicator('bollinger')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono border transition-all cursor-pointer shadow-sm ${
              indicators.bollinger
                ? 'bg-[#8b5cf6] text-[#ffffff] border-[#8b5cf6] font-extrabold'
                : 'bg-[#161f30] text-[#cbd5e1] border-[#2a3b5c] hover:border-[#8b5cf6] hover:text-[#8b5cf6]'
            }`}
          >
            Bollinger
          </button>

          <button
            onClick={() => toggleIndicator('rsi')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono border transition-all cursor-pointer shadow-sm ${
              indicators.rsi
                ? 'bg-[#ec4899] text-[#ffffff] border-[#ec4899] font-extrabold'
                : 'bg-[#161f30] text-[#cbd5e1] border-[#2a3b5c] hover:border-[#ec4899] hover:text-[#ec4899]'
            }`}
          >
            RSI (14)
          </button>

          <button
            onClick={() => toggleIndicator('macd')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono border transition-all cursor-pointer shadow-sm ${
              indicators.macd
                ? 'bg-[#00d4a8] text-[#0a0f1e] border-[#00d4a8] font-extrabold'
                : 'bg-[#161f30] text-[#cbd5e1] border-[#2a3b5c] hover:border-[#00d4a8] hover:text-[#00d4a8]'
            }`}
          >
            MACD
          </button>
        </div>

      </div>

      {/* Main Price & Overlay Chart Section */}
      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={formattedData} margin={{ top: 15, right: 5, left: 10, bottom: 0 }}>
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
                if (isIntraday) return date.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false })
                return date.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', month: 'short', day: 'numeric' })
              }}
            />
            <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} domain={yDomain} tickFormatter={formatYAxis} orientation="right" />
            <Tooltip content={<ChartTooltip isIntraday={isIntraday} indicators={indicators} />} cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }} />

            {/* Price Layer: Candlestick or Area Line */}
            {chartType === 'candlestick' ? (
              <Bar dataKey="openCloseRange" shape={(props) => <CandlestickShape {...props} yDomain={yDomain} />} />
            ) : (
              <Area type="monotone" dataKey="close" stroke={colorPrimary} strokeWidth={2.5} fillOpacity={1} fill={`url(#${gradientId})`} />
            )}

            {/* Indicator Overlays */}
            {indicators.ema20 && <Line type="monotone" dataKey="ema20" stroke="#f59e0b" strokeWidth={2} dot={false} isAnimationActive={false} />}
            {indicators.ema50 && <Line type="monotone" dataKey="ema50" stroke="#3b82f6" strokeWidth={2} dot={false} isAnimationActive={false} />}
            {indicators.bollinger && <Line type="monotone" dataKey="bbUpper" stroke="#8b5cf6" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />}
            {indicators.bollinger && <Line type="monotone" dataKey="bbLower" stroke="#8b5cf6" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />}
            {indicators.bollinger && <Line type="monotone" dataKey="bbMiddle" stroke="rgba(139, 92, 246, 0.5)" strokeWidth={1} dot={false} />}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* RSI Sub-Chart */}
      {indicators.rsi && (
        <div className="pt-3 border-t border-[#1e2d45] h-[130px] w-full">
          <div className="text-[11px] font-bold text-[#ec4899] font-mono mb-1 uppercase tracking-wider flex items-center gap-1">
            <Activity size={13} /> Relative Strength Index (RSI 14)
          </div>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={formattedData} margin={{ top: 5, right: 5, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
              <YAxis domain={[0, 100]} ticks={[30, 70]} stroke="#475569" fontSize={9} orientation="right" />
              <Line type="monotone" dataKey="rsi" stroke="#ec4899" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* MACD Sub-Chart */}
      {indicators.macd && (
        <div className="pt-3 border-t border-[#1e2d45] h-[130px] w-full">
          <div className="text-[11px] font-bold text-[#00d4a8] font-mono mb-1 uppercase tracking-wider flex items-center gap-1">
            <Activity size={13} /> MACD Oscillator
          </div>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={formattedData} margin={{ top: 5, right: 5, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
              <YAxis stroke="#475569" fontSize={9} orientation="right" />
              <Bar dataKey="macdHist" fill="#00d4a8" opacity={0.7} />
              <Line type="monotone" dataKey="macd" stroke="#3b82f6" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="macdSignal" stroke="#f59e0b" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Volume Bar Chart */}
      <div className="h-[75px] w-full pt-1 border-t border-[#1e2d45]/40">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={formattedData} margin={{ top: 0, right: 5, left: 10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
            <XAxis dataKey="date" hide={true} />
            <Tooltip 
              cursor={{ fill: 'rgba(255,255,255,0.03)' }}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="p-2 bg-[#0a0f1e]/95 border border-[#1e2d45] text-xs rounded-lg font-mono">
                      <p className="text-[#94a3b8]">
                        Volume: <span className="font-bold text-[#f1f5f9]">{payload[0].value.toLocaleString('en-IN')}</span>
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
