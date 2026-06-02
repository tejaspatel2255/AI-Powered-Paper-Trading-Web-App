import React, { useState, useEffect } from 'react'

export default function PWAInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [showBanner, setShowBanner] = useState(false)

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
      
      const visits = parseInt(
        localStorage.getItem('visit_count') || '0') + 1
      localStorage.setItem('visit_count', visits)
      
      const dismissed = localStorage.getItem('pwa_dismissed')
      const installed = window.matchMedia(
        '(display-mode: standalone)').matches
      
      const isMobile = window.innerWidth < 768
      
      if (isMobile && visits >= 2 && !dismissed && !installed) {
        setShowBanner(true)
      }
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener(
      'beforeinstallprompt', handler)
  }, [])

  const handleInstall = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      deferredPrompt.userChoice.then(() => {
        setDeferredPrompt(null)
        setShowBanner(false)
      })
    }
  }

  const handleDismiss = () => {
    localStorage.setItem('pwa_dismissed', 'true')
    setShowBanner(false)
  }

  if (!showBanner) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#111827] border-t border-[#1e2d45] p-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="text-xl">📈</span>
        <div>
          <div className="text-[#f1f5f9] text-sm font-bold">Install StockSensei</div>
          <div className="text-[#94a3b8] text-xs">Add to home screen for quick access</div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={handleInstall}
          className="bg-[#00d4a8] text-[#0a0f1e] font-bold px-4 py-2 rounded-lg text-sm hover:bg-[#00c896] transition-colors cursor-pointer"
        >
          Install
        </button>
        <button
          onClick={handleDismiss}
          className="text-[#475569] hover:text-[#94a3b8] text-lg font-bold px-2 cursor-pointer"
        >
          ✕
        </button>
      </div>
    </div>
  )
}
