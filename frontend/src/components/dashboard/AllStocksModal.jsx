import React from 'react'
import { List, X } from 'lucide-react'
import { SUPPORTED_STOCKS } from '../../data/supportedStocks'

export default function AllStocksModal({ isOpen, onClose, onSelectTicker }) {
  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Supported market assets"
      className="fixed inset-0 bg-[#060814]/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-[#111827] border border-[#1e2d45] rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-[#1e2d45] flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <List className="text-[#00d4a8]" size={22} />
              Supported Market Assets ({SUPPORTED_STOCKS.length})
            </h3>
            <p className="text-xs text-[#94a3b8] mt-1">
              Select any NSE/BSE stock ticker below to view live quotes, charts, and AI signals.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 hover:bg-[#1e2d45] rounded-lg text-[#94a3b8] hover:text-white transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 scrollbar-thin scrollbar-thumb-slate-800 bg-[#0a0f1e]/40">
          {SUPPORTED_STOCKS.map((stock) => (
            <button
              key={stock.ticker}
              type="button"
              onClick={() => {
                onSelectTicker(stock.ticker)
                onClose()
              }}
              className="p-3 text-left bg-[#111827] border border-[#1e2d45] hover:border-[#00d4a8]/40 hover:bg-[#1e2d45]/20 rounded-xl transition-all flex flex-col justify-between h-24 cursor-pointer group"
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-white font-bold group-hover:text-[#00d4a8] transition-colors">
                  {stock.ticker.replace('.NS', '').replace('.BO', '')}
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wide px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                  {stock.sector}
                </span>
              </div>
              <span className="text-xs text-[#94a3b8] line-clamp-1 mt-auto font-medium">{stock.name}</span>
            </button>
          ))}
        </div>

        <div className="p-4 border-t border-[#1e2d45] bg-[#0c1224] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-semibold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
