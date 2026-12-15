import React from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 text-[#cbd5e1] space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-[#00d4a8]/10 border border-[#00d4a8]/30 text-[#00d4a8]">
          <ShieldCheck size={22} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">Privacy Policy</h1>
          <p className="text-xs text-[#64748b]">Last updated: December 2026 · Placeholder legal notice (editable)</p>
        </div>
      </div>

      <section className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 space-y-4 text-sm leading-relaxed">
        <h2 className="text-base font-bold text-[#f1f5f9]">1. Data We Collect</h2>
        <p>
          StockSensei stores your account identifier, chosen public username, and simulated NSE/BSE paper-trading records (virtual portfolio cash, holdings, trades, watchlist, alerts, and journal entries). No real-money brokerage credentials or bank details are collected.
        </p>

        <h2 className="text-base font-bold text-[#f1f5f9]">2. Analytics & Consent</h2>
        <p>
          Optional product analytics are disabled by default and only enabled after you explicitly accept the consent banner. When enabled, autocapture is disabled and we never transmit your email address inside telemetry `identify()` payloads.
        </p>

        <h2 className="text-base font-bold text-[#f1f5f9]">3. Your Rights (Export & Deletion)</h2>
        <p>
          While signed in, you can export all of your stored trading data as JSON or permanently delete your account and associated records directly from the Account menu in the navigation bar.
        </p>

        <h2 className="text-base font-bold text-[#f1f5f9]">4. Contact</h2>
        <p className="text-xs text-[#94a3b8]">
          Replace this placeholder contact note with your support email address before public launch.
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
