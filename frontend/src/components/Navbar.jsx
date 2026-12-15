import React, { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import { LogOut, User, Bell, X, Menu, ChevronDown, Download, Trash2 } from 'lucide-react'
import { API_BASE_URL } from '../config'
import { fetchWithTimeout } from '../utils/api'
import { useFeedback } from '../context/FeedbackContext'
import { PAGE_CONTAINER_CLASS } from './ui/Primitives'

// Primary nav (always visible on desktop)
const PRIMARY_TABS = [
  { id: 'dashboard',    label: 'Dashboard' },
  { id: 'portfolio',    label: 'Portfolio' },
  { id: 'watchlist',    label: 'Watchlist' },
  { id: 'analytics',   label: 'Analytics' },
  { id: 'leaderboard', label: 'Leaderboard' },
]

// Secondary nav (inside "More" dropdown on desktop / all in mobile drawer)
const SECONDARY_TABS = [
  { id: 'alerts',         label: 'Price Alerts' },
  { id: 'journal',        label: 'Journal' },
  { id: 'copy-trading',   label: 'Copy Trading' },
  { id: 'screener',       label: 'Screener' },
  { id: 'market-summary', label: 'Market Summary' },
  { id: 'heatmap',        label: 'Sector Heatmap' },
  { id: 'earnings',       label: 'Earnings' },
  { id: 'compare',        label: 'Compare' },
  { id: 'guide',          label: 'User Guide' },
]

const ALL_TABS = [...PRIMARY_TABS, ...SECONDARY_TABS]

export default function Navbar({ activeTab, setActiveTab }) {
  const { user, signOut, getToken } = useAuth()
  const { showToast, confirmAction } = useFeedback()
  const username = user?.user_metadata?.username || user?.email?.split('@')[0] || 'Trader'

  const [notifications, setNotifications] = useState([])
  const [showNotif,    setShowNotif]    = useState(false)
  const [showMore,     setShowMore]     = useState(false)
  const [showAccount,  setShowAccount]  = useState(false)
  const [showMobile,   setShowMobile]   = useState(false)

  const moreRef    = useRef(null)
  const notifRef   = useRef(null)
  const accountRef = useRef(null)

  const unread = notifications.filter(n => !n.is_read).length

  /* ── fetch notifications ── */
  const fetchNotifications = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return
      const res = await fetchWithTimeout(`${API_BASE_URL}/api/notifications`, {
        headers: { Authorization: 'Bearer ' + token }
      })
      if (res.ok) setNotifications(await res.json())
    } catch (err) {
      // empty
    }
  }

  const markAllRead = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return
      await fetchWithTimeout(`${API_BASE_URL}/api/notifications/read`, {
        method: 'PATCH', headers: { Authorization: 'Bearer ' + token }
      })
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    } catch (err) {
      // empty
    }
  }

  const deleteNotif = async (id) => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) return
      await fetchWithTimeout(`${API_BASE_URL}/api/notifications/${id}`, {
        method: 'DELETE', headers: { Authorization: 'Bearer ' + token }
      })
      setNotifications(prev => prev.filter(n => n.id !== id))
    } catch (err) {
      // empty
    }
  }

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchNotifications()
      const iv = setInterval(fetchNotifications, 60000)
      return () => clearInterval(iv)
    }
  }, [user])

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handler = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) setShowMore(false)
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotif(false)
      if (accountRef.current && !accountRef.current.contains(e.target)) setShowAccount(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleExportAccountData = async () => {
    setShowAccount(false)
    try {
      const token = await getToken()
      if (!token) {
        showToast('Please sign in again to export your data.', 'error')
        return
      }
      const res = await fetchWithTimeout(`${API_BASE_URL}/api/account/export`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Failed to export account data')
      const payload = await res.json()
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `stocksensei-export-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      showToast('Account data exported.', 'success')
    } catch (err) {
      showToast(err.message || 'Export failed.', 'error')
    }
  }

  const handleDeleteAccount = async () => {
    setShowAccount(false)
    const confirmed = await confirmAction({
      title: 'Delete Account Permanently',
      message: 'This will permanently delete your profile, virtual portfolio, trade history, alerts, and journal entries. This action cannot be undone.',
      confirmText: 'Delete My Account',
      danger: true,
    })
    if (!confirmed) return

    try {
      const token = await getToken()
      if (!token) {
        showToast('Please sign in again.', 'error')
        return
      }
      const res = await fetchWithTimeout(`${API_BASE_URL}/api/account`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.detail || 'Account deletion failed')
      }
      showToast('Your account has been deleted.', 'info')
      await signOut()
    } catch (err) {
      showToast(err.message || 'Could not delete account.', 'error')
    }
  }

  const go = (tab) => {
    setActiveTab(tab)
    setShowMore(false)
    setShowMobile(false)
  }

  const timeAgo = (d) => {
    // eslint-disable-next-line react-hooks/purity
    const m = Math.floor((Date.now() - new Date(d)) / 60000)
    if (m < 1)  return 'Just now'
    if (m < 60) return `${m}m ago`
    const h = Math.floor(m / 60)
    if (h < 24) return `${h}h ago`
    return `${Math.floor(h / 24)}d ago`
  }

  const isSecondaryActive = SECONDARY_TABS.some(t => t.id === activeTab)

  /* ── helper: nav button ── */
  const NavBtn = ({ id, label }) => (
    <button
      onClick={() => go(id)}
      className={`px-2 xl:px-3 py-1.5 text-sm font-medium transition-all rounded-none cursor-pointer flex-shrink-0 ${
        activeTab === id
          ? 'text-[#00d4a8] border-b-2 border-[#00d4a8]'
          : 'text-[#94a3b8] hover:text-[#f1f5f9]'
      }`}
    >
      {label}
    </button>
  )

  return (
    <nav className="sticky top-0 z-50 bg-[#0a0f1e]/95 backdrop-blur-md border-b border-[#1e2d45] py-3">
      <div className={`${PAGE_CONTAINER_CLASS} flex items-center justify-between gap-2 xl:gap-4`}>

        {/* Logo */}
        <div
          className="flex items-center gap-2 cursor-pointer flex-shrink-0"
          onClick={() => go('dashboard')}
        >
          <img src="/stocksensei_logo.png" alt="StockSensei" className="h-9 w-9 object-contain" />
          <span className="font-bold text-xl text-[#00d4a8] tracking-tight hidden sm:block">StockSensei</span>
          <span className="bg-[#00d4a8]/10 text-[#00d4a8] border border-[#00d4a8]/30 text-[11px] px-2 py-0.5 rounded-md font-medium hidden xl:inline-block">
            NSE/BSE
          </span>
        </div>

        {/* Desktop primary tabs */}
        {user && (
          <div className="hidden lg:flex items-center gap-0.5 min-w-0">
            {PRIMARY_TABS.map(t => <NavBtn key={t.id} {...t} />)}

            {/* More dropdown */}
            <div className="relative" ref={moreRef}>
              <button
                onClick={() => setShowMore(!showMore)}
                className={`px-2 xl:px-3 py-1.5 text-sm font-medium transition-all rounded-none cursor-pointer flex items-center gap-1 flex-shrink-0 ${
                  isSecondaryActive
                    ? 'text-[#00d4a8] border-b-2 border-[#00d4a8]'
                    : 'text-[#94a3b8] hover:text-[#f1f5f9]'
                }`}
              >
                More <ChevronDown size={13} className={`transition-transform ${showMore ? 'rotate-180' : ''}`} />
              </button>

              {showMore && (
                <div className="absolute left-0 top-full mt-2 w-52 bg-[#111827] border border-[#1e2d45] rounded-xl shadow-2xl py-1 z-50">
                  {SECONDARY_TABS.map(t => (
                    <button
                      key={t.id}
                      onClick={() => go(t.id)}
                      className={`w-full text-left px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer hover:bg-[#1a2234] hover:text-[#00d4a8] ${
                        activeTab === t.id ? 'text-[#00d4a8] bg-[#1a2234]/60' : 'text-[#94a3b8]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Right: bell + user + logout + hamburger */}
        {user ? (
          <div className="flex items-center gap-2 flex-shrink-0">

            {/* Bell */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => { setShowNotif(!showNotif); if (!showNotif && unread > 0) markAllRead() }}
                className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                  showNotif ? 'text-[#00d4a8] border-[#00d4a8]/20 bg-[#00d4a8]/5' : 'text-[#94a3b8] border-transparent hover:bg-[#1a2234]'
                }`}
              >
                <Bell size={18} />
                {unread > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-[#ff4757] text-white text-[8px] rounded-full min-w-4 h-4 px-1 flex items-center justify-center font-bold border border-[#0a0f1e]">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </button>

              {showNotif && (
                <div className="absolute right-0 top-12 w-80 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-2xl z-50 overflow-hidden">
                  <div className="flex justify-between items-center px-4 py-3 border-b border-[#1e2d45]">
                    <span className="font-semibold text-[#f1f5f9] text-sm">Notifications</span>
                    <button onClick={() => setShowNotif(false)} className="text-[#475569] hover:text-[#ff4757] cursor-pointer">
                      <X size={14} />
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-center text-[#475569] text-xs">No notifications yet</p>
                    ) : notifications.map(n => (
                      <div
                        key={n.id}
                        className={`flex justify-between items-start gap-2 px-4 py-3 border-b border-[#1e2d45] transition-colors hover:bg-[#1a2234] ${n.is_read ? 'opacity-60' : 'bg-[#1a2234]/40'}`}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-[#f1f5f9] text-xs font-semibold truncate">{n.title}</p>
                          <p className="text-[#94a3b8] text-[11px] mt-0.5 leading-snug">{n.message}</p>
                          <p className="text-[#475569] text-[9px] mt-1 font-mono">{timeAgo(n.created_at)}</p>
                        </div>
                        <button onClick={() => deleteNotif(n.id)} className="text-[#475569] hover:text-[#ff4757] flex-shrink-0 cursor-pointer p-1">
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Account Menu */}
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => setShowAccount(!showAccount)}
                className="hidden sm:flex items-center gap-1.5 bg-[#1a2234] hover:bg-[#1e2d45] border border-[#1e2d45] px-2.5 xl:px-3 py-1.5 rounded-lg text-xs cursor-pointer transition-colors max-w-[140px]"
                aria-expanded={showAccount}
              >
                <User size={13} className="text-[#00d4a8] shrink-0" />
                <span className="text-[#f1f5f9] font-medium truncate">{username}</span>
                <ChevronDown size={12} className="text-[#94a3b8] shrink-0" />
              </button>

              {showAccount && (
                <div className="absolute right-0 top-11 w-52 bg-[#111827] border border-[#1e2d45] rounded-xl shadow-2xl py-1 z-50">
                  <button
                    type="button"
                    onClick={handleExportAccountData}
                    className="w-full text-left px-4 py-2.5 text-xs font-semibold text-[#cbd5e1] hover:bg-[#1a2234] hover:text-[#00d4a8] flex items-center gap-2 cursor-pointer"
                  >
                    <Download size={13} /> Export My Data (JSON)
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    className="w-full text-left px-4 py-2.5 text-xs font-semibold text-[#ff4757] hover:bg-[#ff4757]/10 flex items-center gap-2 cursor-pointer"
                  >
                    <Trash2 size={13} /> Delete Account
                  </button>
                </div>
              )}
            </div>

            {/* Logout */}
            <button
              onClick={signOut}
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium text-[#ff4757] hover:text-[#ff6b7a] cursor-pointer transition-colors shrink-0"
            >
              <LogOut size={14} />
              <span className="hidden xl:inline">Logout</span>
            </button>

            {/* Mobile hamburger */}
            <button
              onClick={() => setShowMobile(!showMobile)}
              className="lg:hidden p-2 rounded-lg text-[#94a3b8] hover:text-[#00d4a8] hover:bg-[#1a2234] border border-transparent transition-colors cursor-pointer"
            >
              {showMobile ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        ) : (
          <span className="text-xs text-[#94a3b8]">Not Signed In</span>
        )}
      </div>

      {/* Mobile full-menu drawer */}
      {user && showMobile && (
        <div className="lg:hidden mt-3 pt-3 border-t border-[#1e2d45] flex flex-col gap-0.5 max-h-[70vh] overflow-y-auto">
          {ALL_TABS.map((t, i) => (
            <React.Fragment key={t.id}>
              {/* Divider before secondary tabs */}
              {i === PRIMARY_TABS.length && (
                <>
                  <div className="h-px bg-[#1e2d45] my-2" />
                  <span className="text-[10px] font-bold text-[#475569] uppercase tracking-wider px-4 mb-1">More</span>
                </>
              )}
              <button
                onClick={() => go(t.id)}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer hover:bg-[#1a2234] hover:text-[#00d4a8] ${
                  activeTab === t.id ? 'text-[#00d4a8] bg-[#1a2234]/50' : 'text-[#94a3b8]'
                }`}
              >
                {t.label}
              </button>
            </React.Fragment>
          ))}
        </div>
      )}
    </nav>
  )
}
