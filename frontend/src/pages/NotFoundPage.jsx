import React from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'

export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-[#0a0f1e] flex items-center justify-center p-6 selection:bg-[#00d4a8]/30 selection:text-[#00d4a8]">
      <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-10 max-w-md w-full text-center shadow-2xl relative overflow-hidden">
        {/* Glow decoration */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-[#00d4a8]/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="bg-[#ff4757]/10 w-16 h-16 rounded-2xl flex items-center justify-center text-[#ff4757] mx-auto mb-6">
          <AlertCircle size={32} />
        </div>
        
        <h1 className="text-7xl font-extrabold text-[#f1f5f9] tracking-tight mb-2">404</h1>
        <h2 className="text-xl font-bold text-[#f1f5f9] mb-3">Page not found</h2>
        <p className="text-[#94a3b8] text-sm mb-8 leading-relaxed">
          The page you're looking for doesn't exist. It might have been moved or deleted.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => navigate('/dashboard')}
            className="px-5 py-3 bg-[#00d4a8] text-[#0a0f1e] font-extrabold rounded-xl text-sm hover:bg-[#00c896] transition-colors shadow-lg shadow-[#00d4a8]/20 cursor-pointer"
          >
            Go to Dashboard
          </button>
          <button
            onClick={() => navigate('/')}
            className="px-5 py-3 bg-[#1a2234] border border-[#1e2d45] text-[#94a3b8] rounded-xl text-sm hover:border-[#00d4a8] hover:text-[#00d4a8] transition-colors cursor-pointer"
          >
            Go Home
          </button>
        </div>
      </div>
    </div>
  )
}
