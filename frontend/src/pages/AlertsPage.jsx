import React, { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { Bell, Trash2, Loader2 } from 'lucide-react'
import { API_BASE_URL } from '../config'
import { fetchWithTimeout } from '../utils/api'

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
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/alerts`, {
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
    fetchAlerts();
    if ('Notification' in window && Notification.permission !== 'granted') {
      Notification.requestPermission();
    }
  }, []);

  const handleTestNotification = () => {
    if (!('Notification' in window)) {
      showToast("Browser push notifications not supported", "error");
      return;
    }

    if (Notification.permission === 'granted') {
      new Notification("🔔 StockSensei Target Alert!", {
        body: "RELIANCE.NS crossed target price of ₹2,600! Live alert verified.",
        icon: "/favicon.ico"
      });
      showToast("Test push notification sent!", "success");
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then((perm) => {
        if (perm === 'granted') {
          new Notification("🔔 StockSensei Target Alert!", {
            body: "RELIANCE.NS crossed target price of ₹2,600! Live alert verified.",
            icon: "/favicon.ico"
          });
          showToast("Test push notification sent!", "success");
        }
      });
    } else {
      showToast("Notifications are blocked in your browser settings", "error");
    }
  };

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

      const response = await fetchWithTimeout(`${API_BASE_URL}/api/alerts`, {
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

      const response = await fetchWithTimeout(`${API_BASE_URL}/api/alerts/${alertId}`, {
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
          toast.type === 'error' ? 'bg-[#ff4757]' : 'bg-[#00c896]'
        }`}>
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-[#f1f5f9] flex items-center gap-3">
            <Bell className="text-[#00d4a8] stroke-[2]" />
            Price Alerts
          </h1>
          <p className="text-sm text-[#94a3b8] mt-1.5 font-medium">
            Get notified instantly when stocks hit your target price
          </p>
        </div>

        <button
          onClick={handleTestNotification}
          className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer w-fit"
        >
          🔔 Test Live Notification
        </button>
      </div>


      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Create Alert Form */}
        <div className="md:col-span-1 bg-[#111827] border border-[#1e2d45] rounded-2xl p-5 h-fit shadow-xl">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#94a3b8] mb-4">
            Create Alert
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#94a3b8] mb-1.5">
                Stock Ticker
              </label>
              <input
                type="text"
                placeholder="e.g. RELIANCE.NS"
                value={ticker}
                onChange={(e) => setTicker(e.target.value)}
                className="w-full bg-[#1a2234] border border-[#1e2d45] rounded-lg px-3 py-2 text-sm text-[#f1f5f9] focus:outline-none focus:border-[#00d4a8] transition-all font-bold"
                required
              />
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-[#94a3b8] mb-1.5">
                Target Price (₹)
              </label>
              <input
                type="number"
                step="any"
                placeholder="Enter target price in ₹"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                className="w-full bg-[#1a2234] border border-[#1e2d45] rounded-lg px-3 py-2 text-sm text-[#f1f5f9] focus:outline-none focus:border-[#00d4a8] transition-all font-bold"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#94a3b8] mb-2">
                Trigger Condition
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCondition('above')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer border ${
                    condition === 'above'
                      ? 'bg-[#00d4a8] text-[#0a0f1e] border-[#00d4a8] font-bold'
                      : 'text-[#94a3b8] hover:text-[#f1f5f9] border-[#1e2d45] bg-[#1a2234]'
                  }`}
                >
                  Above
                </button>
                <button
                  type="button"
                  onClick={() => setCondition('below')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer border ${
                    condition === 'below'
                      ? 'bg-[#00d4a8] text-[#0a0f1e] border-[#00d4a8] font-bold'
                      : 'text-[#94a3b8] hover:text-[#f1f5f9] border-[#1e2d45] bg-[#1a2234]'
                  }`}
                >
                  Below
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitLoading}
              className="w-full py-2.5 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] rounded-lg text-xs font-bold tracking-wider transition-all cursor-pointer"
            >
              {submitLoading ? "SETTING ALERT..." : "SET ALERT"}
            </button>
          </form>
        </div>

        {/* Active Alerts List */}
        <div className="md:col-span-2 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#94a3b8] mb-1">
            Active Alerts
          </h3>
          
          <div className="bg-[#3b82f6]/10 border border-[#3b82f6]/20 rounded-lg p-3 text-[#3b82f6] text-sm mb-4">
            🔔 Alerts are checked every 15 minutes. You'll see a notification 
            in the bell icon above when your target is hit.
          </div>
          
          {loading ? (
            <div className="h-40 flex items-center justify-center">
              <Loader2 className="animate-spin text-[#00d4a8]" size={28} />
            </div>
          ) : alerts.length === 0 ? (
            <div className="p-8 text-center bg-[#111827] border border-[#1e2d45] text-[#475569] rounded-2xl text-sm font-medium">
              No active alerts. Use the form above to set your first one.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {alerts.map((alert) => (
                <div key={alert.id} className="p-4 flex flex-col justify-between bg-[#111827] border border-[#1e2d45] rounded-2xl relative hover:border-[#00d4a8]/30 transition-all duration-300 shadow-xl">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#00d4a8] bg-[#00d4a8]/10 px-2 py-0.5 rounded border border-[#00d4a8]/20 font-mono">
                          {alert.ticker}
                        </span>
                        <span className="text-xs text-[#94a3b8] font-semibold truncate max-w-[120px]">
                          {alert.company_name}
                        </span>
                      </div>
                      
                      <p className="text-xs text-[#f1f5f9] font-semibold mt-3">
                        Notify when price goes{" "}
                        <span className="text-[#f1f5f9] font-bold uppercase">{alert.condition}</span>{" "}
                        <span className="text-[#00d4a8] font-bold price">₹{alert.target_price}</span>
                      </p>
                    </div>

                    <button
                      onClick={() => handleDelete(alert.id)}
                      className="p-1.5 rounded-lg text-[#475569] hover:text-[#ff4757] hover:bg-[#ff4757]/10 border border-transparent hover:border-[#ff4757]/20 transition-all cursor-pointer animate-fade-in"
                      title="Delete Alert"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="text-[10px] text-[#475569] font-semibold mt-4 border-t border-[#1e2d45]/50 pt-2 font-mono">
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
