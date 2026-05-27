import React, { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { BookOpen, Loader2, Sparkles } from 'lucide-react'

const EMOTIONS = [
  { name: 'Confident', emoji: '💪', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
  { name: 'FOMO', emoji: '😰', color: 'text-orange-400 bg-orange-500/10 border-orange-500/20' },
  { name: 'Greedy', emoji: '🤑', color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' },
  { name: 'Fearful', emoji: '😨', color: 'text-purple-400 bg-purple-500/10 border-purple-500/20' },
  { name: 'Neutral', emoji: '😐', color: 'text-slate-400 bg-slate-500/10 border-slate-500/20' },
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
      const response = await fetch("http://localhost:8000/api/journal", {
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

      const response = await fetch("http://localhost:8000/api/journal", {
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

      const response = await fetch(`http://localhost:8000/api/journal/${entryId}`, {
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
    return EMOTIONS.find(e => e.name === name)?.color || 'text-slate-400 bg-slate-500/10 border-slate-500/20'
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
          <BookOpen className="text-emerald-400 stroke-[2]" />
          Trading Journal
        </h1>
        <p className="text-sm text-slate-400 mt-1.5 font-medium">
          Reflect on your trades. Track your trading psychology.
        </p>
      </div>

      {/* Emotion Stats Section */}
      <div className="glass-panel p-4 bg-gradient-to-r from-slate-900 to-slate-950 border border-white/5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
          <Sparkles size={14} className="text-emerald-400" /> Psychology & Emotion Distribution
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
                    : 'text-slate-650 bg-slate-900/20 border-slate-900'
                }`}
              >
                <span>{emo.emoji}</span>
                <span className={isActive ? 'text-white' : 'text-slate-500'}>{emo.name}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  isActive ? 'bg-white/10 text-white' : 'bg-slate-950 text-slate-600'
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
        <div className="md:col-span-1 glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950 h-fit">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
            New Journal Entry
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
              <label className="block text-xs font-semibold text-slate-400 mb-2">
                Trade Type
              </label>
              <div className="flex bg-slate-950 p-1 rounded-lg border border-white/5">
                <button
                  type="button"
                  onClick={() => setTradeType('BUY')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                    tradeType === 'BUY'
                      ? 'bg-emerald-500 text-slate-950 shadow-lg'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  BUY
                </button>
                <button
                  type="button"
                  onClick={() => setTradeType('SELL')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                    tradeType === 'SELL'
                      ? 'bg-rose-500 text-white shadow-lg'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  SELL
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Dominant Emotion
              </label>
              <select
                value={emotion}
                onChange={(e) => setEmotion(e.target.value)}
                className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 transition-all font-semibold"
              >
                {EMOTIONS.map((emo) => (
                  <option key={emo.name} value={emo.name}>
                    {emo.emoji} {emo.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Trading Reasoning & Psychology
              </label>
              <textarea
                placeholder="What was your reasoning? How did you feel?"
                rows="4"
                value={entryText}
                onChange={(e) => setEntryText(e.target.value)}
                className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 transition-all font-medium resize-y"
                required
              />
            </div>

            <button
              type="submit"
              disabled={saveLoading}
              className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg text-xs font-bold tracking-wider transition-all cursor-pointer"
            >
              {saveLoading ? "SAVING ENTRY..." : "SAVE ENTRY ✍️"}
            </button>
          </form>
        </div>

        {/* Journal Entries Feed */}
        <div className="md:col-span-2 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-1">
            Journal Feed
          </h3>

          {loading ? (
            <div className="h-40 flex items-center justify-center">
              <Loader2 className="animate-spin text-emerald-400" size={28} />
            </div>
          ) : entries.length === 0 ? (
            <div className="glass-panel p-8 text-center text-slate-500 text-sm font-medium">
              No entries yet. Make a trade and come here to reflect.
            </div>
          ) : (
            <div className="space-y-4">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className={`glass-panel p-5 bg-gradient-to-r from-slate-900/60 to-slate-950/60 border border-white/5 border-l-4 transition-all duration-250 ${
                    entry.trade_type === 'BUY'
                      ? 'border-l-emerald-500'
                      : 'border-l-rose-500'
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 uppercase">
                        {entry.ticker}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        entry.trade_type === 'BUY' 
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}>
                        {entry.trade_type}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getEmotionStyle(entry.emotion)}`}>
                        {getEmotionEmoji(entry.emotion)} {entry.emotion}
                      </span>
                      <span className="text-[10px] text-slate-500 font-semibold">
                        {formatDate(entry.created_at)}
                      </span>
                      <button
                        onClick={() => handleDelete(entry.id)}
                        className="text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 p-1 rounded transition-all cursor-pointer font-bold text-xs"
                        title="Delete Entry"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-slate-350 leading-relaxed whitespace-pre-wrap font-medium">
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
