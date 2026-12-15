import React, { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { BookOpen, Loader2, Sparkles } from 'lucide-react'
import { API_BASE_URL } from '../config'
import { fetchWithTimeout } from '../utils/api'
import { PAGE_CONTAINER_CLASS } from '../components/ui/Primitives'

const EMOTIONS = [
  { name: 'Confident', emoji: '💪', color: 'text-[#00d4a8] bg-[#00d4a8]/10 border-[#00d4a8]/20' },
  { name: 'FOMO', emoji: '😰', color: 'text-orange-400 bg-orange-500/10 border-orange-500/20' },
  { name: 'Greedy', emoji: '🤑', color: 'text-[#ffa502] bg-[#ffa502]/10 border-[#ffa502]/20' },
  { name: 'Fearful', emoji: '😨', color: 'text-purple-400 bg-purple-500/10 border-purple-500/20' },
  { name: 'Neutral', emoji: '😐', color: 'text-[#94a3b8] bg-[#1a2234] border-[#1e2d45]' },
  { name: 'Excited', emoji: '🎉', color: 'text-pink-400 bg-pink-500/10 border-pink-500/20' },
  { name: 'Anxious', emoji: '😟', color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20' }
]

export default function JournalPage() {
  const [ticker, setTicker] = useState('')
  const [tradeType, setTradeType] = useState('BUY') // 'BUY' or 'SELL'
  const [emotion, setEmotion] = useState('Neutral')
  const [entryText, setEntryText] = useState('')
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [saveLoading, setSaveLoading] = useState(false)
  const [toast, setToast] = useState(null) // { message: string, type: 'success' | 'error' }

  // Fetch journal entries on load
  const fetchEntries = async () => {
    setLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/journal`, {
        headers: { Authorization: "Bearer " + token }
      })
      if (response.ok) {
        const data = await response.json()
        setEntries(data)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchEntries()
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
    if (!entryText.trim()) {
      showToast("Please write entry text", "error")
      return
    }

    setSaveLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) {
        showToast("Please log in again", "error")
        return
      }

      const formattedTicker = ticker.trim().toUpperCase()

      const response = await fetchWithTimeout(`${API_BASE_URL}/api/journal`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + token
        },
        body: JSON.stringify({
          ticker: formattedTicker,
          trade_type: tradeType,
          entry_text: entryText.trim(),
          emotion: emotion
        })
      })

      if (response.ok) {
        const result = await response.json()
        showToast("Journal entry saved successfully!", "success")
        
        // Add new entry to the feed immediately
        const newEntry = {
          id: result.entry_id,
          ticker: formattedTicker,
          trade_type: tradeType,
          entry_text: entryText.trim(),
          emotion: emotion,
          created_at: new Date().toISOString()
        }
        setEntries(prev => [newEntry, ...prev])
        setTicker('')
        setEntryText('')
        setEmotion('Neutral')
      } else {
        const err = await response.json()
        showToast(err.detail || "Failed to save entry", "error")
      }
    } catch (err) {
      console.error(err)
      showToast("Error saving entry", "error")
    } finally {
      setSaveLoading(false)
    }
  }

  const handleDelete = async (entryId) => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return

      const response = await fetchWithTimeout(`${API_BASE_URL}/api/journal/${entryId}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token }
      })

      if (response.ok) {
        setEntries(prev => prev.filter(e => e.id !== entryId))
        showToast("Entry deleted successfully", "success")
      } else {
        showToast("Failed to delete entry", "error")
      }
    } catch (err) {
      console.error(err)
      showToast("Error deleting entry", "error")
    }
  }

  // Calculate emotion counts
  const emotionCounts = EMOTIONS.reduce((acc, current) => {
    acc[current.name] = entries.filter(e => e.emotion === current.name).length
    return acc
  }, {})

  const getEmotionEmoji = (name) => {
    return EMOTIONS.find(e => e.name === name)?.emoji || '😐'
  }

  const getEmotionStyle = (name) => {
    return EMOTIONS.find(e => e.name === name)?.color || 'text-[#94a3b8] bg-[#1a2234] border-[#1e2d45]'
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  return (
    <div className={`${PAGE_CONTAINER_CLASS} pt-6 pb-16 space-y-6 relative`}>
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 px-5 py-3 rounded-xl shadow-2xl z-50 text-sm font-semibold animate-fade-in text-white ${
          toast.type === 'error' ? 'bg-[#ff4757]' : 'bg-[#00c896]'
        }`}>
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-3xl font-heading font-bold text-[#f1f5f9] flex items-center gap-3">
          <BookOpen className="text-[#00d4a8] stroke-[2]" />
          Trading Journal
        </h1>
        <p className="text-sm text-[#94a3b8] mt-1.5 font-medium">
          Reflect on your trades. Track your trading psychology.
        </p>
      </div>

      {/* Emotion Stats Section */}
      <div className="p-4 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#94a3b8] mb-3 flex items-center gap-1.5">
          <Sparkles size={14} className="text-[#00d4a8]" /> Psychology & Emotion Distribution
        </h3>
        <div className="flex flex-wrap gap-2">
          {EMOTIONS.map((emo) => {
            const count = emotionCounts[emo.name] || 0
            const isActive = count > 0
            return (
              <div
                key={emo.name}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  isActive
                    ? emo.color
                    : 'text-[#475569] bg-[#1a2234]/20 border-[#1e2d45]'
                }`}
              >
                <span>{emo.emoji}</span>
                <span className={isActive ? 'text-[#f1f5f9]' : 'text-[#475569]'}>{emo.name}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  isActive ? 'bg-white/10 text-[#f1f5f9]' : 'bg-[#1a2234] text-[#475569]'
                }`}>
                  {count}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Write New Entry Form */}
        <div className="md:col-span-1 bg-[#111827] border border-[#1e2d45] rounded-2xl p-5 h-fit shadow-xl">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#94a3b8] mb-4">
            New Journal Entry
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
              <label className="block text-xs font-semibold text-[#94a3b8] mb-2">
                Trade Type
              </label>
              <div className="flex bg-[#1a2234] p-1 rounded-lg border border-[#1e2d45]">
                <button
                  type="button"
                  onClick={() => setTradeType('BUY')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                    tradeType === 'BUY'
                      ? 'bg-[#00d4a8] text-[#0a0f1e] shadow-lg'
                      : 'text-[#94a3b8] hover:text-[#f1f5f9]'
                  }`}
                >
                  BUY
                </button>
                <button
                  type="button"
                  onClick={() => setTradeType('SELL')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                    tradeType === 'SELL'
                      ? 'bg-[#ff4757] text-white shadow-lg'
                      : 'text-[#94a3b8] hover:text-[#f1f5f9]'
                  }`}
                >
                  SELL
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#94a3b8] mb-1.5">
                Dominant Emotion
              </label>
              <select
                value={emotion}
                onChange={(e) => setEmotion(e.target.value)}
                className="w-full bg-[#1a2234] border border-[#1e2d45] rounded-lg px-3 py-2 text-sm text-[#f1f5f9] focus:outline-none focus:border-[#00d4a8] transition-all font-semibold"
              >
                {EMOTIONS.map((emo) => (
                  <option key={emo.name} value={emo.name}>
                    {emo.emoji} {emo.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#94a3b8] mb-1.5">
                Trading Reasoning & Psychology
              </label>
              <textarea
                placeholder="What was your reasoning? How did you feel?"
                rows="4"
                value={entryText}
                onChange={(e) => setEntryText(e.target.value)}
                className="w-full bg-[#1a2234] border border-[#1e2d45] rounded-lg px-3 py-2 text-sm text-[#f1f5f9] focus:outline-none focus:border-[#00d4a8] transition-all font-medium resize-y"
                required
              />
            </div>

            <button
              type="submit"
              disabled={saveLoading}
              className="w-full py-2.5 bg-[#00d4a8] hover:bg-[#00c896] text-[#0a0f1e] rounded-lg text-xs font-bold tracking-wider transition-all cursor-pointer"
            >
              {saveLoading ? "SAVING ENTRY..." : "SAVE ENTRY ✍️"}
            </button>
          </form>
        </div>

        {/* Journal Entries Feed */}
        <div className="md:col-span-2 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#94a3b8] mb-1">
            Journal Feed
          </h3>

          {loading ? (
            <div className="h-40 flex items-center justify-center">
              <Loader2 className="animate-spin text-[#00d4a8]" size={28} />
            </div>
          ) : entries.length === 0 ? (
            <div className="p-8 text-center bg-[#111827] border border-[#1e2d45] text-[#475569] rounded-2xl text-sm font-medium">
              No entries yet. Make a trade and come here to reflect.
            </div>
          ) : (
            <div className="space-y-4">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className={`p-5 bg-[#111827] border border-[#1e2d45] border-l-4 rounded-r-2xl shadow-xl transition-all duration-250 ${
                    entry.trade_type === 'BUY'
                      ? 'border-l-[#00d4a8]'
                      : 'border-l-[#ff4757]'
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#00d4a8] bg-[#00d4a8]/10 px-2 py-0.5 rounded border border-[#00d4a8]/20 uppercase font-mono">
                        {entry.ticker}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                        entry.trade_type === 'BUY' 
                          ? 'bg-[#00d4a8]/10 text-[#00d4a8] border border-[#00d4a8]/20' 
                          : 'bg-[#ff4757]/10 text-[#ff4757] border border-[#ff4757]/20'
                      }`}>
                        {entry.trade_type}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getEmotionStyle(entry.emotion)}`}>
                        {getEmotionEmoji(entry.emotion)} {entry.emotion}
                      </span>
                      <span className="text-[10px] text-[#475569] font-semibold font-mono">
                        {formatDate(entry.created_at)}
                      </span>
                      <button
                        onClick={() => handleDelete(entry.id)}
                        className="text-[#475569] hover:text-[#ff4757] hover:bg-[#ff4757]/10 p-1 rounded transition-all cursor-pointer font-bold text-xs"
                        title="Delete Entry"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-[#94a3b8] leading-relaxed whitespace-pre-wrap font-medium">
                    {entry.entry_text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
