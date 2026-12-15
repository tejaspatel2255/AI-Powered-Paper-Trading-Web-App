import React from 'react'

export default function ExitResultModal({ isOpen, exitResult, onClose }) {
  if (!isOpen || !exitResult) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Position closed summary"
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-8 max-w-sm w-full text-center text-white">
        <div className="text-5xl mb-4">{exitResult.profit_loss >= 0 ? '🟢' : '🔴'}</div>

        <h2 className="text-xl font-bold text-[#f1f5f9] mb-1">Position Closed!</h2>
        <p className="text-[#94a3b8] text-sm mb-6">
          {exitResult.ticker} — {exitResult.quantity} shares exited
        </p>

        <div className="space-y-3 mb-6">
          <div className="flex justify-between items-center py-2 border-b border-[#1e2d45]">
            <span className="text-[#94a3b8] text-sm">Exit Price</span>
            <span className="text-[#f1f5f9] font-mono font-semibold">
              ₹{Number(exitResult.exit_price).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-[#1e2d45]">
            <span className="text-[#94a3b8] text-sm">Avg Buy Price</span>
            <span className="text-[#f1f5f9] font-mono font-semibold">
              ₹{Number(exitResult.avg_buy_price).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-[#1e2d45]">
            <span className="text-[#94a3b8] text-sm">Total Proceeds</span>
            <span className="text-[#f1f5f9] font-mono font-semibold">
              ₹{Number(exitResult.total_proceeds).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="flex justify-between items-center py-2">
            <span className="text-[#94a3b8] text-sm font-medium">Profit / Loss</span>
            <div className="text-right">
              <span
                className={`font-mono font-bold text-lg ${
                  exitResult.profit_loss >= 0 ? 'text-[#00c896]' : 'text-[#ff4757]'
                }`}
              >
                {exitResult.profit_loss >= 0 ? '+' : ''}
                ₹{Math.abs(exitResult.profit_loss).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </span>
              <p className={`text-xs mt-0.5 ${exitResult.profit_loss >= 0 ? 'text-[#00c896]' : 'text-[#ff4757]'}`}>
                {exitResult.profit_loss >= 0 ? '+' : ''}
                {Number(exitResult.profit_loss_percent).toFixed(2)}%
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold rounded-xl transition-colors cursor-pointer"
        >
          Done ✓
        </button>
      </div>
    </div>
  )
}
