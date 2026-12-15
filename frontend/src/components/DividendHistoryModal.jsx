import React, { useState, useEffect } from 'react';
import { Coins, Calendar, Loader2, TrendingUp } from 'lucide-react';
import { API_BASE_URL } from '../config';
import { fetchWithTimeout } from '../utils/api';
import { supabase } from '../supabaseClient';

export default function DividendHistoryModal({ ticker, isOpen, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchDividends = async () => {
    if (!ticker) return;
    setLoading(true);
    setError(false);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetchWithTimeout(`${API_BASE_URL}/api/dividends/${ticker}`, { headers });
      if (res.ok) {
        const result = await res.json();
        setData(result);
      } else {
        setError(true);
      }
    } catch (err) {
      console.error("Dividend fetch error:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && ticker) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchDividends();
    } else {
      setData(null);
      setError(false);
    }
  }, [isOpen, ticker]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl max-w-lg w-full p-6 text-white shadow-2xl space-y-5 relative">
        <div className="flex justify-between items-center border-b border-[#1e2d45] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">
                {ticker} — Dividend History
              </h3>
              <p className="text-xs text-slate-400">Corporate cash payout & yield metrics</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 text-lg font-bold p-1 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {loading ? (
          <div className="h-48 flex flex-col items-center justify-center gap-2">
            <Loader2 className="animate-spin text-emerald-400 w-7 h-7" />
            <span className="text-xs text-slate-400 font-semibold">Fetching dividend payouts...</span>
          </div>
        ) : error || !data ? (
          <div className="h-48 flex flex-col items-center justify-center gap-3 p-4 bg-[#1a2234]/40 rounded-xl border border-rose-500/10 text-center">
            <span className="text-xs text-rose-400 font-medium">⚠️ Could not retrieve dividend history. Please try again.</span>
            <button
              onClick={fetchDividends}
              className="px-3.5 py-1.5 bg-[#1a2234] hover:bg-[#23304a] text-xs font-bold text-[#00d4a8] border border-[#1e2d45] hover:border-[#00d4a8]/30 rounded-xl transition-all cursor-pointer shadow-md"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Quick Metrics */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 bg-[#1a2234] border border-[#1e2d45] rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Dividend Yield</span>
                <span className="text-lg font-extrabold text-emerald-400 block font-mono mt-0.5">
                  {data.dividend_yield_percent}%
                </span>
              </div>
              <div className="p-3.5 bg-[#1a2234] border border-[#1e2d45] rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Payout Ratio</span>
                <span className="text-lg font-extrabold text-blue-400 block font-mono mt-0.5">
                  {data.payout_ratio}%
                </span>
              </div>
            </div>

            {/* Dividend Payout Table */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                Past Dividend Distributions
              </h4>

              {data.history && data.history.length > 0 ? (
                <div className="max-h-48 overflow-y-auto rounded-xl border border-[#1e2d45] bg-[#1a2234]/50">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#1a2234] text-[10px] font-bold uppercase text-slate-400 border-b border-[#1e2d45]">
                      <tr>
                        <th className="p-2.5">Date</th>
                        <th className="p-2.5 text-right">Dividend Per Share</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1e2d45]/60 font-mono">
                      {data.history.map((row, idx) => (
                        <tr key={idx} className="hover:bg-[#1a2234]">
                          <td className="p-2.5 text-slate-300">{row.date}</td>
                          <td className="p-2.5 text-right font-bold text-emerald-400">
                            +₹{row.amount.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-slate-400 bg-[#1a2234]/40 rounded-xl border border-[#1e2d45]">
                  No dividend payouts recorded for this ticker.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
