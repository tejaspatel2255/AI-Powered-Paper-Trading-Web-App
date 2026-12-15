import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { Star, Trash2, ArrowUpRight, Loader2, X } from 'lucide-react';
import TradePanel from '../components/TradePanel';
import AIDisclaimer from '../components/AIDisclaimer';
import { API_BASE_URL } from '../config';
import { fetchWithTimeout } from '../utils/api';
import { PAGE_CONTAINER_CLASS } from '../components/ui/Primitives';
import { useWebSocketPrices } from '../hooks/useWebSocketPrices';

export default function WatchlistPage({ onSelectTicker }) {
  const { user } = useAuth();
  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [portfolio, setPortfolio] = useState(null);
  const [tradingStock, setTradingStock] = useState(null);
  const [tradeType, setTradeType] = useState('BUY');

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
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/watchlist`, {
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

  const fetchPortfolio = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) return;
      const res = await fetchWithTimeout(`${API_BASE_URL}/api/portfolio`, {
        headers: { Authorization: "Bearer " + token }
      });
      if (res.ok) {
        const data = await res.json();
        setPortfolio(data);
      }
    } catch (e) {
      console.error("Failed to load portfolio on watchlist:", e);
    }
  };

  const handleRemove = async (ticker) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) return;
      const res = await fetchWithTimeout(
        `${API_BASE_URL}/api/watchlist/${ticker}`,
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

  const handleTradeInitiate = (stock, type) => {
    const stockObj = {
      ticker: stock.ticker,
      price: stock.current_price,
      change: stock.current_price * (stock.change_percent / 100),
      changePercent: stock.change_percent,
      name: stock.company_name,
      sector: "",
      industry: ""
    };
    setTradingStock(stockObj);
    setTradeType(type);
  };

  const watchlistTickers = watchlist ? watchlist.map((s) => s.ticker) : [];
  const { livePrices, flashingTickers, connected } = useWebSocketPrices(watchlistTickers);

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchWatchlist();
      fetchPortfolio();
    } else {
      setLoading(false);
    }
  }, [user]);

  if (!user && !loading) {
    return (
      <div className="max-w-md mx-auto my-12 text-center p-8 bg-[#111827] border border-[#1e2d45] rounded-2xl">
        <p className="text-[#f1f5f9] font-semibold mb-4">Please log in to view your watchlist.</p>
      </div>
    );
  }

  return (
    <div className={`${PAGE_CONTAINER_CLASS} pt-6 pb-16`}>
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#f1f5f9] tracking-tight flex items-center gap-2">
            <Star className="text-[#ffa502] fill-[#ffa502] animate-pulse" size={28} />
            My Watchlist
            <span className={`w-2.5 h-2.5 rounded-full ${connected ? 'bg-[#00d4a8] animate-ping' : 'bg-gray-500'}`} title={connected ? 'WebSocket Live Stream Active' : 'Connecting...'} />
          </h1>
          <p className="text-[#94a3b8] text-sm mt-1">
            Monitor and access your favorite Indian market equities in real-time
          </p>
        </div>
        {connected && (
          <div className="flex items-center gap-2 self-start md:self-auto">
            <span className="text-[11px] text-[#94a3b8] font-mono">
              Prices delayed ~15 min
            </span>
            <span className="text-xs px-3 py-1 rounded-full bg-[#00d4a8]/10 text-[#00d4a8] border border-[#00d4a8]/30 font-semibold font-mono uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-[#00d4a8] animate-pulse"></span>
              WebSocket Live Stream
            </span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="h-64 flex flex-col justify-center items-center gap-3">
          <Loader2 className="animate-spin text-[#00d4a8]" size={32} />
          <span className="text-[#94a3b8] text-sm font-semibold">Synchronizing watchlist data...</span>
        </div>
      ) : error ? (
        <div className="p-8 text-center bg-[#111827] border border-[#ff4757]/20 rounded-2xl max-w-lg mx-auto mt-8 flex flex-col items-center justify-center gap-4">
          <div className="text-[#ff4757] text-sm font-semibold">
            ⚠️ {error}
          </div>
          <button
            onClick={fetchWatchlist}
            className="px-4 py-2 bg-[#1a2234] border border-[#1e2d45] text-[#f1f5f9] rounded-lg text-xs font-bold transition-colors hover:bg-[#1e2d45] hover:border-[#00d4a8]/30 cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : watchlist.length === 0 ? (
        <div className="p-16 text-center bg-[#111827] border border-[#1e2d45] rounded-2xl max-w-lg mx-auto mt-8">
          <div className="w-16 h-16 bg-[#1a2234] rounded-full flex items-center justify-center mx-auto mb-4 border border-[#1e2d45]">
            <Star className="text-[#475569]" size={24} />
          </div>
          <h3 className="text-[#f1f5f9] font-bold text-lg">No equities watched yet</h3>
          <p className="text-[#94a3b8] text-xs mt-2 max-w-sm mx-auto leading-relaxed">
            Your watchlist is empty. Search for stocks on the Dashboard and click ★ to add them.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden border border-[#1e2d45] rounded-2xl bg-[#111827] shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1e2d45] bg-[#1a2234] text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider font-heading">
                  <th className="py-4 px-6">Ticker</th>
                  <th className="py-4 px-6">Company Name</th>
                  <th className="py-4 px-6 text-right">Live Price</th>
                  <th className="py-4 px-6 text-right">Daily Change</th>
                  <th className="py-4 px-6 text-center">AI Signal</th>
                  <th className="py-4 px-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2d45]/50">
                {watchlist.map((stock) => {
                  const liveUpdate = livePrices[stock.ticker];
                  const hasLive = liveUpdate && typeof liveUpdate.price === 'number';
                  const currentPrice = hasLive ? liveUpdate.price : stock.current_price;
                  const priceAvailable = hasLive || (stock.price_available !== false && typeof currentPrice === 'number');
                  const isStale = Boolean(!hasLive && stock.is_stale);
                  const flash = flashingTickers[stock.ticker];
                  const hasChange = typeof stock.change_percent === 'number';
                  const isPositive = hasChange ? stock.change_percent >= 0 : true;
                  
                  return (
                    <tr 
                      key={stock.ticker} 
                      className="hover:bg-[#1a2234]/40 transition-colors group cursor-pointer"
                      onClick={() => onSelectTicker(stock.ticker)}
                    >
                      <td className="py-4 px-6">
                        <span className="text-sm font-bold text-[#f1f5f9] group-hover:text-[#00d4a8] transition-colors flex items-center gap-1.5 font-mono">
                          {stock.ticker}
                          <ArrowUpRight size={14} className="opacity-0 group-hover:opacity-100 text-[#00d4a8] transition-opacity" />
                        </span>
                      </td>
                      <td className="py-4 px-6 text-xs text-[#94a3b8] font-semibold truncate max-w-[200px]">
                        {stock.company_name}
                      </td>
                      <td className={`py-4 px-6 text-right text-sm font-bold font-mono transition-all duration-300 ${
                        flash === 'up' 
                          ? 'bg-emerald-500/20 text-emerald-400 rounded' 
                          : flash === 'down' 
                          ? 'bg-rose-500/20 text-rose-400 rounded' 
                          : 'text-[#f1f5f9]'
                      }`}>
                        {priceAvailable ? (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <span>
                              ₹{currentPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                            {isStale && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#ffa502]/15 text-[#ffa502] border border-[#ffa502]/30 uppercase">
                                Stale
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-[#ffa502] font-semibold">Price unavailable</span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right">
                        {hasChange ? (
                          <span className={`inline-flex items-center gap-1 text-xs font-bold ${isPositive ? 'text-[#00d4a8]' : 'text-[#ff4757]'}`}>
                            {isPositive ? '▲' : '▼'} {Math.abs(stock.change_percent).toFixed(2)}%
                          </span>
                        ) : (
                          <span className="text-xs text-[#94a3b8]">—</span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-center" onClick={(e) => e.stopPropagation()}>
                        <span
                          title={stock.computed_at ? `Signal computed at ${new Date(stock.computed_at).toLocaleString('en-IN')}` : 'Worker signal pending'}
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wider uppercase border font-mono ${
                            stock.signal === 'BUY'
                              ? 'bg-[#00d4a8]/10 text-[#00d4a8] border-[#00d4a8]/20'
                              : stock.signal === 'SELL'
                                ? 'bg-[#ff4757]/10 text-[#ff4757] border-[#ff4757]/20'
                                : stock.signal === 'HOLD'
                                  ? 'bg-[#ffa502]/10 text-[#ffa502] border-[#ffa502]/20'
                                  : 'bg-[#1a2234] text-[#94a3b8] border-[#1e2d45]'
                          }`}
                        >
                          {stock.signal || 'Pending'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleTradeInitiate(stock, 'BUY')}
                            className="px-3 py-1.5 text-xs font-bold bg-[#00d4a8]/10 hover:bg-[#00d4a8] text-[#00d4a8] hover:text-[#0a0f1e] border border-[#00d4a8]/20 hover:border-transparent rounded-lg transition-all cursor-pointer"
                          >
                            BUY
                          </button>
                          <button
                            onClick={() => handleTradeInitiate(stock, 'SELL')}
                            className="px-3 py-1.5 text-xs font-bold bg-[#ff4757]/10 hover:bg-[#ff4757] text-[#ff4757] hover:text-white border border-[#ff4757]/20 hover:border-transparent rounded-lg transition-all cursor-pointer"
                          >
                            SELL
                          </button>
                          <button
                            onClick={() => handleRemove(stock.ticker)}
                            className="p-2 hover:bg-[#ff4757]/10 text-[#475569] hover:text-[#ff4757] rounded-lg transition-colors cursor-pointer"
                            title="Remove from watchlist"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-[#1e2d45]">
            <AIDisclaimer compact />
          </div>
        </div>
      )}

      {/* Trade Modal Overlay */}
      {tradingStock && portfolio && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl max-w-md w-full relative shadow-2xl p-4">
            <button 
              onClick={() => setTradingStock(null)}
              className="absolute top-4 right-4 text-[#94a3b8] hover:text-[#f1f5f9] hover:bg-[#1e2d45]/50 p-1.5 rounded-lg transition-colors cursor-pointer z-10 font-bold"
            >
              <X size={18} />
            </button>
            <div className="pt-2">
              <TradePanel 
                stock={tradingStock} 
                portfolio={portfolio} 
                initialType={tradeType}
                onTradeSuccess={() => {
                  fetchPortfolio();
                }} 
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
