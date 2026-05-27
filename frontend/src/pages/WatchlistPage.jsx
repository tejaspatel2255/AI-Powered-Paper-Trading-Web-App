import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { Star, Trash2, ArrowUpRight, Loader2 } from 'lucide-react';

export default function WatchlistPage({ onSelectTicker }) {
  const { user } = useAuth();
  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchWatchlist = async () => {
    setLoading(true);
    setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) {
        setLoading(false);
        return;
      }
      const response = await fetch("http://localhost:8000/api/watchlist", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (!response.ok) {
        throw new Error('Could not retrieve watchlist. Please try again.');
      }
      const data = await response.json();
      setWatchlist(data);
    } catch (err) {
      setError(err.message || 'Could not retrieve watchlist. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (ticker) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) return;
      const res = await fetch(
        "http://localhost:8000/api/watchlist/" + ticker,
        { 
          method: "DELETE", 
          headers: { Authorization: "Bearer " + token } 
        }
      );
      if (res.ok) {
        setWatchlist(prev => prev.filter(s => s.ticker !== ticker));
      } else {
        throw new Error('Failed to delete item.');
      }
    } catch (err) {
      console.error('Failed to remove stock:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchWatchlist();
    } else {
      setLoading(false);
    }
  }, [user]);

  if (!user && !loading) {
    return (
      <div className="max-w-md mx-auto my-12 text-center p-8 bg-slate-900 border border-white/5 rounded-2xl">
        <p className="text-slate-300 font-semibold mb-4">Please log in to view your watchlist.</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Star className="text-yellow-400 fill-yellow-400 animate-pulse" size={28} />
            My Watchlist
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Monitor and access your favorite Indian market equities in one click
          </p>
        </div>
      </div>

      {loading ? (
        <div className="h-64 flex flex-col justify-center items-center gap-3">
          <Loader2 className="animate-spin text-emerald-400" size={32} />
          <span className="text-slate-400 text-sm font-semibold">Synchronizing watchlist data...</span>
        </div>
      ) : error ? (
        <div className="glass-panel p-8 text-center bg-slate-905/50 border border-rose-500/20 rounded-2xl max-w-lg mx-auto mt-8 flex flex-col items-center justify-center gap-4">
          <div className="text-rose-400 text-sm font-semibold">
            ⚠️ {error}
          </div>
          <button
            onClick={fetchWatchlist}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition-all border border-white/10 hover:border-emerald-500/20 cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : watchlist.length === 0 ? (
        <div className="glass-panel p-16 text-center bg-slate-900/50 rounded-2xl border border-white/5 max-w-lg mx-auto mt-8">
          <div className="w-16 h-16 bg-slate-800/50 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/10">
            <Star className="text-slate-500" size={24} />
          </div>
          <h3 className="text-white font-bold text-lg">No equities watched yet</h3>
          <p className="text-slate-400 text-xs mt-2 max-w-sm mx-auto leading-relaxed">
            Your watchlist is empty. Search for stocks on the Dashboard and click ★ to add them.
          </p>
        </div>
      ) : (
        <div className="glass-panel overflow-hidden border border-white/5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-slate-950/40 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-6">Ticker</th>
                  <th className="py-4 px-6">Company Name</th>
                  <th className="py-4 px-6 text-right">Live Price</th>
                  <th className="py-4 px-6 text-right">Daily Change</th>
                  <th className="py-4 px-6 text-center">AI Signal</th>
                  <th className="py-4 px-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {watchlist.map((stock) => {
                  const isPositive = stock.change_percent >= 0;
                  
                  return (
                    <tr 
                      key={stock.ticker} 
                      className="hover:bg-slate-900/40 transition-colors group cursor-pointer"
                      onClick={() => onSelectTicker(stock.ticker)}
                    >
                      <td className="py-4 px-6">
                        <span className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                          {stock.ticker}
                          <ArrowUpRight size={14} className="opacity-0 group-hover:opacity-100 text-emerald-400 transition-opacity" />
                        </span>
                      </td>
                      <td className="py-4 px-6 text-xs text-slate-300 font-semibold truncate max-w-[200px]">
                        {stock.company_name}
                      </td>
                      <td className="py-4 px-6 text-right text-sm font-bold text-white">
                        ₹{stock.current_price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className={`inline-flex items-center gap-1 text-xs font-bold ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {isPositive ? '▲' : '▼'} {Math.abs(stock.change_percent).toFixed(2)}%
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center" onClick={(e) => e.stopPropagation()}>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wider uppercase border ${
                          stock.signal === 'BUY' 
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                            : stock.signal === 'SELL'
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                              : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                        }`}>
                          {stock.signal}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => handleRemove(stock.ticker)}
                          className="p-2 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                          title="Remove from watchlist"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
