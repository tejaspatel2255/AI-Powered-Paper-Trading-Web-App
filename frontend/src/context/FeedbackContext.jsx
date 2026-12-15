import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'

const noop = () => {}
const FeedbackContext = createContext({
  showToast: noop,
  confirmAction: async () => true,
})

export const FeedbackProvider = ({ children }) => {
  const [toasts, setToasts] = useState([])
  const [confirmState, setConfirmState] = useState(null)
  const resolverRef = useRef(null)

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev.slice(-3), { id, message: String(message), type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4500)
  }, [])

  const confirmAction = useCallback(({
    title = 'Confirm Action',
    message,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    danger = false,
  }) => {
    return new Promise((resolve) => {
      resolverRef.current = resolve
      setConfirmState({ title, message, confirmText, cancelText, danger })
    })
  }, [])

  const handleConfirmChoice = useCallback((choice) => {
    const resolver = resolverRef.current
    resolverRef.current = null
    setConfirmState(null)
    if (resolver) resolver(Boolean(choice))
  }, [])

  useEffect(() => {
    if (!confirmState) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleConfirmChoice(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [confirmState, handleConfirmChoice])

  return (
    <FeedbackContext.Provider value={{ showToast, confirmAction }}>
      {children}

      {/* Accessible Toast Region */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-6 right-6 z-[70] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => {
          const styleMap = {
            success: 'bg-[#064e3b] border-[#00d4a8]/40 text-[#ecfdf5]',
            error: 'bg-[#450a0a] border-[#ff4757]/50 text-[#fef2f2]',
            info: 'bg-[#111827] border-[#1e2d45] text-[#f1f5f9]',
          }
          const Icon = t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertTriangle : Info
          return (
            <div
              key={t.id}
              role={t.type === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-2xl text-xs font-medium ${styleMap[t.type] || styleMap.info}`}
            >
              <Icon size={16} className="shrink-0 mt-0.5" />
              <span className="flex-1 leading-relaxed">{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          )
        })}
      </div>

      {/* Accessible Confirm Modal */}
      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          aria-describedby="confirm-dialog-desc"
          className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => handleConfirmChoice(false)}
        >
          <div
            className="bg-[#111827] border border-[#1e2d45] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="confirm-dialog-title" className="text-base font-bold text-[#f1f5f9]">
              {confirmState.title}
            </h3>
            <p id="confirm-dialog-desc" className="text-xs text-[#94a3b8] leading-relaxed">
              {confirmState.message}
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => handleConfirmChoice(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#1a2234] hover:bg-[#1e2d45] text-[#cbd5e1] border border-[#1e2d45] cursor-pointer"
              >
                {confirmState.cancelText}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => handleConfirmChoice(true)}
                className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  confirmState.danger
                    ? 'bg-[#ff4757] hover:bg-[#e13b4b] text-white'
                    : 'bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e]'
                }`}
              >
                {confirmState.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useFeedback = () => useContext(FeedbackContext)
