import React from 'react'
import { Sparkles, AlertTriangle, ShieldCheck, PieChart, Lightbulb, X, Loader2 } from 'lucide-react'
import AIDisclaimer from './AIDisclaimer'

export default function AIPortfolioAuditModal({ isOpen, onClose, auditData, loading, onRunAudit }) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="bg-[#111827] border border-[#00d4a8]/30 rounded-3xl p-5 sm:p-7 max-w-xl w-full text-white shadow-2xl relative my-auto max-h-[90vh] overflow-y-auto custom-scrollbar animate-in fade-in zoom-in duration-200">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-[#94a3b8] hover:text-[#f1f5f9] bg-[#1a2234] hover:bg-[#1e2d45] rounded-xl border border-[#1e2d45] transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-gradient-to-br from-[#00d4a8]/20 to-[#3b82f6]/20 rounded-2xl border border-[#00d4a8]/30 text-[#00d4a8]">
            <Sparkles size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold font-heading text-[#f1f5f9] tracking-tight m-0 flex items-center gap-2">
              AI Portfolio Diagnostic Coach
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#00d4a8]/10 text-[#00d4a8] border border-[#00d4a8]/30 font-semibold uppercase tracking-wider">
                AI Risk Coach
              </span>
            </h2>
            <p className="text-xs text-[#94a3b8] mt-1">
              Real-time portfolio health score, sector risk warnings, and actionable hedging advice
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-4 text-center">
            <div className="relative">
              <div className="w-16 h-16 rounded-full border-4 border-[#00d4a8]/20 border-t-[#00d4a8] animate-spin"></div>
              <Sparkles className="absolute inset-0 m-auto text-[#00d4a8] animate-pulse" size={24} />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#f1f5f9]">Analyzing Portfolio Allocation & Risk Drivers...</p>
              <p className="text-xs text-[#94a3b8] mt-1">Scanning NIFTY 50 sectoral weights & concentration risks</p>
            </div>
          </div>
        ) : !auditData ? (
          <div className="py-12 text-center space-y-4">
            <p className="text-sm text-[#94a3b8]">Click run audit to perform an instant AI risk scan on your holdings.</p>
            <button
              onClick={onRunAudit}
              className="px-6 py-3 bg-gradient-to-r from-[#00d4a8] to-[#00b894] hover:from-[#00c896] hover:to-[#00a884] text-[#0a0f1e] font-bold text-sm rounded-xl shadow-lg shadow-[#00d4a8]/20 transition-all cursor-pointer inline-flex items-center gap-2"
            >
              <Sparkles size={16} /> Run AI Health Scan
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {auditData.ai_available === false && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-2.5">
                <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-amber-300 uppercase tracking-wider text-[11px] block">
                    AI Commentary Unavailable
                  </span>
                  <span className="mt-0.5 block">
                    {auditData.ai_error || auditData.summary || 'Showing computed diversification score and sector allocation only.'}
                  </span>
                </div>
              </div>
            )}
            
            {/* Top Score Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Diversification Score Gauge */}
              <div className="bg-[#1a2234] border border-[#1e2d45] rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-xs text-[#94a3b8] font-medium block">Diversification Score</span>
                  <div className="text-3xl font-extrabold font-mono mt-1 text-[#f1f5f9]">
                    {auditData.diversification_score}<span className="text-sm text-[#94a3b8]">/100</span>
                  </div>
                  <span className={`text-[11px] font-medium block mt-1 ${
                    auditData.diversification_score >= 70 ? 'text-[#00d4a8]' : auditData.diversification_score >= 45 ? 'text-[#f59e0b]' : 'text-[#ff4757]'
                  }`}>
                    {auditData.diversification_score >= 70 
                      ? '🟢 Well Diversified' 
                      : auditData.diversification_score >= 45 
                      ? '🟡 Moderate Spread' 
                      : auditData.diversification_score === 0
                      ? '⚪ Un-deployed Capital'
                      : '🔴 High Concentration Risk'}
                  </span>
                </div>
                
                <div className={`w-16 h-16 rounded-full bg-[#111827] border-4 flex items-center justify-center font-bold text-lg font-mono ${
                  auditData.diversification_score >= 70 
                    ? 'border-[#00d4a8] text-[#00d4a8]' 
                    : auditData.diversification_score >= 45 
                    ? 'border-[#f59e0b] text-[#f59e0b]' 
                    : 'border-[#ff4757] text-[#ff4757]'
                }`}>
                  {auditData.diversification_score}%
                </div>
              </div>

              {/* Health Rating Banner */}
              <div className="bg-[#1a2234] border border-[#1e2d45] rounded-2xl p-4 flex flex-col justify-between">
                <div>
                  <span className="text-xs text-[#94a3b8] font-medium block">Portfolio Health Rating</span>
                  <p className={`text-base font-bold mt-1 tracking-tight ${
                    auditData.diversification_score >= 70 ? 'text-[#00d4a8]' : auditData.diversification_score >= 45 ? 'text-[#f59e0b]' : 'text-[#3b82f6]'
                  }`}>
                    {auditData.health_rating}
                  </p>
                </div>
                <p className="text-xs text-[#94a3b8] line-clamp-2 mt-2">
                  {auditData.summary}
                </p>
              </div>

            </div>

            {/* Sector Breakdown Visual Progress */}
            {auditData.sector_breakdown && auditData.sector_breakdown.length > 0 && (
              <div className="bg-[#1a2234] border border-[#1e2d45] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#f1f5f9] flex items-center gap-1.5 uppercase tracking-wider">
                    <PieChart size={14} className="text-[#00d4a8]" /> Sector Allocation Breakdown
                  </span>
                </div>

                <div className="h-3 w-full bg-[#111827] rounded-full overflow-hidden flex">
                  {auditData.sector_breakdown.map((item, idx) => {
                    const colors = ['bg-[#00d4a8]', 'bg-[#3b82f6]', 'bg-[#8b5cf6]', 'bg-[#f59e0b]', 'bg-[#ec4899]', 'bg-[#10b981]']
                    return (
                      <div
                        key={idx}
                        style={{ width: `${item.percentage}%` }}
                        className={`${colors[idx % colors.length]} transition-all duration-500`}
                        title={`${item.sector}: ${item.percentage}%`}
                      />
                    )
                  })}
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
                  {auditData.sector_breakdown.map((item, idx) => {
                    const colorDots = ['bg-[#00d4a8]', 'bg-[#3b82f6]', 'bg-[#8b5cf6]', 'bg-[#f59e0b]', 'bg-[#ec4899]', 'bg-[#10b981]']
                    return (
                      <div key={idx} className="flex items-center gap-1.5 text-xs text-[#94a3b8]">
                        <span className={`w-2 h-2 rounded-full ${colorDots[idx % colorDots.length]}`}></span>
                        <span className="text-[#f1f5f9] font-medium">{item.sector}:</span>
                        <span className="font-mono font-semibold text-[#00d4a8]">{item.percentage}%</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Risk Exposure Warning Box */}
            {auditData.risk_exposure_warning && (
              <div className="p-4 bg-[#ff4757]/10 border border-[#ff4757]/30 rounded-2xl flex items-start gap-3">
                <AlertTriangle className="text-[#ff4757] shrink-0 mt-0.5" size={18} />
                <div>
                  <h4 className="text-xs font-bold text-[#ff4757] uppercase tracking-wider">Risk Exposure Warning</h4>
                  <p className="text-xs text-[#f1f5f9] mt-1 leading-relaxed">
                    {auditData.risk_exposure_warning}
                  </p>
                </div>
              </div>
            )}

            {/* Actionable Recommendations */}
            {auditData.actionable_recommendations && auditData.actionable_recommendations.length > 0 && (
              <div className="bg-[#1a2234] border border-[#1e2d45] rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-bold text-[#00d4a8] uppercase tracking-wider flex items-center gap-1.5">
                  <Lightbulb size={14} /> Actionable AI Recommendations
                </h4>
                
                <ul className="space-y-2.5 m-0 p-0 list-none">
                  {auditData.actionable_recommendations.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs text-[#cbd5e1] leading-relaxed bg-[#111827]/60 p-2.5 rounded-xl border border-[#1e2d45]/50">
                      <span className="w-5 h-5 rounded-full bg-[#00d4a8]/10 text-[#00d4a8] border border-[#00d4a8]/30 flex items-center justify-center font-bold font-mono text-[10px] shrink-0">
                        {idx + 1}
                      </span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Persistent Disclaimer */}
            <AIDisclaimer />

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-2">
              <button
                onClick={onRunAudit}
                className="px-4 py-2 bg-[#1a2234] hover:bg-[#1e2d45] border border-[#1e2d45] text-[#94a3b8] hover:text-[#f1f5f9] text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles size={14} className="text-[#00d4a8]" /> Re-Audit Portfolio
              </button>

              <button
                onClick={onClose}
                className="px-6 py-2.5 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Done ✓
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  )
}
