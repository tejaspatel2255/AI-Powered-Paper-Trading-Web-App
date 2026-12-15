import React from 'react'
import { List, Search } from 'lucide-react'
import { SUPPORTED_STOCKS } from '../../data/supportedStocks'

const POPULAR_TICKERS = [
  'RELIANCE.NS',
  'TCS.NS',
  'INFY.NS',
  'HDFCBANK.NS',
  'TATAMOTORS.NS',
  'BHARTIARTL.NS',
  'ICICIBANK.NS',
  'SBIN.NS',
]

export default function StockSearchHeader({
  searchQuery,
  setSearchQuery,
  showSuggestions,
  setShowSuggestions,
  suggestionsRef,
  onSearchSubmit,
  onSelectTicker,
  onFetchDirectTicker,
  onOpenAllStocks,
}) {
  const q = searchQuery.toLowerCase().trim()
  const cleanQuery = q.replace(/[^a-z0-9]/g, '')

  const filteredStocks = SUPPORTED_STOCKS.filter((stock) => {
    if (!q) return true
    const ticker = stock.ticker.toLowerCase()
    const name = stock.name.toLowerCase()
    const sector = stock.sector.toLowerCase()
    const cleanTicker = ticker.replace(/[^a-z0-9]/g, '')
    const cleanName = name.replace(/[^a-z0-9]/g, '')
    return (
      ticker.includes(q) ||
      name.includes(q) ||
      sector.includes(q) ||
      (cleanQuery.length > 0 && (cleanTicker.includes(cleanQuery) || cleanName.includes(cleanQuery)))
    )
  })

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <form onSubmit={onSearchSubmit} className="flex gap-2 w-full md:max-w-xl relative" ref={suggestionsRef}>
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Search stock ticker (e.g. RELIANCE, TCS, INFY)"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setShowSuggestions(true)
            }}
            onFocus={() => setShowSuggestions(true)}
            className="w-full bg-[#111827] border border-[#1e2d45] rounded-xl pl-12 pr-4 h-14 text-lg px-5 text-[#f1f5f9] placeholder-[#475569] focus:outline-none focus:border-[#00d4a8] focus:ring-1 focus:ring-[#00d4a8] transition-all font-semibold"
          />
          <Search className="absolute left-4 top-4.5 text-[#475569]" size={20} />

          {showSuggestions && (
            <div className="absolute left-0 right-0 mt-2 bg-[#111827] border border-[#1e2d45] rounded-xl shadow-2xl z-50 max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-800">
              {filteredStocks.map((stock) => (
                <button
                  key={stock.ticker}
                  type="button"
                  onClick={() => {
                    onSelectTicker(stock.ticker)
                    setShowSuggestions(false)
                  }}
                  className="w-full text-left px-5 py-3 hover:bg-[#1e2d45] flex items-center justify-between border-b border-[#1e2d45]/50 last:border-b-0 cursor-pointer transition-colors"
                >
                  <div className="flex flex-col">
                    <span className="text-white font-bold">{stock.ticker.replace('.NS', '').replace('.BO', '')}</span>
                    <span className="text-xs text-[#94a3b8]">{stock.name}</span>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#00d4a8]/10 text-[#00d4a8]">
                    {stock.sector}
                  </span>
                </button>
              ))}

              {q && (
                <button
                  type="button"
                  onClick={() => {
                    onFetchDirectTicker(searchQuery.trim())
                    setShowSuggestions(false)
                  }}
                  className="w-full text-left px-5 py-3 bg-[#1a2234] hover:bg-[#1e2d45] flex items-center justify-between border-t border-[#00d4a8]/30 cursor-pointer transition-colors sticky bottom-0 z-10"
                >
                  <div className="flex items-center gap-2">
                    <Search size={14} className="text-[#00d4a8]" />
                    <span className="text-xs font-bold text-[#00d4a8]">
                      Fetch Live Ticker &quot;{searchQuery.trim().toUpperCase()}&quot;
                    </span>
                  </div>
                  <span className="text-[10px] bg-[#00d4a8]/10 text-[#00d4a8] px-2 py-0.5 rounded font-mono font-bold">
                    NSE / BSE
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
        <button
          type="submit"
          className="px-8 py-3 text-base font-semibold h-14 bg-[#00d4a8] text-[#0a0f1e] rounded-xl hover:bg-[#00c896] transition-all cursor-pointer font-heading"
        >
          Search
        </button>
      </form>

      <div className="flex flex-col mt-4 gap-3">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-[#94a3b8] uppercase tracking-wide font-semibold">Popular Stocks</p>
          <button
            type="button"
            onClick={onOpenAllStocks}
            className="text-xs text-[#00d4a8] hover:text-[#00c896] font-bold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <List size={14} /> View All Stocks
          </button>
        </div>
        <div className="flex flex-wrap gap-3">
          {POPULAR_TICKERS.map((shortcut) => (
            <button
              key={shortcut}
              type="button"
              onClick={() => onSelectTicker(shortcut)}
              className="px-4 py-2 text-sm rounded-full bg-[#111827] border border-[#1e2d45] hover:border-[#00d4a8]/30 text-[#94a3b8] hover:text-[#00d4a8] font-semibold transition-all cursor-pointer"
            >
              {shortcut.replace('.NS', '')}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
