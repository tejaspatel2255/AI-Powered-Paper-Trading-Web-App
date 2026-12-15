import React from 'react'
import { Link } from 'react-router-dom'
import { PAGE_CONTAINER_CLASS } from './ui/Primitives'

export default function Footer({ onOpenConsent }) {
  return (
    <footer className="border-t border-[#1e2d45] bg-[#0a0f1e]/90 mt-8 pt-6 pb-24 xl:pb-20 text-xs text-[#64748b]">
      <div className={`${PAGE_CONTAINER_CLASS} flex flex-col sm:flex-row items-center justify-between gap-3`}>
        <span>
          StockSensei · Educational NSE/BSE Paper Trading Simulator · Not SEBI-registered investment advice
        </span>
        <div className="flex items-center gap-4 flex-wrap">
          <Link to="/privacy" className="hover:text-[#00d4a8] transition-colors">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-[#00d4a8] transition-colors">
            Terms of Service
          </Link>
          <Link to="/guide" className="hover:text-[#00d4a8] transition-colors">
            User Guide
          </Link>
          {onOpenConsent && (
            <button
              type="button"
              onClick={onOpenConsent}
              className="hover:text-[#00d4a8] transition-colors cursor-pointer bg-transparent border-none p-0 text-xs text-[#64748b]"
            >
              Analytics Preferences
            </button>
          )}
        </div>
      </div>
    </footer>
  )
}
