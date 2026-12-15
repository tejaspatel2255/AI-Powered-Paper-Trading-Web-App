import React, { useState } from 'react'
import { 
  BookOpen, 
  Smartphone, 
  Monitor, 
  Brain, 
  HelpCircle, 
  Search, 
  TrendingUp, 
  Smartphone as PhoneIcon, 
  CheckCircle, 
  AlertTriangle,
  PlayCircle,
  ArrowRight,
  Info,
  DollarSign,
  Layers,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react'
import { PAGE_CONTAINER_CLASS } from '../components/ui/Primitives'

export default function GuidePage() {
  const [activeTab, setActiveTab] = useState('getting-started')
  const [searchQuery, setSearchQuery] = useState('')
  const [faqOpen, setFaqOpen] = useState({})

  // Interactive Simulator States
  const [simTicker, setSimTicker] = useState('RELIANCE')
  const [simQty, setSimQty] = useState(10)
  const [simPrice, setSimPrice] = useState(2450)
  const [simAction, setSimAction] = useState('BUY')
  const [simResult, setSimResult] = useState(null)

  const toggleFaq = (index) => {
    setFaqOpen(prev => ({ ...prev, [index]: !prev[index] }))
  }

  // Sample prices for simulator
  const stockPrices = {
    RELIANCE: 2450.75,
    TCS: 3210.20,
    INFY: 1420.50,
    HDFCBANK: 1580.90,
    TATASTEEL: 110.45
  }

  const handleSimTickerChange = (e) => {
    const ticker = e.target.value
    setSimTicker(ticker)
    setSimPrice(stockPrices[ticker] || 100)
    setSimResult(null)
  }

  const handleRunSimulation = () => {
    const totalCost = simQty * simPrice
    const brokerFee = Math.min(20, totalCost * 0.0005) // Max 20 Rs or 0.05%
    const finalAmount = totalCost + (simAction === 'BUY' ? brokerFee : -brokerFee)
    const initialBalance = 1000000 // Rs 10 Lakhs

    if (simQty <= 0) {
      setSimResult({
        success: false,
        message: 'Quantity must be greater than 0.'
      })
      return
    }

    if (simAction === 'BUY' && finalAmount > initialBalance) {
      setSimResult({
        success: false,
        message: `Insufficient Balance! Required: ₹${finalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}. You have: ₹10,00,000.`
      })
      return
    }

    setSimResult({
      success: true,
      action: simAction,
      ticker: simTicker,
      qty: simQty,
      price: simPrice,
      total: totalCost,
      fee: brokerFee,
      net: finalAmount,
      balanceAfter: initialBalance + (simAction === 'BUY' ? -finalAmount : finalAmount - brokerFee)
    })
  }

  const tabs = [
    { id: 'getting-started', label: 'Getting Started', icon: BookOpen },
    { id: 'mobile-pwa', label: 'Mobile & PWA Guide', icon: Smartphone },
    { id: 'web-platform', label: 'Web Platform Guide', icon: Monitor },
    { id: 'ai-signals', label: 'AI Signals & Strategy', icon: Brain },
    { id: 'simulator', label: 'Interactive Simulator', icon: PlayCircle },
    { id: 'faqs', label: 'Frequently Asked FAQs', icon: HelpCircle },
  ]

  const faqs = [
    {
      q: "Is StockSensei free to use? Does it involve real money?",
      a: "Yes, StockSensei is 100% free. It is a paper trading platform which means you practice trading using virtual currency (₹10,00,000 virtual balance) at real stock market prices. No real money is ever used, and there is zero financial risk."
    },
    {
      q: "How do I install StockSensei on my mobile phone screen?",
      a: "StockSensei is built as a Progressive Web App (PWA). If you open the website on Safari (iOS) or Chrome (Android), you can click 'Add to Home Screen' or install it directly. This places a native app icon on your screen and runs in standalone full-screen mode."
    },
    {
      q: "How does the AI Buy/Sell Signal work?",
      a: "Our AI model continuously evaluates the technical indicators of NSE and BSE stocks. It checks indicators like RSI (Relative Strength Index), MACD, Simple Moving Average (SMA), Exponential Moving Average (EMA), and Bollinger Bands to classify a stock as BUY (bullish momentum), HOLD (consolidation/neutral), or SELL (bearish momentum)."
    },
    {
      q: "Why does it say the Indian stock market is closed?",
      a: "The National Stock Exchange (NSE) and Bombay Stock Exchange (BSE) operate Monday to Friday, from 9:15 AM to 3:30 PM IST. During these hours, stock prices update in real-time. Outside of these hours, the system displays the last closing price and alerts you that the market is closed."
    },
    {
      q: "How can I check my portfolio performance and analytics?",
      a: "Go to the 'Portfolio' tab to see your active stock holdings, average buy prices, and current gains/losses. For deeper metrics, navigate to the 'Analytics' page which showcases interactive graphs of your P&L history, win-loss ratio, sector breakdown, and average holds."
    },
    {
      q: "Can I set target alerts so I don't miss a price move?",
      a: "Absolutely! Go to the 'Price Alerts' section under 'More', enter the stock ticker (e.g., RELIANCE.NS), set your target price, choose if it should trigger when the price goes 'above' or 'below', and save. You will receive an instant in-app notification when the stock crosses that price."
    }
  ]

  const filteredFaqs = faqs.filter(
    faq => faq.q.toLowerCase().includes(searchQuery.toLowerCase()) || 
           faq.a.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className={`${PAGE_CONTAINER_CLASS} pt-6 pb-16 text-[#f1f5f9] font-sans`}>
      
      {/* Header Banner */}
      <div className="relative rounded-2xl overflow-hidden mb-8 bg-gradient-to-r from-[#111827] via-[#111c30] to-[#0a1e36] border border-[#1e2d45] p-6 md:p-10 shadow-xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#00d4a8]/5 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00d4a8]/10 border border-[#00d4a8]/30 text-[#00d4a8] text-xs font-semibold mb-4">
            <span>💡</span> StockSensei Academy
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold font-heading text-white tracking-tight mb-3">
            User Guide & Learning Center
          </h1>
          <p className="text-[#94a3b8] text-sm md:text-base leading-relaxed">
            Welcome to your interactive handbook. Learn how to paper trade, understand AI technical signals, and set up the app on your mobile home screen for the ultimate native experience.
          </p>

          {/* Search bar inside header */}
          <div className="mt-6 relative max-w-md">
            <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-[#475569]" />
            <input
              type="text"
              placeholder="Search help topics, installation steps, FAQs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-[#0a0f1e]/80 border border-[#1e2d45] rounded-xl text-xs text-white placeholder-[#475569] focus:outline-none focus:border-[#00d4a8] transition-colors"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* Sidebar tabs navigation */}
        <div className="lg:col-span-1 flex flex-row lg:flex-col overflow-x-auto lg:overflow-x-visible gap-2 pb-2 lg:pb-0 border-b lg:border-b-0 border-[#1e2d45]">
          {tabs.map(tab => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold whitespace-nowrap lg:whitespace-normal transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#00d4a8] text-[#0a0f1e] shadow-lg shadow-[#00d4a8]/20'
                    : 'bg-[#111827] text-[#94a3b8] border border-[#1e2d45]/60 hover:text-white hover:bg-[#1a2234]'
                }`}
              >
                <Icon size={16} className="shrink-0" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Content container */}
        <div className="lg:col-span-3 min-h-[450px] glass-panel p-6 md:p-8 relative">
          
          {/* TAB 1: GETTING STARTED */}
          {activeTab === 'getting-started' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="border-b border-[#1e2d45] pb-4">
                <h2 className="text-2xl font-bold font-heading text-white flex items-center gap-2">
                  <BookOpen className="text-[#00d4a8]" size={24} />
                  Getting Started with StockSensei
                </h2>
                <p className="text-[#cbd5e1] text-sm leading-relaxed mt-2">
                  StockSensei lets you practice trading real Indian stocks (NSE & BSE) using virtual money with <strong>zero financial risk</strong>.
                </p>
              </div>

              {/* 4 Simple Steps */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-4">
                
                <div className="bg-[#141e33] border border-[#263750] rounded-2xl p-6 shadow-lg flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      <span className="w-9 h-9 rounded-xl bg-[#00d4a8]/20 border border-[#00d4a8]/40 text-[#00d4a8] font-mono font-extrabold flex items-center justify-center text-sm shadow-md">
                        1
                      </span>
                      <h3 className="font-bold text-white text-base">₹10,00,000 Free Cash</h3>
                    </div>
                    <p className="text-xs text-[#cbd5e1] leading-relaxed">
                      Every account gets <strong>₹10 Lakhs in virtual cash</strong> to practice buying and selling without risking real savings.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#1e2d45]/60 flex items-center justify-between text-[11px] font-mono text-[#00d4a8]">
                    <span>Virtual Starting Capital</span>
                    <span>₹10,00,000.00</span>
                  </div>
                </div>

                <div className="bg-[#141e33] border border-[#263750] rounded-2xl p-6 shadow-lg flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      <span className="w-9 h-9 rounded-xl bg-[#00d4a8]/20 border border-[#00d4a8]/40 text-[#00d4a8] font-mono font-extrabold flex items-center justify-center text-sm shadow-md">
                        2
                      </span>
                      <h3 className="font-bold text-white text-base">Live Stock Prices</h3>
                    </div>
                    <p className="text-xs text-[#cbd5e1] leading-relaxed">
                      Search any Indian stock (like <strong>RELIANCE</strong>, <strong>TCS</strong>, or <strong>INFY</strong>). Prices update live during market hours (9:15 AM – 3:30 PM IST).
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#1e2d45]/60 flex items-center justify-between text-[11px] font-mono text-[#38bdf8]">
                    <span>Market Hours</span>
                    <span>9:15 AM - 3:30 PM IST</span>
                  </div>
                </div>

                <div className="bg-[#141e33] border border-[#263750] rounded-2xl p-6 shadow-lg flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      <span className="w-9 h-9 rounded-xl bg-[#00d4a8]/20 border border-[#00d4a8]/40 text-[#00d4a8] font-mono font-extrabold flex items-center justify-center text-sm shadow-md">
                        3
                      </span>
                      <h3 className="font-bold text-white text-base">Easy Buy / Sell Trades</h3>
                    </div>
                    <p className="text-xs text-[#cbd5e1] leading-relaxed">
                      Go to the Dashboard, enter the quantity, and click <strong>BUY</strong> or <strong>SELL</strong>. Your portfolio balance and active holdings update instantly.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#1e2d45]/60 flex items-center justify-between text-[11px] font-mono text-[#f59e0b]">
                    <span>Execution Speed</span>
                    <span>Instant (1-Click)</span>
                  </div>
                </div>

                <div className="bg-[#141e33] border border-[#263750] rounded-2xl p-6 shadow-lg flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      <span className="w-9 h-9 rounded-xl bg-[#00d4a8]/20 border border-[#00d4a8]/40 text-[#00d4a8] font-mono font-extrabold flex items-center justify-center text-sm shadow-md">
                        4
                      </span>
                      <h3 className="font-bold text-white text-base">AI Trading Signals</h3>
                    </div>
                    <p className="text-xs text-[#cbd5e1] leading-relaxed">
                      Unsure when to enter? Check our live <strong>AI Signals (BUY, HOLD, SELL)</strong> which analyze technical charts automatically for every stock.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#1e2d45]/60 flex items-center justify-between text-[11px] font-mono text-[#a855f7]">
                    <span>AI Analysis</span>
                    <span>Real-time Technical Scan</span>
                  </div>
                </div>

              </div>

              {/* Quick Summary Tip */}
              <div className="bg-gradient-to-r from-[#00d4a8]/15 via-[#00d4a8]/5 to-transparent border border-[#00d4a8]/30 rounded-2xl p-5 flex items-start gap-4 shadow-lg">
                <div className="p-2.5 bg-[#00d4a8] text-[#0a0f1e] rounded-xl font-bold shrink-0 text-lg">
                  💡
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">How to place your first trade in 30 seconds:</h4>
                  <ol className="text-xs text-[#cbd5e1] leading-relaxed mt-1 space-y-1 list-decimal list-inside">
                    <li>Click <strong>Dashboard</strong> in the top navigation bar.</li>
                    <li>Type a stock name like <strong>TCS</strong> into the search bar.</li>
                    <li>Enter quantity (e.g. 5) and click the green <strong>BUY</strong> button.</li>
                  </ol>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: MOBILE & PWA GUIDE */}
          {activeTab === 'mobile-pwa' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-2xl font-bold font-heading text-white flex items-center gap-2">
                <Smartphone className="text-[#00d4a8]" size={22} />
                Mobile Experience & PWA Guide
              </h2>
              <p className="text-[#94a3b8] text-sm leading-relaxed">
                StockSensei is fully optimized for mobile devices. We recommend installing it as a **Progressive Web App (PWA)** to get a seamless, app-like full-screen experience complete with quick launch and native performance.
              </p>

              {/* iOS vs Android Instruction Box */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                
                {/* iOS instructions */}
                <div className="bg-[#111827]/60 border border-[#1e2d45] rounded-xl p-6 relative overflow-hidden">
                  <div className="absolute top-2 right-2 text-2xl opacity-10">🍏</div>
                  <h3 className="font-bold text-white text-sm flex items-center gap-2 mb-4">
                    <span className="px-2 py-0.5 rounded bg-[#1e2d45] text-xs font-mono">iOS</span>
                    Safari Installation
                  </h3>
                  <ol className="space-y-4 text-xs text-[#94a3b8]">
                    <li className="flex gap-2">
                      <span className="font-bold text-[#00d4a8] font-mono shrink-0">1.</span>
                      <span>Open Safari and navigate to StockSensei.</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="font-bold text-[#00d4a8] font-mono shrink-0">2.</span>
                      <span>Tap the <strong>Share</strong> button <span className="bg-[#1e2d45] px-1.5 py-0.5 rounded text-[10px] text-white">📤</span> at the bottom.</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="font-bold text-[#00d4a8] font-mono shrink-0">3.</span>
                      <span>Scroll down and select <strong>Add to Home Screen</strong> <span className="bg-[#1e2d45] px-1.5 py-0.5 rounded text-[10px] text-white">➕</span>.</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="font-bold text-[#00d4a8] font-mono shrink-0">4.</span>
                      <span>Give it a name (e.g. StockSensei) and click <strong>Add</strong>. Launch from your home screen!</span>
                    </li>
                  </ol>
                </div>

                {/* Android instructions */}
                <div className="bg-[#111827]/60 border border-[#1e2d45] rounded-xl p-6 relative overflow-hidden">
                  <div className="absolute top-2 right-2 text-2xl opacity-10">🤖</div>
                  <h3 className="font-bold text-white text-sm flex items-center gap-2 mb-4">
                    <span className="px-2 py-0.5 rounded bg-[#1e2d45] text-xs font-mono">Android</span>
                    Chrome Installation
                  </h3>
                  <ol className="space-y-4 text-xs text-[#94a3b8]">
                    <li className="flex gap-2">
                      <span className="font-bold text-[#00d4a8] font-mono shrink-0">1.</span>
                      <span>Open Chrome on your Android phone and load StockSensei.</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="font-bold text-[#00d4a8] font-mono shrink-0">2.</span>
                      <span>Tap the <strong>Three dots</strong> menu <span className="bg-[#1e2d45] px-1.5 py-0.5 rounded text-[10px] text-white">︙</span> in the top-right.</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="font-bold text-[#00d4a8] font-mono shrink-0">3.</span>
                      <span>Select <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="font-bold text-[#00d4a8] font-mono shrink-0">4.</span>
                      <span>Confirm the installation popup. The icon will appear in your launcher!</span>
                    </li>
                  </ol>
                </div>

              </div>

              {/* Mobile layout differences */}
              <div className="bg-[#111827]/30 border border-[#1e2d45] rounded-xl p-5 mt-6 space-y-4">
                <h3 className="font-bold text-white text-sm">💡 Mobile Interface Layout Tips</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-[#0a0f1e]/60 rounded-lg border border-[#1e2d45]/50">
                    <h4 className="font-semibold text-xs text-[#00d4a8] mb-1">🍔 Collapsible Navbar</h4>
                    <p className="text-[10px] text-[#94a3b8] leading-relaxed">
                      On mobile, options fit into a top-right hamburger menu. Tap to expand alerts, screener, compare, heatmaps, and journal.
                    </p>
                  </div>
                  <div className="p-3 bg-[#0a0f1e]/60 rounded-lg border border-[#1e2d45]/50">
                    <h4 className="font-semibold text-xs text-[#00d4a8] mb-1">👆 Slide Trade Panels</h4>
                    <p className="text-[10px] text-[#94a3b8] leading-relaxed">
                      Trading panels collapse nicely underneath the main chart. Tap a stock in watchlist or holdings to focus on it instantly.
                    </p>
                  </div>
                  <div className="p-3 bg-[#0a0f1e]/60 rounded-lg border border-[#1e2d45]/50">
                    <h4 className="font-semibold text-xs text-[#00d4a8] mb-1">📊 Horizontal Scroll Tables</h4>
                    <p className="text-[10px] text-[#94a3b8] leading-relaxed">
                      Tables (like active trades or exited history) scroll horizontally on narrow screens. Swipe left/right to view detailed ROI and prices.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: WEB PLATFORM GUIDE */}
          {activeTab === 'web-platform' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-2xl font-bold font-heading text-white flex items-center gap-2">
                <Monitor className="text-[#00d4a8]" size={22} />
                Web Desktop Platform Guide
              </h2>
              <p className="text-[#94a3b8] text-sm leading-relaxed">
                The desktop layout is optimized for high-intensity analysis. It leverages the multi-column layout, large monitors, hover states, and advanced details widgets.
              </p>

              <div className="space-y-4">
                <div className="flex gap-4 p-4 bg-[#111827]/50 border border-[#1e2d45] rounded-xl">
                  <div className="bg-[#00d4a8]/10 text-[#00d4a8] w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm shrink-0">
                    📋
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-xs mb-1">Split-screen trading terminal</h3>
                    <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                      On desktop, the main dashboard splits into a chart & statistics section on the left and the interactive buy/sell panel on the right. This allows you to inspect stock news and place a trade simultaneously.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 p-4 bg-[#111827]/50 border border-[#1e2d45] rounded-xl">
                  <div className="bg-[#00d4a8]/10 text-[#00d4a8] w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm shrink-0">
                    📈
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-xs mb-1">Full-screen charting</h3>
                    <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                      Click various intervals (1D, 5D, 1M, 6M, 1Y) under the stock chart. Hovering over points displays precise historical prices and timestamps with high-performance tooltip tooltips.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 p-4 bg-[#111827]/50 border border-[#1e2d45] rounded-xl">
                  <div className="bg-[#00d4a8]/10 text-[#00d4a8] w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm shrink-0">
                    🧠
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-xs mb-1">Quick-Search bar</h3>
                    <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                      Select stock tickers rapidly using the autocomplete dropdown in the dashboard. Type ticker letters and hit enter or click the recommendation list.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: AI SIGNALS */}
          {activeTab === 'ai-signals' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-2xl font-bold font-heading text-white flex items-center gap-2">
                <Brain className="text-[#00d4a8]" size={22} />
                Understanding AI Trading Signals
              </h2>
              <p className="text-[#94a3b8] text-sm leading-relaxed">
                StockSensei features an integrated AI advisor that analyzes standard technical indicators to provide live signals. These recommendations update based on historical price actions and momentum filters.
              </p>

              {/* Signals Explained Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                <div className="p-4 bg-[#00c896]/5 border border-[#00c896]/30 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-[#00c896] text-xs font-mono">🟢 BUY SIGNAL</span>
                    <span className="text-base">🟢</span>
                  </div>
                  <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                    Indicates bullish momentum. The technical indicators show strong upward strength (e.g. RSI is rising from oversold levels, MACD line is above signal, price is above 50-day SMA).
                  </p>
                </div>

                <div className="p-4 bg-[#ffa502]/5 border border-[#ffa502]/30 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-[#ffa502] text-xs font-mono">🟡 HOLD SIGNAL</span>
                    <span className="text-base">🟡</span>
                  </div>
                  <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                    Indicates neutrality or consolidation. The price is trading within a range, or indicators conflict (e.g., RSI is around 50, MACD is flat). It suggests waiting for a breakout.
                  </p>
                </div>

                <div className="p-4 bg-[#ff4757]/5 border border-[#ff4757]/30 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-[#ff4757] text-xs font-mono">🔴 SELL SIGNAL</span>
                    <span className="text-base">🔴</span>
                  </div>
                  <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                    Indicates bearish momentum. Sell signals trigger when indicators weaken (e.g., RSI is overbought and turning down, MACD line crosses below signal, price dips below SMA thresholds).
                  </p>
                </div>

              </div>

              {/* Indicators checklist */}
              <div className="bg-[#111827]/50 border border-[#1e2d45] rounded-xl p-5 mt-4">
                <h3 className="font-bold text-white text-xs mb-3">🛠️ Technical Indicators Scanned by AI</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="flex items-start gap-2">
                    <CheckCircle size={14} className="text-[#00d4a8] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-white font-mono">RSI (Relative Strength Index)</span>
                      <p className="text-[10px] text-[#94a3b8] mt-0.5">Measures the speed and change of price movements. Values below 30 suggest oversold (buy potential); above 70 suggest overbought (sell potential).</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <CheckCircle size={14} className="text-[#00d4a8] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-white font-mono">MACD (Moving Average Convergence Divergence)</span>
                      <p className="text-[10px] text-[#94a3b8] mt-0.5">A trend-following momentum indicator showing the relationship between two moving averages. Crosses indicate buy/sell switches.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <CheckCircle size={14} className="text-[#00d4a8] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-white font-mono">SMA & EMA (Moving Averages)</span>
                      <p className="text-[10px] text-[#94a3b8] mt-0.5">Smoothes price trends. Price trading above moving averages is considered generally bullish; below is bearish.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <CheckCircle size={14} className="text-[#00d4a8] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-white font-mono">Bollinger Bands</span>
                      <p className="text-[10px] text-[#94a3b8] mt-0.5">Measures volatility. Price hitting the lower band suggests oversold levels, while hitting the upper band indicates overbought levels.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: INTERACTIVE SIMULATOR */}
          {activeTab === 'simulator' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-2xl font-bold font-heading text-white flex items-center gap-2">
                <PlayCircle className="text-[#00d4a8]" size={22} />
                Interactive Trade Simulator
              </h2>
              <p className="text-[#94a3b8] text-sm leading-relaxed">
                Before placing a real virtual trade, use this calculator to test the order math and see how transaction fees and capital balances are computed.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                
                {/* Simulator Inputs */}
                <div className="bg-[#111827]/50 border border-[#1e2d45] rounded-xl p-5 space-y-4">
                  <h3 className="font-bold text-white text-xs uppercase tracking-wide border-b border-[#1e2d45] pb-2">
                    Configure Simulator Order
                  </h3>

                  {/* Ticker Select */}
                  <div>
                    <label className="block text-[10px] font-bold text-[#94a3b8] uppercase mb-1">Select Stock</label>
                    <select 
                      value={simTicker} 
                      onChange={handleSimTickerChange}
                      className="w-full px-3 py-2 bg-[#0a0f1e] border border-[#1e2d45] rounded-lg text-xs text-white focus:outline-none focus:border-[#00d4a8]"
                    >
                      <option value="RELIANCE">RELIANCE (₹2,450.75)</option>
                      <option value="TCS">TCS (₹3,210.20)</option>
                      <option value="INFY">INFY (₹1,420.50)</option>
                      <option value="HDFCBANK">HDFCBANK (₹1,580.90)</option>
                      <option value="TATASTEEL">TATASTEEL (₹110.45)</option>
                    </select>
                  </div>

                  {/* Quantity Input */}
                  <div>
                    <label className="block text-[10px] font-bold text-[#94a3b8] uppercase mb-1">Quantity</label>
                    <input 
                      type="number"
                      min="1"
                      value={simQty}
                      onChange={(e) => {
                        setSimQty(Math.max(1, parseInt(e.target.value) || 0))
                        setSimResult(null)
                      }}
                      className="w-full px-3 py-2 bg-[#0a0f1e] border border-[#1e2d45] rounded-lg text-xs text-white font-mono focus:outline-none focus:border-[#00d4a8]"
                    />
                  </div>

                  {/* Buy / Sell Option */}
                  <div>
                    <label className="block text-[10px] font-bold text-[#94a3b8] uppercase mb-1">Order Action</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => { setSimAction('BUY'); setSimResult(null) }}
                        className={`py-2 text-xs font-bold rounded-lg border transition-colors cursor-pointer ${
                          simAction === 'BUY' 
                            ? 'bg-[#00c896]/20 border-[#00c896] text-[#00c896]' 
                            : 'bg-transparent border-[#1e2d45] text-[#94a3b8] hover:text-white'
                        }`}
                      >
                        BUY
                      </button>
                      <button
                        onClick={() => { setSimAction('SELL'); setSimResult(null) }}
                        className={`py-2 text-xs font-bold rounded-lg border transition-colors cursor-pointer ${
                          simAction === 'SELL' 
                            ? 'bg-[#ff4757]/20 border-[#ff4757] text-[#ff4757]' 
                            : 'bg-transparent border-[#1e2d45] text-[#94a3b8] hover:text-white'
                        }`}
                      >
                        SELL
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={handleRunSimulation}
                    className="w-full bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold py-2 rounded-lg text-xs transition-colors cursor-pointer"
                  >
                    Simulate Order Execution ⚡
                  </button>
                </div>

                {/* Simulator Output */}
                <div className="bg-[#111827]/30 border border-[#1e2d45] rounded-xl p-5 flex flex-col justify-between min-h-[260px]">
                  <div>
                    <h3 className="font-bold text-white text-xs uppercase tracking-wide border-b border-[#1e2d45] pb-2">
                      Simulation Output
                    </h3>
                    
                    {!simResult ? (
                      <div className="flex flex-col items-center justify-center py-12 text-center text-[#475569] gap-2">
                        <Info size={28} />
                        <p className="text-xs">Adjust configurations and press "Simulate Order Execution".</p>
                      </div>
                    ) : !simResult.success ? (
                      <div className="mt-4 p-3 bg-[#ff4757]/10 border border-[#ff4757]/30 text-[#ff4757] text-xs rounded-lg flex gap-2">
                        <AlertTriangle size={16} className="shrink-0" />
                        <span>{simResult.message}</span>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3 text-xs">
                        <div className="flex justify-between items-center py-1.5 border-b border-[#1e2d45]/40">
                          <span className="text-[#94a3b8]">Instrument</span>
                          <span className="font-bold text-white">{simResult.ticker}</span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-[#1e2d45]/40">
                          <span className="text-[#94a3b8]">Action</span>
                          <span className={`font-bold font-mono px-2 py-0.5 rounded text-[10px] ${
                            simResult.action === 'BUY' ? 'bg-[#00c896]/15 text-[#00c896]' : 'bg-[#ff4757]/15 text-[#ff4757]'
                          }`}>{simResult.action}</span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-[#1e2d45]/40">
                          <span className="text-[#94a3b8]">Shares & Price</span>
                          <span className="font-mono text-white">{simResult.qty} x ₹{simResult.price.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-[#1e2d45]/40">
                          <span className="text-[#94a3b8]">Total Value</span>
                          <span className="font-mono text-white">₹{simResult.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-[#1e2d45]/40">
                          <span className="text-[#94a3b8]">Brokerage & Taxes (0.05%)</span>
                          <span className="font-mono text-white">₹{simResult.fee.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-[#1e2d45]/40">
                          <span className="text-[#94a3b8]">Net Order Amount</span>
                          <span className="font-mono text-[#00d4a8] font-bold">₹{simResult.net.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {simResult && simResult.success && (
                    <div className="mt-4 pt-3 border-t border-[#1e2d45] space-y-2">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#475569]">Starting Balance:</span>
                        <span className="font-mono text-[#94a3b8]">₹10,00,000.00</span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#475569]">Remaining Balance:</span>
                        <span className="font-mono text-white font-semibold">₹{simResult.balanceAfter.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="p-2 bg-[#00d4a8]/10 text-[#00d4a8] text-[10px] rounded text-center font-semibold animate-pulse mt-1">
                        ✓ Simulator Order Succeeded! Ready for real paper trading?
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </div>
          )}

          {/* TAB 6: FAQS */}
          {activeTab === 'faqs' && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-2xl font-bold font-heading text-white flex items-center gap-2">
                <HelpCircle className="text-[#00d4a8]" size={22} />
                Frequently Asked Questions
              </h2>
              <p className="text-[#94a3b8] text-sm leading-relaxed">
                Browse through answers to common user questions regarding the trading app and how to customize your paper-trading preferences.
              </p>

              {filteredFaqs.length === 0 ? (
                <div className="text-center py-8 text-[#475569] text-xs">
                  No FAQs found matching "{searchQuery}".
                </div>
              ) : (
                <div className="space-y-3 mt-4">
                  {filteredFaqs.map((faq, index) => {
                    const isOpen = faqOpen[index]
                    return (
                      <div 
                        key={index}
                        className="bg-[#111827]/50 border border-[#1e2d45] rounded-xl overflow-hidden transition-all duration-300"
                      >
                        <button
                          onClick={() => toggleFaq(index)}
                          className="w-full text-left px-5 py-4 flex justify-between items-center hover:bg-[#1a2234] transition-colors cursor-pointer"
                        >
                          <span className="font-semibold text-xs md:text-sm text-white pr-4">
                            {faq.q}
                          </span>
                          <span className={`text-[#00d4a8] font-bold text-sm shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>
                            ▼
                          </span>
                        </button>

                        <div 
                          className={`px-5 transition-all duration-300 ease-in-out ${
                            isOpen 
                              ? 'max-h-60 py-4 border-t border-[#1e2d45]/60 opacity-100' 
                              : 'max-h-0 py-0 opacity-0 pointer-events-none'
                          }`}
                        >
                          <p className="text-xs text-[#94a3b8] leading-relaxed">
                            {faq.a}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

        </div>
      </div>
      
    </div>
  )
}
