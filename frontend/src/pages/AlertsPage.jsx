import React, { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { Bell, Trash2, Loader2 } from 'lucide-react'

export default function AlertsPage() {
  const [ticker, setTicker] = useState('')
  const [targetPrice, setTargetPrice] = useState('')
  const [condition, setCondition] = useState('above') // 'above' or 'below'
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [toast, setToast] = useState(null) // { message: string, type: 'success' | 'error' }

  // Fetch alerts on load
  const fetchAlerts = async () => {
    setLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return
      const response = await fetch("http://localhost:8000/api/alerts", {
        headers: { Authorization: "Bearer " + token }
      })
      if (response.ok) {
        const data = await response.json()
        setAlerts(data)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAlerts()
  }, [])

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!ticker.trim()) {
      showToast("Please enter a stock ticker", "error")
      return
    }
    if (!targetPrice || isNaN(Number(targetPrice))) {
      showToast("Please enter a valid target price", "error")
      return
    }

    setSubmitLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) {
        showToast("Please log in again", "error")
        return
      }

      const formattedTicker = ticker.trim().toUpperCase()
      const companyName = formattedTicker

      const response = await fetch("http://localhost:8000/api/alerts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + token
        },
        body: JSON.stringify({
          ticker: formattedTicker,
          company_name: companyName,
          target_price: Number(targetPrice),
          condition: condition
        })
      })

      if (response.ok) {
        const result = await response.json()
        showToast(`✅ Alert set! You'll see a notification when ${formattedTicker} goes ${condition} ₹${targetPrice}`, "success")
        
        // Add new alert to list immediately
        const newAlert = {
          id: result.alert_id,
          ticker: formattedTicker,
          company_name: companyName,
          target_price: Number(targetPrice),
          condition: condition,
          created_at: new Date().toISOString()
        }
        setAlerts(prev => [newAlert, ...prev])
        setTicker('')
        setTargetPrice('')
      } else {
        const err = await response.json()
        showToast(err.detail || "Failed to create alert", "error")
      }
    } catch (err) {
      console.error(err)
      showToast("Error creating alert", "error")
    } finally {
      setSubmitLoading(false)
    }
  }

  const handleDelete = async (alertId) => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return

      const response = await fetch(`http://localhost:8000/api/alerts/${alertId}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token }
      })

      if (response.ok) {
        setAlerts(prev => prev.filter(a => a.id !== alertId))
        showToast("Alert deleted successfully", "success")
      } else {
        showToast("Failed to delete alert", "error")
      }
    } catch (err) {
      console.error(err)
      showToast("Error deleting alert", "error")
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 pb-12 space-y-6 relative">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 px-5 py-3 rounded-xl shadow-2xl z-50 text-sm font-semibold animate-fade-in text-white ${
          toast.type === 'error' ? 'bg-rose-600' : 'bg-green-600'
        }`}>
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-3xl font-heading font-bold text-white flex items-center gap-3">
          <Bell className="text-emerald-400 stroke-[2]" />
          Price Alerts
        </h1>
        <p className="text-sm text-slate-400 mt-1.5 font-medium">
          Get notified instantly when stocks hit your target price
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Create Alert Form */}
        <div className="md:col-span-1 glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950 h-fit">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
            Create Alert
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Stock Ticker
              </label>
              <input
                type="text"
                placeholder="e.g. RELIANCE.NS"
                value={ticker}
                onChange={(e) => setTicker(e.target.value)}
                className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 transition-all font-bold"
                required
              />
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Target Price (₹)
              </label>
              <input
                type="number"
                step="any"
                placeholder="Enter target price in ₹"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 transition-all font-bold"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">
                Trigger Condition
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCondition('above')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer border ${
                    condition === 'above'
                      ? 'bg-emerald-500 text-slate-950 border-emerald-500 font-bold'
                      : 'text-slate-400 hover:text-slate-200 border-white/5 bg-slate-950/60'
                  }`}
                >
                  Above
                </button>
                <button
                  type="button"
                  onClick={() => setCondition('below')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer border ${
                    condition === 'below'
                      ? 'bg-emerald-500 text-slate-950 border-emerald-500 font-bold'
                      : 'text-slate-400 hover:text-slate-200 border-white/5 bg-slate-950/60'
                  }`}
                >
                  Below
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitLoading}
              className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg text-xs font-bold tracking-wider transition-all cursor-pointer glow-green/10"
            >
              {submitLoading ? "SETTING ALERT..." : "SET ALERT"}
            </button>
          </form>
        </div>

        {/* Active Alerts List */}
        <div className="md:col-span-2 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-1">
            Active Alerts
          </h3>
          
          <div className="bg-blue-900/30 border border-blue-700 rounded-lg p-3 text-blue-300 text-sm mb-4">
            🔔 Alerts are checked every 15 minutes. You'll see a notification 
            in the bell icon above when your target is hit.
          </div>
          
          {loading ? (
            <div className="h-40 flex items-center justify-center">
              <Loader2 className="animate-spin text-emerald-400" size={28} />
            </div>
          ) : alerts.length === 0 ? (
            <div className="glass-panel p-8 text-center text-slate-550 text-sm font-medium">
              No active alerts. Use the form above to set your first one.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {alerts.map((alert) => (
                <div key={alert.id} className="glass-panel p-4 flex flex-col justify-between bg-gradient-to-tr from-slate-900/60 to-slate-950/60 border border-white/5 relative">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          {alert.ticker}
                        </span>
                        <span className="text-xs text-slate-400 font-semibold truncate max-w-[120px]">
                          {alert.company_name}
                        </span>
                      </div>
                      
                      <p className="text-xs text-slate-300 font-semibold mt-3">
                        Notify when price goes{" "}
                        <span className="text-white font-bold uppercase">{alert.condition}</span>{" "}
                        <span className="text-emerald-400 font-bold">₹{alert.target_price}</span>
                      </p>
                    </div>

                    <button
                      onClick={() => handleDelete(alert.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all cursor-pointer animate-fade-in"
                      title="Delete Alert"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="text-[10px] text-slate-500 font-semibold mt-4 border-t border-white/5 pt-2">
                    Created: {formatDate(alert.created_at)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
