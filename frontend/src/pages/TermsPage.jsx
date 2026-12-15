import React from 'react'
import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 text-[#cbd5e1] space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-[#00d4a8]/10 border border-[#00d4a8]/30 text-[#00d4a8]">
          <FileText size={22} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">Terms of Service</h1>
          <p className="text-xs text-[#64748b]">Last updated: December 2026 · Placeholder legal notice (editable)</p>
        </div>
      </div>

      <section className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 space-y-4 text-sm leading-relaxed">
        <h2 className="text-base font-bold text-[#f1f5f9]">1. Educational Paper Trading Only</h2>
        <p>
          StockSensei is a virtual paper-trading simulator for educational use. Virtual currency (₹10,00,000 starting balance) has zero real monetary value and cannot be withdrawn or redeemed.
        </p>

        <h2 className="text-base font-bold text-[#f1f5f9]">2. Not Investment Advice</h2>
        <p>
          AI BUY/HOLD/SELL signals, Groq explanations, and portfolio audits are automated experimental outputs. StockSensei is not a SEBI-registered investment advisor, and nothing on this platform constitutes financial, tax, or investment advice.
        </p>

        <h2 className="text-base font-bold text-[#f1f5f9]">3. Market Data Availability</h2>
        <p>
          Market quotes are sourced from third-party public feeds and may be delayed, stale, or temporarily unavailable. When data is unavailable, StockSensei displays an explicit unavailable/stale indicator.
        </p>

        <h2 className="text-base font-bold text-[#f1f5f9]">4. Fair Competition Rules</h2>
        <p>
          Accounts attempting manipulation, automation abuse, or artificial leaderboard inflation may be flagged and excluded from public rankings and weekly challenges.
        </p>
      </section>

      <div>
        <Link to="/" className="text-xs font-semibold text-[#00d4a8] hover:underline">
          ← Back to StockSensei
        </Link>
      </div>
    </div>
  )
}
